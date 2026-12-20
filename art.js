'use strict';
// Painted in layers so the far ridges can move independently of the park.
const Art = (() => {
  const canvas = document.getElementById('snow');
  let c = canvas.getContext('2d', {alpha:false});
  let w, h, ratio, portrait, title;
  const navy = '#071938', white = '#fff';
  const sprites = [];
  const wrap = (v,n) => ((v%n)+n)%n;
  function random(seed) {
    let state = seed >>> 0;
    return () => (state = (Math.imul(1664525,state)+1013904223)>>>0)/4294967296;
  }
  function gradient(y1,y2,...colors) {
    const g = c.createLinearGradient(0,y1,0,y2);
    colors.forEach((v,i) => g.addColorStop(i/(colors.length-1),v));
    return g;
  }
  function line(color,width,...pts) {
    c.beginPath(); c.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2) c.lineTo(pts[i],pts[i+1]);
    c.lineWidth=width; c.strokeStyle=color; c.stroke();
  }
  function poly(color,...pts) {
    c.beginPath(); c.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2) c.lineTo(pts[i],pts[i+1]);
    c.closePath(); c.fillStyle=color; c.fill();
  }
  function dot(color,x,y,r) {
    c.fillStyle=color; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
  }
  function path(color,d,stroke,width=5) {
    const shape = new Path2D(d);
    if(color) { c.fillStyle=color; c.fill(shape); }
    if(stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(shape); }
  }
  function pineSprite(index) {
    const rand=random(index*928+419);
    const sprite=document.createElement('canvas'); sprite.width=210; sprite.height=460;
    const save=c; c=sprite.getContext('2d'); c.translate(105,0);
    const deep=index<3?'#0b3054':'#18537b', mid=index<3?'#195078':'#29729b';
    poly(deep,-6,440,-2,38,3,34,7,440);
    for(let j=10;j>=0;j--) {
      const y=8+31*j, size=13+j*6.6;
      for(const sign of [-1,1]) {
        const a=size*(.83+rand()*.38), b=49+j*4+rand()*15;
        c.save(); c.translate(0,y+rand()*9); c.scale(sign,1);
        poly(deep,-4,0,a*.58,b*.62,a*.46,b*.59,a,b,a*.61,b*.91,a*.65,b*1.07,a*.24,b*.91,-5,b*1.08);
        poly(mid,0,3,a*.39,b*.43,a*.44,b*.6,a*.83,b*.89,a*.35,b*.73,0,b*.96);
        if(rand()>.18 || j<2) {
          poly('#80c5ea',-1,-4,a*.48,b*.36,a*.43,b*.39,a,b*.86,a*.67,b*.8,a*.74,b*.92,a*.23,b*.7,0,b*.8);
          poly(sign<0?'#e4f9ff':'#faffff',0,-4,a*.45,b*.36,a*.28,b*.35,a*.92,b*.79,a*.36,b*.57,a*.41,b*.67,0,b*.55);
        }
        c.restore();
      }
    }
    c=save; return sprite;
  }
  function pine(x,y,size,i) {
    const index=wrap(i,6);
    if(!sprites[index]) sprites[index]=pineSprite(index);
    c.drawImage(sprites[index],x-size*.24,y-size,size*.48,size*1.046);
  }
  // Jagged ridge with crags cut into the shadow face, in local mountain coordinates.
  function peak(x,y,size,seed,light,shade,dark,flip) {
    const rand=random(seed);
    c.save(); c.translate(x,y); c.scale(size*(flip?-1:1),size);
    const left=[0,0], right=[0,0], spine=[0,0];
    let k=0;
    for(let i=1;i<=42;i++) {
      const t=i/42;
      k=k*.72+(rand()-.45)*.09;
      left.push(-t*1.32+k,t+rand()*.035);
      right.push(t*1.35+k,t+rand()*.05);
      spine.push(t*.26+k-rand()*.08,t);
    }
    const reverse=p=>{const r=[]; for(let j=p.length-2;j>=0;j-=2)r.push(p[j],p[j+1]);return r;};
    poly(light,...left,...reverse(right));
    poly(shade,...right,...reverse(spine));
    for(let i=2;i<36;i+=1+Math.floor(rand()*3)) {
      const u=i*2, lx=left[u], ly=left[u+1], rx=right[u], ry=right[u+1];
      const sx=spine[u], sy=spine[u+1], a=rand()*.24+.08;
      poly(shade,lx,ly,lx+.025,ly-.007,lx-.04,ly+.1,lx+.065,ly+.055,lx-a,ly+a*1.25,lx-a*.41,ly+a*.51,lx-a*.9,ly+a*.85);
      poly(shade,sx,sy,sx-a*.69,sy+a*.56,sx-a*.31,sy+a*.38,sx-a*1.1,sy+a*1.54,sx+.035,sy+.05);
      poly(dark,sx,sy,sx+a*.43,sy+a*.65,sx+a*.39,sy+a*.33,sx+a*.94,sy+a*1.36,sx+.027,sy+.074,sx-.07,sy+.09);
      poly(light,rx,ry,rx-.045,ry+.013,rx+.011,ry+.109,rx-.136,ry-.01,rx+a,ry+a*.94);
      if(i>5) poly(dark,rx-.12,ry,rx-.13,ry+.031,rx+.025,ry+.22,rx-.12,ry+.099,rx-.16,ry+.046);
    }
    c.restore();
  }
  function lift(offset,menu) {
    c.save();
    const s=Math.min(h/780,w/960), base=w*.87;
    c.translate(base,menu?h*.142:h*.11); c.scale(s,s);
    c.lineJoin='round'; c.lineCap='round';
    const col='#163c60', slope=-.30;
    const start=(menu?w*.43-base:-base)/s, end=(w-base)/s;
    line('#30577a',2.5,start,start*slope,end,end*slope);
    line('#30577a',1.4,start,start*slope-9,end,end*slope-9);
    for(let i=Math.floor(start/236)-1;i<end/236+1;i++) {
      const x=i*236+wrap(32-offset,236), y=x*slope;
      if(x<start+10||x>end+36) continue;
      c.save(); c.translate(x,y);
      line(col,4,-9,3,8,-2); line(col,3,0,0,0,18,-23,34,-23,62,-18,65,23,65,20,62,20,35,0,18);
      poly(col,-24,43,19,43,23,60,-19,60);
      line('#b3e7fc',3,-23,42,19,42); line(col,4,-20,61,26,61);
      line(col,2,-11,64,-8,76,22,76,23,74);
      c.restore();
    }
    c.restore();
  }
  function backdrop(distance,menu=false) {
    const scale=Math.min(w/1200,h/720), rand=random(8251);
    c.fillStyle=gradient(0,h*.65,'#125bbb','#2794e5','#67cbfb','#c2f1ff','#fffde8'); c.fillRect(0,0,w,h);
    const sunX=w*(portrait?.85:.797),sunY=h*(portrait?.335:.205),r=scale*59;
    const glow=c.createRadialGradient(sunX,sunY,r*.5,sunX,sunY,6*r);
    glow.addColorStop(0,'#fffee1d9');glow.addColorStop(.35,'#fffbc452');glow.addColorStop(1,'#fffdd700');
    c.fillStyle=glow; c.fillRect(0,0,w,h);
    dot('#fffdd526',sunX,sunY,r*1.6); dot('#fffed639',sunX,sunY,r*1.18); dot('#fffde2',sunX,sunY,r);
    for(let i=0;i<24;i++) {
      const x=wrap(rand()*w*1.6-distance*.012,w*1.6)-.4*w,y=(.13+rand()*.39)*h,a=(120+rand()*410)*scale;
      const b=(2+rand()*14)*scale;
      poly(y<h*.3?'#ffffff47':'#ffffff91',x,y,x+a*.36,y-b,x+a*.31,y-b*1.5,x+a*.76,y-b*1.85,x+a*.67,y-b*1.48,x+a*1.2,y-b*1.6,x+a*.65,y-b*.61);
    }
    if(menu) lift(0,true);
    const ridgeH=Math.min(h,w*1.14);
    for(let i=0;i<10;i++) {
      const x=wrap(i*.18*w-distance*.026,1.8*w)-w*.37, size=(.24+rand()*.22)*ridgeH;
      peak(x,h*.69-size,size,i+104,'#e5f9ff','#9ad2f1','#7abce9',i%2);
    }
    const span=Math.min(w*.59,h*.96);
    const shift=Math.floor(distance*.068/span);
    for(let i=shift-Math.ceil(w/span)-1;i<=shift+Math.ceil(w/span)+2;i++) {
      const pos=w*.915+i*span-distance*.068;
      if(pos<-span||pos>w+span) continue;
      const size=(i%2===0?.53:.408)*ridgeH;
      peak(pos,.77*h-size,size,1547+i*113,'#fbfdff','#6db4e5','#4088cb',i%2===0);
    }
    c.fillStyle=gradient(.39*h,.72*h,'#dafaff00','#b0e5ffa8','#d7f7ff');c.fillRect(0,.39*h,w,.61*h);
    if(!menu) lift(distance*.12,false);
    for(let j=0;j<3;j++) {
      const step=scale*(j*5+6), col=['#7cb7dc','#4f94c6','#306ea4'][j], stride=distance*(.13+j*.07);
      c.fillStyle=col; c.beginPath(); c.moveTo(-10,h);
      for(let i=Math.floor(stride/step)-1;i*step-stride<w+step;i++) {
        const x=i*step-stride, y=h*(.597+j*.06)+ridgeH*(Math.sin(i*.048+j*4)*.041+Math.sin(i*.097)*.014);
        const a=(.9+.49*Math.sin(i*96.57))*step*2.7;
        c.lineTo(x-step*.6,y); c.lineTo(x,y-a); c.lineTo(x+step*.6,y);
      }
      c.lineTo(w+step,h);c.fill();
    }
  }
  function flag(x,y,size,dir=1) {
    c.save();c.translate(x,y);c.scale(size*dir,size);c.rotate(-.09);
    line(navy,3,0,3,0,-90); poly('#ff501d',1,-90,42,-86,35,-74,41,-61,1,-65);
    poly(white,10,-86,25,-76,10,-68,14,-76); c.restore();
  }
  function poster() {
    backdrop(0,true);
    const s=Math.min(w/1260,h/760), base=h*.748;
    c.fillStyle='#c4e7fa';c.fillRect(0,base,w,h-base);
    for(let i=0;i<33;i++) {
      const x=(i+.1+Math.sin(i*71)*.48)*w/32, edge=Math.pow(Math.abs(x/w-.5)*2,4);
      const a=(73+Math.sin(i*59)*47+edge*174)*s;
      pine(x,base+(.04+Math.sin(i*8)*.015)*h,a,i%3+3);
    }
    for(const [x,size] of [[.07,295],[.118,202],[.17,103],[.94,240],[.884,171],[1.008,398],[-.025,392]])
      pine(x*w,base+(.5-x)*-46*s,s*size,Math.round(x*23));
    c.save(); c.scale(w/1300,h/760);
    path('#d1ecff','M0 446Q233 505 494 577Q951 664 1300 507V760H0Z');
    path('#fff','M0 441Q198 479 407 550Q600 623 847 619Q560 670 0 532Z');
    path('#98c9ed','M0 485L483 624L96 549L351 614L0 544Z');
    path('#fff','M0 531Q410 701 854 597Q1200 539 1300 551L1300 760H0Z');
    path('#cfeaff','M0 555L287 626L126 602L303 651L0 599Z M1300 555L975 594L1164 582L755 660L1300 613Z');
    path('#a8d7f7','M1300 601L910 663L1300 620Z M0 610L395 677L0 623Z');
    path('#e9f7ff','M0 622L811 722L1300 615V760H0Z');
    path(white,'M0 628Q390 731 1300 638V760H0Z');
    c.restore();
    if(!portrait) { flag(w*.055,h*.61,s*1.22);flag(w*.097,h*.633,s*.85); }
    flag(w*.926,h*.738,s*.89,-1);
    if(!portrait) {
      c.save(); c.translate(w*.703,h*.433); c.scale(s,s);
    } else {
      c.save(); c.translate(w*.51,h*.536); const k=Math.min(w*.94,h*.44)/546; c.scale(k,k);
    }
    c.translate(-300,-258);
    const rand=random(98271);
    for(let i=0;i<145;i++) {
      const t=rand(), x=290-518*t, y=424+120*t+(rand()-.5)*232*t;
      if(i%6===0) poly('#f6ffffba',x,y,x+190*t,y-t*64,x-30,y+16);
      else dot(i%2?white:'#d1f2ff',x,y,rand()*6*t+1);
    }
    hero(); c.restore();
  }
  function hero() {
    const ink=navy, shade='#ac231f', fire='#ff4a17', hot='#ff8629', blue='#23446d',black='#07152e',lime='#caff26';
    const p=(d,fill,width=6)=>path(fill,d,ink,width), f=(d,fill)=>path(fill,d);
    c.lineCap='round'; c.lineJoin='round';
    // Windblown collar and trailing arm
    p('M253 144Q182 172 134 140Q100 118 48 139L66 145L40 166Q97 151 120 171Q164 212 249 177Z',fire,4);
    f('M62 156Q110 137 145 165T242 156Q176 204 126 169Q99 148 62 156',shade);
    p('M295 180Q333 176 374 198L398 189L409 196L441 178L457 178L481 161L507 189L475 222L456 225L447 239L414 242Q369 258 309 239Z',fire);
    f('M313 190L390 225L383 214L406 224L404 211L457 199L447 211L485 188L503 191L472 219L453 222L445 235L397 244L344 242Z',shade);
    f('M352 194L374 201L393 196L391 201L360 207ZM416 197L445 181L463 183L446 191',hot);
    p('M467 168L488 146L509 149L524 138Q541 131 553 143L562 159L554 161Q553 174 535 181L511 182L496 196Z',black);
    f('M478 167L490 150L512 155L536 140L550 147L525 153L516 164L493 159L483 175Z',blue);
    path(null,'M483 162L504 186',lime,5);
    // Bent legs and boots
    p('M206 256Q234 251 279 269L323 218Q350 195 372 215L388 233L381 242L403 269L398 279L406 292L372 324L340 306L330 285L311 318L270 335L209 326L224 353L218 373L181 392L141 359L143 351L117 319L119 291L135 277Z',black,8);
    f('M245 298L284 282L336 221L353 214L343 239L356 231L329 270L299 310L248 322L273 298Z',blue);
    f('M357 222L371 220L384 233L374 243L398 270L389 271L372 256L362 258L358 248L342 259Z',blue);
    f('M133 284L194 264L225 275L170 291L184 297L144 301L178 331L175 345L196 365L169 354L149 339L127 313L123 299Z',blue);
    f('M133 284L184 269L197 271L127 296ZM301 251L334 217L349 214L320 234Z','#6290af');
    p('M337 282L390 263L407 280L433 277Q461 278 455 304L398 335L359 337Z',black);
    f('M350 287L389 272L397 282L361 298ZM370 302L402 289L418 308L380 322',blue);
    path(null,'M371 290L392 283M386 300L406 292M386 313L449 290',white,5);
    p('M163 374L209 350L243 379L248 401L177 435L137 429Q127 414 152 395Z',black);
    f('M166 381L199 363L211 377L186 401L147 415Z',blue);
    path(null,'M162 386L181 395M155 399L170 406M143 420L212 393',white,6);
    // Parka
    p('M232 131L285 148L324 181Q329 209 303 241L280 270L286 282L272 306Q230 299 195 282L175 265L185 246L179 237L195 204L178 191L166 163Q168 141 202 132Z',fire,7);
    f('M182 176L175 151L209 134L249 143L261 159L207 171L242 183L192 202L179 186Z',hot);
    f('M175 165L198 175L244 167L263 180L208 190L260 209L192 201L184 185ZM181 239L204 218L194 242L224 235L207 256L274 278L281 285L268 301L217 286L180 263L191 249Z',shade);
    f('M252 163L316 178L321 200L298 222L296 196L265 192L276 187Z',ink);
    f('M260 204L278 209L267 230L248 222Z','#fff7d7');
    path(null,'M184 258L217 272M205 216L195 233M287 206L275 239',ink,4);
    // Helmet, balaclava, mirrored goggles
    p('M233 141L226 108Q221 58 266 32Q324 4 365 50L382 83L367 102L363 142L342 172L302 185L265 168Z',black,8);
    f('M231 101Q228 57 274 32Q329 13 358 51L369 73L315 74L259 111Z',blue);
    f('M232 95Q239 52 273 36Q303 18 340 40Q303 27 280 50L294 46L261 72L262 61Z','#5278a1');
    f('M235 78L252 51L281 34L308 29L277 40L260 54Z',white);
    f('M300 153L318 145L348 150L359 139L344 163L312 175Z',blue);
    p('M226 98L286 84L300 118L238 140L228 130Z','#153254',5);
    f('M236 120L246 102L253 109L260 98L279 115L261 109L254 118L247 111Z',white);
    p('M274 95Q331 60 382 72L388 88L382 124L365 143L344 135L321 153Q283 150 274 95Z','#ff6a24',8);
    p('M292 99Q319 79 378 77Q388 92 365 131L345 124L324 143Q300 142 292 99Z',gradient(83,141,'#ffe965','#ff8f12','#ff2459','#a60c44'),4);
    f('M298 101L320 90L305 121ZM327 87L351 82L316 133L309 126ZM356 82L363 82L336 118Z','#fff4ab');
    path(null,'M273 102Q283 147 311 154',white,3);
    // Board base with die-cut graphics
    c.save(); c.translate(300,383); c.rotate(-.393);
    p('M-282 -21Q-260 -42 -216 -32Q-180 -23 -132 -24H150Q191 -24 225 -36Q275 -51 290 -29L289 -12Q272 28 220 33L-215 35Q-277 29 -282 -21Z','#192e55',8);
    p('M-282 -16Q-265 -32 -224 -20Q-190 -12 -143 -12H161Q206 -13 235 -25Q276 -38 290 -23Q284 21 233 35Q167 45 -211 40Q-268 38 -282 -16Z',lime,6);
    f('M-275 -15L-254 -18L-219 37Q-262 36 -275 -15ZM-245 -18L-234 -15L-198 37H-209ZM-180 -11L-149 -10L-116 40H-146ZM-139 -10H-128L-95 40H-107ZM174 -10L205 -15L171 38H140ZM215 -18L225 -21L191 38H181Z',ink);
    f('M212 22L243 -18L254 2L262 -5L278 10L263 7L253 14L243 0L230 17Z',ink);
    f('M-90 29L-77 -2H-42L-41 10L-51 16L-48 29H-62L-65 18H-71L-76 29ZM-23 -2L-31 19H-19L-10 -2H4L-6 24L-14 29H-42L-46 23L-36 -2ZM11 -2H49L45 7H21L19 11H40L41 17L34 29H-1L2 21H25L26 18H6L4 11ZM54 -2H68L63 10H75L80 -2H94L81 29H67L72 18H60L55 29H41Z',ink);
    poly(lime,-68,6,-56,6,-58,11,-70,11);c.restore();
    // Leading sleeve, wrist strap and mitt over the edge
    p('M226 198Q254 172 290 192Q310 211 302 248L304 267L297 273L309 288L303 321L309 333L297 356L255 365L239 339L244 327L235 303L238 283L226 268L234 256Q211 225 226 198Z',fire,7);
    f('M231 201L259 187L284 195L251 202L239 226L238 245L227 230ZM237 268L258 265L244 272L252 308L269 328L249 324L240 302Z',hot);
    f('M299 211L280 227L283 250L246 259L277 263L299 254ZM297 269L274 276L293 285L273 303L302 292ZM301 304L277 326L258 325L270 337L246 336L258 356L295 351L304 334L292 329Z',shade);
    p('M250 355L292 341L306 363L303 385L294 397L271 405L254 393L247 371Z',black,6);
    f('M255 361L289 349L295 363L272 365L254 380ZM263 388L282 383L299 369L297 385L278 395Z',blue);
    path(null,'M253 361L290 348',lime,5);
  }

  function resize() {
    w=Math.max(1,canvas.clientWidth); h=Math.max(1,canvas.clientHeight); portrait=h>=w;
    ratio=Math.min(window.devicePixelRatio||1,2.5);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    c.setTransform(ratio,0,0,ratio,0,0); title=null;
  }
  function flakes(time,speed) {
    const n=Math.min(160,Math.ceil(w*h/7500));
    for(let i=1;i<=n;i++) {
      const v=1+(i%5)*.31;
      const x=wrap(i*i*1731.54-time*v*9-speed*v,w),y=wrap(i*479.413+time*v*19,h);
      dot(i%3?'#ffffff9c':white,x,y,v*.91);
    }
  }
  function menu(time) {
    if(!title) {
      title=document.createElement('canvas'); title.width=canvas.width;title.height=canvas.height;
      const save=c; c=title.getContext('2d'); c.scale(ratio,ratio); poster(); c=save;
    }
    c.drawImage(title,0,0,w,h); flakes(time,0);
  }
  resize();
  function track(course,left,right,bottom) {
    c.lineJoin='round'; c.lineCap='round';
    const start=Math.floor(left/3)-2;
    for(let i=start;i<right/3+2;i++) {
      const x=i*3+Math.sin(i*357)*1.27, p=course.part(x);
      if(p.kind==='gap'||p.kind==='kicker'||Math.cos(i*713)>.45) continue;
      const size=4.6+3.6*Math.sin(227*i);
      pine(x,course.height(p,x)+.35,size,i);
    }
    // Trace contiguous snow as one path: no seams between grades.
    for(let i=0;i<course.parts.length;i++) {
      const first=course.parts[i];
      if(first.kind==='gap'||first.end<left||first.x>right) continue;
      const face=new Path2D(); face.moveTo(first.x,first.y);
      let p=first,endY;
      while(true) {
        endY=course.height(p,p.end);
        face.quadraticCurveTo((p.x+p.end)/2,p.y+(p.end-p.x)*p.m/2,p.end,endY);
        const next=course.parts[i+1];
        if(!next||next.kind==='gap'||p.end>=right) break;
        p=next; i++;
      }
      face.lineTo(p.end,bottom);face.lineTo(first.x,bottom);face.closePath();
      c.save(); c.clip(face);
      c.fillStyle=gradient(first.y,bottom,'#eaf9ff','#b4def9','#81bae9'); c.fill(face);
      for(let j=Math.floor(left/2);j<=right/2;j++) {
        const x=j*2, section=course.part(x), y=course.height(section,x), a=course.slope(section,x);
        const z=y+1.6+Math.abs(Math.sin(j*63.2))*6;
        poly(j%2?'#eefaff94':'#79afe134',x-2,z-2*a,x+6,z+6*a,x+1,z+.19+a);
        dot('#ffffff94',x+.3,z-.49,.09);dot('#ffffff98',x,z-.32,.05);
      }
      c.strokeStyle='#aad9f7';c.lineWidth=2.5;c.stroke(face);
      c.strokeStyle=white;c.lineWidth=1.85;c.stroke(face);
      c.restore();
      c.strokeStyle='#f6fdff';c.lineWidth=.1;c.stroke(face);
    }
    for(const p of course.parts) {
      if(p.end<left||p.x>right) continue;
      if(p.kind==='kicker'||p.kind==='approach') {
        const color=p.kind==='approach'?'#ff5322':'#1478c9';
        const y=course.height(p,p.end);
        flag(p.end-.16,y+.08,.031);
        for(let j=0;j<3;j++) {
          const x=p.end-.65-j*.84;
          c.save();c.translate(x,course.height(p,x)+.56);c.rotate(Math.atan(course.slope(p,x)));
          poly(color,-.48,-.32,-.17,-.32,.15,0,-.17,.32,-.48,.32,-.19,0);c.restore();
        }
      } else if(p.kind==='gap') {
        flag(p.end+.15,p.far,.029);
        for(const [x,y] of [[p.x,p.y],[p.end,p.far]]) {
          for(let k=1;k<16;k++) poly(k%2?navy:'#ff5024',x-.14,y+k,x+.14,y+k-.25,x+.14,y+k+.76,x-.14,y+k+1.01);
        }
      }
    }
    for(const r of course.rails) {
      if(r.end<left||r.x>right) continue;
      const a=r.x,b=r.end,ya=r.y,yb=course.height(r,b),box=r.kind==='box';
      for(let x=a+1;x<b;x+=3.5) {
        const y=course.height(r,x),base=course.height(course.part(x),x);
        line(navy,.22,x,y,x,base);line('#ff581b',.11,x,y,x,base);
        line(navy,.11,x-.31,base,x+.31,base);
      }
      if(box) {
        poly(navy,a,ya,b,yb,b,yb+.76,a,ya+.76);
        for(let i=0;i<b-a-1;i++) {
          const y=course.height(r,a+i);
          poly(i%4?'#27619a':'#ccff25',a+i,y+.6,a+i+.37,y+.2,a+i+1.22,y+.27,a+i+.87,y+.66);
        }
      }
      line(navy,.32,a,ya+.13,b,yb+.13);line('#ff6727',.14,a,ya+.07,b,yb+.07);
      line('#ffecb0',.05,a,ya,b,yb);
    }
  }
  function rider(s) {
    const air=s.state==='air', crash=s.state==='crash';
    const fold=air?(s.grab<0?.42:1):s.state==='grind'?.45:Math.max(s.tuck,s.bounce*3.4);
    const lean=fold*13, bend=fold*19;
    c.save(); c.translate(s.x,s.y); c.scale(.026,.026);
    c.translate(0,-33); c.rotate(s.pitch); c.translate(0,33);
    const turn=Math.cos(s.yaw)*(s.switch?-1:1), swing=Math.sin(s.yaw);
    c.save();c.scale((turn<0?-1:1)*(.43+.57*Math.abs(turn)),1);
    c.lineJoin='round';c.lineCap='round';
    const neckX=4+lean,neckY=-61+bend;
    // Articulated limbs. The nose and tail follow the board through yaw.
    const left=s.grab===1?[-3,0]:s.grab===3?[-36,-4]:[-35+lean,-43+bend+10*swing];
    const right=s.grab===0?[4,0]:s.grab===2?[36,-4]:[34+lean,-42+bend-10*swing];
    function arm([x,y],dir) {
      const pts=[neckX,neckY+5,(x+neckX)*.5+dir*6,(y+neckY)*.5+5,x,y];
      line(navy,14,...pts); line('#fa4a13',9,...pts); dot(navy,x,y,7);dot('#346599',x-1,y-2,3);
    }
    arm(right,1);
    for(const d of [-1,1]) {
      const pts=[-5,-36+bend*.7,15*d+6+lean*.46,-21+bend*.5,17*d,-6];
      line(navy,17,...pts);line('#24476d',8,...pts);line(navy,10,17*d-3,-5,17*d+8,-5);
      line(white,2.6,17*d-3,-6,17*d+6,-6);
    }
    line(navy,34,-5,-36+bend*.7,neckX,neckY);line('#ff4816',28,-5,-36+bend*.7,neckX,neckY);
    line('#c62a1c',5,-14,-35+bend*.7,4,-31+bend*.7);
    line('#ff9535',6,neckX-9,neckY-2,neckX+6,neckY-7);
    c.save();c.translate(neckX+4,neckY-21);c.rotate(.14+fold*.24);
    poly('#fa3c1c',-4,14,-40,9+Math.sin(s.elapsed*19)*5,-36,17,-55,15,-29,24,-8,21);
    dot(navy,0,1,19);dot('#264b73',-2,-3,14);
    path('#6294bc','M-15 -5Q-9 -20 6 -13Q-6 -12 -15 -5');
    line(navy,7,-16,2,2,2);line(white,2,-14,2,-8,2);
    path('#ff6821','M-2 -3L20 -6Q26 -4 18 8L4 11Z',navy,3.5);
    poly('#fff36e',2,-2,18,-4,11,3,5,6);c.restore();
    arm(left,-1);c.restore();
    c.save(); c.scale(.34+.66*Math.abs(turn),1); c.rotate(swing*.23);
    path('#c7fc25','M-49 -8Q-45 -2 -35 -3H36Q44 -3 49 -9L48 -1Q45 4 35 4H-37Q-48 3 -49 -8Z',navy,3);
    line(navy,3,25,-2,29,3);line(navy,3,32,-2,36,3); c.restore();
    if(crash) dot('#ffffffcf',-4,-4,8);
    c.restore();
  }
  function label(text,x,y,size,color=white) {
    c.font=`italic 1000 ${size}px "Arial Black",Arial,sans-serif`;
    c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
    c.strokeStyle=navy; c.lineWidth=size*.24;
    c.strokeText(text,x,y+1,w*.91); c.fillStyle=color; c.fillText(text,x,y,w*.91);
  }
  function play(s) {
    const course=s.course;
    const unit=Math.min(w/23,h/(w>h*1.9?21:25),Math.max(w/44,h/34));
    const ox=w*(portrait?.224:.265)-s.x*unit, oy=h*(portrait?.565:.606)-s.cameraY*unit;
    const left=-ox/unit, right=(w-ox)/unit, bottom=(h-oy)/unit+3;
    backdrop(s.x*26);
    c.save();c.translate(ox,oy);c.scale(unit,unit);
    track(course,left,right,bottom);
    const floor=course.rail(s.x)||course.part(s.x);
    if(floor.kind!=='gap') {
      c.save();c.translate(s.x,course.height(floor,s.x)+.04);c.rotate(Math.atan(course.slope(floor,s.x)));
      c.beginPath();c.ellipse(0,0,1.42,.16,0,0,TAU);c.fillStyle='#1f559c55';c.fill();c.restore();
    }
    rider(s);
    for(const a of s.spray) {
      c.globalAlpha=Math.min(1,a.life*4);
      dot(a.spark?'#ffea44':white,a.x,a.y,a.size);
    }
    c.restore();flakes(s.elapsed,s.x*6);
    const size=clamp(Math.min(w/23,h/24),17,34), x=w*.5, y=Math.max(95,h*.175);
    const gap=course.parts.find(p=>p.kind==='gap'&&p.x>=s.x);
    if(s.combo.length) {
      label(s.combo.map(t=>t.name).join(' + '),x,y,size*.88);
      label(`${s.basePoints.toLocaleString()}  ×${s.multiplier}`,x,y+size*1.28,size*(1.18+s.flash),'#d2ff32');
    } else if(s.notice) {
      const n=s.notice, dy=Math.max(0,1.45-n.t)*10;
      c.globalAlpha=clamp(n.t*3,0,1);
      label(n.crash?'WIPEOUT!':'+'+n.value.toLocaleString(),x,y-dy,size*1.24,n.crash?'#ff7542':'#ceff32');
      label(n.name,x,y+size*1.23-dy,size*.74); c.globalAlpha=1;
    }
    if(gap && gap.x-s.x<s.speed*1.85 && s.state==='snow') {
      const go=gap.x-s.x<Math.max(3,s.speed*.96-12);
      label(go?'JUMP!':'GAP AHEAD',w*.67,h*.43,size*.84,go?'#ceff32':'#ff9d57');
    }
  }
  return {resize,menu,play,random};
})();
