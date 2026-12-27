/* ---------- homes: a place on the page where a pet lives instead of following the pointer ----------
   Furniture is a still picture, drawn once. The pet keeps its own poses; the home only tells it where
   to look, where to jump and when to sleep. Units are those of the pet, so a big dog gets a big bed.
   Spots are [x, y, z] from the middle of the floor: x right, y towards the viewer, z up. */
const Homes=(()=>{
  const LN='#3a2b26',P=(x,y,z)=>[x,y*S-z*C],poly=(p,l)=>l.forEach((q,i)=>p[i?'lineTo':'moveTo'](q[0],q[1]));
  const ink=(g,path,w=1.1)=>{g.strokeStyle=LN;g.lineWidth=w;g.stroke(path)};
  // a round board: side first, then the top
  const board=(g,x,y,z,r,h,top,side,trim)=>{const[a,b]=P(x,y,z+h),[,d]=P(x,y,z),p=new Path2D();p.moveTo(a-r,b);p.lineTo(a-r,d);p.ellipse(a,d,r,r*S,0,Math.PI,0,true);p.lineTo(a+r,b);g.fillStyle=side;g.fill(p);
    const t=new Path2D();t.ellipse(a,b,r,r*S,0,0,TAU);g.fillStyle=top;g.fill(t);if(trim){g.strokeStyle=trim;g.lineWidth=1.2;g.beginPath();g.ellipse(a,b,r-2.6,(r-2.6)*S,0,0,TAU);g.stroke()}ink(g,p);ink(g,t,.8)};
  const post=(g,x,y,z0,z1,r)=>{const[a,b]=P(x,y,z0),[,t]=P(x,y,z1),p=new Path2D();p.moveTo(a-r,t);p.lineTo(a-r,b);p.ellipse(a,b,r,r*S,0,Math.PI,0,true);p.lineTo(a+r,t);g.fillStyle='#dcb67c';g.fill(p);g.save();g.clip(p);g.fillStyle='rgba(120,78,36,.28)';g.fillRect(a+r*.25,t,r,b-t+r);
    g.strokeStyle='#a87b43';g.lineWidth=.7;g.beginPath();for(let q=t-2;q<b+r;q+=2.3){g.moveTo(a-r,q);g.quadraticCurveTo(a,q+r*.9,a+r,q)}g.stroke();g.restore();ink(g,p)};
  const shade=(g,rx,ry,y=0)=>{g.fillStyle='rgba(20,25,25,.15)';g.beginPath();g.ellipse(2,y,rx,ry,0,0,TAU);g.fill()};
  // half of a soft ring, the back or the front
  const ring=(g,x,y,z,r,w,h,c1,c2,front)=>{const[a,b]=P(x,y,z),A=front?0:Math.PI,k=S*.96;const p=new Path2D();p.ellipse(a,b-h,r,r*k,0,A,A+Math.PI);p.arc(a+(front?-1:1)*(r-w/2),b-h,w/2,front?Math.PI:0,front?TAU:Math.PI,false);p.ellipse(a,b-h,r-w,(r-w)*k,0,A+Math.PI,A,true);p.closePath();
    const q=new Path2D();q.moveTo(a-r,b-h);q.lineTo(a-r,b);q.ellipse(a,b,r,r*k,0,Math.PI,0,true);q.lineTo(a+r,b-h);if(front)q.ellipse(a,b-h,r,r*k,0,0,Math.PI);else q.ellipse(a,b-h,r,r*k,0,0,Math.PI,true);q.closePath();const e=new Path2D();e.ellipse(a,b-h,r,r*k,0,A,A+Math.PI);e.moveTo(a+(front?1:-1)*(r-w),b-h);e.ellipse(a,b-h,r-w,(r-w)*k,0,A,A+Math.PI);const o=new Path2D();o.moveTo(a-r,b-h);o.lineTo(a-r,b);o.ellipse(a,b,r,r*k,0,Math.PI,0,true);o.lineTo(a+r,b-h);return{top:p,side:q,edge:e,out:o,c1,c2}};
  const KINDS={
    cat:{en:'cat condo',th:'คอนโดแมว',w:92,h:100,up:72,body:[-34,-62,34,22],spots:{floor:[5,8,5],mid:[15,2,33],top:[-11,-2,61]},door:'floor',rim:'top',
      back(g,t){
        shade(g,38,24,3);board(g,0,0,0,34,5,'#6cb6ac','#3f857c','#8fd0c6');post(g,-13,-5,5,58,4.6);post(g,17,-3,5,29,4.2);
        board(g,15,0,29,18,4,'#f7ead2','#d6b98c','#e8cfa4');
        // the nest on top: back of its edge, then the cushion
        board(g,-11,-4,56,19,4,'#6cb6ac','#3f857c');const r=ring(g,-11,-4,60,19,5,4,'#8fd0c6','#4f998f',false);g.fillStyle=r.c1;g.fill(r.top);ink(g,r.edge,.9);
        // toy on a string
        const o=P(6,3,57),L=17,x=o[0]+Math.sin(t)*L,y=o[1]+Math.cos(t)*L;g.strokeStyle='#5a4a44';g.lineWidth=.8;g.beginPath();g.moveTo(...o);g.lineTo(x,y);g.stroke();
        const b=new Path2D();b.arc(x,y+2.6,3.5,0,TAU);g.fillStyle='#ef6f6a';g.fill(b);g.fillStyle='#f7a49a';g.beginPath();g.arc(x-1,y+1.4,1.2,0,TAU);g.fill();ink(g,b,.9)},
      front(g){const r=ring(g,-11,-4,60,19,5,4,'#8fd0c6','#4f998f',true);g.fillStyle=r.c2;g.fill(r.side);ink(g,r.out,.9);g.fillStyle=r.c1;g.fill(r.top);ink(g,r.edge,.9)}},
    dog:{en:'dog bed',th:'ที่นอนหมา',w:92,h:72,up:40,body:[-33,-24,33,24],spots:{bed:[0,0,3]},door:'bed',rim:'bed',
      back(g){
        shade(g,36,24,4);const[a,b]=P(0,0,0),f=new Path2D();f.ellipse(a,b-2,31,31*S,0,0,TAU);g.fillStyle='#f6e6cb';g.fill(f);ink(g,f);
        g.save();g.clip(f);g.fillStyle='#e6cfa8';for(const[x,y]of[[-10,-3],[9,-6],[0,5],[-17,6],[17,4]]){g.beginPath();g.ellipse(x,y,2.2,1.8,0,0,TAU);for(const d of[-2.4,0,2.4]){g.moveTo(x+d+.9,y-2.8+Math.abs(d)*.3);g.arc(x+d,y-2.8+Math.abs(d)*.3,.9,0,TAU)}g.fill()}g.restore();
        const r=ring(g,0,0,0,33,8,6,'#7d9fd0','#5478ab',false);g.fillStyle=r.c1;g.fill(r.top);ink(g,r.edge)},
      front(g){const r=ring(g,0,0,0,33,8,6,'#7d9fd0','#5478ab',true);g.fillStyle=r.c2;g.fill(r.side);ink(g,r.out);g.fillStyle=r.c1;g.fill(r.top);ink(g,r.edge);
        // name plate with a bone
        const y=33*S+.4;g.fillStyle='#fffaf0';g.strokeStyle=LN;g.lineWidth=.7;const p=new Path2D();p.roundRect(-7,y-4,14,6,2);g.fill(p);g.stroke(p);g.fillStyle='#c98a4b';g.beginPath();g.rect(-3,y-1.8,6,1.6);for(const x of[-3.4,3.4])for(const d of[-1,1]){g.moveTo(x+1.1,y-1+d);g.arc(x,y-1+d,1.1,0,TAU)}g.fill()}}
  };
  return KINDS;
})();
/* back and front are two canvases the host has placed under and over the pet */
function createHome(back,front,pilot){
  for(const c of[back,front])c.style.cssText+=';position:fixed;left:0;top:0;margin:0;pointer-events:none;display:none';
  let kind=null,K=null,x=0,y=0,k=2,live=false,spot=null,steps=[],st=null,ang=0,av=0,drawn=0,away=0,lx=0,ly=0,rx=null,ry=null,flip=0;
  const rnd=(a,b)=>a+Math.random()*(b-a),pickOf=l=>l[Math.floor(Math.random()*l.length)];
  const at=n=>{const s=K.spots[n];return[(x+s[0]*k)/k,(y+(s[1]*S-s[2]*C)*k)/(S*k)]};
  const place=()=>{for(const c of[back,front])c.style.transform=`translate(${Math.round(x-K.w/2*k)}px,${Math.round(y-K.up*k)}px)`};
  const paint=(c,f)=>{const r=Math.min(devicePixelRatio||1,3),w=Math.ceil(K.w*k*r),h=Math.ceil(K.h*k*r);if(c.width!==w||c.height!==h){c.width=w;c.height=h;c.style.width=w/r+'px';c.style.height=h/r+'px'}
    const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.setTransform(r*k,0,0,r*k,K.w/2*k*r,K.up*k*r);g.lineJoin=g.lineCap='round';f(g)};
  // while nobody is inside, the front edge belongs to the picture behind the pet
  let inside=false;const under=()=>paint(back,g=>{K.back(g,ang);if(!inside)K.front(g)});
  const draw=()=>{under();paint(front,g=>K.front(g));back.style.display='block';place()};
  const edge=v=>{if(v===inside)return;inside=v;under();front.style.display=v?'block':'none'};
  const go=(...l)=>steps.push(...l);
  /* what to do next */
  const think=cat=>{
    const quiet=away>18;
    if(kind==='cat'){
      if(spot&&Math.random()<(quiet&&spot==='top'?.15:.6))go(['hop',pickOf(Object.keys(K.spots).filter(s=>s!==spot&&(quiet?s!=='floor':true)))]);
      const s=steps.length?steps[0][1]:spot,r=Math.random();
      if(s==='floor')go(...(r<.7?[['scratch',rnd(2,3.4)],['watch',rnd(1.5,3)]]:[['watch',rnd(2,5)]]));
      else if(s==='mid')go(...(r<.55?[['bat',rnd(1.6,3.2)],['watch',rnd(1.5,3)]]:r<.85?[['groom',3],['watch',2]]:[['watch',rnd(3,6)]]));
      else go(...(quiet||r<.55?[['groom',2.8],['sleep',quiet?rnd(40,80):rnd(14,26)],['stretch',1.3],['watch',2]]:[['watch',rnd(3,6)]]));
    }else go(['circle',2.3],['sleep',quiet?rnd(50,90):rnd(14,28)],['stretch',1.3],['watch',rnd(3,6)],['groom',2.8],['watch',rnd(2,4)]);
  };
  const guide=(dt,cat,m)=>{
    if(cat.mode==='hang'){edge(false);spot=null;steps=[];st=null;rx=m.x;ry=m.y;return}
    // the real pointer, in the pet's units
    const mx=m.x,my=m.y,moved=rx!=null&&Math.hypot(mx-rx,my-ry)>.4;rx=mx;ry=my;away=moved?0:away+dt;
    const real=Math.atan2(my-cat.y,mx-cat.x),near=Math.hypot(mx-cat.x,my-cat.y),look=(a,d=24)=>{m.x=cat.x+Math.cos(a)*d;m.y=cat.y+Math.sin(a)*d};
    m.moved=false;cat.idle=0;cat.hold=false;
    if(!st){if(!steps.length)think(cat);const s=steps.shift();st={n:s[0],a:s[1],t:0}}
    st.t+=dt;const done=()=>{st=null},n=st.n,fixed=spot&&cat.mode!=='leap';
    if(fixed){const p=at(spot);cat.x+=(p[0]-cat.x)*Math.min(1,dt*10);cat.y+=(p[1]-cat.y)*Math.min(1,dt*10);if(n!=='circle')cat.v=0}
    // knocked over or rolled: let it finish, watching the pointer
    if(['dizzy','fall','roll'].includes(cat.mode)){look(real);return}
    if(n==='hop'||n==='walk'){
      const p=at(st.a);m.x=p[0];m.y=p[1];const d=Math.hypot(p[0]-cat.x,p[1]-cat.y);
      if(n==='walk'){if(cat.mode==='sit'||cat.mode==='sleep')cat.set('follow');if(d<44||st.t>9){st.n='hop';st.t=0}return}
      if(cat.mode==='leap')return;
      if(st.up){cat.sw=null;spot=st.a;cat.x=p[0];cat.y=p[1];cat.v=0;cat.plant();cat.set('sit');edge(spot===K.rim);look(real);done();return}
      if(cat.mode!=='crouch'){edge(false);cat.sw=null;cat.set('crouch');return}
      if(cat.mt>.32){const h=10+Math.max(0,cat.y-p[1])*.35+d*.08;cat.lp={x0:cat.x,y0:cat.y,x1:p[0],y1:p[1],T:.3+d*.003,h};if(d>4)cat.th=Math.atan2(p[1]-cat.y,p[0]-cat.x);cat.set('leap');st.up=true}
      return}
    if(near<17&&m.speed>12){m.x=mx;m.y=my}else{look(real);m.speed=0}
    if(n==='sleep'){
      if(!st.on){st.on=true;cat.set('sleep');cat.sleepAt=[m.x,m.y]}
      else if(cat.mode!=='sleep'||st.t>st.a)done();
      return}
    if(n==='stretch'){if(!st.on){st.on=true;cat.set('stretch')}else if(cat.mode!=='stretch')done();return}
    if(cat.mode==='sleep'||cat.mode==='stretch')return;
    if(n==='circle'){
      // round and round before lying down
      st.a0=st.a0??cat.th;if(cat.mode!=='follow')cat.set('follow');look(st.a0+st.t*5.4,31);if(st.t>st.a){cat.v=0;done()}return}
    if(cat.mode==='follow')cat.set('sit');
    if(n==='groom'){if(!st.on){st.on=true;cat.groomT=st.a}if(st.t>st.a)done()}
    else if(n==='scratch'||n==='bat'){
      // both paws in turn, at the post or at the toy
      const a=n==='bat'?Math.PI*.96:Math.PI*1.12;cat.hold=true;cat.th=wrap(cat.th+wrap(a-cat.th)*Math.min(1,dt*7));look(a);
      if(st.t>.45&&!cat.sw&&st.t<st.a){flip^=1;cat.sw={t:n==='bat'?0:.08,i:flip,hit:1,z:n==='bat'?9:15};if(n==='bat')st.hit=.24}
      if(st.hit&&(st.hit-=dt)<=0){st.hit=0;av-=rnd(5,8)}
      if(st.t>st.a+.4)done()}
    else{ // watch; a pointer that comes close is worth a paw
      if(near<34&&moved&&!cat.sw&&Math.random()<dt*1.6){m.x=mx;m.y=my;cat.startSwat(m)}
      if(st.t>st.a)done()}
  };
  const step=(dt,cat,m)=>{guide(dt,cat,m);
    if(ang||av){av+=(-ang*62-av*1.5)*dt;ang+=av*dt;if(Math.abs(ang)+Math.abs(av)*.1<.012)ang=av=0;drawn+=dt;if(drawn>.03||!ang){drawn=0;under()}}};
  const api={
    get kind(){return kind},get live(){return live},get spot(){return spot},get doing(){return st&&st.n},get x(){return x},get y(){return y},
    has:n=>!!Homes[n],
    /* put the furniture down with its middle at (nx, ny) on the page */
    show(n,nx,ny){if(!Homes[n])return;if(live)api.call();kind=n;K=Homes[n];k=pilot.scale;ang=av=0;x=nx;y=ny;draw()},
    remove(){if(!kind)return;if(live)api.call();inside=false;kind=K=null;back.style.display=front.style.display='none'},
    move(nx,ny){if(!kind)return;const dx=(nx-x)/k,dy=(ny-y)/(S*k);x=nx;y=ny;place();if(live&&spot)pilot.cat.shift(dx,dy)},
    hit(px,py){if(!kind)return false;const[a,b,c,d]=K.body;return px>x+a*k&&px<x+c*k&&py>y+b*k&&py<y+d*k},
    /* the pet moves in: from the pointer's hand straight to the nearest spot, or walking */
    stay(px,py){if(!kind)return;live=true;spot=null;st=null;away=0;rx=null;const c=pilot.cat;if(c.mode==='hang'){c.y-=c.alt*C/S;c.alt=0;c.plant();c.set('follow')}let n=K.door;if(px!=null){let best=1e9;for(const s in K.spots){const q=K.spots[s],d=Math.hypot(px-x-q[0]*k,py-y-(q[1]*S-q[2]*C-12)*k);if(d<best){best=d;n=s}}}
      steps=[[px!=null?'hop':'walk',n]];pilot.guide(step)},
    call(){if(!live)return;live=false;spot=null;st=null;steps=[];edge(false);const c=pilot.cat;c.hold=false;c.sw=null;if(['sit','sleep','crouch'].includes(c.mode))c.set('stretch');pilot.guide(null)},
    resize(){if(!kind)return;const o=k;k=pilot.scale;if(o!==k)draw();if(live&&spot){const p=at(spot),c=pilot.cat;c.shift(p[0]-c.x,p[1]-c.y)}}
  };
  return api;
}
