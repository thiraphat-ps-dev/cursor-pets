/* ---------- pilot: turns pointer events into pet behaviour, on any host ----------
   The host gives a canvas and a size, then reports the pointer. All positions are CSS pixels.
   The canvas is a small box moved with a transform, so a large screen costs nothing. */
function createPilot(canvas,{size,scale=2,hidden=false,pet='cat',saver=false}){
  const g=canvas.getContext('2d'),opts={click:true,leap:true,drag:true,wheel:true,shake:true,eco:false};
  const at=(x,y)=>[x/scale,y/(S*scale)];
  const z=size();let base=scale,id=PETS[pet]?pet:'cat';scale=base*(PETS[id].size||1);
  let cat=PETS[id].make(...at(z.w*.55,z.h*.55));cat.id=id;
  const m={sx:z.w*.55+40,sy:z.h*.55+30,x:0,y:0,vx:0,speed:0,moved:false},last={x:m.sx,y:m.sy};
  let wear=null,guide=null,down=null,flips=[],dir=0,ext=0,shown=!hidden,on=false,raf=0,timer=0,still=0,rest=0,pace=0,lively=0,prev=0,bw=0,ratio=0,skip=0;
  canvas.style.cssText+=';position:fixed;left:0;top:0;right:auto;bottom:auto;margin:0;pointer-events:none;will-change:transform;display:'+(shown?'block':'none');

  const show=v=>{if(v!==shown){shown=v;canvas.style.display=v?'block':'none';if(v)wake()}};
  // draw again at the next chance, whatever pause was planned
  const wake=now=>{const rested=still>.5;still=0;if(on&&shown&&!raf&&(now||rested||!timer)){clearTimeout(timer);timer=0;prev=Math.max(prev,performance.now()-17);raf=requestAnimationFrame(frame)}};
  // walk in from the nearest side edge
  const enter=(x,y)=>{const {w,h}=size(),left=x<w/2,p=at(left?-60:w+60,clamp(y+30,0,h));
    cat.enter(p[0],p[1],left?0:Math.PI);down=null;flips=[];
    m.sx=last.x=x;m.sy=last.y=y;show(true)};
  const move=(x,y)=>{
    if(!shown){enter(x,y);return}
    const dx=x-m.sx;m.sx=x;m.sy=y;if(guide)flips=[];
    if(dx){const d=Math.sign(dx);if(d!==dir){const n=performance.now();if(ext>50)flips.push(n);flips=flips.filter(t=>n-t<900);dir=d;ext=0;
      if(opts.shake&&!guide&&flips.length>=6&&!down&&cat.canShake&&!cat.on(m)){flips=[];cat.act('dizzy',m)}}ext+=Math.abs(dx)}
    if(opts.drag&&down&&!down.hang&&Math.hypot(x-down.x,y-down.y)>10&&performance.now()-down.t>90&&cat.canGrab){down.hang=true;cat.grab()}
  };
  const press=(x,y)=>{if(!shown)return;m.sx=x;m.sy=y;down={x,y,t:performance.now()}};
  const release=cancelled=>{if(!down)return;const d=down;down=null;
    if(cat.mode==='hang'){if(!(opts.dropped&&opts.dropped(m.sx,m.sy)))cat.drop(at(0,size().h)[1]);return}
    if(!cancelled&&!d.hang&&opts.click&&Math.hypot(m.sx-d.x,m.sy-d.y)<10){const p=at(m.sx,m.sy);m.x=p[0];m.y=p[1];
      if(cat.near(m))cat.act('swat',m);else if(opts.leap&&!guide)cat.act('leap',m)}};
  const wheel=dy=>{if(shown&&opts.wheel&&!guide&&(Math.abs(dy)>14||cat.mode==='roll'))cat.spin(clamp(dy*.06,-7,7))};

  const tick=dt=>{
    const {w,h}=size(),p=at(m.sx,m.sy),dx=m.sx-last.x,dy=m.sy-last.y;last.x=m.sx;last.y=m.sy;
    m.x=p[0];m.y=p[1];m.moved=Math.hypot(dx,dy)>.5;m.vx=lerp(m.vx,dx/dt/scale,.35);m.speed=lerp(m.speed,Math.hypot(dx,dy)/dt,.3);
    if(guide)guide(dt,cat,m);
    const n=Math.ceil(dt/.0101);for(let i=0;i<n;i++)cat.update(dt/n,m);
    if(guide)return;
    if(opts.idle&&!down)opts.idle(m,rest);
    const tx=clamp(cat.x,cat.mode==='roll'?0:-60,w/scale+(cat.mode==='roll'?0:60)),ty=cat.mode==='hang'?cat.y:clamp(cat.y,0,h/scale/S);
    if(tx!==cat.x||ty!==cat.y)cat.shift(tx-cat.x,ty-cat.y);
  };
  const paint=()=>{const{w:BOX_W,h:BOX_H,up:BOX_UP}=cat.box;
    const r=Math.min(devicePixelRatio||1,3);
    if(ratio!==r||bw!==scale){ratio=r;bw=scale;canvas.width=Math.ceil(BOX_W*scale*r);canvas.height=Math.ceil(BOX_H*scale*r);canvas.style.width=canvas.width/r+'px';canvas.style.height=canvas.height/r+'px'}
    const ox=Math.round((cat.x-BOX_W/2)*scale*r)/r,oy=Math.round((cat.y*S-BOX_UP)*scale*r)/r;
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,canvas.width,canvas.height);
    g.setTransform(r*scale,0,0,r*scale,-ox*r,-oy*r);cat.draw(g);
    canvas.style.transform=`translate(${ox}px,${oy}px)`;
  };
  /* Saver mode (extension and desktop app). Most of the cost is putting any picture on the screen at all, so draw fewer
     when little happens. While the pet or the pointer moves it draws at every refresh (every second one on fast screens),
     and goes on for a moment after, because a pace that keeps changing looks like stutter. Then 30 a second, 20 once the
     hand has rested for twenty seconds, 12 for a pet that sleeps. One that never stands still, like the koi, slows down
     four seconds after the hand. With opts.eco it never goes over an even 30.
     Nothing runs while hidden. */
  const BUSY=/leap|roll|dizzy|hang|slash|glide|crouch|fall|drop|stretch|swat|dance|fan|hide/;
  const pause=now=>{
    if(guide&&(cat.mode==='sleep'&&cat.mt>1.5||cat.doze))return 72;
    if(!saver)return 0;
    if(cat.mode==='sleep'||cat.mode==='land'&&!cat.v)return 72;
    if(guide&&guide.busy||pace>(still<4?6:guide?30:200)||still<.3||BUSY.test(cat.mode))lively=now;
    return!opts.eco&&now-lively<400?0:still>20&&now-lively>400?46:28;
  };
  const frame=now=>{
    raf=0;if(!on||!shown)return;
    // on fast screens drawing at every second refresh is enough
    if(saver&&now-prev<9.5){raf=requestAnimationFrame(frame);return}
    const dt=clamp((now-prev)/1000,.001,.1);prev=now;
    // still starts again with every wake; rest only when the hand moves
    {const same=m.sx===last.x&&m.sy===last.y&&!down;still=same?still+dt:0;rest=same?rest+dt:0}
    if(saver||guide||!(cat.calm&&still&&(skip=(skip+1)%3))){const x=cat.x,y=cat.y;tick(dt);pace=lerp(pace,Math.hypot(cat.x-x,(cat.y-y)*S)*scale/dt,.3);paint()}else prev-=dt*1000;
    // whatever asked for a picture meanwhile gets this one
    cancelAnimationFrame(raf);clearTimeout(timer);raf=timer=0;if(!on||!shown)return;
    const gap=pause(now);if(gap)timer=setTimeout(()=>{timer=0;if(on&&shown)raf=requestAnimationFrame(frame)},gap);else raf=requestAnimationFrame(frame);
  };
  // a guide may leave something to tidy up; one marked soft gives way to whatever the hand does
  const lead=f=>{const o=guide;guide=f;if(o&&o!==f&&o.end)o.end();wake(1)},free=()=>{if(guide&&guide.soft)lead(null)};
  return{get cat(){return cat},get scale(){return scale},canvas,guide:lead,get guided(){return!!guide},get pet(){return id},m,opts,tick,paint,release,enter,
    move(x,y){if(x!==m.sx||y!==m.sy)wake();move(x,y)},press(x,y){free();wake(1);press(x,y)},wheel(d){free();wake(1);wheel(d)},
    act(n){if(shown){free();wake(1);cat.act(n,m)}},
    setScale(n){base=n;n*=PETS[id].size||1;const k=scale/n;scale=n;cat.shift(cat.x*(k-1),cat.y*(k-1));wake()},
    setPet(n){if(!PETS[n]||n===id)return;free();wake(1);const o=cat,to=base*(PETS[n].size||1),k=scale/to;id=n;scale=to;bw=0;down=null;cat=PETS[n].make(o.x*k,o.y*k);cat.id=n;wear=null;
      for(let i=0;i<9;i++){const a=i/9*TAU;cat.fx.push(fxAt('dust',cat.x,cat.y,9,.5,{vx:Math.cos(a)*34,vy:Math.sin(a)*34,vz:8,r:3}))}},
    // clothes: {hat,face,neck,body}, each the name of a thing in WEAR
    setWear(w){wear=cat.wear=w&&Object.values(w).some(Boolean)?w:null;wake(1)},get wear(){return wear},
    hide(){free();show(false);down=null;if(cat.mode==='hang')cat.drop(at(0,size().h)[1])},
    isShown:()=>shown,
    start(){if(!on){on=true;prev=performance.now();wake()}},
    stop(){free();on=false;cancelAnimationFrame(raf);clearTimeout(timer);raf=timer=0}};
}
/* a still picture of one pet, for menus and icons */
function portrait(canvas,id,{fit=1,seed=1,wear=null,back=false,head=false}={}){
  const g=canvas.getContext('2d'),n=canvas.width,q=PETS[id].make(0,0),m={x:0,y:0,vx:0,speed:0,moved:true};q.t=seed;q.earT=[0,0];q.wear=wear;
  if(q instanceof Blade){q.a=-.8;q.h=-999;q.roll=.2;const u=n/(74*fit);q.X=q.Y=0;const a=q.a;q.tas.forEach((p,i)=>{p.x=p.px=-Math.cos(a)*17;p.y=p.py=-Math.sin(a)*17+i*2.2});g.setTransform(u,0,0,u,n/2-u*11,n/2+u*13);q.draw(g);return}
  if(q instanceof Thing){q.th=q.K.cars?2.5:.85;for(let i=0;i<70;i++){const a=q.K.cars?2.5+i*.006:.85;m.x=q.x+Math.cos(a)*(q.K.cars||id==='paper'?90:20);m.y=q.y+Math.sin(a)*(q.K.cars||id==='paper'?90:20);q.blink=9;q.blinkT=0;q.update(1/60,m);if(!q.K.cars)q.th=.95}if(q.K.move==='float')q.z=4;q.hopT=0;if(q.K.move==='hop')q.z=0;q.rain=[];q.tape=q.tape.slice(0,6);q.idle=0}
  else if(q instanceof Flyer){m.x=0;m.y=0;q.x=q.y=0;if(q instanceof Butterfly){q.th=.5;q.open=.32;q.pitch=.25;q.mode='perch'}else if(id==='ghost'){q.look=[1.6,1];q.t=1}else{q.th=-.42;q.pitch=.12;q.bank=-.25;q.trail=[]}q.blinkT=0}
  else if(q instanceof Chain){const fly=q.K.fly;q.lookA=1.2;
    if(id==='koi'){for(let i=0;i<150;i++){m.x=q.x+Math.cos(.55)*90;m.y=q.y+Math.sin(.55)*90;q.update(1/90,m)}}
    else{q.c=[0,0];q.side=1;q.mode='coil';for(let i=0;i<260;i++){m.x=q.c[0]+9;m.y=q.c[1]+24;q.idle=0;q.blinkT=0;q.blink=9;q.tongue=.3;q.update(1/90,m)}}
  }else{
    // sitting and looking at you, or from behind for what is worn on the back
    const a=back?-2.500:1.05,b=back?-2.500:1.2;for(let i=0;i<130;i++){q.hold=true;q.th=a;q.mode=back?'follow':'sit';q.idle=0;q.blink=9;q.blinkT=0;m.x=q.x+Math.cos(b)*(back?20:33);m.y=q.y+Math.sin(b)*(back?20:33);q.update(1/90,m);q.earT=[0,0]}q.th=a}
  q.fx=[];
  // hats, glasses and scarves: only the head, close up
  if(head){q.draw(document.createElement('canvas').getContext('2d'));const h=q.headPos,u=n/(43*Math.max(.86,q.K.head||1)+(q.K.mane?6:0));g.setTransform(u,0,0,u,n/2-u*px(h),n*.56-u*py(h));q.draw(g);return}
  // measure on a scratch canvas, then fill the frame
  const t=document.createElement('canvas');t.width=t.height=260;const s=t.getContext('2d',{willReadFrequently:true});s.setTransform(1,0,0,1,130-q.x,150-q.y*S);q.draw(s);
  const d=s.getImageData(0,0,260,260).data;let x0=260,x1=0,y0=260,y1=0;for(let y=0;y<260;y++)for(let x=0;x<260;x++)if(d[(y*260+x)*4+3]>90){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  const u=n/(Math.max(x1-x0,y1-y0)*fit+6)*(PETS[id].size?clamp((PETS[id].size/1.1)**.55,.72,1):1);g.setTransform(u,0,0,u,n/2-u*((x0+x1)/2-130+q.x),n/2-u*((y0+y1)/2-150+q.y*S));q.draw(g);
}
/* pointers: each pet has something of its own to chase. 32 px, the exact spot is the centre. */
const target=c=>`<g fill='none' stroke-linecap='round'><g stroke='#fff' stroke-width='5'><circle cx='16' cy='16' r='8'/><path d='M16 3v6M16 23v6M3 16h6M23 16h6'/></g><g stroke='${c}' stroke-width='2.4'><circle cx='16' cy='16' r='8'/><path d='M16 3v6M16 23v6M3 16h6M23 16h6'/></g></g><circle cx='16' cy='16' r='2.6' fill='${c}' stroke='#fff'/>`;
const outlined=(shape,rest='')=>`<g stroke-linejoin='round' stroke-linecap='round'><g fill='#fff' stroke='#fff' stroke-width='5.5'>${shape}</g><g stroke='${LINE}' stroke-width='2'>${shape}</g>${rest}</g>`;
const BAIT={
  cat:outlined("<path fill='#6fb7dc' d='M4 16C8 8 17 7 23 15l6-5c-1 4-1 8 0 12l-6-5C17 25 8 24 4 16z'/>",`<path d='M13 11.500c1.600 3 1.600 6 0 9M17.500 13.500v5' fill='none' stroke='#33779c' stroke-width='1.500'/><circle cx='8.800' cy='14.800' r='1.300' fill='${LINE}'/>`),
  dog:outlined("<path fill='#fff3dc' d='M9.500 19.500 19.500 9.500C18 5.500 23 3.500 24.500 7.500 28.500 9 26.500 14 22.500 12.500L12.500 22.500C14 26.500 9 28.500 7.500 24.500 3.500 23 5.500 18 9.500 19.500z'/>"),
  wild:outlined("<path fill='#e8705a' d='M9 9c5-6 16-4 18 3 2 8-6 13-13 12-7 0-11-9-5-15z'/>","<path d='M12 12c3-3 9-2 10 2s-4 6-8 6-5-5-2-8z' fill='#f6b3a4'/><circle cx='15.500' cy='15' r='2.400' fill='#fff8ea' stroke='#2f1d18' stroke-width='1.200'/>"),
  farm:outlined("<path fill='#6fb244' d='M15 28C8 24 4 17 5 9c5 2 8 6 9 11 0-7 1-12 4-17 4 6 4 12 1 18 2-4 5-6 9-7 0 7-5 12-13 14z'/>","<path d='M15.500 26c0-5 .500-11 2-17' fill='none' stroke='#3f7a22' stroke-width='1.400'/>"),
  fruit:outlined("<path fill='#e2453a' d='M16 11c-3-2.500-10-2-10.500 5C5 23 10 28.500 13.500 28c1.500-.200 3.500-.200 5 0C22 28.500 27 23 26.500 16 26 9 19 8.500 16 11z'/><path fill='#6fb244' d='M17 8c1-3.500 4-5 7-4.500C23.500 7 20.500 8.500 17 8z'/>","<path d='M16 11c0-2 0-4-1.500-6' fill='none' stroke='#5a3418' stroke-width='1.600'/><path d='M10 15c-1 1.500-1 3-.700 5' fill='none' stroke='#fff' stroke-width='1.800' stroke-linecap='round'/>"),
  bug:outlined("<path fill='#e2453a' d='M16 7c7 0 10 5 10 10.500S21.500 28 16 28 6 23 6 17.500 9 7 16 7z'/><path fill='#2f1d18' d='M10.500 9.500C11 5.500 13 4 16 4s5 1.500 5.500 5.500C19 11 13 11 10.500 9.500z'/>","<path d='M16 11v16' stroke='#2f1d18' stroke-width='1.500'/><g fill='#2f1d18'><circle cx='11' cy='15.500' r='1.800'/><circle cx='21' cy='15.500' r='1.800'/><circle cx='11.500' cy='22' r='1.700'/><circle cx='20.500' cy='22' r='1.700'/></g>"),
  ride:outlined("<path fill='#e2453a' d='M8 9h9l3 3h5v16H8z'/><path fill='#e2453a' d='M20 5l6 3-2 4-6-3z'/>","<path d='M11 12h5' stroke='#fff' stroke-width='2'/><path d='M12 17l9 8M21 17l-9 8' stroke='#a82a22' stroke-width='1.800'/>"),
  odd:outlined("<path fill='#ffd23c' d='M16 3l3.800 8.500 9.200 1-6.900 6.200 2 9.100L16 23l-8.100 4.800 2-9.100L3 12.500l9.200-1z'/>","<circle cx='13' cy='15' r='1.300' fill='#2f1d18'/><circle cx='19' cy='15' r='1.300' fill='#2f1d18'/><path d='M13.500 18.500q2.500 2 5 0' fill='none' stroke='#2f1d18' stroke-width='1.200'/>"),
  small:outlined("<path fill='#f08a34' d='M19 11c4 3 3 6 0 8L6 27c-1 .5-2-.5-1.500-1.500L12 12c2-3 5-3 7-1z'/><path fill='#6fb244' d='M19 12c-1-4 1-7 3-9 1 2 1 4 .500 5.500C24 7 26.500 6.500 29 7c-2 3-5 6-10 5z'/>","<path d='M12.500 15.500l2.500 2M10 20l2 1.500' stroke='#b85f16' stroke-width='1.300' stroke-linecap='round'/>"),
  bird:outlined("<path fill='#f3c04a' d='M16 4c4 5 7 10 7 15a7 7 0 0 1-14 0c0-5 3-10 7-15z'/>","<path d='M16 11v12M13 15v6M19 15v6' stroke='#9a6a14' stroke-width='1.300' stroke-linecap='round'/>"),
  snake:outlined("<path fill='#fbeecb' d='M16 4c5 0 9 8 9 14a9 9 0 0 1-18 0C7 12 11 4 16 4z'/>","<g fill='#c99a5b'><circle cx='13' cy='12' r='1.300'/><circle cx='19.500' cy='15' r='1.600'/><circle cx='12.500' cy='19' r='1.500'/><circle cx='18' cy='22.500' r='1.200'/></g>"),
  dragon:outlined("<path fill='#f59a35' d='M16 28C8 28 5 22 6 17c1-4 4-5 4-10 3 1 5 3 5.500 6C17 10 17 6 15.500 3 22 5 27 12 26 19c-.800 5-4.500 9-10 9z'/>","<circle cx='16' cy='18.500' r='6' fill='#fdf3d0' stroke='#d8402f' stroke-width='1.600'/><circle cx='14' cy='16.500' r='1.600' fill='#fff'/>"),
  koi:outlined("<circle cx='16' cy='16' r='5' fill='#c98a4b'/><circle cx='7' cy='21' r='2.800' fill='#c98a4b'/><circle cx='24.500' cy='10' r='2.800' fill='#c98a4b'/>","<circle cx='14.500' cy='14.500' r='1.400' fill='#f0c896'/>"),
  butterfly:outlined("<g fill='#f48fb1'><circle cx='16' cy='8.500' r='5'/><circle cx='23.300' cy='13.700' r='5'/><circle cx='20.500' cy='22.300' r='5'/><circle cx='11.500' cy='22.300' r='5'/><circle cx='8.700' cy='13.700' r='5'/></g>",`<g fill='#f48fb1'><circle cx='16' cy='8.500' r='4'/><circle cx='23.300' cy='13.700' r='4'/><circle cx='20.500' cy='22.300' r='4'/><circle cx='11.500' cy='22.300' r='4'/><circle cx='8.700' cy='13.700' r='4'/><circle cx='16' cy='16' r='6'/></g><circle cx='16' cy='16' r='4' fill='#f8cf62' stroke='${LINE}' stroke-width='1.500'/>`),
  ghost:outlined("<path fill='#f7c948' d='M10 12 3.500 9l1.500 7-1.500 7 6.500-3zM22 12l6.500-3-1.500 7 1.500 7-6.500-3z'/><circle cx='16' cy='16' r='7' fill='#ef6f8a'/>","<path d='M12.500 11.500c3 2 3 7 0 9M18 9.800c3.500 3 3.500 9.500 0 12.400' fill='none' stroke='#fff' stroke-width='1.800'/>"),
  plane:outlined("<path fill='#fff' d='M9 24a5.500 5.500 0 0 1-.500-11A8 8 0 0 1 23.500 12 6 6 0 0 1 23 24z'/>","<circle cx='16' cy='16.500' r='1.700' fill='#3d8fc4'/>"),
  jian:target('#1f7f7a'),dao:target('#c8412f')
};
const baitSvg=id=>`<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32'>${BAIT[PETS[id].eats]||BAIT[id]||BAIT[PETS[id].like]||BAIT[PETS[id].kin]}</svg>`;
const pointerCss=id=>`url("data:image/svg+xml,${encodeURIComponent(baitSvg(id))}") 16 16, auto`;
root.CursorPets={lang:'en',createPlay,createLife,PETS,createPilot,portrait,pointerCss,createHome,Homes,WEAR,GROUPS,TAU,S,C};
})(globalThis);
