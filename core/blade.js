
/* ---------- flying swords ----------
   A blade lives in the plane of the screen: (X, Y) is the guard, `a` the direction of the tip and
   `spin` the turn about its own length, which narrows it to an edge. Units match the other pets. */
class Blade{
  constructor(x,y,K){
    this.K=K;this.box={w:250,h:250,up:125};this.X=x;this.Y=y*S-20;this.vx=0;this.vy=0;this.a=Math.PI/2;this.av=0;this.roll=0;this.h=50;this.mode='follow';this.mt=0;this.t=Math.random()*9;this.idle=0;
    this.side=1;this.trail=[];this.fx=[];this.cuts=[];this.sheath=0;this.fan=0;this.rv=0;this.glint=2;this.v=0;
    this.tas=[];for(let i=0;i<9;i++)this.tas.push({x:x,y:this.Y-15+i*2,px:x,py:this.Y-15+i*2});
  }
  get x(){return this.X}get y(){return this.Y/S}
  get headPos(){return[this.X,this.Y/S,0]}
  get calm(){return false}
  get canShake(){return this.mode!=='dizzy'}
  get canGrab(){return!['dizzy','leap'].includes(this.mode)}
  near(m){return Math.hypot(m.x-this.X,m.y*S-this.Y)<=75}
  on(m){return false}
  set(m){if(this.mode!==m){this.mode=m;this.mt=0}}
  shift(dx,dy){this.X+=dx;this.Y+=dy*S;for(const p of this.tas){p.x+=dx;p.px+=dx;p.y+=dy*S;p.py+=dy*S}this.trail=[]}
  enter(x,y,th){this.shift(x-this.x,y-this.y-30);this.a=th;this.vx=this.vy=0;this.sheath=0;this.rv=0;this.sl=null;this.set('follow')}
  grab(){this.sl=null;this.sheath=0;this.lx=null;this.set('hang')}
  drop(){if(this.mode==='hang')this.set('follow')}
  act(n,m){
    if(this.mode==='hang')return;const my=m.y*S;
    if(n==='swat'){const d=Math.atan2(my-this.Y,m.x-this.X);this.sl={t:0,d,s:this.flip=-(this.flip||1)};this.idle=0;this.set('slash')}
    else if(n==='leap'){const d=Math.hypot(m.x-this.X,my-this.Y),a=d>20?Math.atan2(my-this.Y,m.x-this.X):this.a;this.lp={a,x:this.X,y:this.Y,k:clamp(d+16,60,420)};this.idle=0;this.set('leap')}
    else if(n==='roll')this.whirl(16);
    else if(n==='fan'){this.fan=.001;this.idle=0;this.set('follow')}
    else if(n==='sleep'){this.idle=30;this.sleepAt=[m.x,my];this.set('sleep')}
    else if(n==='dizzy')this.set('dizzy');
  }
  whirl(k){if(['hang','leap','dizzy'].includes(this.mode))return;this.set('roll');this.rv=clamp(this.rv+k,-30,30);this.idle=0}
  spin(k){this.whirl(k*2)}
  tip(l=this.K.len){return[this.X+Math.cos(this.a)*l,this.Y+Math.sin(this.a)*l]}

  update(dt,m){
    const K=this.K,mx=m.x,my=m.y*S;this.t+=dt;this.mt+=dt;if(m.moved)this.idle=0;else this.idle+=dt;
    const spring=(tx,ty,k,d,max)=>{let ax=(tx-this.X)*k-this.vx*d,ay=(ty-this.Y)*k-this.vy*d;this.vx+=ax*dt;this.vy+=ay*dt;const s=Math.hypot(this.vx,this.vy);if(s>max){this.vx*=max/s;this.vy*=max/s}this.X+=this.vx*dt;this.Y+=this.vy*dt};
    const turn=(a,k)=>{this.a=wrap(this.a+wrap(a-this.a)*(1-Math.exp(-dt*k)))};
    let hT=50,spinT=null,sheathT=0;
    switch(this.mode){
      case 'follow':case 'plant':{
        if(Math.abs(mx-this.X)>36)this.side=mx>this.X?-1:1;
        const bob=Math.sin(this.t*2.2)*2.2,far=Math.hypot(mx+this.side*24-this.X,my-24-this.Y),plant=this.mode==='plant';
        if(plant){
          // stands with its tip in the ground
          if(Math.hypot(mx-this.pl[0],my-this.pl[1])>55){this.set('follow');this.vy=-140;this.dust(5);break}
          this.X+=(this.pl[2]-this.X)*Math.min(1,dt*20);const u=Math.min(1,this.mt/.16);this.Y=lerp(this.pl[3]-22,this.pl[3],u*u);if(u>=1&&!this.pl.hit){this.pl.hit=1;this.wob=1;this.dust(6)}
          this.wob=(this.wob||0)*Math.exp(-dt*3.2);this.a=Math.PI/2+.1*this.side+Math.sin(this.t*34)*.09*this.wob;hT=K.len-9;spinT=.25;this.vx=this.vy=0;
          if(this.idle>12){this.sleepAt=[mx,my];this.set('sleep')}
          break}
        spring(mx+this.side*24,my-24+bob,46,10.5,430);
        const s=Math.hypot(this.vx,this.vy);
        if(s>75||far>60){turn(Math.atan2(my-this.Y,mx-this.X),11);spinT=0}else{turn(Math.PI/2+Math.sin(this.t*1.1)*.07,6);this.roll+=dt*1.5}
        if(this.idle>4.5&&s<8&&!this.fan){this.pl=[mx,my,this.X,this.Y+10];this.pl.hit=0;this.set('plant')}
        break}
      case 'sleep':{
        sheathT=this.mt>.5?1:0;hT=lerp(14,9,this.sheath);this.vx*=Math.exp(-dt*5);this.vy*=Math.exp(-dt*5);
        turn(this.side>0?-.16+Math.PI:.16,4);spinT=0;this.Y+=Math.sin(this.t*1.6)*dt*1.4;
        this.zz=(this.zz||0)-dt;if(this.zz<0&&this.mt>2){this.zz=1.3;this.fx.push(fxAt('z',this.X,(this.Y+6)/S,0,2.4,{vx:5,vz:10}))}
        const q=this.sleepAt;if(this.mt>1&&Math.hypot(mx-this.X,my-this.Y)>60&&Math.hypot(mx-q[0],my-q[1])>25){this.set('follow');this.glint=0}
        break}
      case 'slash':{
        // swing the whole blade around its grip so its middle passes through the pointer
        const s=this.sl;s.t+=dt/.34;const u=clamp(s.t,0,1),w=u<.28?-smooth(u/.28)*.35:lerp(-.35,1,1-Math.pow(1-(u-.28)/.72,3)),r=K.len*.62,gx=mx-Math.cos(s.d)*r,gy=my-Math.sin(s.d)*r;
        const k=1-Math.exp(-dt*26);this.X+=(gx-this.X)*k;this.Y+=(gy-this.Y)*k;this.a=wrap(s.d+s.s*(w*2.6-1.15));this.vx=this.vy=0;spinT=0;
        if(u>.5&&!s.hit){s.hit=1;this.cuts.push({x:mx,y:my,a:s.d+s.s*1.35,t:0})}
        if(u>=1&&this.mt>.42){this.sl=null;this.set('follow')}
        break}
      case 'leap':{
        const l=this.lp;spinT=0;
        if(this.mt<.2){turn(l.a,30);this.X=l.x-Math.cos(l.a)*14*smooth(this.mt/.2);this.Y=l.y-Math.sin(l.a)*14*smooth(this.mt/.2)}
        else{this.a=l.a;const u=clamp((this.mt-.2)/(.1+l.k*.0007),0,1),e=1-Math.pow(1-u,3);this.X=l.x+Math.cos(l.a)*(l.k*e-14*(1-e));this.Y=l.y+Math.sin(l.a)*(l.k*e-14*(1-e));
          if(u>.5&&!l.hit){l.hit=1;this.cuts.push({x:mx,y:my,a:l.a,t:0})}
          if(u>=1){this.vx=Math.cos(l.a)*60;this.vy=Math.sin(l.a)*60;if(this.mt>.5+l.k*.0007)this.set('follow')}}
        break}
      case 'roll':{
        spinT=0;this.a=wrap(this.a+this.rv*dt);if(Math.abs(this.rv)>9)this.rv*=Math.exp(-dt*1.1);spring(mx,my-6,30,9,380);
        if(Math.abs(this.rv)<=9.2&&this.mt>.6&&Math.abs(wrap(this.a-Math.PI/2))<.3){this.rv=0;this.set('follow')}
        break}
      case 'hang':{
        // held by the grip: a pendulum driven by the hand
        if(this.lx==null){this.lx=mx;this.ly=my;this.hx=this.hy=0;this.av=0}
        const vx=(mx-this.lx)/dt,vy=(my-this.ly)/dt;this.lx=mx;this.ly=my;const f=1-Math.exp(-dt*22),ox=this.hx,oy=this.hy;this.hx+=(vx-this.hx)*f;this.hy+=(vy-this.hy)*f;
        const ax=clamp((this.hx-ox)/dt,-9000,9000),ay=clamp((this.hy-oy)/dt,-9000,9000);
        this.av+=(62*Math.cos(this.a)+(ax*Math.sin(this.a)-ay*Math.cos(this.a))/34)*dt;this.av*=Math.exp(-dt*2.1);this.av=clamp(this.av,-26,26);this.a=wrap(this.a+this.av*dt);
        const k=1-Math.exp(-dt*(14+this.mt*80)),gx=mx-Math.cos(this.a)*-7,gy=my-Math.sin(this.a)*-7;this.X+=(gx-this.X)*k;this.Y+=(gy-this.Y)*k;spinT=.15;this.vx=this.hx*.4;this.vy=this.hy*.4;
        break}
      case 'dizzy':{
        if(this.mt<.75){this.a+=dt*17;this.roll+=dt*14;this.Y-=dt*24*(1-this.mt/.75);this.h=50+20*Math.sin(this.mt/.75*1.57);hT=this.h;this.fallY=null}
        else{if(this.fallY==null){this.fallY=this.Y;this.fallA=0;this.b=0}
          const u=(this.mt-.75)/.3;hT=5;spinT=0;
          if(u<1){this.Y=this.fallY+u*u*58;this.h=lerp(70,5,u*u);turn(.08,14)}else{this.h=5;if(!this.b){this.b=1;this.wob=1;this.dust(7)}this.wob*=Math.exp(-dt*5);this.Y=this.fallY+58-Math.abs(Math.sin((u-1)*7))*7*this.wob;this.a=.08+Math.sin(this.t*30)*.1*this.wob}}
        if(this.mt>2.7){this.set('follow');this.glint=0}
        break}
    }
    this.h+=(hT-this.h)*Math.min(1,dt*9);
    if(spinT!=null){const c=Math.round((this.roll-spinT)/Math.PI)*Math.PI+spinT;this.roll+=(c-this.roll)*Math.min(1,dt*9)}
    this.sheath+=(sheathT-this.sheath)*Math.min(1,dt*(sheathT?4:14));if(this.mode==='sleep'&&this.mt<.5)this.sheath=0;
    if(this.fan){this.fan+=dt/2.6;if(this.fan>=1)this.fan=0}
    this.glint-=dt;if(this.glint<-.5)this.glint=2.5+Math.random()*3;
    for(const c of this.cuts)c.t+=dt/.34;this.cuts=this.cuts.filter(c=>c.t<1);
    // ribbon left by a fast tip
    const T=this.tip(),M=this.tip(K.len*.45),L=this.trail[0],sp=L?Math.hypot(T[0]-L.x,T[1]-L.y)/dt:0;this.trail.unshift({x:T[0],y:T[1],mx:M[0],my:M[1],s:clamp((sp-190)/380,0,1),t:0});for(const p of this.trail)p.t+=dt;while(this.trail.length&&this.trail[this.trail.length-1].t>.16)this.trail.pop();
    // tassel: a short rope tied to the pommel
    const q=this.tip(-K.grip-2),A=this.tas;A[0].x=q[0];A[0].y=q[1];
    for(let i=1;i<A.length;i++){const p=A[i],vx=(p.x-p.px)*Math.exp(-dt*2.4),vy=(p.y-p.py)*Math.exp(-dt*2.4);p.px=p.x;p.py=p.y;p.x+=clamp(vx,-7,7);p.y+=clamp(vy,-7,7)+260*dt*dt}
    for(let k=0;k<7;k++)for(let i=1;i<A.length;i++){const a=A[i-1],b=A[i],ex=b.x-a.x,ey=b.y-a.y,d=Math.hypot(ex,ey)||.01,o=(d-K.tasSeg)/d,w=i===1?0:.5;a.x+=ex*o*w;a.y+=ey*o*w;b.x-=ex*o*(1-w);b.y-=ey*o*(1-w)}
    this.fx=stepFx(this.fx,dt);
  }
  dust(n){const t=this.mode==='plant'?this.tip(this.K.len-9):[this.X+18,this.Y+4];for(let i=0;i<n;i++){const a=Math.random()*TAU;this.fx.push(fxAt('dust',t[0],t[1]/S,1,.45,{vx:Math.cos(a)*24,vy:Math.sin(a)*24,vz:12,r:2}))}}

  draw(g){
    const K=this.K,lean=Math.abs(Math.cos(this.a)),gy=this.Y+this.h;
    // shadow: long when the blade lies flat, small when it stands
    {const cx=this.X+Math.cos(this.a)*K.len*.35,up=clamp(1-this.h/120,.4,1);g.fillStyle=`rgba(20,25,25,${.16*up})`;g.beginPath();g.ellipse(cx,gy,(6+lean*K.len*.55)*up,3.4*up,0,0,TAU);g.fill()}
    g.lineJoin=g.lineCap='round';
    // ribbon
    const T=this.trail;for(let i=1;i<T.length;i++){const a=T[i-1],b=T[i],k=(1-b.t/.17)*Math.min(a.s,b.s);if(k<=0)continue;g.globalAlpha=k*.6;g.fillStyle=K.glow;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.lineTo(b.mx,b.my);g.lineTo(a.mx,a.my);g.fill()}
    g.globalAlpha=1;
    // a ring of ghost blades
    if(this.fan){const u=this.fan,o=smooth(u/.22)*(1-smooth((u-.8)/.2)),n=8,R=lerp(8,30,o);for(let i=0;i<n;i++){const a=i/n*TAU+u*7;g.save();g.globalAlpha=.8*o;g.translate(this.X+Math.cos(a)*R,this.Y+14+Math.sin(a)*R);g.rotate(a);g.scale(.62,.62);this.blade(g,1,true);g.restore()}}
    g.save();g.translate(this.X,this.Y);g.rotate(this.a);
    if(this.mode==='plant'&&this.mt>.12){g.beginPath();g.rect(-60,-60,60+K.len-8,120);g.clip()}
    const w=Math.cos(this.roll);this.blade(g,Math.abs(w)<.2?.2*(w<0?-1:1):w,false);g.restore();
    this.tassel(g);
    for(const c of this.cuts){const u=c.t,l=34*(1-Math.pow(1-u,4)),wd=4.2*(1-u);g.save();g.translate(c.x,c.y);g.rotate(c.a);for(const[s,k]of[[K.cut,1.9],['#ffffff',1]]){g.fillStyle=s;g.beginPath();g.moveTo(-l,0);g.quadraticCurveTo(0,-wd*k,l,0);g.quadraticCurveTo(0,wd*k,-l,0);g.fill()}g.restore()}
    drawFx(g,this.fx);if(this.mode==='dizzy'&&this.mt>.95)stars(g,this.X+14,this.Y-9,this.t,14);
  }
  /* local axes: x runs from the grip to the tip, y across the flat; w squeezes y as the blade turns */
  blade(g,w,ghost){
    const K=this.K,out=(p,l=2.1)=>{if(!ghost){g.strokeStyle='rgba(255,252,244,.8)';g.lineWidth=l+2;g.stroke(p)}g.strokeStyle=LINE;g.lineWidth=l;g.stroke(p)};
    const P=f=>{const p=new Path2D(),q={m:(x,y)=>p.moveTo(x,y*w),l:(x,y)=>p.lineTo(x,y*w),q:(a,b,x,y)=>p.quadraticCurveTo(a,b*w,x,y*w),z:()=>p.closePath()};f(q);return p};
    const parts=K.shapes(P);
    for(const s of parts.all)out(s,4.1-2);for(const s of parts.all){g.strokeStyle=LINE;g.lineWidth=2.1;g.stroke(s)}
    if(this.sheath<.98||ghost){K.steel(g,P,parts,w);
      if(!ghost&&this.glint<0){const u=-this.glint/.5,x=lerp(0,K.len+6,u);g.save();g.clip(parts.blade);g.fillStyle='rgba(255,255,255,.95)';g.beginPath();g.moveTo(x-3,-9);g.lineTo(x+1.5,-9);g.lineTo(x-1,9);g.lineTo(x-5.5,9);g.fill();g.restore()}}
    if(!ghost&&this.sheath>.02){const x0=lerp(K.len+4,1.6,smooth(this.sheath));g.save();g.globalAlpha=smooth(this.sheath*3);const s=K.scabbard(P,x0);out(s);cel(g,s,K.case[0],K.case[1],0,-1.1);g.fillStyle='#e9b949';g.strokeStyle=LINE;g.lineWidth=.6;for(const x of[x0+1.5,x0+13,x0+K.len-5]){g.save();g.clip(s);g.fillRect(x,-9,2.6,18);g.strokeRect(x,-9,2.6,18);g.restore()}g.restore()}
    K.hilt(g,P,parts,w);
  }
  tassel(g){const A=this.tas,K=this.K,path=()=>{g.beginPath();g.moveTo(A[0].x,A[0].y);for(let i=1;i<A.length-1;i++)g.quadraticCurveTo(A[i].x,A[i].y,(A[i].x+A[i+1].x)/2,(A[i].y+A[i+1].y)/2);g.lineTo(A[A.length-1].x,A[A.length-1].y)};K.tie(g,A,path)}
}

/* ---- jian: straight, two edges, red tassel ---- */
const grip=(g,x0,x1,w,h,a,b)=>{const p=new Path2D();p.roundRect(Math.min(x0,x1),-h*w,Math.abs(x1-x0),h*2*w,Math.min(1,h*w));return p};
const JIAN={
  len:47,grip:14,tasSeg:2.1,glow:'#bfe9f2',cut:'#6cc4d8',case:['#24504a','#173833'],
  shapes(P){const blade=P(q=>{q.m(1,-2.7);q.l(40,-2.1);q.l(47,0);q.l(40,2.1);q.l(1,2.7);q.z()}),guard=P(q=>{q.m(-1.6,-6.2);q.q(1,-6.4,3.2,-4.6);q.q(1.4,-2.6,3.6,0);q.q(1.4,2.6,3.2,4.6);q.q(1,6.4,-1.6,6.2);q.q(-.4,3,-1.8,0);q.q(-.4,-3,-1.6,-6.2);q.z()}),handle=P(q=>{q.m(-1,-1.7);q.q(-6,-2.3,-11.5,-1.5);q.l(-11.5,1.5);q.q(-6,2.3,-1,1.7);q.z()}),pommel=P(q=>{q.m(-11,-1.8);q.q(-13,-3.6,-15.4,-1.6);q.q(-16.4,0,-15.4,1.6);q.q(-13,3.6,-11,1.8);q.z()});return{blade,guard,handle,pommel,all:[blade,guard,handle,pommel]}},
  steel(g,P,s,w){const f=w>0;g.fillStyle=f?'#f4fafb':'#a9bcc4';g.fill(s.blade);g.fillStyle=f?'#b3c6ce':'#e6f0f3';g.fill(P(q=>{q.m(1,0);q.l(47,0);q.l(40,2.1);q.l(1,2.7);q.z()}));
    g.strokeStyle='#7f98a3';g.lineWidth=.55;g.beginPath();g.moveTo(3,0);g.lineTo(43,0);g.stroke();
    g.strokeStyle='#3d8a8a';g.lineWidth=.6;for(const x of[7,11,15]){g.beginPath();g.moveTo(x-1.3,0);g.lineTo(x,-1.2*w);g.lineTo(x+1.3,0);g.lineTo(x,1.2*w);g.closePath();g.stroke()}},
  hilt(g,P,s,w){cel(g,s.handle,'#8a2f2a','#5f1d1b',0,-.8);g.save();g.clip(s.handle);g.strokeStyle='#e9b949';g.lineWidth=.55;g.beginPath();for(let x=-12;x<0;x+=2.4){g.moveTo(x,-3);g.lineTo(x+2,3)}g.stroke();g.restore();
    for(const p of[s.guard,s.pommel])cel(g,p,'#f3c95b','#bf8a26',-.3,-.8);g.fillStyle='#3fae8c';g.strokeStyle=LINE;g.lineWidth=.5;g.beginPath();g.ellipse(.4,0,1.25,1.5*Math.max(.35,Math.abs(w)),0,0,TAU);g.fill();g.stroke()},
  scabbard:(P,x)=>P(q=>{q.m(x,-3.5);q.l(x+41,-2.9);q.q(x+45,-2.4,x+45,0);q.q(x+45,2.4,x+41,2.9);q.l(x,3.5);q.z()}),
  tie(g,A,path){path();g.strokeStyle=LINE;g.lineWidth=2.4;g.stroke();g.strokeStyle='#d8402f';g.lineWidth=1.2;g.stroke();
    // knot, bead and threads
    const k=A[3],e=A[8],dx=e.x-A[5].x,dy=e.y-A[5].y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;for(const[s,l]of[[LINE,3.4],['#d8402f',1.7]]){g.strokeStyle=s;g.lineWidth=l;g.beginPath();for(const v of[-2.2,-.8,.8,2.2]){g.moveTo(A[5].x,A[5].y);g.quadraticCurveTo(A[6].x-uy*v*.8,A[6].y+ux*v*.8,e.x+ux*5-uy*v*1.3,e.y+uy*5+ux*v*1.3)}g.stroke()}
    g.fillStyle='#3fae8c';g.strokeStyle=LINE;g.lineWidth=.9;g.beginPath();g.arc(k.x,k.y,1.9,0,TAU);g.fill();g.stroke()}
};
PETS.jian={en:'Jian (straight sword)',th:'กระบี่',make:(x,y)=>new Blade(x,y,JIAN),acts:[['swat','Slash','ฟัน'],['leap','Thrust','แทง'],['roll','Whirl','ควง'],['fan','Many blades','แยกร่าง'],['dizzy','Fall over','ร่วง'],['sleep','Sheathe','เก็บเข้าฝัก']]};

/* ---- dao: broad curved sabre with a ring and a scarf ---- */
const DAO={
  len:46,grip:15,tasSeg:2.5,glow:'#ffd9a0',cut:'#f0964a',case:['#7a2a22','#541a15'],
  shapes(P){const blade=P(q=>{q.m(1,-2.6);q.q(18,-2.2,32,-4.6);q.q(38,-6,46,-9.5);q.q(44,-1,37,3.4);q.q(24,6.6,1,3);q.z()}),guard=P(q=>{q.m(-1.4,-5.6);q.q(1.6,-6.4,1.8,0);q.q(1.6,6.4,-1.4,5.6);q.q(-2.6,0,-1.4,-5.6);q.z()}),handle=P(q=>{q.m(-1,-1.9);q.q(-7,-2.4,-12,-.6);q.l(-12.6,2.6);q.q(-7,1.6,-1,1.9);q.z()}),ring=P(q=>{q.m(-12,1);q.q(-12.4,-2.8,-15.6,-2);q.q(-18.6,-.6,-17.2,2.6);q.q(-15,5.2,-12.4,3);q.z()});return{blade,guard,handle,ring,all:[blade,guard,handle,ring]}},
  steel(g,P,s,w){const f=w>0;g.fillStyle=f?'#c3cfd4':'#8d9ea6';g.fill(s.blade);
    // bright ground edge along the belly
    g.save();g.clip(s.blade);g.fillStyle=f?'#f7fbfc':'#dbe6ea';g.fill(P(q=>{q.m(1,1.2);q.q(24,4,36,.6);q.q(42,-3,46,-9.5);q.l(50,8);q.l(1,9);q.z()}));g.restore();
    g.strokeStyle='#7b8f98';g.lineWidth=.8;g.stroke(P(q=>{q.m(5,-1);q.q(19,-.6,33,-3)}));
    g.strokeStyle=LINE;g.lineWidth=.6;g.fillStyle='#e9b949';for(const x of[20,26,32]){g.beginPath();g.ellipse(x,(-2.6-(x-20)*.11)*w,1.05,1.05*Math.max(.3,Math.abs(w)),0,0,TAU);g.fill();g.stroke()}},
  hilt(g,P,s,w){cel(g,s.handle,'#3b4a55','#252f37',0,-.8);g.save();g.clip(s.handle);g.strokeStyle='#8fa3ae';g.lineWidth=.6;g.beginPath();for(let x=-14;x<0;x+=2.2){g.moveTo(x,-3);g.lineTo(x+2,4);g.moveTo(x+2,-3);g.lineTo(x,4)}g.stroke();g.restore();
    cel(g,s.guard,'#f3c95b','#bf8a26',-.3,-.8);cel(g,s.ring,'#f3c95b','#bf8a26',-.3,-.6);g.fillStyle='#4a3420';g.beginPath();g.ellipse(-15,.6*w,1.4,1.5*Math.max(.3,Math.abs(w)),0,0,TAU);g.fill()},
  scabbard:(P,x)=>P(q=>{q.m(x,-3.4);q.q(x+18,-3,x+32,-5.6);q.q(x+40,-8,x+45,-10.6);q.q(x+47,-3,x+38,4.4);q.q(x+24,7.6,x,3.9);q.z()}),
  tie(g,A,path){ // a flat scarf, wider towards the end
    const L=[],R=[];for(let i=0;i<A.length;i++){const a=A[Math.max(0,i-1)],b=A[Math.min(A.length-1,i+1)],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,w=.8+i*.36;L.push([A[i].x-dy/d*w,A[i].y+dx/d*w]);R.unshift([A[i].x+dy/d*w,A[i].y-dx/d*w])}
    const e=A[A.length-1],q=A[A.length-2],p=new Path2D();L.forEach((v,i)=>p[i?'lineTo':'moveTo'](...v));p.lineTo((e.x+q.x)/2,(e.y+q.y)/2);R.forEach(v=>p.lineTo(...v));p.closePath();g.strokeStyle='rgba(255,252,244,.8)';g.lineWidth=3.6;g.stroke(p);g.strokeStyle=LINE;g.lineWidth=1.9;g.stroke(p);cel(g,p,'#d8402f','#a92c22',-.5,-.9)}
};
PETS.dao={en:'Dao (sabre)',th:'ดาบ',make:(x,y)=>new Blade(x,y,DAO),acts:PETS.jian.acts};
