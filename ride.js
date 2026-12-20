'use strict';
const PI = Math.PI, TAU = 2*PI;
const clamp = (x,min,max) => Math.min(max,Math.max(min,x));
const nearTurn = (a,unit) => a-Math.round(a/unit)*unit;
const grabs = ['Indy','Melon','Nose','Tail'];

// Metres, seconds, positive y downhill. Each section has a linear change of grade.
class Course {
  constructor(seed) {
    this.random=Art.random(seed);
    this.parts=[]; this.rails=[]; this.index=0;
    this.x=-80; this.y=-16; this.grade=.2;
    this.add(102,.26);
    this.extend(0);
  }
  add(length,grade,kind='snow') {
    const p={x:this.x,end:this.x+length,y:this.y,m:this.grade,k:(grade-this.grade)/length,kind};
    this.parts.push(p);
    this.x=p.end; this.y+=length*(this.grade+grade)/2; this.grade=grade;
    return p;
  }
  extend(x) {
    while(this.x<x+220) {
      const rnd=this.random;
      // A gentle opener teaches automatic takeoffs before the first mandatory gap.
      const type=['jump','rail','jump','gap','box'][this.index] ||
        (this.sinceGap>=3 && rnd()<.46?'gap':rnd()<.57?'jump':rnd()<.5?'box':'rail');
      this.index++; this.sinceGap=type==='gap'?0:(this.sinceGap||0)+1;
      if(type==='jump') {
        this.add(5,.08); this.add(7+2*rnd(),-.34-rnd()*.13,'kicker');
        this.grade=.61; this.add(6,.28,'drop');
        this.add(29,.17); this.add(16,.04);
      } else if(type==='gap') {
        this.add(14,.11,'approach');
        const gap=this.add(11+rnd()*1.8,.11,'gap');
        this.y+=1.4; gap.far=this.y;
        this.grade=.23; this.add(25,.12);
      } else {
        this.add(8,.07); const length=15+8*rnd();
        const rail={x:this.x,end:this.x+length,y:this.y,m:.055+rnd()*.045,kind:type};
        this.rails.push(rail);
        this.grade=.40; this.add(5,.12); this.add(length-5,.07); this.add(19,.19);
      }
      this.add(10+rnd()*16,.23+rnd()*.14);
      this.add(11+rnd()*12,.05+rnd()*.08);
    }
    while(this.parts[0].end<x-100) this.parts.shift();
    while(this.rails.length && this.rails[0].end<x-100) this.rails.shift();
  }
  part(x) { return this.parts.find(p=>p.end>x) || this.parts.at(-1); }
  height(p,x) { const d=x-p.x; return p.y+d*(p.m+.5*(p.k||0)*d); }
  slope(p,x) { return p.m+(p.k||0)*(x-p.x); }
  rail(x) { return this.rails.find(r=>x>=r.x && x<r.end); }
}

class Ride {
  constructor(seed,sound) {
    this.course=new Course(seed); this.sound=sound;
    this.x=0; this.y=this.course.height(this.course.part(0),0); this.speed=13; this.vy=0;
    this.cameraY=this.y; this.pitch=.23; this.yaw=0; this.switch=false;
    this.elapsed=0; this.lives=3; this.points=0; this.combo=[]; this.spray=[];
    this.state='snow'; this.tuck=0; this.buffer=0; this.recovery=0; this.bounce=0;
    this.grab=-1; this.ignoreRail=null; this.done=false;
  }
  get remaining() { return Math.max(0,90-this.elapsed); }
  get multiplier() { return Math.min(8,this.combo.length); }
  get basePoints() { return this.combo.reduce((sum,trick)=>sum+Math.floor(trick.points),0); }
  get value() { return this.basePoints*this.multiplier; }
  trick(id,name,points) {
    let item=this.combo.find(t=>t.id===id);
    if(!item) { item={id}; this.combo.push(item); this.sound('trick'); }
    if(item.name!==name) this.flash=.2;
    item.name=name; item.points=points;
  }
  burst(n,power,spark=false) {
    for(let i=0;i<n;i++) {
      const r=Math.random;
      this.spray.push({x:this.x-.7,y:this.y-.08,vx:(r()-.88)*power,vy:-r()*power,
        size:.025+r()*.104,life:.21+r()*.36,spark});
    }
  }
  takeoff(boost) {
    this.state='air'; this.airtime=0; this.buffer=0;
    this.vy=-boost; this.flip=0; this.yaw=0; this.flips=0; this.turns=0;
    this.grab=-1; this.hold=0; this.grabTime=[0,0,0,0];
    this.chainBase=this.combo.length;
    this.sound('jump'); this.burst(13,4);
  }
  bank() {
    if(this.combo.length) {
      const value=this.value;
      this.points+=value;
      this.notice={name:this.combo.map(t=>t.name).join(' + '),value,multi:this.multiplier,t:1.55};
      this.combo=[]; this.sound('bank');
    } else this.sound('land');
  }
  crash(reason) {
    if(this.recovery>0 || this.done) return;
    this.notice={name:reason,t:1.45,crash:true}; this.combo=[]; this.grab=-1;
    this.state='crash'; this.recovery=1.28; this.speed=9; this.lives--;
    if(!this.lives) this.done=true;
    this.sound('crash'); this.burst(55,9);
    this.yaw=0; this.buffer=0;
  }
  touchDown(surface,y) {
    const angle=Math.atan(this.course.slope(surface,this.x));
    this.y=y;
    if(Math.abs(nearTurn(this.pitch-angle,TAU))>.69 || Math.abs(nearTurn(this.yaw,PI))>.76) {
      this.crash('Off balance'); return;
    }
    if(Math.round(this.yaw/PI)%2) this.switch=!this.switch;
    this.grab=-1; this.yaw=0; this.pitch=angle; this.bounce=.22;
    if(surface.kind==='rail'||surface.kind==='box') {
      this.state='grind'; this.rail=surface; this.grindStart=this.x; this.sound('rail');
    } else {
      this.state='snow'; this.bank(); this.burst(28,6);
    }
  }
  air(dt,input,p) {
    const course=this.course, x=this.x;
    this.airtime+=dt;
    if(input.spin) this.yaw+=input.spin*7.55*dt;
    else this.yaw-=clamp(nearTurn(this.yaw,PI),-9*dt,9*dt);
    if(input.flip) this.flip+=input.flip*6.45*dt;
    else {
      const error=nearTurn(this.flip,TAU);
      if(Math.abs(error)<1.37) this.flip-=clamp(error,-6*dt,6*dt);
    }
    const rail=course.rail(x);
    const target=Math.atan(course.slope(rail||p,x));
    this.pitch=this.flip+this.launchAngle+(target-this.launchAngle)*clamp(this.airtime*1.7,0,1);
    const turns=Math.floor((Math.abs(this.yaw)+.755)/PI);
    if(turns>this.turns) {
      this.turns=turns;
      this.trick('spin'+this.chainBase, (this.yaw>0?'FS ':'BS ')+turns*180,100*turns+25*(turns-1));
    }
    const flips=Math.floor((Math.abs(this.flip)+.685)/TAU);
    if(flips>this.flips) {
      this.flips=flips;
      this.trick('flip'+this.chainBase,(flips>1?flips+'× ':'')+(this.flip>0?'Frontflip':'Backflip'),350*flips);
    }
    if(this.grab!==input.grab) { this.grab=input.grab; this.hold=0; }
    if(this.grab>=0) {
      this.hold+=dt;
      if(this.hold>=.12) {
        const i=this.grab; this.grabTime[i]+=dt;
        this.trick('grab'+this.chainBase+':'+i,grabs[i],85+this.grabTime[i]*90);
      }
    }
    const prev=this.y;
    this.vy+=20*dt; this.y+=this.vy*dt;
    if(rail && rail!==this.ignoreRail) {
      const ry=course.height(rail,x);
      if(prev<=ry+.035 && this.y>=ry && this.vy>0) { this.touchDown(rail,ry); return; }
    }
    if(p.kind==='gap') {
      if(this.y>p.far+.15) this.crash('Missed gap');
      return;
    }
    const ground=course.height(p,x);
    if(this.y>=ground && this.vy>=this.speed*course.slope(p,x)) {
      if(this.y>ground+.48) this.crash('Missed gap');
      else this.touchDown(p,ground);
    }
  }
  step(dt,input) {
    if(this.done) return;
    this.elapsed+=dt;
    if(this.notice && (this.notice.t-=dt)<=0) this.notice=null;
    this.bounce=Math.max(0,this.bounce-dt); this.flash=Math.max(0,(this.flash||0)-dt);
    this.tuck=clamp(this.tuck+(input.tuck?dt:-dt)*6,0,1);
    const course=this.course, old=course.part(this.x);
    const was=this.state;
    if(was==='snow'||was==='grind') {
      const grade=course.slope(was==='grind'?this.rail:old,this.x);
      this.speed=clamp(this.speed+dt*(9*grade+1.3+this.tuck*2.1-.008*this.speed**2),12,25);
    }
    this.x+=this.speed*dt;
    course.extend(this.x);
    const p=course.part(this.x), ground=course.height(p,this.x);
    const angle=Math.atan(course.slope(p,this.x));
    const rail=course.rail(this.x);
    if(!rail) this.ignoreRail=null;
    if(was==='crash') {
      this.recovery-=dt; this.pitch+=dt*5;
      this.y=p.kind==='gap'?Math.min(p.far+3,this.y+dt*10):ground;
      if(this.recovery<=0 && p.kind!=='gap') {
        this.state='snow'; this.pitch=angle;
      }
    } else if(was==='air') this.air(dt,input,p);
    else if(was==='grind') {
      this.y=course.height(this.rail,this.x);
      this.trick('rail',this.rail.kind==='box'?'Box slide':'50-50 grind',75+(this.x-this.grindStart)*12);
      if(this.buffer>0||this.x>=this.rail.end) {
        this.launchAngle=this.pitch; this.ignoreRail=this.rail;
        this.takeoff(this.buffer>0?9.2:1.4);
      } else if(Math.random()<dt*38) this.burst(1,3,true);
    } else {
      const lip=old.kind==='kicker'&&p!==old;
      if(this.buffer>0||lip||p.kind==='gap') {
        const grade=course.slope(old,Math.min(this.x,old.end));
        this.launchAngle=this.pitch;
        const kick=old.kind==='kicker'||(old.kind==='drop' && this.x-old.x<1.5);
        const boost=kick?(this.buffer>0?14.6:9.7)+Math.max(0,this.speed-16)*.24:
          this.buffer>0?9.7-grade*this.speed:-grade*this.speed;
        this.takeoff(boost);
      } else if(rail && rail!==this.ignoreRail && this.x-rail.x<=this.speed*dt+.01) {
        this.touchDown(rail,rail.y);
      } else {
        this.y=ground; this.pitch=angle;
        if(Math.random()<dt*(20+this.speed)) this.burst(1,2.5+this.tuck*2);
      }
    }
    this.buffer=Math.max(0,this.buffer-dt);
    for(const a of this.spray) { a.x+=a.vx*dt; a.y+=a.vy*dt; a.vy+=13*dt; a.life-=dt; }
    this.spray=this.spray.filter(a=>a.life>0);
    const target=this.state==='air'?this.y+clamp((ground-this.y)*.48,0,4):this.y;
    this.cameraY+=(target-this.cameraY)*(1-Math.exp(-dt*5));
    if(this.remaining<=0) this.done=true;
  }
}
