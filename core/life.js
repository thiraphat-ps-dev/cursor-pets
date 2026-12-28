/* ---------- a life of its own ----------
   While the hand rests, a pet strolls, sniffs, hunts something small, plays with a friend, or finds a place to sleep, and
   comes back when the hand moves. It uses the pilot's guide hook: the pet follows a pointer that is not there.
   Each time it does a few things and then stops, so a computer left alone costs no more than a sleeping pet. */
const TEMPER={
  // after: seconds of rest before it sets off; walk: its pace; wait: how long it pretends not to notice the hand
  cat:{after:7,walk:52,wait:[.4,1.5],likes:['stroll','sniff','look','groom','hunt','hunt']},
  dog:{after:6,walk:84,wait:[0,0],likes:['stroll','sniff','sniff','dig','tail','look']},
  small:{after:5,walk:130,wait:[0,.25],likes:['stroll','stroll','nibble','look','groom']},
  bird:{after:6,walk:58,wait:[.1,.4],likes:['stroll','peck','peck','look','groom']},
  farm:{after:8,walk:44,wait:[.1,.6],likes:['stroll','graze','graze','look']},
  wild:{after:8,walk:60,wait:[.1,.6],likes:['stroll','sniff','look','groom','hunt']},
  slow:{after:9,walk:22,wait:[.3,1],likes:['stroll','look','graze']},
  other:{after:8,walk:70,wait:[0,.3],likes:['stroll','stroll','rest','trick']}
};
const SLOW=/^(turtle|koala|capybara|hippo|elephant|panda|camel)$/,FLIES=/^(parrot|owl|crow|toucan|flamingo|goose|duck|phoenix)$/;
const temperOf=(id,c)=>TEMPER[!(c instanceof Quad)?'other':SLOW.test(id)?'slow':PETS[id].kin]||TEMPER.wild;
function createLife({pilots,area}){
  const mind=new WeakMap,rnd=(a,b)=>a+Math.random()*(b-a),any=l=>l[Math.random()*l.length|0];let on=true;
  const heart=c=>{const h=c.headPos||[c.x,c.y,14];c.fx.push(fxAt('heart',h[0],h[1],h[2]+9,1.3,{vz:11}))};
  const edges=p=>{const k=p.scale,a=area();return[24,a.top/(k*S)+38,Math.max(30,a.w/k-24),Math.max(44,a.bottom/(k*S)-5)]};
  const inside=(p,x,y)=>{const[l,t,r,b]=edges(p);return[clamp(x,l,r),clamp(y,t,b)]};
  // somewhere to go: not far from the hand, but not on it either
  const somewhere=(me,near,far)=>{const c=me.c;let q=[c.x,c.y];for(let i=0;i<14;i++){const a=Math.random()*TAU,d=rnd(near,far);q=inside(me.p,c.x+Math.cos(a)*d,c.y+Math.sin(a)*d);
    if(Math.hypot(q[0]-c.x,q[1]-c.y)>near*.7&&Math.hypot(q[0]-me.hx,q[1]-me.hy)>34&&Math.hypot(q[0]-me.hx,q[1]-me.hy)<270)break}return q};
  const face=(c,m,a,d=31)=>{m.x=c.x+Math.cos(a)*d;m.y=c.y+Math.sin(a)*d};
  const ready=c=>{if(c.mode==='sleep')c.set('stretch');return c.mode==='follow'||c.mode==='sit'};
  /* one step towards a place, at a chosen pace; true once it is there */
  const walk=(me,m,x,y,v,stop=9)=>{
    const c=me.c,dx=x-c.x,dy=y-c.y,d=Math.hypot(dx,dy)||1;me.busy=true;
    if(c instanceof Quad){
      if(d<stop){face(c,m,c.th);return true}if(!ready(c)){face(c,m,c.th);return false}
      c.groomT=0;c.set('follow');c.still=0;const lead=29+v/4.2;m.x=c.x+dx/d*lead;m.y=c.y+dy/d*lead;m.moved=true;return false}
    // the others keep their own distance to a pointer, so it is held a little ahead of them
    const K=c.K||{};let lead=1e9,end=60;
    if(c instanceof Chain){if(!K.fly){lead=22+v/3.4;end=30}else end=K.orbit*2.2}
    else if(c instanceof Thing){const s=K.stop||(K.move==='hop'?30:36);lead=s+(K.move==='drive'?24:44);end=s+14}
    else if(c instanceof Blade){lead=62;end=48}else if(c instanceof Butterfly){lead=34;end=36}else if(c instanceof Ghost){lead=62;end=50}
    const l=Math.min(d,lead);m.x=c.x+dx/d*l;m.y=c.y+dy/d*l;m.moved=true;me.at=[x,y];return d<end};
  const keep=(me,m)=>{if(me.at){m.x=me.at[0];m.y=me.at[1]}else{me.at=[m.x,m.y]}};
  const still=(me,m,a)=>{me.c instanceof Quad?face(me.c,m,a??me.c.th):keep(me,m)};

  /* what there is to do. Each entry prepares one job; the job runs until it returns true. */
  const DO={
    stroll:(me,q=somewhere(me,70,190))=>J=>walk(me,J.m,...q,me.T.walk)||J.t>9,
    look:(me,T=rnd(1.8,3.6))=>J=>{if((J.n=(J.n||0)-J.dt)<0){J.n=rnd(.7,1.5);J.a=rnd(.35,2.8)}still(me,J.m,J.a);return J.t>T},
    rest:(me,T=rnd(2,4))=>J=>{keep(me,J.m);return J.t>T},
    // nose to the ground
    sniff:(me,q=somewhere(me,40,95))=>J=>{const c=me.c,there=J.there||=walk(me,J.m,...q,me.T.walk*.5);if(there){J.w=(J.w||0)+J.dt;still(me,J.m)}c.nod=clamp(J.t*3,0,1)*(.62+Math.sin(J.t*7)*.16);return J.w>1||J.t>7},
    graze:(me,T=rnd(2.4,4.5))=>J=>{still(me,J.m);me.c.nod=J.t>.4&&J.t<T-.3?.9+Math.sin(J.t*4)*.12:0;return J.t>T},
    nibble:(me,T=rnd(1.6,2.6))=>J=>{still(me,J.m);me.c.nod=J.t>.3&&J.t<T-.2?.6+Math.sin(J.t*17)*.12:0;return J.t>T},
    peck:(me,T=rnd(1.6,3))=>J=>{still(me,J.m);me.c.nod=J.t>.4&&J.t<T-.2&&Math.sin(J.t*6)>-.2?Math.abs(Math.sin(J.t*11)):0;return J.t>T},
    dig:me=>J=>{const c=me.c;me.busy=true;still(me,J.m);if(!ready(c))return false;c.nod=J.t>.3&&J.t<2?.85+Math.sin(J.t*16)*.2:0;
      if(J.t>.4&&J.t<2&&Math.random()<J.dt*16)c.fx.push(fxAt('dust',c.x+Math.cos(c.th)*13,c.y+Math.sin(c.th)*13,1,.5,{vx:-Math.cos(c.th)*36+rnd(-14,14),vy:-Math.sin(c.th)*36+rnd(-14,14),vz:16,r:rnd(1.4,2.6)}));if(J.t>2.2&&Math.random()<.4)c.say=1.5;return J.t>2.2},
    // round and round after its own tail
    tail:(me,T=rnd(1.3,2.3),dir=any([-1,1]))=>J=>{const c=me.c;me.busy=true;if(!ready(c)){still(me,J.m);return false}J.a??=c.th;J.r=(J.r||0)+J.dt;c.set('follow');c.still=0;face(c,J.m,J.a+dir*J.r*5.4);J.m.moved=true;return J.r>T},
    groom:me=>J=>{const c=me.c;still(me,J.m);if(c.mode==='sit'&&!J.on){J.on=J.t;c.groomT=2.8}return J.on&&J.t>J.on+3||J.t>6},
    // something small glitters; creep up and pounce
    hunt:(me,a=Math.random()*TAU)=>{const c=me.c,b=inside(me.p,c.x+Math.cos(a)*110,c.y+Math.sin(a)*110);return J=>{
      me.busy=true;if((J.n=(J.n||0)-J.dt)<0&&!J.hit){J.n=.2;if(Math.hypot(b[0]-c.x,b[1]-c.y)<78)c.fx.push(fxAt('spark',b[0]+rnd(-3,3),b[1]+rnd(-2,2),5,.4,{vz:6,r:1.5,c:'#f2b632'}))}
      if(!J.go){if(walk(me,J.m,...b,me.T.walk*.7,66)){J.go=1;J.on=J.t}else return J.t>6;}
      J.m.x=b[0];J.m.y=b[1];if(J.go===1){if(J.t<J.on+.5){face(c,J.m,Math.atan2(b[1]-c.y,b[0]-c.x));return false}if(!ready(c))return J.t>8;c.goal=null;c.set('crouch');J.go=2;return false}
      if(c.mode==='leap')J.hit=true;return J.hit&&c.mode!=='leap'&&!c.sw||J.t>10}},
    // a short flight, more often than not down to the edge of the screen
    fly:me=>{const c=me.c,[l,,r,b]=edges(me.p);let q=Math.random()<.6?[clamp(c.x+rnd(-230,230),l,r),b]:somewhere(me,130,240);return J=>{
      me.busy=true;if(!J.on){still(me,J.m);if(!ready(c))return J.t>3;const d=Math.hypot(q[0]-c.x,q[1]-c.y);if(d<40)return true;J.on=true;c.sw=null;c.groomT=0;c.lp={x0:c.x,y0:c.y,x1:q[0],y1:q[1],T:.6+Math.min(d,420)*.0038,h:26+Math.min(d,300)*.09};c.th=Math.atan2(q[1]-c.y,q[0]-c.x);c.flap=1;c.set('leap')}
      if(c.mode==='leap'){c.flap=1;return false}c.sw=null;c.flap=0;return true}},
    trick:me=>J=>{keep(me,J.m);me.busy=true;if(!J.on){J.on=true;const l=PETS[me.p.pet].acts.map(a=>a[0]).filter(n=>/^(swat|roll|fan)$/.test(n));if(l.length)me.c.act(any(l),J.m)}return J.t>2.4},
    nap:(me,T=rnd(240,400))=>J=>{const c=me.c;if(!J.on){J.on=1;still(me,J.m,c instanceof Quad?c.th:0);J.q=[J.m.x,J.m.y];if(!PETS[me.p.pet].acts.some(a=>a[0]==='sleep'))return true;c.act('sleep',J.m)}
      J.m.x=J.q[0];J.m.y=J.q[1];c.idle=30;if(J.t>2&&c.mode!=='sleep')return true;if(J.t>T){me.left=2;return true}return false}
  };
  /* with a friend. Both hold the same record; when one of them leaves, the other is free as well. */
  const where=me=>[me.c.x*me.p.scale,me.c.y*me.p.scale];
  const gap=D=>17*(D.a.p.scale+D.b.p.scale);
  const other=(D,me)=>D.a===me?D.b:D.a;
  const between=(D)=>{const a=where(D.a),b=where(D.b);return Math.hypot(a[0]-b[0],a[1]-b[1])};
  const toward=(me,o)=>{const a=where(me),b=where(o);return Math.atan2(b[1]-a[1],b[0]-a[0])};
  const DUO={
    // tag: whoever is caught does the chasing
    chase:D=>me=>J=>{const o=other(D,me),c=me.c,k=me.p.scale;if(D.a===me)D.t+=J.dt;me.busy=true;
      if(D.t>7){if(!J.end){J.end=J.t;if(D.a===me)heart(c)}still(me,J.m,toward(me,o));return J.t>J.end+1.2}
      if(D.it===me){const q=where(o),near=between(D)<gap(D);walk(me,J.m,q[0]/k,q[1]/k,near?40:165);if(near&&D.t-D.tag>1.2){D.tag=D.t;D.it=o;if(!c.sw&&c.ground())c.startSwat({x:q[0]/k,y:q[1]/k})}}
      else{if(!J.q||walk(me,J.m,...J.q,D.t-D.tag<.5?200:140,24)){const q=where(o);for(let i=0;i<8;i++){J.q=somewhere(me,90,200);if(Math.hypot(J.q[0]*k-q[0],J.q[1]*k-q[1])>130*k)break}}}
      return false},
    greet:D=>me=>J=>{const o=other(D,me),c=me.c,k=me.p.scale,q=where(o);
      if(!D.met){if(between(D)<gap(D)*1.05||J.t>6){D.met=true}else{D.a===me?still(me,J.m,toward(me,o)):walk(me,J.m,q[0]/k,q[1]/k,me.T.walk*1.2);return false}}
      J.w=(J.w||0)+J.dt;still(me,J.m,toward(me,o));c.nod=J.w>.4&&J.w<1.5?.35+Math.sin(J.w*9)*.2:0;if(J.w>1&&!J.on){J.on=true;heart(c)}return J.w>2.4},
    // asleep side by side
    cuddle:D=>me=>J=>{const o=other(D,me),k=me.p.scale;
      if(!D.met){if(D.a===me){D.x??=(where(me)[0]>area().w/2?-1:1);still(me,J.m,1.2)}else if(D.x&&walk(me,J.m,(where(o)[0]+D.x*gap(D)*.86)/k,where(o)[1]/k+2,me.T.walk*1.2)||J.t>9)D.met=true;return false}
      if(!J.nap){J.nap=DO.nap(me,D.T);heart(me.c);J.t=0}return J.nap(J)}
  };
  const pairUp=me=>{
    if(!(me.c instanceof Quad))return false;
    const o=pilots().map(p=>mind.get(p)?.me).find(o=>o&&o!==me&&!o.gone&&!o.D&&o.c instanceof Quad&&o.c.mode!=='sleep');if(!o||Math.random()>(me.left<1?.8:.5))return false;
    const D={a:me,b:o,it:any([me,o]),t:0,tag:0,T:rnd(240,400)},f=DUO[me.left<1?'cuddle':any(['chase','chase','greet'])](D);
    for(const w of[me,o]){w.D=D;w.c.nod=w.c.flap=0;w.queue=[];w.job={t:0,run:f(w)}}return true};
  const next=me=>{
    if(me.queue.length)return me.queue.shift();
    if(me.left--<=0)return me.slept||Math.random()<.5?null:(me.slept=true,DO.nap(me));
    let n=any(me.T.likes);if(me.c instanceof Quad&&FLIES.test(me.p.pet)&&Math.random()<.35)n='fly';
    // walk somewhere, then do it there
    if(me.c instanceof Quad){if(!/stroll|sniff|hunt|fly/.test(n)&&Math.random()<.6){me.queue.push(DO[n](me));return DO.stroll(me)}if(n!=='look')me.queue.push(DO.look(me))}else if(n==='stroll')me.queue.push(DO.rest(me));
    return DO[n](me)};

  function start(p,m){
    const c=p.cat,k=p.scale,T=temperOf(p.pet,c),me={p,c,T,hx:m.x,hy:m.y,left:2+Math.random()*3|0,queue:[],job:null,D:null,wait:null,at:null,busy:false,gone:false,slept:false};mind.get(p).me=me;me.queue.push(DO.stroll(me));
    const g=(dt,cat,m)=>{
      if(cat!==c||p.scale!==k||!on||!p.isShown()||c.mode==='hang'){p.guide(null);return}
      if(m.moved&&me.wait===null)me.wait=rnd(...T.wait);
      if(me.wait!==null&&(me.wait-=dt)<=0){p.guide(null);if(T===TEMPER.dog&&Math.hypot(m.x-c.x,m.y-c.y)>120&&Math.random()<.4)c.say=1.5;return}
      m.moved=false;m.speed=0;me.busy=false;c.nod=0;c.idle=c instanceof Quad?0:Math.min(c.idle,5);
      if(me.D&&(me.D.a.gone||me.D.b.gone)){me.D=me.job=null}
      if(!me.job&&!(me.left>=0&&!me.queue.length&&pairUp(me))){const run=next(me);if(!run){p.guide(null);return}me.job={t:0,run}}
      const J=me.job;J.t+=dt;J.dt=dt;J.m=m;if(J.run(J)){if(me.job===J)me.job=null;me.D=null;c.nod=c.flap=0}
      g.busy=me.busy};
    g.soft=true;g.end=()=>{me.gone=true;c.nod=c.flap=0;c.idle=0;mind.get(p).me=null};
    p.guide(g)}

  /* friends run for the ball too, and may get a kick in first */
  function ball(play){
    pilots().slice(1).forEach((p,i)=>{const c=p.cat,k=p.scale;if(!p.isShown()||c.mode==='hang')return;const me={p,c};let cool=1.2,kicks=0;
      const g=(dt,cat,m)=>{const t=play.toy;if(!t||t.st==='done'||cat!==c||p.scale!==k||c.mode==='hang'){p.guide(null);return}
        const q=play.scale/k,x=t.x*q,y=t.y*q,d=Math.hypot(x-c.x,y-c.y);cool-=dt;c.nod=0;m.moved=false;
        walk(me,m,x+(i?16:-16),y+6,t.st==='carry'?90:190,14);g.busy=true;
        if(d<30&&t.st==='fly'&&t.z<8&&Math.hypot(t.vx,t.vy)<80&&cool<0&&kicks<2){kicks++;cool=2;m.x=x;m.y=y;if(c instanceof Quad){if(!c.sw&&c.ground())c.startSwat(m)}else c.act('swat',m);play.kick(Math.atan2(y-c.y,x-c.x)+rnd(-.6,.6),rnd(110,160))}};
      g.end=()=>{c.idle=0};p.guide(g)})}

  return{
    ball,get on(){return on},set on(v){on=v},
    doing:p=>{const me=mind.get(p)?.me;return me?me.D?'together':me.job?'busy':'on':null},
    // watch one pilot. It asks on every picture it draws anyway, so waiting costs nothing.
    attach(p){mind.set(p,{me:null,at:null,was:0});
      p.opts.idle=(m,rest)=>{const s=mind.get(p);if(rest<s.was)s.at=null;s.was=rest;s.at??=temperOf(p.pet,p.cat).after+Math.random()*2.5;
        if(!on||rest<s.at||p.cat.mode==='hang')return;s.at=rest+rnd(240,400);start(p,m)}}
  };
}
