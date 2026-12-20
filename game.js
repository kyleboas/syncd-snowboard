'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const overlay = $('overlay'), confirm = $('confirm'), sound = $('sound');
  const hearts = [...$('lives').children];
  const format = n => n.toLocaleString();
  const bestKey = 'slopeRush.best';
  let best = 0, ride = null, roomSeed, run = 0, lastFrame, carry = 0;
  try {
    const saved = Number(localStorage.getItem(bestKey));
    if (Number.isSafeInteger(saved) && saved > 0) best = saved;
  } catch { /* Storage can be blocked in embedded games. */ }
  $('best').textContent = format(best);
  Syncd.start({onInit(info) { if (info.inRoom) roomSeed = info.seed; }});

  // Short synthesized cues, unlocked by a click or keypress.
  let audio, muted = false;
  function unlock() {
    if (muted || !window.AudioContext) return;
    try { audio ??= new AudioContext(); } catch { return; }
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  }
  const tones = {
    jump:[240,590,.14], land:[115,53,.1], rail:[520,260,.12],
    trick:[590,880,.09], bank:[660,1320,.21], crash:[165,28,.42]
  };
  function cue(name) {
    if (muted || !audio) return;
    const [from,to,duration] = tones[name], t = audio.currentTime;
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = name === 'crash' ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(from,t);
    osc.frequency.exponentialRampToValueAtTime(to,t+duration);
    gain.gain.setValueAtTime(.07,t);
    gain.gain.exponentialRampToValueAtTime(.001,t+duration);
    osc.connect(gain).connect(audio.destination);
    osc.start(t); osc.stop(t+duration);
  }
  sound.onclick = () => {
    muted = !muted;
    sound.classList.toggle('off',muted);
    sound.setAttribute('aria-label',muted ? 'Enable sound' : 'Mute sound');
    unlock(); cue('trick');
  };

  // Track each finger and physical key separately, including grab aliases.
  const pads = [...document.querySelectorAll('[data-key]')];
  const keys = new Set(pads.map(b => b.dataset.key));
  const aliases = {ArrowUp:'Space', KeyZ:'KeyA', KeyX:'KeyS', KeyC:'KeyD', KeyV:'KeyF'};
  const held = new Map(), input = {};
  const playing = () => ride && !ride.done && overlay.hidden;
  function updateInput() {
    const down = [...held.values()];
    input.spin = down.includes('ArrowRight') - down.includes('ArrowLeft');
    input.flip = down.includes('KeyE') - down.includes('KeyQ');
    input.tuck = down.includes('ArrowDown');
    input.grab = -1;
    for (const key of down) {
      const grab = ['KeyA','KeyS','KeyD','KeyF'].indexOf(key);
      if (grab >= 0) input.grab = grab;
    }
    for (const pad of pads) pad.classList.toggle('held',down.includes(pad.dataset.key));
  }
  function press(source,key) {
    if (!playing() || held.has(source)) return;
    held.set(source,key);
    if (key === 'Space') ride.buffer = .14;
    updateInput();
  }
  function release(source) {
    if (held.delete(source)) updateInput();
  }
  for (const pad of pads) {
    pad.onpointerdown = e => {
      if (e.button !== 0) return;
      e.preventDefault();
      pad.setPointerCapture(e.pointerId);
      press(e.pointerId,pad.dataset.key);
    };
    pad.onpointerup = pad.onpointercancel = pad.onlostpointercapture = e => release(e.pointerId);
    pad.oncontextmenu = e => e.preventDefault();
  }
  window.addEventListener('keydown',e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const key = aliases[e.code] || e.code;
    if (key === 'Escape' && !ride?.done) {
      if (e.repeat) return;
      if (playing()) showPanel();
      else if (!overlay.hidden) closePanel();
    } else if (playing() && keys.has(key)) {
      e.preventDefault();
      if (!e.repeat) press(e.code,key);
    } else if (!ride && overlay.hidden && (key === 'Space' || key === 'Enter') && e.target === document.body) {
      e.preventDefault();
      if (!e.repeat) showPanel();
    }
  });
  window.addEventListener('keyup',e => release(e.code));

  function setText(id,value) {
    const node = $(id);
    if (node.textContent !== value) node.textContent = value;
  }
  function hud() {
    const seconds = Math.ceil(ride.remaining);
    setText('time',`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`);
    setText('points',format(ride.points));
    setText('speed',`${Math.round(ride.speed*3.6)} km/h`);
    hearts.forEach((heart,i) => heart.classList.toggle('lost',i >= ride.lives));
  }
  function showPanel() {
    held.clear(); updateInput();
    if (ride) ride.buffer = 0;
    const done = !!ride?.done;
    $('heading').textContent = done ? 'Run complete' : ride ? 'Paused' : 'How to play';
    $('guide').hidden = done;
    $('results').hidden = !done;
    confirm.textContent = done ? 'Ride again' : ride ? 'Resume' : 'Start run';
    document.querySelector('header').inert = $('intro').inert = true;
    $('controls').hidden = true;
    overlay.hidden = false;
    $('panel').scrollTop = 0;
    confirm.focus({preventScroll:true});
  }
  function closePanel() {
    overlay.hidden = true;
    document.querySelector('header').inert = $('intro').inert = false;
    $('controls').hidden = !ride;
    lastFrame = undefined;
    if (!ride) $('start').focus();
  }
  function finish() {
    const record = ride.points > best;
    if (record) {
      best = ride.points;
      $('best').textContent = format(best);
      try { localStorage.setItem(bestKey,String(best)); } catch { /* Keep session best. */ }
    }
    $('reason').textContent = ride.lives ? 'Time’s up' : 'Three crashes';
    $('total').textContent = format(ride.points);
    $('personal').textContent = (record ? 'New best: ' : 'Best score: ') + format(best);
    showPanel();
    Syncd.score(ride.points);
  }
  $('start').onclick = $('help').onclick = $('pause').onclick = showPanel;
  confirm.onclick = () => {
    unlock();
    if (!ride || ride.done) {
      const seed = roomSeed === undefined ? Math.random()*2**32 : roomSeed+run++;
      ride = new Ride(seed,cue);
      carry = 0;
      $('record').hidden = $('intro').hidden = $('help').hidden = true;
      $('hud').hidden = $('pause').hidden = false;
      hud();
    }
    closePanel();
  };
  window.addEventListener('blur',() => { if (playing()) showPanel(); });
  document.addEventListener('visibilitychange',() => { if (document.hidden && playing()) showPanel(); });

  // Small, fixed physics steps keep rail and lip collisions consistent across displays.
  const step = 1/120;
  function frame(now) {
    if (!ride) Art.menu(now/1000);
    else if (playing()) {
      carry += Math.min((now-(lastFrame ?? now))/1000,.25);
      while (carry >= step && !ride.done) {
        ride.step(step,input);
        carry -= step;
      }
      hud(); Art.play(ride);
      if (ride.done) finish();
    }
    lastFrame = now;
    requestAnimationFrame(frame);
  }
  window.addEventListener('resize',() => {
    Art.resize();
    if (ride) Art.play(ride);
    else Art.menu(performance.now()/1000);
  });
  requestAnimationFrame(frame);
})();
