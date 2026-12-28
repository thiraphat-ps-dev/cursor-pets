(function(root){
'use strict';
/* Shared by every pet: projection, rounded shapes, eyes and small effects.
   Each pet is a small 3D skeleton of balls and tapered limbs. A tilted orthographic
   camera projects it, so every heading is drawn from the same pose data.
   World axes: x right, y towards the viewer along the ground, z up. */
const TILT=0.72, S=Math.sin(TILT), C=Math.cos(TILT), TAU=Math.PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const wrap=a=>{a=(a+Math.PI)%TAU;return (a<0?a+TAU:a)-Math.PI};
const px=p=>p[0], py=p=>p[1]*S-p[2]*C;
const add=(p,v,k)=>[p[0]+v[0]*k,p[1]+v[1]*k,p[2]+v[2]*k];
const mix=(p,q,t)=>[lerp(p[0],q[0],t),lerp(p[1],q[1],t),lerp(p[2],q[2],t)];

const LINE='#2f1d18';
function cone(path,p,r1,q,r2){
  const x1=px(p),y1=py(p),x2=px(q),y2=py(q),d=Math.hypot(x2-x1,y2-y1);
  if(d<=Math.abs(r1-r2)+.001){const b=r1>r2;return ball(path,b?p:q,b?r1:r2)}
  const a=Math.atan2(y2-y1,x2-x1),k=Math.acos((r1-r2)/d);
  path.moveTo(x1+Math.cos(a+k)*r1,y1+Math.sin(a+k)*r1);
  path.arc(x1,y1,r1,a+k,a-k+TAU);path.arc(x2,y2,r2,a-k,a+k);path.closePath();
}
function ball(path,p,r){path.moveTo(px(p)+r,py(p));path.arc(px(p),py(p),r,0,TAU);path.closePath()}
const add3=(p,q)=>[p[0]+q[0],p[1]+q[1],p[2]+q[2]],sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]];
const depth=v=>v[1]*C+v[2]*S;
/* flat colour with a crescent of shade, clipped to the shape */
function cel(g,p,base,shade,ox=-1,oy=-1.7){g.fillStyle=shade;g.fill(p);g.save();g.clip(p);g.translate(ox,oy);g.fillStyle=base;g.fill(p);g.restore()}

/* a head: local axes from yaw, pitch and roll, and flat patches lying on its sphere */
function headAxes(hd,yaw,pitch,roll=0){
  const F=[Math.cos(yaw)*Math.cos(pitch),Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch)];
  const r0=[-Math.sin(yaw),Math.cos(yaw),0],u0=[-Math.cos(yaw)*Math.sin(pitch),-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch)],c=Math.cos(roll),s=Math.sin(roll);
  const R=[0,1,2].map(i=>r0[i]*c-u0[i]*s),U=[0,1,2].map(i=>u0[i]*c+r0[i]*s);
  const H=(f,r,u)=>add(add(add(hd,F,f),R,r),U,u);
  const on=(g,a,b,r,fn,min=.08)=>{const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
    const v=[0,1,2].map(i=>F[i]*ca+R[i]*sa),n=[0,1,2].map(i=>v[i]*cb+U[i]*sb);if(depth(n)<min)return;
    const e1=[0,1,2].map(i=>R[i]*ca-F[i]*sa),e2=[0,1,2].map(i=>U[i]*cb-v[i]*sb),q=add(hd,n,r);
    g.save();g.transform(e1[0],py(e1),-e2[0],-py(e2),px(q),py(q));fn();g.restore()};
  return{F,R,U,H,on,hd};
}
/* one eye, drawn in its own flat patch */
function eye(g,o){
  const {sg=1,t=0,open=1,happy=0,dizzy=false,pupil=.45,look=0,k=1,iris=['#2f86d6','#9be2ff'],lid='#f6dfc0',slit=true}=o;
  g.save();g.scale(k,k);
  if(dizzy){g.fillStyle='#fdf6e8';g.beginPath();g.arc(0,0,3,0,TAU);g.fill();g.strokeStyle=LINE;g.lineWidth=.65;g.beginPath();for(let i=0;i<34;i++){const a=i*.42+t*9*sg,r=i*.078;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.stroke();g.restore();return}
  if(open<.22){g.strokeStyle=lid;g.lineCap='round';g.lineWidth=.95;g.beginPath();if(happy>.5)g.arc(0,1.3,2.3,Math.PI*1.12,Math.PI*1.88);else g.arc(0,-1.1,2.3,Math.PI*.12,Math.PI*.88);g.stroke();g.restore();return}
  g.beginPath();g.ellipse(0,0,2.75,2.95*open,0,0,TAU);g.fillStyle=LINE;g.fill();
  g.beginPath();g.ellipse(0,0,2.35,2.55*open,0,0,TAU);g.clip();
  const q=g.createLinearGradient(0,-2.6,0,2.6);q.addColorStop(0,iris[0]);q.addColorStop(1,iris[1]);g.fillStyle=q;g.fillRect(-3,-3,6,6);
  g.fillStyle='#1b1220';g.beginPath();g.ellipse(look,0,slit?lerp(.75,1.75,pupil):lerp(1.4,1.8,pupil),lerp(1.8,2.05,pupil),0,0,TAU);g.fill();
  g.fillStyle='#fff';g.beginPath();g.arc(-.75,-1,.72,0,TAU);g.arc(.85,.95,.34,0,TAU);g.fill();g.restore();
}
function drawFx(g,list){
    for(const e of list){const u=e.t/e.life,x=e.x,y=e.y*S-e.z*C;g.globalAlpha=1-u*u;
      if(e.k==='dust'){g.fillStyle='rgba(150,140,120,.6)';g.beginPath();g.arc(x,y,e.r*(1+u),0,TAU);g.fill()}
      else if(e.k==='z'){const z=2+u*2.4,x2=x+Math.sin(e.t*2.5)*2;g.lineJoin=g.lineCap='round';g.beginPath();g.moveTo(x2-z,y-z);g.lineTo(x2+z,y-z);g.lineTo(x2-z,y+z);g.lineTo(x2+z,y+z);g.strokeStyle='#fff8ea';g.lineWidth=2.6;g.stroke();g.strokeStyle='#4a6d8c';g.lineWidth=1.2;g.stroke()}
      else if(e.k==='heart'){g.save();g.translate(x,y);g.scale(.8+u*.4,.8+u*.4);g.fillStyle='#d8402f';g.beginPath();g.moveTo(0,2.4);g.bezierCurveTo(-4.6,-1,-2,-4,0,-1.6);g.bezierCurveTo(2,-4,4.6,-1,0,2.4);g.fill();g.restore()}
      else if(e.k==='fire'){g.fillStyle=u<.35?'#ffe28a':u<.7?'#f59a35':'#d8402f';g.beginPath();g.arc(x,y,e.r*(1-u*.5),0,TAU);g.fill()}
      else if(e.k==='ripple'){g.strokeStyle='#4f8fb5';g.lineWidth=1;g.beginPath();g.ellipse(x,y,3+u*e.r,(3+u*e.r)*S,0,0,TAU);g.stroke()}
      else if(e.k==='bubble'){g.strokeStyle='#4f8fb5';g.lineWidth=.7;g.fillStyle='rgba(230,246,255,.7)';g.beginPath();g.arc(x+Math.sin(e.t*5)*1.5,y,e.r,0,TAU);g.fill();g.stroke()}
      else if(e.k==='spark'){const r=e.r*(1-u*.6);g.fillStyle=e.c;g.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4+u*2,q=i%2?r*.42:r*1.5;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.closePath();g.fill()}
      else if(e.k==='mist'){g.fillStyle='rgba(207,198,230,.75)';g.beginPath();g.arc(x,y,e.r*(1+u*.8),0,TAU);g.fill()}
      else if(e.k==='note'){const x2=x+Math.sin(e.t*4+e.r)*2;g.strokeStyle=g.fillStyle=e.c;g.lineWidth=1.1;g.lineCap='round';g.beginPath();g.moveTo(x2+1.4,y);g.lineTo(x2+1.4,y-6);g.lineTo(x2+3.8,y-4.6);g.stroke();g.beginPath();g.ellipse(x2,y,1.7,1.3,-.4,0,TAU);g.fill()}
      else if(e.k==='pow'){g.strokeStyle='#d8402f';g.lineWidth=1.1;g.lineCap='round';g.beginPath();for(let i=0;i<6;i++){const a=i/6*TAU+.3,r=4+u*5;g.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);g.lineTo(x+Math.cos(a)*(r+2.6),y+Math.sin(a)*(r+2.6))}g.stroke()}
    }
    g.globalAlpha=1;
    // what the pet says, in a small bubble
    for(const e of list)if(e.k==='say'){const u=e.t/e.life,k=Math.min(1,u*9,(1-u)*7),x=e.x,y=e.y*S-e.z*C;g.save();g.translate(x,y);g.scale(k||.01,k||.01);g.font='700 7px "Leelawadee UI","Noto Sans Thai",system-ui,sans-serif';g.textAlign='center';const w=g.measureText(e.w).width/2+4;
      g.beginPath();g.roundRect(-w,-13,w*2,11,5);g.moveTo(-2.4,-2.6);g.lineTo(0,1);g.lineTo(2.4,-2.6);g.lineJoin='round';g.strokeStyle=LINE;g.lineWidth=1.8;g.stroke();g.fillStyle='#fffdf6';g.fill();g.fillStyle=LINE;g.fillText(e.w,0,-4.8);g.restore()}
}
function stars(g,cx,cy,t,r0=12){for(let i=0;i<4;i++){const a=t*4.5+i*TAU/4,x=cx+Math.cos(a)*r0,y=cy+Math.sin(a)*4;
  g.beginPath();for(let j=0;j<10;j++){const r=j%2?1.1:2.6,b=j/10*TAU-Math.PI/2;g.lineTo(x+Math.cos(b)*r,y+Math.sin(b)*r)}g.closePath();g.lineJoin='round';g.strokeStyle=LINE;g.lineWidth=1;g.stroke();g.fillStyle='#f2b632';g.fill()}}
function stepFx(list,dt){for(const e of list){e.t+=dt;e.x+=e.vx*dt;e.y+=e.vy*dt;e.z+=e.vz*dt}return list.filter(e=>e.t<e.life)}
const fxAt=(k,x,y,z,life,o)=>({k,x,y,z,vx:0,vy:0,vz:0,t:0,life,r:1,...o});
/* pets register here: id -> {en, th, make(x,y), acts} */
const PETS={};
const sayOf=c=>((c.id&&PETS[c.id].say)||['Hi','ไง'])[root.CursorPets.lang==='th'?1:0];
/* One target pose per behaviour. Feet: front-left, front-right, back-left, back-right.
   w = how much a foot follows the pose instead of staying planted on the ground. */
const BASE={hipZ:12.6,chZ:13.2,len:7.8,bend:0,roll:0,hF:7.6,hZ:8.6,hyaw:0,hpitch:0,hroll:0,
  tailP:.95,tailC:.05,tailY:0,sway:.10,open:1,happy:0,pupil:.45,ear:0,w:[0,0,0,0],
  f:[[8,-3.6,0],[8,3.6,0],[-8,-3.9,0],[-8,3.9,0]]};
const pose=o=>({...BASE,...o});
const POSES={
  follow:pose({}),
  sit:pose({hipZ:7.6,chZ:14.2,len:4.6,hF:3.4,hZ:10.6,tailP:-.15,tailC:.02,tailY:.3,sway:.05,w:[1,1,1,1],
    f:[[6.6,-2.7,0],[6.6,2.7,0],[2.2,-6.6,0],[2.2,6.6,0]]}),
  sleep:pose({hipZ:6.9,chZ:6.4,len:7,bend:1.75,hF:7,hZ:1.6,hpitch:-.12,hroll:.22,tailP:-.35,tailC:.05,tailY:-.27,sway:.012,open:0,ear:.25,w:[1,1,1,1],
    f:[[3,11,0],[7,9,0],[-3,9,0],[-1,11,0]]}),
  stretch:pose({hipZ:13.6,chZ:6.6,len:9.6,hF:7.5,hZ:4.6,hpitch:.28,tailP:1.35,tailC:.1,open:.0,happy:1,ear:.35,w:[1,1,1,1],
    f:[[21,-4,0],[21,4,0],[-8.5,-4,0],[-8.5,4,0]]}),
  crouch:pose({hipZ:10.2,chZ:7.2,len:7,hF:8,hZ:4,tailP:.1,tailC:.03,sway:.22,pupil:1,w:[1,1,1,1],
    f:[[9.5,-4,0],[9.5,4,0],[-4.5,-5,0],[-4.5,5,0]]}),
  leap:pose({hipZ:12,chZ:14,len:10,hF:8.5,hZ:5.5,tailP:.25,tailC:-.02,sway:.03,pupil:1,ear:.3,w:[1,1,1,1],
    f:[[21,-3.4,9],[21,3.4,11],[-19,-3.6,5],[-19,3.6,4]]}),
  roll:pose({hipZ:7.6,chZ:7.6,len:6,hF:7.4,hZ:2.2,hpitch:-.2,tailP:.1,tailC:.06,tailY:.24,open:0,happy:1,w:[1,1,1,1],
    f:[[8,-3.4,-1.5],[8,3.4,-1.5],[-1.5,-4,-2.5],[-1.5,4,-2.5]]}),
  hang:pose({hipZ:9.5,chZ:23.5,len:1.6,hF:4,hZ:7.6,hpitch:.18,tailP:-1.0,tailC:.12,sway:.16,pupil:.95,ear:.2,w:[1,1,1,1],
    f:[[6.5,-2.4,44],[6.5,2.4,44],[3.5,-4.6,-3],[3.5,4.6,-1.5]]}),
  dizzy:pose({hipZ:7.6,chZ:14,len:4.6,hF:3.4,hZ:10.4,tailP:0,tailY:.14,sway:.05,ear:.6,w:[1,1,1,1],
    f:[[6.6,-4.2,0],[6.6,4.2,0],[3,-7,0],[3,7,0]]}),
  fall:pose({hipZ:7.4,chZ:7.2,len:8.4,roll:1.42,hF:8.4,hZ:1.5,tailP:0,tailC:.02,tailY:.1,sway:.03,ear:.6,w:[1,1,1,1],
    f:[[12,-3.6,-3.5],[9,3.6,-3.5],[-12,-3.8,-3.5],[-9,3.8,-3.5]]})
};
const NUM=Object.keys(BASE).filter(k=>typeof BASE[k]==='number');

class Quad{
  constructor(x,y,K=CAT){
    this.K=K;this.box={w:170,h:170,up:105};
    this.x=x;this.y=y;this.alt=0;this.th=1.1;this.v=0;this.yawRate=0;this.phase=0;this.t=Math.random()*9;
    this.P=JSON.parse(JSON.stringify(K.poses.sit));
    this.mode='sit';this.mt=0;this.idle=0;this.side=1;
    this.legs=[0,1,2,3].map(i=>{const h=this.home(i);return{x:h[0],y:h[1],z:0,st:-1,sx:0,sy:0}});
    this.sw=null;this.groomT=0;this.nextGroom=5;this.rv=0;this.swing=0;this.swingV=0;this.pet=0;
    this.blink=2;this.blinkT=0;this.earT=[0,0];this.fx=[];this.zz=0;this.squash=0;this.look=[0,0];
  }
  home(i){const f=BASE.f[i],c=Math.cos(this.th),s=Math.sin(this.th);const a=f[0]*(this.K.reach||1),b=f[1]*(this.K.stance||1);return[this.x+c*a-s*b,this.y+s*a+c*b]}
  set(m){if(this.mode!==m){this.mode=m;this.mt=0}}
  ground(){return this.mode==='follow'||this.mode==='sit'}
  act(n,m){
    if(this.mode==='hang')return;
    if(n==='swat'){if(this.ground())this.startSwat(m);else if(this.mode==='sleep')this.set('stretch')}
    else if(n==='leap'){if(this.ground()||this.mode==='sleep'){this.goal=null;this.set('crouch')}}
    else if(n==='roll')this.spin(9*(Math.cos(this.th)>0?1:-1));
    else if(n==='groom'){this.set('sit');this.groomT=3}
    else if(n==='dance'){if(!this.ground()&&this.mode!=='sleep')return;this.set('sit');this.groomT=0;this.sw=null;this.dance=5}
    else if(n==='say')this.say=1.5;
    else if(n==='sleep'){this.dance=0;this.set('sleep');this.idle=30;this.sleepAt=[m.x,m.y]}
    else if(n==='dizzy'){if(this.mode!=='fall')this.set('dizzy')}
    else this.set(n);
  }
  startSwat(m){
    const a=wrap(Math.atan2(m.y-this.y,m.x-this.x)-this.th);
    this.groomT=0;this.sw={t:0,i:a>=0?1:0};this.idle=0;
  }
  spin(k){
    if(['hang','leap','crouch','fall','dizzy'].includes(this.mode))return;
    this.set('roll');this.rv=clamp(this.rv+k,-15,15);this.idle=0;
  }
  puff(n,x,y){for(let i=0;i<n;i++){const a=Math.random()*TAU;this.fx.push({k:'dust',x,y,z:1,vx:Math.cos(a)*22,vy:Math.sin(a)*22,vz:9,t:0,life:.45,r:1.6+Math.random()*1.6})}}

  update(dt,m){
    this.t+=dt;this.mt+=dt;
    const P=this.P,dx=m.x-this.x,dy=m.y-this.y,dist=Math.hypot(dx,dy)||1,aim=Math.atan2(dy,dx);
    if(m.moved)this.idle=0;else this.idle+=dt;
    const oldTh=this.th;let rate=9,want=0,turn=0;
    const turnTo=(a,k)=>{turn=clamp(wrap(a-this.th)*k,-8,8)};

    switch(this.mode){
      case 'sit':
        if(this.dance>0){this.idle=0;this.v=0;turnTo(Math.PI/2+Math.sin(this.t*2.6)*1.15,9);break}
        if(dist>46){this.set('follow');this.groomT=0;break}
        this.v*=Math.exp(-dt*14);
        // settle to a three-quarter view so the face stays visible
        if(this.mt>.15&&!this.sw&&!this.hold)turnTo(clamp(Math.abs(wrap(aim-Math.PI/2)),0,.95)*Math.sign(wrap(aim-Math.PI/2)||1)+Math.PI/2,2.2);
        if(this.groomT>0)this.groomT-=dt;
        else if(this.idle>this.nextGroom){this.groomT=2.8;this.nextGroom=99}
        if(this.idle>11&&this.groomT<=0){this.set('sleep');this.sleepAt=[m.x,m.y]}
        if(this.idle<.1)this.nextGroom=3.5+Math.random()*2;
        break;
      case 'follow':{
        const gap=dist-29;
        want=gap>0?clamp(gap*4.2,0,this.K.fast||270):0;if(want<9&&gap<9)want=0;
        const err=wrap(aim-this.th);
        if(want>0||Math.abs(err)>1.3)turnTo(aim,9);
        want*=Math.max(.06,Math.cos(clamp(err*1.15,-1.57,1.57)));
        const was=this.v;this.v+=clamp(want-this.v,-900*dt,(this.K.fast||420)*dt);
        if(was>150&&want<110&&Math.random()<dt*22)this.puff(1,this.legs[2].x,this.legs[2].y);
        if(this.v<3&&this.mt>.5&&(this.still=(this.still||0)+dt)>.55){this.still=0;this.set('sit')}
        if(this.v>=3)this.still=0;
        break}
      case 'sleep':{
        rate=3.4;this.v=0;this.side=Math.cos(this.th)>=0?1:-1;
        turnTo(this.side>0?-.1:Math.PI+.1,1.6);
        this.zz-=dt;if(this.zz<0&&this.mt>1.6){this.zz=1.25;const h=this.headPos||[this.x,this.y,8];this.fx.push({k:'z',x:h[0]+4,y:h[1],z:h[2]+9,vx:5,vy:0,vz:9,t:0,life:2.4,r:1})}
        const sa=this.sleepAt||[m.x,m.y];
        if(this.mt>.8&&dist>50&&Math.hypot(m.x-sa[0],m.y-sa[1])>25)this.set('stretch');
        break}
      case 'stretch':this.v=0;rate=7;if(this.mt>1.25)this.set(dist>46?'follow':'sit');break;
      case 'crouch':
        this.v*=Math.exp(-dt*18);turnTo(aim,12);rate=14;
        if(this.mt>.42){
          const d=clamp(dist-20,14,190),a=dist>34?aim:this.th;
          this.lp={x0:this.x,y0:this.y,x1:this.x+Math.cos(a)*d,y1:this.y+Math.sin(a)*d,T:.32+d*.0016,h:12+d*.11};
          this.th=a;this.set('leap')}
        break;
      case 'leap':{
        rate=17;const l=this.lp,u=clamp(this.mt/l.T,0,1);
        this.x=lerp(l.x0,l.x1,u);this.y=lerp(l.y0,l.y1,u);this.alt=4*l.h*u*(1-u);
        if(u>=1){this.alt=0;this.squash=1;this.puff(6,this.x,this.y);this.plant();this.set('follow');this.startSwat(m)}
        break}
      case 'roll':{
        rate=13;this.v=0;
        if(Math.abs(this.rv)>5.5)this.rv*=Math.exp(-dt*1.5);
        const before=P.roll;P.roll+=this.rv*dt;
        this.x-=Math.sin(this.th)*this.rv*dt*7;this.y+=Math.cos(this.th)*this.rv*dt*7;
        if(Math.abs(this.rv)<=5.6&&this.mt>.35&&Math.floor(before/TAU)!==Math.floor(P.roll/TAU)){
          P.roll=0;this.rv=0;this.plant();this.set('follow')}
        break}
      case 'hang':{
        rate=15;this.v=0;turnTo(Math.PI/2+clamp(-this.swing*1.5,-.7,.7)+.35,6);
        this.swingV+=(-this.swing*70-this.swingV*3.2-(m.vx||0)*.11)*dt;this.swingV=clamp(this.swingV,-9,9);
        this.swing=clamp(this.swing+this.swingV*dt,-1.25,1.25);
        const c=Math.cos(this.th),s=Math.sin(this.th),k=1-Math.exp(-dt*(10+this.mt*60));
        this.alt=lerp(this.alt,9,k);
        this.x=lerp(this.x,m.x-c*6.5,k);this.y=lerp(this.y,m.y+(44+9)*C/S-s*6.5,k);
        break}
      case 'dizzy':this.v*=Math.exp(-dt*12);turnTo(1.2,3);if(this.mt>1.5)this.set('fall');break;
      case 'fall':this.v=0;rate=8;turnTo(Math.cos(this.th)>=0?.12:-.12+Math.PI,2);if(this.mt>2.3){this.set('follow');this.plant()}break;
    }
    if(this.mode!=='hang'){this.swing*=Math.exp(-dt*10);this.swingV=0;
      if(this.mode!=='leap'&&this.alt>0){this.fallV=(this.fallV||0)+620*dt;this.alt-=this.fallV*dt;if(this.alt<=0){this.alt=0;this.fallV=0;this.squash=1;this.puff(5,this.x,this.y);this.plant()}}
    }else this.fallV=0;

    this.th=wrap(this.th+turn*dt);
    this.yawRate=lerp(this.yawRate,wrap(this.th-oldTh)/dt,1-Math.exp(-dt*12));
    if(this.mode==='follow'||this.mode==='sit'){this.x+=Math.cos(this.th)*this.v*dt;this.y+=Math.sin(this.th)*this.v*dt}
    this.squash*=Math.exp(-dt*9);

    // pose blending
    const q=this.K.poses[this.mode],k=1-Math.exp(-dt*rate),run=smooth((this.v-95)/90);
    const Q={};for(const n of NUM)Q[n]=q[n];
    const w=q.w.slice(),f=q.f.map(a=>a.slice());
    if(this.mode==='follow'){
      const b=Math.sin(this.phase*TAU);
      Q.bend=clamp(this.yawRate*.1,-.6,.6);
      Q.tailP=lerp(q.tailP,this.K.runTail,run);Q.hF+=run*2;Q.hZ-=run*3.4;Q.ear=run*.35;
      Q.hipZ+=run*b*2.6;Q.chZ-=run*b*2.6;Q.len+=run*(Math.cos(this.phase*TAU)*1.6+.6);
      Q.pupil=.45+run*.4;
    }
    if(this.mode==='sleep'){const br=Math.sin(this.t*1.9)*.35;Q.hipZ+=br;Q.chZ+=br;Q.bend*=this.side;Q.tailY*=this.side;Q.hroll*=this.side;for(const a of f)a[1]*=this.side}
    if(this.mode==='crouch'&&this.mt>.1)f.forEach(a=>a[1]+=0),Q.bend=Math.sin(this.mt*38)*.22;
    if(this.mode==='dizzy'){Q.hyaw=Math.sin(this.t*7)*.4;Q.hroll=Math.cos(this.t*7)*.35;Q.bend=Math.sin(this.t*7)*.25}
    if(this.mode==='hang'){f[2][2]+=Math.sin(this.t*11)*2;f[3][2]-=Math.sin(this.t*11)*2}
    if(this.mode==='fall'){f[2][0]+=Math.sin(this.t*16)*.8}

    // look at the pointer
    if(['follow','sit','crouch','hang','leap'].includes(this.mode)){
      const lim=this.mode==='sit'?1.15:.8;
      let ly=this.mode==='hang'?0:clamp(wrap(aim-this.th),-lim,lim);
      let lp=this.mode==='hang'?.35:clamp(Math.atan2(4-24,dist)*.4,-.3,0)+(this.mode==='sit'?.36:.12);
      if(dist<14&&this.mode!=='hang'){ly=0;lp=.15}
      Q.hyaw+=ly;Q.hpitch+=lp;Q.hroll+=clamp(ly,-1,1)*.1;
    }
    if(this.dance>0){this.dance-=dt;if(this.mode!=='sit')this.dance=0;
      else{const a=this.t*8.5,h=Math.abs(Math.sin(a));Q.chZ+=h*3.4;Q.hipZ+=(1-h)*2.4;Q.hZ+=h*1.2;Q.hroll+=Math.sin(a)*.34;Q.hyaw*=.3;Q.bend+=Math.sin(a)*.26;Q.tailY+=Math.sin(a)*.12;Q.happy=1;if(Math.sin(a*.25)>0)Q.open=0;w[0]=w[1]=1;const i=Math.sin(a)>0?0:1;f[i][2]+=h*7;f[i][0]+=h*2;if(this.K.two)this.flap=h*.9;
        if(Math.random()<dt*2.6){const n=this.headPos||[this.x,this.y,20];this.fx.push(fxAt('note',n[0]+(Math.random()-.5)*26,n[1],n[2]+5,1.3,{vz:13,r:Math.random()*6,c:['#d8402f','#2f86d6','#3f9f6a','#c98a12'][Math.random()*4|0]}))}}
      if(this.dance<=0&&this.K.two)this.flap=0}
    // call out: head up, and the word in a bubble
    if(this.say>0){if(this.say===1.5){const n=this.headPos||[this.x,this.y,20];this.fx.push(fxAt('say',n[0],n[1],n[2]+13,1.5,{w:sayOf(this)}))}this.say-=dt;Q.hpitch+=Math.min(1,this.say*3)*(this.K.howl?.75:.42);Q.hyaw*=.4}
    if(this.doze){Q.open=0;Q.hpitch-=.12}
    // head down to eat, or up to call
    if(this.nod){Q.hpitch-=this.nod*.55;Q.hyaw*=.3;if(this.nod>0){Q.hZ-=this.nod*6;Q.hF+=this.nod*3}}
    // stroking the cat while it sits or sleeps
    const over=dist<17&&m.speed>12&&m.speed<900&&(this.mode==='sit'||this.mode==='sleep');
    this.pet=clamp(this.pet+(over?dt*2:-dt*.9),0,1.4);
    if(this.pet>.6){Q.open=0;Q.happy=1;Q.hpitch=.22;Q.hroll=Math.sin(this.t*3)*.16;this.groomT=0;
      if(Math.random()<dt*1.6){const h=this.headPos;this.fx.push({k:'heart',x:h[0]+(Math.random()-.5)*14,y:h[1],z:h[2]+9,vx:0,vy:0,vz:11,t:0,life:1.3,r:1})}}
    if(this.groomT>0&&this.mode==='sit'&&!this.K.wash){Q.hroll=.45*Math.sin(Math.min(1,(2.9-this.groomT)*4)*1.57);Q.pupil=1}
    else if(this.groomT>0&&this.mode==='sit'){
      const l=Math.sin(this.t*9);w[1]=1;f[1]=[14.6,1.2,15.2+l*1.5];Q.hpitch=-.08+l*.12;Q.hyaw=.12;Q.hroll=.12;Q.open=0;Q.happy=0;
    }
    for(const n of NUM){if(n==='roll'&&this.mode==='roll')continue;P[n]+=(Q[n]-P[n])*k}
    for(let i=0;i<4;i++){P.w[i]+=(w[i]-P.w[i])*k;for(let j=0;j<3;j++)P.f[i][j]+=(f[i][j]-P.f[i][j])*k}

    // swat overlay: raise, slap, return
    if(this.sw){
      const s=this.sw;s.t+=dt;const T=.42,u=s.t/T,i=s.i,sg=i?1:-1;
      const a=clamp(wrap(aim-this.th),-1,1),r=clamp(dist-6,13,22);
      const up=[11,sg*5.5,20],hit=[Math.cos(a)*r+3,Math.sin(a)*r,s.z||1.5];
      const p=u<.38?up:hit,kk=1-Math.exp(-dt*(u<.38?26:44));
      if(u<.78){P.w[i]+=(1-P.w[i])*kk;for(let j=0;j<3;j++)P.f[i][j]+=(p[j]-P.f[i][j])*kk}
      if(u>.5&&!s.hit){s.hit=1;this.fx.push({k:'pow',x:m.x,y:m.y,z:0,vx:0,vy:0,vz:0,t:0,life:.28,r:1})}
      if(u>=1)this.sw=null;
    }
    this.stepLegs(dt);

    // blink and ears
    this.blink-=dt;if(this.blink<0){this.blink=1.8+Math.random()*3.5;this.blinkT=.16}
    this.blinkT=Math.max(0,this.blinkT-dt);
    for(let i=0;i<2;i++){this.earT[i]=Math.max(0,this.earT[i]-dt);if(Math.random()<dt*.22)this.earT[i]=.3}
    this.fx=stepFx(this.fx,dt);
  }
  /* ---- what the pilot needs from any pet ---- */
  get calm(){return this.mode==='sleep'&&this.mt>2}
  get canShake(){return this.mode!=='dizzy'&&this.mode!=='fall'}
  get canGrab(){return!['fall','dizzy','leap'].includes(this.mode)}
  near(m){return Math.hypot(m.x-this.x,m.y-this.y)<=62}
  on(m){return Math.hypot(m.x-this.x,m.y-this.y)<17}
  shift(dx,dy){this.x+=dx;this.y+=dy;this.plant()}
  enter(x,y,th){this.x=x;this.y=y;this.th=th;this.alt=0;this.v=0;this.sw=null;this.rv=0;this.P.roll=0;this.mode='follow';this.mt=0;this.plant()}
  grab(){this.sw=null;this.set('hang')}
  // let go: drop a little further down the screen, starting from exactly where it hung
  drop(maxY){if(this.mode!=='hang')return;const k=Math.max(0,Math.min(14,(maxY-this.y)*S/C));this.alt+=k;this.y+=k*C/S;this.set('follow')}
  plant(){this.legs.forEach((l,i)=>{const h=this.home(i);l.x=h[0];l.y=h[1];l.z=0;l.st=-1})}
  stepLegs(dt){
    const v=this.v,P=this.P,c=Math.cos(this.th),s=Math.sin(this.th);
    // walk, trot, gallop: stride length, share of the cycle on the ground, order of the feet
    const g=v<48?{L:23,d:.62,o:[.25,.75,0,.5]}:v<130?{L:36,d:.5,o:[.5,0,0,.5]}:{L:66,d:.36,o:[.5,.6,0,.1]};
    const dp=v*dt/g.L,moving=v>6;if(moving)this.phase=(this.phase+dp)%1;
    const busy=this.legs.some(l=>l.st>=0);
    this.legs.forEach((l,i)=>{
      const h=this.home(i);
      if(P.w[i]>.92){l.x=h[0];l.y=h[1];l.z=0;l.st=-1;return}
      if(moving){
        l.st=-1;const p=(this.phase+g.o[i])%1,sf=1-g.d;
        if(p<sf){
          const lead=g.d*g.L*.5,tx=h[0]+c*lead,ty=h[1]+s*lead,r=clamp(dp/Math.max(sf-p,.0001),0,1);
          l.x+=(tx-l.x)*r;l.y+=(ty-l.y)*r;l.z=Math.sin(p/sf*Math.PI)*(3+Math.min(v,150)*.02);
        }else l.z*=Math.exp(-dt*40);
        const ex=l.x-h[0],ey=l.y-h[1],e=Math.hypot(ex,ey);if(e>15){l.x=h[0]+ex*15/e;l.y=h[1]+ey*15/e}
      }else if(l.st>=0){
        l.st+=dt/.15;const u=smooth(l.st);l.x=lerp(l.sx,h[0],u);l.y=lerp(l.sy,h[1],u);l.z=Math.sin(Math.min(l.st,1)*Math.PI)*3;
        if(l.st>=1){l.st=-1;l.z=0}
      }else{
        l.z*=Math.exp(-dt*30);
        if(!busy&&Math.hypot(l.x-h[0],l.y-h[1])>2.6&&!this.legs.some(o=>o.st>=0)){l.st=0;l.sx=l.x;l.sy=l.y}
      }
    });
  }

  draw(g){
    const P=this.P,th=this.th,c=Math.cos(th),s=Math.sin(th),sq=this.squash;
    const hipZ=P.hipZ-sq*3.5,chZ=P.chZ-sq*4.5,zc=(hipZ+chZ)/2;
    const bob=this.mode==='follow'&&this.v>6?Math.sin(this.phase*TAU*2)*.55+smooth((this.v-130)/60)*(1.5+Math.sin(this.phase*TAU+1)*2):0;
    const cr=Math.cos(P.roll),sr=Math.sin(P.roll),alt=this.alt;
    const W=(a,b,z)=>{z-=zc;const b2=b*cr+z*sr,z2=-b*sr+z*cr;return[this.x+c*a-s*b2,this.y+s*a+c*b2,zc+z2+alt+bob]};
    const hb=P.bend/2,cb=Math.cos(hb),sb=Math.sin(hb),L=P.len;
    const mid=W(0,0,zc+.3),chest=W(L*cb,L*sb,chZ),hip=W(-L*cb,L*sb,hipZ);
    const na=P.bend*1.1;
    const hd=W(L*cb+Math.cos(na)*P.hF,L*sb+Math.sin(na)*P.hF,chZ+P.hZ);hd[2]=Math.max(hd[2],alt+8.4);
    this.headPos=hd;
    // head axes
    const yaw=th+na+P.hyaw*Math.cos(P.roll),pi=P.hpitch,ph=P.roll+P.hroll;
    const F=[Math.cos(yaw)*Math.cos(pi),Math.sin(yaw)*Math.cos(pi),Math.sin(pi)];
    const r0=[-Math.sin(yaw),Math.cos(yaw),0],u0=[-Math.cos(yaw)*Math.sin(pi),-Math.sin(yaw)*Math.sin(pi),Math.cos(pi)];
    const R=[0,1,2].map(i=>r0[i]*Math.cos(ph)-u0[i]*Math.sin(ph)),U=[0,1,2].map(i=>u0[i]*Math.cos(ph)+r0[i]*Math.sin(ph));
    const H=(f,r,u)=>add(add(add(hd,F,f),R,r),U,u);
    const key=p=>(p[1]-mid[1])*C+(p[2]-mid[2])*S;
    const groups=[];

    // body
    {const p=new Path2D();const K=this.K,q=K.fat||1,B=(K.barrel||[7.7,7.3,7.1]).map(r=>r*q);cone(p,hip,B[0],mid,B[1]);cone(p,mid,B[1],chest,B[2]);const o=W(0,0,zc),v=n=>sub(n,o),side=v(W(0,1,zc)),up=v(W(0,0,zc+1));
      // long fur: tufts all over the outline
      if(K.fluff)for(let i=0;i<5;i++)for(let j=0;j<7;j++){const a=(j+(i%2)*.5)/7*TAU,r=lerp(B[0],B[2],i/4)*.9,c2=Math.cos(a)*r,s2=Math.sin(a)*r;ball(p,mix(hip,chest,i/4).map((e,n)=>e+side[n]*c2+up[n]*s2),K.fluff)}
      groups.push({k:0,p,kind:'body',hip,chest,side,up,B,pos:u=>u<.5?mix(hip,mid,u*2):mix(mid,chest,u*2-1)});
      // hair down to the floor
      if(K.skirt)for(const sg of[-1,1]){const h=new Path2D(),hair=new Path2D();for(let i=0;i<8;i++){const u=-.12+i*.17,m=mix(hip,chest,u),a=add(m,side,sg*(5-Math.abs(u-.5)*1.6)),b=add(mix(hip,chest,u-.1+Math.sin(this.t*5+i)*.02),side,sg*7);b[2]=Math.max(alt+1,m[2]-[9,11.5,10,12.5,10.5,12.5,10,8.5][i]);cone(h,a,3.2,b,.7);hair.moveTo(px(a),py(a));hair.lineTo(px(b),py(b))}groups.push({k:(side[1]*sg*C+side[2]*sg*S)*40+(side[1]*sg>=0?6:-6),p:h,hair,kind:'skirt'})}}
    // legs
    for(let i=0;i<4;i++){
      if(this.K.two&&i<2)continue;
      const front=i<2,sg=i%2?1:-1,l=this.legs[i],w=P.w[i],f=P.f[i];
      const wd=this.K.stance||1,J=front?W(L*cb+.6-sb*sg*3.6*wd,L*sb+cb*sg*3.6*wd,chZ-2.2):W(-L*cb+.4+sb*sg*3.9*wd,L*sb+cb*sg*3.9*wd,hipZ-1.4);
      const fw=W(f[0],f[1],f[2]+2.3);fw[2]=Math.max(fw[2],alt+2.3);
      const pl=[l.x,l.y,l.z+2.3+alt];let foot=mix(pl,fw,w);
      const dx=foot[0]-J[0],dy=foot[1]-J[1],dz=foot[2]-J[2],d=Math.hypot(dx,dy,dz)||1,seg=(front?6.9:7.3)*(this.K.leg||1),lr=this.K.limb||1;
      const bend=Math.sqrt(Math.max(0,seg*seg-d*d/4)),sgn=front?-1:1;
      // knee direction: forward or back, made perpendicular to the leg
      let b=[c*sgn,s*sgn,front?0:.25];const dot=(b[0]*dx+b[1]*dy+b[2]*dz)/d;
      b=[b[0]-dx/d*dot,b[1]-dy/d*dot,b[2]-dz/d*dot];const bl=Math.hypot(...b)||1;
      const knee=[J[0]+dx/2+b[0]/bl*bend,J[1]+dy/2+b[1]/bl*bend,Math.max(alt+2.4,J[2]+dz/2+b[2]/bl*bend)];
      const toe=add(foot,[c,s,0],w>.5&&f[2]>4?0:1.5);
      const p=new Path2D();cone(p,J,(front?3.9:5.4)*lr,knee,(front?3:3.5)*lr);cone(p,knee,(front?3:3.5)*lr,foot,2.6);if(this.K.cuff)ball(p,add(foot,[0,0,1],2.6),this.K.cuff);cone(p,foot,2.7,toe,2.6);
      const ay=(J[1]+foot[1])/2-mid[1],az=Math.max(0,foot[2]-mid[2]);
      groups.push({k:ay*C+az*S+(foot[1]-mid[1]>0?.3:0),p,i,kind:'leg',J,foot,knee});
    }
    // tail
    {const p=new Path2D();let a=th+Math.PI-hb,e=P.tailP;let q=add(hip,[Math.cos(a),Math.sin(a),0],5.2);q[2]+=2;const pts=[q];
      for(let i=0;i<9;i++){const sl=this.K.tailSeg;a+=P.tailY+Math.sin(this.t*this.K.wag-i*this.K.wagLag)*P.sway-clamp(this.yawRate*.03,-.16,.16);e+=P.tailC+(i>5&&P.tailP>.5?-.22:0);
        const n=[q[0]+Math.cos(a)*Math.cos(e)*sl,q[1]+Math.sin(a)*Math.cos(e)*sl,Math.max(alt+2,q[2]+Math.sin(e)*sl)];cone(p,q,this.K.tailR(i),n,this.K.tailR(i+1));q=n;pts.push(n)}
      const m=pts[5];groups.push({k:(m[1]-mid[1])*C+Math.max(0,m[2]-mid[2])*S*.4,p,kind:'tail',a:pts[0],b:pts[3],pts})}
    // head
    {const p=new Path2D(),neck=new Path2D(),n1=mix(chest,hd,.5);{const q=this.K.neckR||1;cone(neck,chest,6.3*q,n1,5.9*q);if(this.K.longNeck)cone(neck,n1,5.9*q,hd,5.9*q*this.K.longNeck);if(this.K.mane){const c0=mix(chest,hd,this.K.maneAt||.36),m=this.K.mane;ball(neck,c0,m);for(let i=0;i<9;i++){const a=i/9*TAU;ball(neck,add(add(c0,R,Math.cos(a)*m*.86),U,Math.sin(a)*m*.86),m*.36)}}}
      this.K.skull(p,hd,H);
      const ears=[-1,1].map(sg=>{const tw=this.earT[sg<0?0:1]>0?Math.sin(this.earT[sg<0?0:1]*42)*.8:0,back=P.ear;
        const{A,B,T,m1,m2}=this.K.ear(H,sg,back,tw),ctr=mix(mix(A,B,.5),T,.33),e=new Path2D();e.moveTo(px(A),py(A));
        e.quadraticCurveTo(px(m1),py(m1),px(T),py(T));e.quadraticCurveTo(px(m2),py(m2),px(B),py(B));e.closePath();
        const inn=new Path2D(),q=v=>mix(ctr,v,.58),off=v=>add(v,F,.8);[A,T,B].forEach((v,i)=>{v=off(q(v));inn[i?'lineTo':'moveTo'](px(v),py(v))});inn.closePath();
        return{e,inn,sg,k:(ctr[1]-hd[1])*C+(ctr[2]-hd[2])*S}});
      // a bigger or smaller head on the same body
      const hs=this.K.head||1,M=hs===1?null:new DOMMatrix([hs,0,0,hs,px(hd)*(1-hs),py(hd)*(1-hs)]),fit=a=>{if(!M)return a;const b=new Path2D();b.addPath(a,M);return b};
      groups.push({k:key(hd)*(['sleep'].includes(this.mode)?0:1)+(this.mode==='sleep'?20:0),p:fit(p),raw:p,hs,kind:'head',neck,ears,line:ears.map(e=>fit(e.e)),n1,hd,chest});
      // horns, shells, trunks and wings, in the same space as the body or the (scaled) head
      const K=this.K,b=groups[0],hk=groups[groups.length-1].k,x={H:(a,c2,u)=>H(a*hs,c2*hs,u*hs),hd,hk,F,R,alt,t:this.t,...b,k:0,lift:['leap','hang','dizzy'].includes(this.mode)?1:0};
      if(K.wing)for(const sg of[-1,1]){const go=this.flap?1:this.mode==='sleep'?0:['leap','hang','fall','dizzy'].includes(this.mode)?1:smooth((this.v-110)/60),fl=go*(.75+Math.sin(this.t*30)*.6),w=new Path2D(),s0=add(add(mix(hip,chest,.82),b.side,sg*(b.B[1]-1.6)),b.up,1.6),s1=add(add(add(mix(hip,chest,.05-go*.1),b.side,sg*(b.B[1]-.6+fl*8)),b.up,-2.6+fl*10),[0,0,1],0);cone(w,s0,3.6,s1,2);groups.push({k:(b.side[1]*C+b.side[2]*S)*sg*12+1,p:w,c:K.wing,kind:'part'})}
      if(K.parts)for(const o of K.parts.call(K,x))groups.push({...o,kind:'part'});
      if(this.wear)for(const o of dress(this.wear,{...x,U,hs,v:this.v,fur:(K.fluff||0)*.8}))groups.push({...o,kind:'part'})}
    // raised paws: behind the head while hanging, in front of the mouth while washing
    const hk=groups.find(o=>o.kind==='head').k,facing=F[1]*C+F[2]*S>0;
    for(const o of groups)if(o.kind==='leg'&&o.i<2){if(this.mode==='hang')o.k=hk-1;else if(this.K.wash&&this.groomT>0&&this.mode==='sit'&&o.i===1){o.k=hk-1;if(facing){const p=new Path2D();cone(p,add(o.foot,[0,0,1],-3),2.7,o.foot,3);groups.push({k:hk+1,p,kind:'paw'})}}}
    groups.sort((a,b)=>a.k-b.k);

    // shadow
    {const h=clamp(1-alt/60,.35,1),sh=new Path2D();for(const[q,r]of[[hip,8],[mid,8],[chest,7.6],[hd,6.5]]){const x=q[0]+1.5,y=q[1]*S+1.2;sh.moveTo(x+r*h,y);sh.ellipse(x,y,r*h,r*S*h,0,0,TAU)}
      for(const o of groups)if(o.kind==='leg'){const x=o.foot[0]+1,y=o.foot[1]*S+.6;sh.moveTo(x+3.4*h,y);sh.ellipse(x,y,3.4*h,2.2*h,0,0,TAU)}
      g.fillStyle=`rgba(20,25,25,${.17*h})`;g.fill(sh)}

    g.save();
    if(Math.abs(this.swing)>.001){const ox=this.x+c*6.5,oy=(this.y+s*6.5)*S-53*C;g.translate(ox,oy);g.rotate(this.swing);g.translate(-ox,-oy)}
    g.lineJoin=g.lineCap='round';
    for(const[st,lw]of[['rgba(255,252,244,.8)',4.1],[this.K.col.line,2.1]]){g.strokeStyle=st;g.lineWidth=lw;
      for(const o of groups){g.stroke(o.p);if(o.ears){g.stroke(o.neck);o.line.forEach(e=>g.stroke(e))}}}
    for(const o of groups)this['draw_'+o.kind](g,o,{H,F,R,U,hd,yaw,pitch:pi,roll:ph});
    g.restore();
    this.drawFx(g);
  }
  draw_body(g,o){g.strokeStyle=this.K.col.soft;g.lineWidth=.9;g.stroke(o.p);cel(g,o.p,this.K.col.cream,this.K.col.creamShade,-.8,-2.3);
    const shirt=this.wear&&this.wear.body&&WEAR.body[this.wear.body].cloth?WEAR.body[this.wear.body]:null,bare=shirt?.14:9;if(shirt)wearShirt(g,shirt,o,this);
    // markings: how far from hip to chest, the angle round the body, size, colour
    if(this.K.marks){g.save();g.clip(o.p);for(const[u,a,r,c]of this.K.marks){if(u>bare)continue;const n=[0,1,2].map(i=>o.side[i]*Math.cos(a)+o.up[i]*Math.sin(a)),k=depth(n);if(k<.05)continue;const q=add(mix(o.hip,o.chest,u),n,lerp(o.B[0],o.B[2],u));g.fillStyle=c;g.beginPath();g.ellipse(px(q),py(q),r,r*clamp(k+.25,.3,1),Math.atan2(n[1]*S-n[2]*C,n[0])+Math.PI/2,0,TAU);g.fill()}g.restore()}
    const K=this.K,at=(u,a,r)=>add(mix(o.hip,o.chest,u),[0,1,2].map(i=>o.side[i]*Math.cos(a)+o.up[i]*Math.sin(a)),r);
    if(K.stripes){g.save();g.clip(o.p);g.lineCap='round';const ax=sub(o.chest,o.hip),fs=clamp(Math.hypot(px(ax),py(ax))/(Math.hypot(...ax)||1),.45,1);for(const[u,a,b,w,c]of K.stripes){if(u>bare)continue;g.strokeStyle=c;g.lineWidth=w*fs;g.beginPath();let on=0;for(let i=0;i<=8;i++){const h=lerp(a,b,i/8),r=lerp(o.B[0],o.B[2],u),q=at(u,h,r),k=depth(sub(q,mix(o.hip,o.chest,u)));if(k<0){on=0;continue}g[on?'lineTo':'moveTo'](px(q),py(q));on=1}g.stroke()}g.restore()}
    if(K.belly&&!shirt){const f=sub(o.chest,o.hip),l=Math.hypot(...f)||1,v=[0,1,2].map(i=>o.side[1]*0+[Math.cos(this.th),Math.sin(this.th),0][i]);if(depth(v)>-.2){const q=add(mix(o.hip,o.chest,.4),v,4.6);g.save();g.clip(o.p);g.fillStyle=K.belly;g.beginPath();g.ellipse(px(q),py(q),6.4*clamp(.45+depth(v),.4,1),9.4,0,0,TAU);g.fill();if(K.bellyMarks){g.fillStyle=K.bellyMarks;for(const[x,y]of[[-3,-1],[0,0],[3,-1],[-1.6,3],[1.6,3]]){g.beginPath();g.ellipse(px(q)+x,py(q)+y,.7,1.1,0,0,TAU);g.fill()}}g.restore()}}}
  draw_part(g,o){g.strokeStyle=this.K.col.soft;g.lineWidth=.9;g.stroke(o.p);cel(g,o.p,o.c[0],o.c[1],-.6,-.8);if(o.after)o.after(g)}
  draw_skirt(g,o){const c=this.K.skirt;g.strokeStyle=this.K.col.soft;g.lineWidth=.9;g.stroke(o.p);cel(g,o.p,c[0],c[1],-.7,-1);g.strokeStyle=c[1];g.lineWidth=.6;g.stroke(o.hair)}
  draw_leg(g,o){this.bareLeg(g,o);
    // short sleeves
    const w=this.wear&&o.i<2&&WEAR.body[this.wear.body];if(w&&w.cloth){const q=new Path2D();cone(q,o.J,6,mix(o.J,o.knee,.55),4.600);inside(g,o.p,()=>{g.fillStyle=w.cloth[0];g.fill(q)})}}
  bareLeg(g,o){
    const x0=px(o.J),y0=py(o.J),x1=px(o.foot),y1=py(o.foot);
    const G=(a,b,m)=>{const q=g.createLinearGradient(x0,y0,x1+.01,y1+.01);q.addColorStop(0,a);q.addColorStop(m,a);q.addColorStop(Math.min(1,m+.32),b);return q};
    if(this.K.legCol){g.strokeStyle=this.K.col.soft;g.lineWidth=1;g.stroke(o.p);cel(g,o.p,this.K.legCol[0],this.K.legCol[1],-.7,-.5);return}
    g.strokeStyle=G(this.K.col.legLine0,this.K.col.legLine1,.12);g.lineWidth=1.1;g.stroke(o.p);
    cel(g,o.p,G(this.K.col.cream,this.K.col.sock||this.K.col.dark,.5),G(this.K.col.creamShade,this.K.col.sockShade||this.K.col.darkShade,.5),-.7,-.5);
  }
  draw_paw(g,o){g.strokeStyle=this.K.col.soft;g.lineWidth=1;g.stroke(o.p);cel(g,o.p,this.K.col.paw,this.K.col.darkShade,-.5,-.6)}
  draw_tail(g,o){
    const G=(a,b)=>{const q=g.createLinearGradient(px(o.a),py(o.a),px(o.b)+.01,py(o.b)+.01);q.addColorStop(0,a);q.addColorStop(1,b);return q};
    g.strokeStyle=this.K.col.line;g.lineWidth=.9;g.stroke(o.p);cel(g,o.p,G(...this.K.col.tail),G(...this.K.col.tailShade),-.6,-.7);
    const K=this.K;if(K.rings||K.tip){g.save();g.clip(o.p);if(K.tip){const q=new Path2D();cone(q,o.pts[7],K.tailR(7)*1.1,o.pts[9],K.tailR(9)*1.1);g.fillStyle=K.tip;g.fill(q)}else{g.strokeStyle=K.rings;g.lineCap='butt';for(let i=1;i<9;i+=2){const a=o.pts[i],b=o.pts[i+1],dx=px(b)-px(a),dy=py(b)-py(a),l=Math.hypot(dx,dy)||1,r=K.tailR(i)*1.3,x=(px(a)+px(b))/2,y=(py(a)+py(b))/2;g.lineWidth=Math.max(.8,l*.85);g.beginPath();g.moveTo(x-dy/l*r,y+dx/l*r);g.lineTo(x+dy/l*r,y-dx/l*r);g.stroke()}}g.restore()}
  }
  draw_head(g,o,h){
    const{H,F,R,U,hd}=h,K=this.K,col=K.col,ax=headAxes(hd,h.yaw,h.pitch,h.roll);
    cel(g,o.neck,K.neck||col.cream,K.neckShade||col.creamShade);
    if(K.neckSpots||K.neckBands){g.save();g.clip(o.neck);const a=o.n1,d=sub(hd,o.n1);for(let i=-3;i<5;i++){const q=add(a,d,i*.24);if(K.neckBands){g.strokeStyle=K.neckBands;g.lineWidth=1.6;g.beginPath();g.moveTo(px(q)-7,py(q)+1);g.lineTo(px(q)+7,py(q)-1);g.stroke()}else{g.fillStyle=K.neckSpots;g.beginPath();g.ellipse(px(q)+(i%2?2.4:-2),py(q),2,1.7,0,0,TAU);g.fill()}}g.restore()}
    const wn=this.wear&&WEAR.neck[this.wear.neck];if(wn)wearNeck(g,wn,o,ax,this);else if(!K.bare)K.collar(g,o,ax);
    g.save();if(o.hs!==1){g.translate(px(hd),py(hd));g.scale(o.hs,o.hs);g.translate(-px(hd),-py(hd))}o={...o,p:o.raw};
    const ear=e=>{g.strokeStyle=col.line;g.lineWidth=.9;g.stroke(e.e);cel(g,e.e,col.ear||col.dark,col.earShade||col.darkShade,-.5,-.5);if(depth([0,1,2].map(i=>F[i]*.72+R[i]*e.sg*.62))>.12&&!K.flop){g.fillStyle=col.pink;g.fill(e.inn)}};
    const es=o.ears.slice().sort((a,b)=>a.k-b.k);
    es.filter(e=>e.k<1).forEach(ear);
    g.strokeStyle=col.soft;g.lineWidth=1;g.stroke(o.p);cel(g,o.p,...(K.headCol||[col.cream,col.creamShade]),-.8,-1.8);
    // soft patch of the second colour, lying on the front of the face
    const face=depth(F);
    if(face>-.45){const q=H(...K.mask.at),k=clamp(.62+face*.45,.45,1),n=K.mask.r;
      g.save();g.clip(o.p);g.translate(px(q),py(q));g.rotate(Math.atan2(py(F),F[0]));g.scale(k,1);const m=g.createRadialGradient(0,0,0,0,0,n);m.addColorStop(0,col.dark);m.addColorStop(.66,col.dark);m.addColorStop(1,col.darkClear);g.fillStyle=m;g.beginPath();g.arc(0,0,n,0,TAU);g.fill();g.restore()}
    if(K.paint){g.save();g.clip(o.p);K.paint(g,ax);g.restore()}
    es.filter(e=>e.k>=1).forEach(ear);
    let open=this.P.open;if(this.blinkT>0)open*=Math.abs(this.blinkT-.08)/.08;
    for(const sg of[-1,1])if(!K.fringe)ax.on(g,sg*(K.eyeAt||.47),K.eyeUp||.02,K.eyeR||9.2,()=>eye(g,{sg,t:this.t,open,happy:this.P.happy,dizzy:this.mode==='dizzy'||this.mode==='fall',...K.eye,...(sg>0&&K.eye&&K.eye.odd?{iris:K.eye.odd}:{}),pupil:this.P.pupil,look:clamp(this.P.hyaw,-.8,.8)*.35,...K.eye}));
    K.features(g,ax,this);if(K.top)K.top(g,ax);const wf=this.wear&&WEAR.face[this.wear.face];if(wf)wearFace(g,wf,ax,K);g.restore();
  }
  drawFx(g){drawFx(g,this.fx);if((this.mode==='dizzy'||this.mode==='fall')&&this.headPos)stars(g,px(this.headPos),py(this.headPos)-13,this.t)}
}

const quadActs=o=>[['swat',...o.swat],['leap',...o.leap],['roll','Roll','กลิ้ง'],['groom',...o.groom],['dance','Dance','เต้น'],['say','Call out','ส่งเสียง'],['stretch','Stretch','บิดตัว'],['dizzy','Get dizzy','มึน'],['sleep','Nap','นอน']];
const tweak=(names,f)=>Object.fromEntries(Object.entries(POSES).map(([k,v])=>[k,names==='*'||names.includes(k)?{...v,...f(v,k)}:v]));

const CAT={
  poses:POSES,runTail:.2,wash:true,wag:2.6,wagLag:.55,tailSeg:3.1,tailR:i=>2.5-i*.06,
  col:{cream:'#f6ead7',creamShade:'#dcc3a2',dark:'#5a3c31',darkClear:'rgba(90,60,49,0)',darkShade:'#432a23',line:LINE,soft:'rgba(120,84,60,.75)',pink:'#c98f83',paw:'#6b4a3d',
    tail:['#b08b70','#5a3c31'],tailShade:['#93705a','#432a23'],legLine0:'rgba(120,84,60,0)',legLine1:'rgba(75,48,38,.9)'},
  mask:{at:[6.6,0,-1.6],r:9.2},eye:{},
  skull(p,hd,H){ball(p,hd,9);ball(p,H(1.8,-3.4,-1.9),6.7);ball(p,H(1.8,3.4,-1.9),6.7);ball(p,H(6.2,0,-2.9),4.2)},
  ear:(H,sg,back,tw)=>({A:H(1.9,sg*1.9,7.6),B:H(-2.5,sg*7.8,3.8),T:H(-.6-back*7,sg*(8.2+back*3.5)+tw,16-back*6),m1:H(.2-back*2,sg*4+tw*.5,13-back*4),m2:H(-1.2-back*3,sg*9.6+tw*.5,10-back*3)}),
  collar(g,o,ax){
    const p=new Path2D();ball(p,o.n1,6.35);g.strokeStyle=LINE;g.lineWidth=.8;g.stroke(p);cel(g,p,'#d8402f','#a92c22');
    const b=add(add(o.n1,ax.F,5.6),[0,0,1],-3.2),x=px(b),y=py(b);g.beginPath();g.arc(x,y,1.9,0,TAU);g.fillStyle='#f2b632';g.fill();g.stroke();g.fillStyle=LINE;g.beginPath();g.arc(x,y+.6,.5,0,TAU);g.fill()},
  features(g,ax,cat){
    const{H,F,R}=ax;
    ax.on(g,0,-.3,10.9,()=>{g.fillStyle='#24130f';g.beginPath();g.moveTo(-1.25,-1);g.quadraticCurveTo(0,-1.5,1.25,-1);g.quadraticCurveTo(.8,.35,0,.5);g.quadraticCurveTo(-.8,.35,-1.25,-1);g.fill();
      g.strokeStyle='#c79a84';g.lineWidth=.42;g.beginPath();g.moveTo(-1.9,1.5);g.quadraticCurveTo(-.7,2.3,0,.9);g.quadraticCurveTo(.7,2.3,1.9,1.5);g.stroke();
      if(cat.groomT>0&&cat.mode==='sit'){g.fillStyle='#ef8f8c';g.beginPath();g.ellipse(0,2.6,.95,1.3,0,0,TAU);g.fill()}},.12);
    g.lineWidth=.42;
    for(const sg of[-1,1]){const base=H(6.4,sg*4,-3.6);if(depth([0,1,2].map(i=>F[i]*.6+R[i]*sg*.8))<.22)continue;
      g.strokeStyle='rgba(255,250,240,.95)';for(const u of[-1,.6]){const e=H(5,sg*13.5,-3.4+u*2.2),m=H(6.6,sg*9,-2.9+u);g.beginPath();g.moveTo(px(base),py(base));g.quadraticCurveTo(px(m),py(m),px(e),py(e));g.stroke()}}}
};
PETS.cat={en:'Siamese cat',th:'แมววิเชียรมาศ',make:(x,y)=>new Quad(x,y,CAT),acts:quadActs({swat:['Swat','ตบ'],leap:['Pounce','กระโจน'],groom:['Wash','เลียขน']})};

/* dogs: longer muzzle and a tail that never stops wagging. Every breed is the first dog with some parts changed.
   short: how much lower the body hangs; long: extra length; tail: [height, curl, sway]; snout: how far the nose sticks out. */
const dogPoses=({short=0,long=0,tail=[1.35,.33,.17],neck=0,slope=0}={})=>tweak('*',(v,k)=>({
  hipZ:v.hipZ+(['follow','stretch'].includes(k)?1.2-short-slope:0),chZ:v.chZ+(['follow','sit','dizzy'].includes(k)?1.2-short*(k==='follow'?1:.55):0),len:v.len+(['sit','dizzy','hang'].includes(k)?long*.3:long),pupil:.6,hZ:v.hZ+(['follow','sit','dizzy','stretch'].includes(k)?neck:0),
  tailP:({follow:tail[0],sit:tail[0]<.6?-.35:.5,sleep:-.2,hang:-.8,fall:.2})[k]??tail[0],tailC:({sleep:0,hang:.1,fall:.1})[k]??tail[1],tailY:k==='sleep'?-.42:k==='sit'?.05:0,sway:k==='sleep'?.01:k==='hang'?.2:tail[2]}));
const EARS={
  up:(H,sg,back,tw)=>({A:H(1.6,sg*2.6,7.4),B:H(-2.4,sg*8,3.4),T:H(.4-back*8,sg*(7.6+back*4)+tw,13.2-back*6),m1:H(.8-back*2,sg*4.6,11.6-back*4),m2:H(-.8-back*3,sg*9.2,8.6-back*3)}),
  tall:(H,sg,back,tw)=>({A:H(1.6,sg*1.6,7.4),B:H(-2.4,sg*8.4,3.2),T:H(.2-back*8,sg*(8.6+back*4)+tw,17-back*7),m1:H(.8-back*2,sg*3.6,14-back*4),m2:H(-.8-back*3,sg*11.4,10-back*3)}),
  // hanging beside the cheek; n is the length
  hang:n=>(H,sg,back,tw)=>({A:H(2.2,sg*4.6,7),B:H(-3.6,sg*7.4,4.8),T:H(1.6-back*7,sg*(10.2+back*4)+tw,-n+back*7),m1:H(5-back*4,sg*(10.4+back*2),1.6+back*2),m2:H(-4.6-back*5,sg*(11+back*3),-1.5+back*3)}),
  bat:(H,sg,back,tw)=>({A:H(1.8,sg*1.8,7),B:H(-1.6,sg*8.6,3.6),T:H(.6-back*7,sg*(7.6+back*4)+tw,17.5-back*7),m1:H(1-back*3,sg*2,17.5-back*6),m2:H(-1-back*4,sg*13,15-back*5)}),
  huge:(H,sg,back,tw)=>({A:H(1.6,sg*1.6,7),B:H(-2,sg*9,1.6),T:H(-.4-back*8,sg*(14+back*3)+tw,18-back*9),m1:H(.8-back*2,sg*4.4,18-back*6),m2:H(-1-back*3,sg*17,8-back*3)}),
  spike:(H,sg,back,tw)=>({A:H(1.4,sg*1.8,6),B:H(-2,sg*6.6,3.4),T:H(-.6-back*8,sg*(5.8+back*4)+tw,18-back*8),m1:H(.6-back*2,sg*2.6,12-back*4),m2:H(-1-back*3,sg*8,9.600-back*3)}),
  tiny:(H,sg,back,tw)=>({A:H(1.4,sg*3.4,8),B:H(-1.6,sg*8,5),T:H(.4-back*6,sg*(7.4+back*3)+tw,13.4-back*5),m1:H(.8,sg*4.6,12.6-back*4),m2:H(-.6,sg*9.4,10-back*3)}),
  // folded back along the neck
  rose:(H,sg,back,tw)=>({A:H(.6,sg*3.4,5.6),B:H(-3,sg*6,3.6),T:H(-7.6-back*3,sg*(7.4+back)+tw,5.4-back*3),m1:H(-2.400,sg*6.600,9),m2:H(-6,sg*8.6,3.2)}),
  // small and folded forward
  fold:(H,sg,back,tw)=>({A:H(2.6,sg*3.4,7.7),B:H(-2,sg*8,4.4),T:H(5.2-back*5,sg*(8.8+back*2)+tw,3.6),m1:H(4.8,sg*5.6,8.6),m2:H(1.6,sg*10.4,5.4)})
};
const muzzle=(n=5,r=3.3,cheek=1)=>(p,hd,H)=>{ball(p,hd,8.8);for(const sg of[-1,1])ball(p,H(1.4,sg*3.8*cheek,-2.4),6.4);if(n>0)cone(p,H(5.4,0,-2.6),Math.max(4.9,r),H(5.4+n,0,-3.1),r)};
// narrow head for sight hounds and guards, loose lips for the heavy ones, whiskers and beards
const slim=(w,n,r)=>(p,hd,H)=>{ball(p,hd,w);ball(p,H(1,0,-1.4),w-.3);cone(p,H(4,0,-2.2),w*.62,H(5+n,0,-3.4),r)};
const jowl=(n,r,drop)=>(p,hd,H)=>{ball(p,hd,8.8);for(const sg of[-1,1]){ball(p,H(1.4,sg*4,-2.4),6.4);cone(p,H(6,sg*2.6,-3),4,H(5+n,sg*2.4,-3.4-drop),r*.9)}cone(p,H(5,0,-1.8),4.8,H(5.4+n,0,-2.6),r)};
const tufts=(base,l)=>(p,hd,H)=>{base(p,hd,H);for(const[a,b,c,r]of l){ball(p,H(a,b,c),r);if(b)ball(p,H(a,-b,c),r)}};
const RING=[[-1,8.6,0,3.4],[-1,7.4,5,3.2],[-1,4,8.4,3.2],[-1,7.6,-5,3.6],[2.500,5.400,-6.800,3.400]];
const DOG={
  poses:dogPoses(),
  runTail:.9,wash:false,wag:15,wagLag:.12,tailSeg:2.5,tailR:i=>2.5+Math.sin(i/9*Math.PI)*1.3,neck:'#e08a3c',neckShade:'#bd6a26',
  col:{cream:'#e8954a',creamShade:'#c67330',dark:'#fff3e0',darkClear:'rgba(255,243,224,0)',darkShade:'#e3cdae',line:'#3a2115',soft:'rgba(130,66,24,.75)',pink:'#f0b49c',paw:'#fff3e0',ear:'#d67f35',earShade:'#a95b1f',
    tail:['#e8954a','#f3b87c'],tailShade:['#c67330','#dc9a5a'],legLine0:'rgba(130,66,24,0)',legLine1:'rgba(130,80,40,.8)'},
  mask:{at:[7.4,0,-4.6],r:8.4},eyeUp:.1,eye:{k:.8,iris:['#4a2412','#8a4c24'],slit:false,lid:'#5a2f16'},
  skull:muzzle(),ear:EARS.up,scarf:['#2f7fc1','#205d92'],brow:'#fff3e0',mouth:'#5a2f16',snout:0,
  collar(g,o,ax){
    // a neckerchief, knotted behind
    const[a1,a2]=this.scarf,p=new Path2D();ball(p,o.n1,6.5*(this.neckR||1));g.strokeStyle='#3a2115';g.lineWidth=.8;g.stroke(p);cel(g,p,a1,a2);
    const a=add(add(o.n1,ax.F,4.6),ax.R,-4.6),b=add(add(o.n1,ax.F,4.6),ax.R,4.6),c=add(add(o.n1,ax.F,7.4),[0,0,1],-8.6);
    if(depth(ax.F)>-.1){const q=new Path2D();q.moveTo(px(a),py(a));q.lineTo(px(b),py(b));q.lineTo(px(c),py(c));q.closePath();g.stroke(q);cel(g,q,a1,a2,-.4,-.5);
      g.fillStyle='#eaf4fc';for(const[u,v]of[[.3,.2],[.62,.25],[.45,.55]]){const d=mix(mix(a,b,u),c,v);g.beginPath();g.arc(px(d),py(d),.6,0,TAU);g.fill()}}},
  features(g,ax,dog){
    const n=this.snout,pant=dog.v>60||dog.pet>.3||(dog.mode==='sit'&&dog.groomT<=0&&Math.sin(dog.t*.7)>-.2)||dog.mode==='hang',cl=dog.P.open<.22&&dog.P.happy<.5;
    if(this.brow)for(const sg of[-1,1])ax.on(g,sg*.36,.5,9.1,()=>{g.fillStyle=this.brow;g.beginPath();g.ellipse(0,0,1.5,1,sg*.3,0,TAU);g.fill()});
    ax.on(g,0,-.42,12.2+n*.9,()=>{
      if(pant&&!cl&&!this.shut){const l=3.1+Math.sin(dog.t*16)*.7;g.fillStyle='#7a2a26';g.beginPath();g.ellipse(0,1.3,1.9,1.3,0,0,TAU);g.fill();g.fillStyle=this.tongue||'#f0837f';g.beginPath();g.moveTo(-1.25,1);g.lineTo(-1.25,l);g.arc(0,l,1.25,Math.PI,0,true);g.lineTo(1.25,1);g.fill()}
      g.strokeStyle=this.mouth;g.lineWidth=.5;g.lineCap='round';g.beginPath();g.moveTo(-2.8,.4);g.quadraticCurveTo(-1.2,1.8,0,.4);g.quadraticCurveTo(1.2,1.8,2.8,.4);g.stroke()},.02);
    ax.on(g,0,-.17,13.4+n,()=>{g.fillStyle=this.nose||'#24130f';g.beginPath();g.ellipse(0,0,1.95,1.45,0,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.75)';g.beginPath();g.ellipse(-.5,-.55,.55,.3,0,0,TAU);g.fill()},-.05);
  }
};
const dogActs=quadActs({swat:['Give paw','ขอมือ'],leap:['Jump','กระโดด'],groom:['Tilt head','เอียงคอ']});
/* coat: main colour and its shade, second colour (muzzle, paws) and its shade, ears and their shade, outline */
const breed=(id,en,th,{coat:[a,a2,b,b2,e=a,e2=a2,line='#3a2115'],...o})=>{
  const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(),K={...DOG,neck:a,neckShade:a2,brow:null,...o,col:{...DOG.col,cream:a,creamShade:a2,dark:b,darkClear:`rgba(${rgb(b)},0)`,darkShade:b2,ear:e,earShade:e2,line,paw:b,
    soft:`rgba(${rgb(line)},.55)`,legLine0:`rgba(${rgb(line)},0)`,legLine1:`rgba(${rgb(line)},.6)`,tail:o.tailCol||[a,a],tailShade:o.tailShade||[a2,a2],...o.col}};
  PETS[id]={en,th,kin:'dog',size:o.size,make:(x,y)=>new Quad(x,y,K),acts:dogActs};
};
PETS.dog={en:'Orange dog',th:'หมาส้ม',kin:'dog',make:(x,y)=>new Quad(x,y,DOG),acts:dogActs};
const patch=(ax,g,c,a,b,rx,ry,rot=0,r=9)=>ax.on(g,a,b,r,()=>{g.fillStyle=c;g.beginPath();g.ellipse(0,0,rx,ry,rot,0,TAU);g.fill()},-.1);

breed('corgi','Corgi','คอร์กี้',{size:.86,coat:['#e39a4e','#bf7430','#fffaf0','#ddd0bd'],poses:dogPoses({short:4.4,long:1.4,tail:[.9,0,.3]}),leg:.6,reach:1.1,fat:1.04,tailSeg:.75,tailR:()=>2.6,ear:EARS.tall,neck:'#fffaf0',neckShade:'#ddd0bd',
  scarf:['#d8402f','#a92c22'],mask:{at:[7.6,0,-4.4],r:9},paint(g,ax){patch(ax,g,'#fffaf0',0,.42,1.5,5.6)}});
breed('golden','Golden retriever','โกลเด้น',{runTail:.35,size:1.2,head:.92,skull:muzzle(6.4,3.9),snout:1.2,coat:['#f0c47c','#d09c4f','#fae3b4','#e0bd7f','#dda658','#b67f36'],poses:dogPoses({short:-1.6,long:1,tail:[.35,.03,.15]}),leg:1.12,limb:1.06,fat:1.04,fluff:2.2,tailSeg:2.4,tailR:i=>2.1+Math.sin(i/9*Math.PI)*2,flop:true,ear:EARS.hang(3.4),scarf:['#2d8a5f','#1f6545'],mask:{at:[8,0,-4.4],r:7}});
breed('husky','Husky','ไซบีเรียน ฮัสกี้',{size:1.14,head:.94,fluff:2.2,mane:7.6,bare:true,poses:dogPoses({short:-1.8,tail:[1.35,.33,.17]}),leg:1.14,coat:['#7f8b99','#5d6875','#ffffff','#d3dae2','#5d6875','#454f5b','#222a33'],neck:'#ffffff',neckShade:'#d3dae2',tailSeg:2.7,tailR:i=>2.7+Math.sin(i/9*Math.PI)*1.9,tailCol:['#7f8b99','#ffffff'],tailShade:['#5d6875','#d3dae2'],
  eye:{k:.8,iris:['#1f6fb0','#9adcff'],slit:false,lid:'#2c3641'},scarf:['#7b4fc0','#5b3795'],mouth:'#39424d',mask:{at:[7,0,-4.2],r:10.6},paint(g,ax){for(const sg of[-1,1])patch(ax,g,'#ffffff',sg*.42,.4,2.7,2.5,sg*.3);patch(ax,g,'#5d6875',0,.75,1.7,4.6)}});
breed('pug','Pug','ปั๊ก',{size:.74,head:1.1,coat:['#ecd3a6','#c9a873','#43342e','#2f2420','#4a3a33','#30241f'],poses:dogPoses({short:2.6,tail:[1.5,.62,.1]}),leg:.74,fat:1.1,tailSeg:1.75,tailR:()=>2.1,ear:EARS.fold,flop:true,skull:muzzle(1.6,4.4,1.12),snout:-2.9,scarf:['#e7a52c','#b97c14'],mouth:'#a58a7c',nose:'#120c0a',
  eye:{k:.92,iris:['#2c1710','#6a3d22'],slit:false,lid:'#3a2a22'},mask:{at:[7.6,0,-3],r:7},col:{paw:'#ecd3a6',sock:'#e4c793',sockShade:'#bd9b66',legLine1:'rgba(120,85,45,.5)'},paint(g,ax){ax.on(g,0,.62,9,()=>{g.strokeStyle='rgba(120,85,45,.8)';g.lineWidth=.6;g.lineCap='round';g.beginPath();for(const y of[-.9,.7]){g.moveTo(-2.4,y+.7);g.quadraticCurveTo(0,y-.8,2.4,y+.7)}g.stroke()})}});
breed('dalmatian','Dalmatian','ดัลเมเชียน',{runTail:.5,size:1.18,head:.84,leg:1.3,barrel:[6.2,6,7.2],skull:muzzle(6.6,3.4),snout:1.4,neckR:.86,coat:['#fbf8f2','#d6d1c9','#fbf8f2','#d6d1c9','#2c2828','#191616','#2a2422'],poses:dogPoses({short:-4,neck:2,tail:[.7,.1,.2]}),limb:.86,tailSeg:2.4,tailR:i=>2.1-i*.09,flop:true,ear:EARS.hang(2),mouth:'#5a4a48',scarf:['#d8402f','#a92c22'],mask:{at:[7,0,-4],r:4},
  marks:[[.05,.5,1.7],[.2,1.5,2.1],[.3,.1,1.4],[.42,.9,1.6],[.55,1.9,1.8],[.62,.3,2],[.78,1.2,1.5],[.92,.6,1.8],[.12,2.5,1.9],[.36,2.9,1.6],[.5,2.4,1.3],[.72,2.8,2],[.9,2.1,1.5],[0,1.1,1.2],[.25,-.5,1.5],[.7,-.5,1.5],[.45,3.6,1.6]].map(m=>[...m,'#2c2828']),
  paint(g,ax){for(const q of[[.75,.55,1.2,1],[-.3,.85,1.3,1.1],[-1,-.1,1.3,1.1],[1.1,-.25,1,1],[.15,1.15,1,.9],[2.2,.4,1.8,1.6],[-2.3,.5,1.7,1.5],[3.1,.3,1.6,1.5]])patch(ax,g,'#2c2828',...q)}});
breed('dachshund','Dachshund','ไส้กรอก',{runTail:.4,size:.8,coat:['#8b4c2b','#66331b','#dc9f63','#b87c45','#6d3820','#4d2412','#2c150b'],poses:dogPoses({short:5.2,long:4.4,tail:[.5,.05,.2]}),leg:.52,limb:.86,reach:1.42,fat:.86,tailSeg:2.4,tailR:i=>2-i*.1,flop:true,ear:EARS.hang(5),skull:muzzle(6.6,2.9,.9),snout:1.6,brow:'#dc9f63',mouth:'#4d2412',scarf:['#f2b632','#c9861d'],mask:{at:[9,0,-4.6],r:6}});
breed('poodle','Toy poodle','พุดเดิ้ล',{size:.76,head:1.06,fluff:2.6,coat:['#cf9468','#a86f47','#dba981','#b9835a','#bd8056','#935c38'],poses:dogPoses({short:1.6,tail:[1.1,.02,.2]}),leg:.86,limb:.95,fat:1.02,cuff:3.7,tailSeg:1.9,tailR:i=>i>5?3.5:1.5,flop:true,mouth:'#5a2f16',scarf:['#ef7f9b','#c95b78'],mask:{at:[8,0,-4],r:5},
  // the ears are pompoms, part of the head shape
  ear:(H,sg)=>{const q=H(-1,sg*5,2);return{A:q,B:q,T:q,m1:q,m2:q}},
  skull(p,hd,H){ball(p,hd,8.8);for(const sg of[-1,1])ball(p,H(1.4,sg*3.6,-2.4),6.2);cone(p,H(5.4,0,-2.7),4.4,H(9.8,0,-3.1),3.3);for(const[a,b,c,r]of[[0,0,8.6,5],[2.2,-3.6,7.4,3.7],[2.2,3.6,7.4,3.7],[-2.8,-3.6,7.6,3.9],[-2.8,3.6,7.6,3.9],[3.6,0,8,3.3],[-.6,-8.8,1.6,3.6],[-.6,8.8,1.6,3.6],[-.4,-9.6,-2.4,3.9],[-.4,9.6,-2.4,3.9]])ball(p,H(a,b,c),r)}});
breed('ridgeback','Thai Ridgeback','ไทยหลังอาน',{size:1.1,head:.86,leg:1.22,barrel:[5.8,5.6,6.8],skull:muzzle(6,3),snout:.9,neckR:.88,coat:['#8791a0','#667080','#6b7583','#525b68','#707b8a','#535c69','#232930'],poses:dogPoses({short:-3,neck:1.6,tail:[1.1,.16,.12]}),limb:.82,tailSeg:2.8,tailR:i=>2.2-i*.1,col:{pink:'#c9a2a2'},scarf:['#d8402f','#a92c22'],mouth:'#2c333c',eye:{k:.8,iris:['#6a4a1e','#c99845'],slit:false,lid:'#39424d'},mask:{at:[9,0,-4],r:6},
  marks:[.12,.24,.36,.48,.6,.72,.84].map((u,i)=>[u,Math.PI/2,1.5+i*.16,'#4a5360'])});

/* the second pack: every one starts from its own build, not only its own colours */
const bow=(g,ax,c,z=11.5)=>{const q=ax.H(2,0,z),x=px(q),y=py(q),p=new Path2D();for(const s of[-1,1]){p.moveTo(x,y);p.quadraticCurveTo(x+s*2,y-3.4,x+s*4.4,y-2.4);p.quadraticCurveTo(x+s*5,y,x+s*4.2,y+2.2);p.quadraticCurveTo(x+s*2,y+2.4,x,y)}g.lineJoin='round';g.strokeStyle='#3a2115';g.lineWidth=1.4;g.stroke(p);g.fillStyle=c;g.fill(p);g.beginPath();g.arc(x,y,1.3,0,TAU);g.stroke();g.fill()};
const saddle=(c,from=.05,to=.95,r=5.8)=>[0,1,2,3,4].flatMap(i=>[[lerp(from,to,i/4),1.571,r,c],[lerp(from,to,i/4),.85,r*.75,c],[lerp(from,to,i/4),2.29,r*.75,c]]);
const both=(ax,g,c,a,...r)=>{patch(ax,g,c,a,...r);patch(ax,g,c,-a,...r)};

breed('chihuahua','Chihuahua','ชิวาวา',{size:.6,head:1.24,coat:['#e6bf8d','#c0935d','#fdf3e2','#e0cfb4','#d3a36c','#a97b46'],poses:dogPoses({short:-1,tail:[1.2,.2,.2]}),leg:1.06,limb:.62,barrel:[5.4,5,5.8],stance:.85,tailSeg:2.2,tailR:i=>1.7-i*.08,ear:EARS.huge,skull:muzzle(2.6,2.6,.9),snout:-1.8,neckR:.8,scarf:['#ef5f8a','#c03f68'],eye:{k:1.12,iris:['#2c1710','#6a3d22'],slit:false,lid:'#5a3a22'},mask:{at:[8,0,-4.4],r:6}});
breed('pomeranian','Pomeranian','ปอมเมอเรเนียน',{size:.66,head:.98,coat:['#f0a550','#cc7c2c','#fbd9a2','#e3b06c','#dc8d3a','#b26a22'],poses:dogPoses({short:2.4,long:-2.6,tail:[1.75,.42,.08]}),leg:.72,limb:.7,fat:1.24,fluff:4,mane:12.4,bare:true,neck:'#f7bf76',neckShade:'#dc9444',tailSeg:2.1,tailR:i=>3+Math.sin(i/9*Math.PI)*3,ear:EARS.tiny,skull:tufts(muzzle(2.8,2.7,.95),RING),snout:-1.6,mask:{at:[8,0,-4],r:6}});
breed('samoyed','Samoyed','ซามอยด์',{size:1.16,head:.94,coat:['#ffffff','#d8dee8','#ffffff','#d8dee8','#f3f5f9','#ccd4df','#3c4048'],poses:dogPoses({short:-.6,tail:[1.7,.42,.1]}),leg:1.06,limb:1.1,fat:1.16,fluff:3.4,mane:11,bare:true,tailSeg:2.8,tailR:i=>2.8+Math.sin(i/9*Math.PI)*3,ear:EARS.tiny,skull:tufts(muzzle(4.6,3.3),RING.slice(0,4)),snout:-.3,mouth:'#2a2422',mask:{at:[8,0,-4],r:4}});
breed('chow','Chow chow','เชาเชา',{size:1.04,head:1.14,coat:['#c96f34','#994b1d','#dd9358','#b26a33','#b65f2a','#8a4418'],poses:dogPoses({short:.8,long:-1,tail:[1.9,.5,.04]}),leg:.94,limb:1.24,fat:1.18,fluff:3.4,mane:13.6,bare:true,neck:'#d98247',neckShade:'#a85724',tailSeg:2.2,tailR:i=>3+Math.sin(i/9*Math.PI)*2.6,ear:EARS.tiny,skull:tufts(muzzle(2.6,4.5,1.1),RING),snout:-1.9,tongue:'#5a5f9e',eye:{k:.62,iris:['#2c1710','#5a3018'],slit:false,lid:'#6a3414'},mask:{at:[8,0,-4],r:6}});
breed('frenchie','French bulldog','เฟรนช์บูลด็อก',{size:.8,head:1.16,coat:['#4b4a52','#33323a','#4b4a52','#33323a','#403f47','#2a2930','#17161a'],neck:'#f3efe8',neckShade:'#cfc8bd',poses:dogPoses({short:2.8,long:-1,tail:[.2,0,.1]}),leg:.74,limb:1.12,fat:1.08,stance:1.24,barrel:[6.6,7.2,8.2],tailSeg:.3,tailR:()=>1.8,ear:EARS.bat,skull:muzzle(1.4,5.2,1.16),snout:-2.8,mouth:'#1a1a1e',nose:'#0e0e10',col:{pink:'#d99a9a',sock:'#f3efe8',sockShade:'#cfc8bd'},scarf:['#e7a52c','#b97c14'],mask:{at:[7,0,-4],r:4},paint(g,ax){patch(ax,g,'#f3efe8',0,.45,1.3,5.4)}});
breed('bulldog','English bulldog','อิงลิชบูลด็อก',{size:.96,head:1.2,coat:['#fbf4ea','#d8cbb8','#ffffff','#d9d0c3','#c98548','#9d602b'],poses:dogPoses({short:3.8,long:0,tail:[.2,0,.1]}),leg:.66,limb:1.36,stance:1.46,barrel:[7,8.2,9.8],tailSeg:.4,tailR:()=>2.2,flop:true,ear:EARS.fold,skull:jowl(2.4,4.6,2.6),snout:-1.9,mouth:'#6a4a3c',scarf:['#2b2b30','#17171b'],marks:[[.15,1.2,5.6,'#c98548'],[.3,2,5,'#c98548'],[.75,.7,3.6,'#c98548']],eye:{k:.7,iris:['#2c1710','#6a3d22'],slit:false,lid:'#5a3a22'},mask:{at:[8,0,-4],r:6},
  paint(g,ax){both(ax,g,'#c98548',.75,.4,3.6,4.6);ax.on(g,0,.5,9.1,()=>{g.strokeStyle='rgba(120,75,40,.6)';g.lineWidth=.6;g.beginPath();for(const y of[-1,.8]){g.moveTo(-2.2,y+.6);g.quadraticCurveTo(0,y-.7,2.2,y+.6)}g.stroke()})}});
breed('shihtzu','Shih tzu','ชิห์สุ',{size:.72,head:1.12,coat:['#fbf5ea','#d9cdb9','#ffffff','#e0d7c8','#c49462','#9a6c3e'],poses:dogPoses({short:2,tail:[1.6,.42,.1]}),leg:.8,skirt:['#fbf5ea','#d9cdb9'],bare:true,neck:'#c49462',neckShade:'#9a6c3e',tailSeg:2.2,tailR:i=>2.6+Math.sin(i/9*Math.PI)*2.4,flop:true,ear:EARS.hang(8),skull:tufts(muzzle(1.8,3.6,1.04),[[6.4,3.4,-6,3.4],[5,5,-7.4,3],[-1,0,10,3.8]]),snout:-2.4,marks:saddle('#c49462',.1,.7,4.8),mask:{at:[8,0,-5],r:7},paint(g,ax){both(ax,g,'#c49462',.95,.25,4.4,5.6)},top(g,ax){bow(g,ax,'#e8507a')}});
breed('yorkie','Yorkshire terrier','ยอร์คเชียร์',{size:.6,head:1.1,coat:['#5f6978','#434c59','#dfa055','#b67a34','#c98742','#9c6428','#23262d'],poses:dogPoses({short:2.2,tail:[1.1,.12,.16]}),leg:.78,skirt:['#707b8b','#4e5866'],bare:true,neck:'#dfa055',neckShade:'#b67a34',tailSeg:1.8,tailR:i=>2.2+Math.sin(i/9*Math.PI)*1.4,ear:EARS.spike,skull:tufts(muzzle(3,2.8,.86),[[6.4,3,-6.4,2.8],[5.4,4.4,-8.6,2.4],[-.5,0,9.8,3]]),snout:-1.2,mouth:'#6b4018',mask:{at:[5,0,-2],r:14},top(g,ax){bow(g,ax,'#3f8fd8',11)}});
breed('sheepdog','Old English sheepdog','โอลด์อิงลิชชีพด็อก',{size:1.26,head:1.06,coat:['#8b95a5','#667082','#ffffff','#d4d9e1','#a7b0be','#7c8697','#2b3038'],poses:dogPoses({short:-.4,tail:[.2,0,.1]}),leg:1.04,limb:1.3,cuff:4.4,fat:1.2,fluff:3.6,mane:11.4,bare:true,neck:'#ffffff',neckShade:'#d4d9e1',tailSeg:.5,tailR:()=>3,flop:true,ear:EARS.hang(4),skull:tufts(muzzle(3.4,4.2,1.1),[...RING,[5.6,4.4,-6,3.6],[4.4,3.4,5.6,3.6]]),snout:-.9,fringe:true,mask:{at:[5,0,-1],r:15},
  paint(g,ax){ax.on(g,0,.12,9.6,()=>{g.strokeStyle='rgba(110,122,140,.7)';g.lineWidth=.7;g.lineCap='round';g.beginPath();for(const x of[-6,-4,-2,0,2,4,6]){g.moveTo(x*.5,-6);g.quadraticCurveTo(x*.9,-2,x*1.05,2.4)}g.stroke()},-.1)}});
breed('shepherd','German shepherd','เยอรมันเชพเพิร์ด',{size:1.24,head:.86,coat:['#d39a55','#a87234','#2d2724','#1a1614','#3a302a','#211a16','#1f1712'],poses:dogPoses({short:-3,long:1.4,slope:1.6,neck:1.4,tail:[-.5,.09,.08]}),runTail:-.1,leg:1.24,limb:.98,barrel:[6.6,6.6,7.6],fluff:1.8,tailSeg:2.1,tailR:i=>2.2+Math.sin(i/9*Math.PI)*1.6,tailCol:['#2d2724','#8a6335'],tailShade:['#1a1614','#5f431f'],ear:EARS.spike,skull:muzzle(7.4,3),snout:2.2,neckR:.96,mouth:'#0f0c0b',scarf:['#d8402f','#a92c22'],col:{sock:'#e0ad6c',sockShade:'#b07f42',paw:'#e0ad6c'},marks:saddle('#2d2724',.05,.95,5.6),mask:{at:[10,0,-3.6],r:7.4}});
breed('doberman','Doberman','โดเบอร์แมน',{size:1.26,head:.8,coat:['#2f2a2c','#1a1718','#c9793a','#9c5620','#2f2a2c','#1a1718','#0f0d0e'],poses:dogPoses({short:-5.4,neck:3.4,tail:[.8,0,.2]}),leg:1.44,limb:.82,barrel:[5.4,5.6,7.6],tailSeg:.7,tailR:()=>1.8,ear:EARS.spike,skull:slim(7.8,7.6,2.7),eyeR:8.2,snout:1.4,brow:'#c9793a',neckR:.8,mouth:'#4a2a12',scarf:['#c9ced6','#8f97a3'],mask:{at:[9,0,-5],r:5.4}});
breed('greatdane','Great Dane','เกรทเดน',{size:1.52,head:.74,coat:['#8f9aab','#69748a','#7d889a','#596476','#7a8597','#566172','#252b36'],poses:dogPoses({short:-6.4,neck:4.4,tail:[-.2,.02,.12]}),runTail:0,leg:1.56,limb:.94,barrel:[5.8,6,8],tailSeg:2.2,tailR:i=>1.9-i*.09,flop:true,ear:EARS.hang(1.4),skull:jowl(5.4,3.8,1.8),snout:.6,neckR:.84,mouth:'#2f3642',scarf:['#f2b632','#c9861d'],mask:{at:[9,0,-4],r:6}});
breed('greyhound','Greyhound','เกรย์ฮาวด์',{size:1.2,head:.7,coat:['#d9c9b4','#b09c82','#fbf6ee','#d8cebf','#c4b095','#9a866a'],poses:dogPoses({short:-5.4,long:1.6,neck:3.6,tail:[-.6,.12,.06]}),runTail:-.2,leg:1.44,limb:.66,barrel:[4.8,4.2,7],tailSeg:2.2,tailR:i=>1.4-i*.07,flop:true,ear:EARS.rose,skull:slim(7,9.4,1.9),eyeR:7.5,eyeAt:.56,snout:2.6,neckR:.62,scarf:['#7b4fc0','#5b3795'],mask:{at:[11,0,-4],r:5}});
breed('stbernard','Saint Bernard','เซนต์เบอร์นาร์ด',{runTail:.15,size:1.48,head:1.02,coat:['#ffffff','#d8d3ca','#ffffff','#d8d3ca','#9c5226','#743714'],poses:dogPoses({short:-1,long:1,tail:[-.3,.07,.1]}),leg:1.08,limb:1.28,fat:1.16,fluff:2.8,mane:9.6,bare:true,tailSeg:2.1,tailR:i=>2.6+Math.sin(i/9*Math.PI)*1.6,flop:true,ear:EARS.hang(3),skull:jowl(3.6,4.4,3.4),snout:-.6,mouth:'#4a342a',eye:{k:.68,iris:['#2c1710','#6a3d22'],slit:false,lid:'#4a2a18'},marks:saddle('#b9672f',.05,.85,6),mask:{at:[8,0,-4],r:7},
  paint(g,ax){both(ax,g,'#6e3a1c',.72,.25,4.8,6.4);patch(ax,g,'#ffffff',0,.5,1.5,6)},top(g,ax){const q=ax.H(4,0,-15),x=px(q),y=py(q);g.strokeStyle='#3a2115';g.lineWidth=1;g.fillStyle='#b5763c';g.beginPath();g.roundRect(x-4,y-2.600,8,5.200,1.800);g.fill();g.stroke();g.strokeStyle='#e9c46a';g.beginPath();g.moveTo(x-2,y-2.500);g.lineTo(x-2,y+2.500);g.moveTo(x+2,y-2.500);g.lineTo(x+2,y+2.500);g.stroke()}});
breed('basset','Basset hound','บาสเซ็ต ฮาวด์',{size:.98,head:1.02,coat:['#ffffff','#d6cec2','#ffffff','#d6cec2','#a5602c','#7b4318'],poses:dogPoses({short:5,long:3.4,tail:[1,.06,.16]}),leg:.52,limb:1.2,reach:1.3,fat:1.02,tailSeg:2.3,tailR:i=>2-i*.09,flop:true,ear:EARS.hang(13),skull:jowl(5.4,3.8,3.2),snout:1.2,mouth:'#5a3a22',scarf:['#2d8a5f','#1f6545'],eye:{k:.74,iris:['#2c1710','#6a3d22'],slit:false,lid:'#a5602c'},marks:saddle('#33271f',.1,.8,5.4),mask:{at:[9,0,-4],r:6},paint(g,ax){both(ax,g,'#a5602c',.8,.2,5,6.6);patch(ax,g,'#ffffff',0,.5,1.3,6)}});
breed('beagle','Beagle','บีเกิล',{size:.88,head:.98,coat:['#ffffff','#d8d1c5','#ffffff','#d8d1c5','#b26a30','#87491a'],poses:dogPoses({short:.4,tail:[1.25,.03,.2]}),leg:.98,limb:.96,barrel:[6.8,6.6,7],tailSeg:2.6,tailR:i=>2-i*.07,tailCol:['#33271f','#ffffff'],tailShade:['#1f1712','#d8d1c5'],flop:true,ear:EARS.hang(5.6),skull:muzzle(5,3.6),mouth:'#5a3a22',scarf:['#d8402f','#a92c22'],marks:saddle('#33271f',.1,.85,5.6),mask:{at:[8.6,0,-4.4],r:6.4},paint(g,ax){both(ax,g,'#c47a3c',.72,.35,4.8,7);patch(ax,g,'#ffffff',0,.55,1.1,5.6)}});
breed('bordercollie','Border collie','บอร์เดอร์ คอลลี่',{size:1.08,head:.86,coat:['#2c2c33','#191a1f','#ffffff','#d2d7df','#2c2c33','#191a1f','#101116'],neck:'#ffffff',neckShade:'#d2d7df',poses:dogPoses({short:-1.8,long:1,tail:[-.3,.09,.12]}),runTail:0,leg:1.14,barrel:[6.4,6.4,7],fluff:2.8,mane:9.4,bare:true,tailSeg:2.2,tailR:i=>2+Math.sin(i/9*Math.PI)*2.6,tailCol:['#2c2c33','#ffffff'],tailShade:['#191a1f','#d2d7df'],ear:EARS.fold,skull:muzzle(6.6,2.9,.92),snout:1.4,mouth:'#39393f',eye:{k:.8,iris:['#6a4a1e','#d0a04a'],slit:false,lid:'#101116'},mask:{at:[9.4,0,-4.4],r:6.2},paint(g,ax){patch(ax,g,'#ffffff',0,.5,1.5,6.4)}});
breed('schnauzer','Schnauzer','ชเนาเซอร์',{size:.84,head:1,coat:['#7d828b','#5a5f68','#eceef1','#bfc4cc','#666b74','#474c55','#23262b'],poses:dogPoses({short:-.8,long:-.8,tail:[1.2,0,.2]}),leg:1.06,cuff:3.4,barrel:[6.4,6.4,7],tailSeg:.9,tailR:()=>1.8,flop:true,ear:EARS.fold,skull:tufts(muzzle(5,3.8,.84),[[8.4,2.8,-6.4,3],[7,2,-9.4,2.8],[9,0,-8.4,3]]),snout:.2,scarf:['#d8402f','#a92c22'],col:{sock:'#eceef1',sockShade:'#bfc4cc'},mask:{at:[9,0,-6.6],r:8.4},
  top(g,ax){for(const sg of[-1,1])ax.on(g,sg*.4,.42,10,()=>{g.fillStyle='#f4f5f7';g.strokeStyle='#5a5f68';g.lineWidth=.5;g.beginPath();g.moveTo(sg*-2.4,.8);g.quadraticCurveTo(sg*.4,-3,sg*3.6,1.8);g.quadraticCurveTo(sg*1,1.4,sg*-2.4,.8);g.fill();g.stroke()})}});
breed('sharpei','Shar pei','ชาร์ไป่',{size:1.02,head:1.12,coat:['#d8a56a','#ab7940','#b98350','#8f6133','#c28e54','#96683a'],poses:dogPoses({short:-.2,tail:[1.7,.55,.06]}),leg:1.02,limb:1.12,fat:1.04,tailSeg:1.8,tailR:i=>2.2-i*.1,flop:true,ear:EARS.fold,skull:jowl(4.4,5.6,1.4),snout:-.2,neckR:1.12,scarf:['#2f7fc1','#205d92'],tongue:'#5a5f9e',mouth:'#5a3a1e',eye:{k:.56,iris:['#2c1710','#5a3018'],slit:false,lid:'#7a5128'},mask:{at:[10,0,-3.6],r:7},
  marks:[.15,.3,.45,.6,.75,.9].flatMap(u=>[.5,1.2,1.9,2.6].map(a=>[u,a,1,'rgba(140,92,44,.4)'])),
  paint(g,ax){for(const b of[.35,.56,.78,1])ax.on(g,0,b,9,()=>{g.strokeStyle='rgba(120,76,34,.8)';g.lineWidth=.8;g.lineCap='round';g.beginPath();g.moveTo(-4.4,.9);g.quadraticCurveTo(-2.200,-1.400,0,.3);g.quadraticCurveTo(2.200,-1.400,4.400,.9);g.stroke()},-.1)}});
breed('bangkaew','Thai Bangkaew','ไทยบางแก้ว',{size:1.06,head:.9,coat:['#fffdf8','#dcd5c8','#fffdf8','#dcd5c8','#7a4a2a','#573217'],poses:dogPoses({short:-1.6,tail:[1.5,.28,.12]}),leg:1.12,barrel:[7,6.8,7.4],fluff:2.8,mane:10.4,bare:true,tailSeg:2.8,tailR:i=>2.2+Math.sin(i/9*Math.PI)*3.2,ear:EARS.tiny,skull:muzzle(6,2.9,.9),snout:.9,mouth:'#4a342a',marks:[[.2,1.3,5,'#7a4a2a'],[.3,2.1,4.4,'#7a4a2a'],[.72,.9,3.6,'#7a4a2a'],[.05,.4,3,'#7a4a2a']],mask:{at:[9,0,-4],r:5},paint(g,ax){both(ax,g,'#7a4a2a',.78,.35,4.4,6.6)}});
/* ---------- cats of every kind, and the other animals ----------
   All of them walk on the same skeleton as the first cat. Size, build, head, coat and extra parts
   (horns, shells, wings, trunks) are data, so one more animal costs nothing until it is picked. */
const kind=(base,kin,acts)=>(id,en,th,{coat:[a,a2,b,b2,e=a,e2=a2,line='#3a2115'],...o})=>{
  const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)).join(),K={...base,neck:a,neckShade:a2,...o,col:{...base.col,cream:a,creamShade:a2,dark:b,darkClear:`rgba(${rgb(b)},0)`,darkShade:b2,ear:e,earShade:e2,line,paw:b,
    soft:`rgba(${rgb(line)},.55)`,legLine0:`rgba(${rgb(line)},0)`,legLine1:`rgba(${rgb(line)},.6)`,tail:o.tailCol||[a,a],tailShade:o.tailShade||[a2,a2],...o.col}};
  PETS[id]={en,th,kin,size:o.size,make:(x,y)=>new Quad(x,y,K),acts};
};
/* build: short = lower body, long = longer, neck = higher head, tail = [height, curl, sway] */
const build=({short=0,long=0,neck=0,ahead=0,slope=0,tail,pupil}={})=>tweak('*',(v,k)=>{
  const up=['follow','stretch'].includes(k),sit=['sit','dizzy'].includes(k);
  return{hipZ:v.hipZ-(up?short+slope:0),chZ:v.chZ-(up?short:sit?short*.55:0),len:v.len+long*(sit||k==='hang'?.3:1),hZ:v.hZ+(up||sit?neck:0),hF:v.hF+(up||sit?ahead:0),pupil:pupil??v.pupil,
    ...(tail?{tailP:({follow:tail[0],sit:tail[0]<.6?-.3:.5,sleep:-.2,hang:-.8,fall:.2})[k]??tail[0],tailC:({sleep:.02,hang:.1,fall:.1})[k]??tail[1],tailY:k==='sleep'?-.3:0,sway:k==='sleep'?.01:tail[2]}:{})}});
/* two legs: the body stands on its hips */
const upright=({hip=9,ch=15,len=3,ahead=3,neck=7,tail=[.3,0,.05]})=>tweak('*',(v,k)=>{
  const low=k==='sit'?3.2:k==='crouch'?2.4:k==='dizzy'?2:0,free=!['sleep','roll','fall','hang'].includes(k);
  return{pupil:.6,tailP:k==='hang'?-.9:tail[0],tailC:tail[1],tailY:0,sway:tail[2],...(free?{hipZ:hip-low,chZ:ch-low,len,hF:ahead,hZ:neck,w:[1,1,...v.w.slice(2)].map((w,i)=>i>1&&['sit','dizzy','stretch','crouch'].includes(k)?0:w)}:{len:Math.min(v.len,len+1)})}});
/* spots and stripes round the body */
const spots=(c,r,n=5)=>{const l=[];for(let i=0;i<n;i++)for(let j=0;j<4;j++)l.push([(i+.3+(j%2)*.5)/n,.1+j*.98+(i%2)*.2,r*(.8+((i*7+j*5)%5)*.1),c]);return l};
const bands=(c,w,n=6,a=.05,b=3.09)=>Array.from({length:n},(_,i)=>[(i+.35)/n,a+(i%2)*.16,b-(i%2)*.16,w,c]);
/* flat marks on the face */
const lineOn=(ax,g,c,w,a,b,pts)=>ax.on(g,a,b,9,()=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();pts.forEach((p,i)=>g[i?'lineTo':'moveTo'](p[0],p[1]));g.stroke()},-.05);
const tabby=c=>(g,ax)=>{for(const x of[-2.6,0,2.6])lineOn(ax,g,c,1.2,0,.78,[[x,-2.4],[x*.7,2]]);for(const sg of[-1,1])for(const y of[-1.2,1.4])lineOn(ax,g,c,1,sg*1.05,-.12,[[-sg*1.4,y],[sg*2.4,y-.8]])};
const ROUND=(k=1,out=0)=>(H,sg,back,tw)=>({A:H(1.4,sg*3,7.6),B:H(-2,sg*8.4,3),T:H(-back*4,sg*(7.4+3*k+out)+tw,6.6+5.4*k-back*3),m1:H(.6,sg*(2.6+out),9.4+5*k-back*3),m2:H(-.8-back*2,sg*(9+5.6*k+out),5+2.6*k-back*2)});
const LONG=(l,sp=0)=>(H,sg,back,tw)=>({A:H(1.2,sg*1,7.4),B:H(-1.8,sg*6.2,5.6),T:H(-1-back*13,sg*(4.6+sp+back*2)+tw,l-back*(l-12)),m1:H(.6-back*6,sg*(.6+sp*.4),l*.86-back*5),m2:H(-1.4-back*7,sg*(9+sp),l*.8-back*6)});
const SIDE=(l,z=4,d=0)=>(H,sg,back,tw)=>({A:H(.6,sg*6.4,z+2),B:H(-2,sg*7,z-2.4),T:H(-1-back*3,sg*(8.6+l)+tw,z-d),m1:H(1,sg*(8+l*.6),z+3.4-d*.4),m2:H(-1.6-back*2,sg*(8+l*.6),z-4-d)});
const NONE=(H,sg)=>{const q=H(-1,sg*4,1);return{A:q,B:q,T:q,m1:q,m2:q}};

/* ---- cats ---- */
const catActs=quadActs({swat:['Swat','ตบ'],leap:['Pounce','กระโจน'],groom:['Wash','เลียขน']});
PETS.cat.kin='cat';
const cat=kind(CAT,'cat',catActs),round=(p,hd,H)=>{ball(p,hd,9.2);for(const sg of[-1,1])ball(p,H(1.6,sg*4.4,-2.2),7);ball(p,H(5.6,0,-2.9),4)};
const GOLD={iris:['#b8741a','#ffd257']},GREEN={iris:['#3f8a35','#c4ec7a']},BLUE={};
cat('tabby','Orange tabby','แมวส้ม',{coat:['#f0a04b','#cc7a2a','#fff1dc','#e4cba6'],eye:GREEN,stripes:bands('#c86d20',1.5,6,.35,2.8),rings:'#c86d20',mask:{at:[7,0,-4.6],r:7},paint:tabby('#c86d20'),size:1.04});
cat('blackcat','Black cat','แมวดำ',{coat:['#34323b','#201f26','#3d3b45','#26252c','#34323b','#201f26','#131217'],eye:GOLD,poses:build({long:.6}),barrel:[7,6.4,6.6],limb:.9,col:{pink:'#7a5a64'},mask:{at:[7,0,-4],r:4}});
cat('khaomanee','Khao Manee (white)','แมวขาวมณี',{coat:['#ffffff','#d9dee6','#ffffff','#d9dee6','#ffffff','#d9dee6','#3b3f49'],eye:{odd:['#c98a12','#ffdf6a']},barrel:[7.2,6.6,6.8],mask:{at:[7,0,-4],r:4},size:.96});
cat('calico','Calico','แมวสามสี',{coat:['#fffaf1','#dccfbc','#fffaf1','#dccfbc','#e8923c','#c06d1e'],eye:GREEN,mask:{at:[7,0,-4],r:4},tailCol:['#e8923c','#3a3233'],tailShade:['#c06d1e','#262021'],marks:[[.1,1.2,5.4,'#e8923c'],[.42,2.2,4.8,'#3a3233'],[.75,1,4.6,'#3a3233'],[.85,2.3,3.8,'#e8923c'],[.3,.2,3,'#3a3233']],
  paint(g,ax){patch(ax,g,'#e8923c',.75,.65,4.6,5);patch(ax,g,'#3a3233',-.8,.7,4.6,4.8)}});
cat('tuxedo','Tuxedo cat','แมวทักซิโด้',{coat:['#2e2c34','#1b1a20','#ffffff','#d6d9e0','#2e2c34','#1b1a20','#121116'],neck:'#ffffff',neckShade:'#d6d9e0',eye:GREEN,mask:{at:[8,0,-5.4],r:7.6},marks:[[1,-.6,5,'#ffffff'],[1,3.7,5,'#ffffff']],size:1.06,paint(g,ax){patch(ax,g,'#ffffff',0,.1,1.3,3.4)}});
cat('korat','Korat','แมวสีสวาด',{coat:['#8d9aae','#6a778c','#98a5b8','#74819a','#8290a5','#606d82','#2a303c'],eye:GREEN,mask:{at:[7,0,-4],r:4},barrel:[7,7,7.4],ear:EARS.tall});
cat('persian','Persian','แมวเปอร์เซีย',{size:1.06,head:1.12,coat:['#f3e3ca','#d3bb97','#fff6e6','#e2d0b2','#ecd6b4','#c8ab80'],poses:build({short:2.6,long:-.6,tail:[.5,.1,.1]}),leg:.78,limb:1.14,fluff:3.6,mane:11.8,bare:true,tailSeg:2.4,tailR:i=>3+Math.sin(i/9*Math.PI)*3,ear:EARS.tiny,skull:tufts(round,RING),eye:{iris:['#c26a12','#ffb347'],k:1.08},mask:{at:[8,0,-4],r:6}});
cat('mainecoon','Maine Coon','เมนคูน',{size:1.4,head:.92,coat:['#9a7350','#714f33','#f0dfc6','#cfb797','#8a6343','#62432b'],poses:build({short:-1,long:2,tail:[.7,.12,.1]}),leg:1.06,limb:1.12,fluff:2.8,mane:10.4,bare:true,neck:'#d8bd99',neckShade:'#b39570',tailSeg:3.2,tailR:i=>3+Math.sin(i/9*Math.PI)*3.2,rings:'#56392a',ear:EARS.spike,eye:GOLD,stripes:bands('#56392a',1.6,6,.5,2.6),mask:{at:[8,0,-4.6],r:6.4},paint:tabby('#56392a')});
cat('sphynx','Sphynx','สฟิงซ์',{size:.98,head:.94,coat:['#eec3ad','#cf9a83','#f7d7c5','#dcaf9a','#e8b39c','#c58a73','#6b3f33'],poses:build({long:.6,neck:1.4,tail:[1.1,.05,.12]}),limb:.74,barrel:[7,5.8,5.8],neckR:.72,tailR:i=>1.7-i*.12,ear:EARS.huge,eye:{iris:['#2b8fa8','#a8f0ea'],k:1.1},mask:{at:[8,0,-4],r:5},stripes:bands('rgba(180,110,90,.55)',.6,5,.7,2.4),
  paint(g,ax){for(const y of[-1.4,.2,1.8])lineOn(ax,g,'rgba(170,100,82,.7)',.6,0,.75,[[-3,y+.7],[0,y],[3,y+.7]])}});
cat('scottishfold','Scottish fold','สกอตติช โฟลด์',{size:1,head:1.16,coat:['#a9adb8','#828793','#f6f4f0','#d5d2cc','#979ba7','#737884','#2e313a'],poses:build({short:1.4,long:-.6}),leg:.88,fat:1.08,ear:EARS.fold,flop:true,skull:round,eye:{iris:['#b8741a','#ffd257'],k:1.18},stripes:bands('#7b808d',1.5,5,.6,2.5),rings:'#7b808d',mask:{at:[8,0,-5],r:6}});
cat('munchkin','Munchkin','มันช์กิ้น',{size:.86,head:1.12,coat:['#c9a37c','#a27c57','#fff5e6','#dccbb2','#b88f67','#906a46'],poses:build({short:5,long:1.6}),leg:.52,limb:1.04,stance:1.1,reach:1.1,eye:{k:1.1,iris:['#2f86d6','#9be2ff']},stripes:bands('#8d6540',1.5,6,.4,2.7),rings:'#8d6540',mask:{at:[7.6,0,-5],r:7.6},paint:tabby('#8d6540')});
cat('bengal','Bengal','เบงกอล',{size:1.12,head:.88,coat:['#e2a759','#b97f35','#fbe7c2','#dcc08e','#d69645','#ab7127'],poses:build({short:-1.4,long:1.4,tail:[.4,.06,.1]}),leg:1.14,barrel:[6.6,6,6.8],eye:GREEN,marks:[...spots('#5b3318',2.3),...spots('#c4802f',1.1)],rings:'#5b3318',mask:{at:[8,0,-4.6],r:5.6},paint:tabby('#5b3318')});
cat('ragdoll','Ragdoll','แร็กดอลล์',{size:1.24,head:.98,coat:['#fbf4e9','#d9ccb9','#7d6a66','#5e4e4b','#7d6a66','#5e4e4b'],poses:build({long:1,tail:[.6,.12,.08]}),fluff:3,mane:10.6,bare:true,tailSeg:2.8,tailR:i=>2.8+Math.sin(i/9*Math.PI)*2.8,tailCol:['#b7a69c','#7d6a66'],tailShade:['#968579','#5e4e4b'],col:{paw:'#ffffff',sock:'#ffffff',sockShade:'#dcdfe6'},mask:{at:[7,0,-1.6],r:9},paint(g,ax){patch(ax,g,'#ffffff',0,-.2,3.2,5)}});
cat('british','British shorthair','บริติช ชอร์ตแฮร์',{size:1.14,head:1.14,coat:['#8794a9','#667389','#909db1','#707d93','#7c899e','#5d6a7f','#29303d'],poses:build({short:1.6,long:-.8}),leg:.88,limb:1.2,fat:1.16,tailR:i=>3.2-i*.04,tailSeg:2.6,ear:EARS.tiny,skull:round,eye:{iris:['#c26a12','#ffb347'],k:1.05},mask:{at:[7,0,-4],r:4}});

/* ---- everyone else ---- */
const BEAST={...DOG,shut:true,bare:true,brow:null,wag:2.6,wagLag:.4,runTail:.2,poses:build({pupil:.6})};
const beastActs=quadActs({swat:['Poke','แตะ'],leap:['Jump','กระโดด'],groom:['Tilt head','เอียงคอ']});
const wild=kind(BEAST,'wild',beastActs),farm=kind(BEAST,'farm',beastActs),small=kind(BEAST,'small',beastActs);
const EYE=(k,a='#2c1710',b='#6a3d22',lid='#3a2a22')=>({k,iris:[a,b],slit:false,lid});
/* a mirrored pair of parts on the head */
const pair=(h,c,f,back=0)=>[-1,1].map(sg=>{const p=new Path2D(),m=f(p,sg);return{p,c,k:h.hk+(back||(depth(sub(m,h.hd))>=0?.6:-.6))}});
const horn=(p,H,pts)=>{for(let i=1;i<pts.length;i++){const[a,b]=[pts[i-1],pts[i]];cone(p,H(a[0],a[1],a[2]),a[3],H(b[0],b[1],b[2]),b[3])}return H(...pts[0].slice(0,3))};
// round ears that stick out like a teddy bear's
const buttons=(c,inn,r=4.2,y=7.4,z=7.4)=>h=>pair(h,c,(p,sg)=>{const q=h.H(-1,sg*y,z);ball(p,q,r);return q}).map((o,i)=>({...o,after(g){const q=h.H(.4,(i?1:-1)*y,z);if(depth(h.F)<.1)return;g.fillStyle=inn;g.beginPath();g.arc(px(q),py(q),r*.55,0,TAU);g.fill()}}));
const pigNose=(w,h,c,c2)=>function(g,ax){ax.on(g,0,-.2,12.9+(this.snout||0),()=>{g.fillStyle=c;g.strokeStyle=c2;g.lineWidth=.6;g.beginPath();g.ellipse(0,0,w,h,0,0,TAU);g.fill();g.stroke();g.fillStyle=c2;for(const s of[-1,1]){g.beginPath();g.ellipse(s*w*.4,0,.55,.95,0,0,TAU);g.fill()}},-.05);
  ax.on(g,0,-.62,11.4+(this.snout||0)*.6,()=>{g.strokeStyle=c2;g.lineWidth=.6;g.lineCap='round';g.beginPath();g.moveTo(-2.4,0);g.quadraticCurveTo(0,1.7,2.4,0);g.stroke()},0)};

wild('tiger','Tiger','เสือโคร่ง',{size:1.5,head:1.02,coat:['#f29a3a','#c9731c','#fff6e8','#dccbb0','#e58a2a','#b8651a'],poses:build({long:2,tail:[.2,.12,.1]}),limb:1.26,fat:1.08,tailSeg:3.1,tailR:()=>2.5,ear:ROUND(.6),skull:muzzle(3,4.4,1.1),snout:-1.4,nose:'#d8707a',eye:EYE(.8,'#b8741a','#ffd257'),stripes:bands('#2b2020',1.35,6,.1,3),rings:'#2b2020',mask:{at:[8,0,-5],r:7.6},paint(g,ax){tabby('#2b2020')(g,ax);both(ax,g,'#fff6e8',.42,.42,1.9,1.4)}});
wild('lion','Lion','สิงโต',{size:1.52,head:.98,coat:['#e8b465','#c18b3c','#f8e2b8','#d9bc86','#d9a14f','#b07b2f'],poses:build({long:1.4,tail:[.2,.12,.14]}),limb:1.2,neck:'#8a4a22',neckShade:'#643214',mane:15,maneAt:.72,tailSeg:3,tailR:i=>i>7?3.4:1.5,tip:'#8a4a22',ear:ROUND(.5),skull:muzzle(3.6,4.2,1.06),snout:-1,eye:EYE(.76,'#8a5a16','#e8b440'),mask:{at:[8.4,0,-5],r:6.6}});
wild('snowleopard','Snow leopard','เสือดาวหิมะ',{size:1.36,head:.92,coat:['#e4e5ea','#b9bcc8','#ffffff','#d8dbe3','#d2d4dc','#a8abb8','#2f323c'],poses:build({long:2.2,tail:[.3,.14,.1]}),limb:1.2,fluff:2.2,tailSeg:3.4,tailR:i=>3.4+Math.sin(i/9*Math.PI)*1.4,rings:'#6d717f',ear:ROUND(.45),skull:muzzle(3,4,1.06),snout:-1.4,nose:'#c98a92',eye:EYE(.8,'#4d8fa0','#c0eee8'),marks:spots('#6d717f',2.1,6),mask:{at:[8,0,-5],r:6},paint(g,ax){for(const q of[[0,.9,.9,.9],[.4,.75,.8,.8],[-.4,.75,.8,.8],[.85,.6,.9,.8],[-.85,.6,.9,.8]])patch(ax,g,'#6d717f',...q)}});
wild('fox','Fox','จิ้งจอก',{col:{sock:'#4a2c22',sockShade:'#30190f',paw:'#4a2c22'},size:1,head:.94,coat:['#ec7a2c','#bd5715','#ffffff','#d9d3cb','#ec7a2c','#bd5715'],poses:build({short:-.6,long:1,tail:[.1,.1,.12]}),limb:.78,barrel:[6.4,6,6.6],tailSeg:3.1,tailR:i=>2.2+Math.sin(i/9*Math.PI)*4,tip:'#ffffff',ear:EARS.tall,skull:slim(8.6,6.8,2),snout:-.2,eye:EYE(.78,'#a86a14','#f0b840'),mask:{at:[8.6,0,-6],r:7.6}});
wild('wolf','Wolf','หมาป่า',{size:1.34,head:.94,coat:['#7d8492','#5a606d','#e8eaee','#bfc4ce','#5e6573','#434955','#22262e'],poses:build({short:-2.4,long:1.4,neck:.6,tail:[-.4,.08,.08]}),leg:1.2,fluff:2.8,mane:10.6,neck:'#aab0bc',neckShade:'#838a98',tailSeg:2.6,tailR:i=>2.4+Math.sin(i/9*Math.PI)*2.4,tip:'#434955',ear:EARS.up,skull:muzzle(6.8,2.9,1),snout:1.4,eye:EYE(.72,'#a8780e','#ffd84a'),marks:saddle('#5a606d',.05,.95,5.4),mask:{at:[8,0,-5.4],r:8},howl:true});
wild('redpanda','Red panda','แพนด้าแดง',{col:{sock:'#3a2320',sockShade:'#241412',paw:'#3a2320'},size:.94,head:1.12,coat:['#c65a2a','#963c14','#fff3e2','#dcc8ac','#fff3e2','#dcc8ac'],poses:build({short:2,tail:[.2,.12,.1]}),leg:.84,fluff:2.4,tailSeg:3.2,tailR:i=>3+Math.sin(i/9*Math.PI)*2,rings:'#f0b27c',ear:ROUND(.7),skull:muzzle(2.4,3.2,1.12),snout:-2.2,eye:EYE(.8),mask:{at:[9,0,-4.6],r:5.6},paint(g,ax){both(ax,g,'#fff3e2',.42,.5,1.8,1.3);both(ax,g,'#fff3e2',.95,-.1,3,3.8);both(ax,g,'#8a3a16',.5,-.5,1.2,3)}});
wild('panda','Giant panda','แพนด้า',{size:1.36,head:1.18,coat:['#ffffff','#d5d9e0','#ffffff','#d5d9e0','#2c2b31','#1a191e','#201f25'],poses:build({short:1.4,long:-.4}),leg:.9,limb:1.36,fat:1.2,tailSeg:.3,tailR:()=>2.6,flop:true,ear:NONE,parts:buttons(['#2c2b31','#1a191e'],'#3d3c44',4.2,7,7.4),skull:muzzle(2.6,3.8,1.14),snout:-2,legCol:['#2c2b31','#1a191e'],eye:EYE(.74),neck:'#2c2b31',neckShade:'#1a191e',stripes:[[.92,-1,4.2,7,'#2c2b31']],mask:{at:[8,0,-4],r:4},paint(g,ax){both(ax,g,'#2c2b31',.5,.02,3.4,4,0,9)}});
wild('polarbear','Polar bear','หมีขาว',{size:1.56,head:.9,coat:['#fbfaf5','#d5d6d6','#ffffff','#dcdedf','#f0eee6','#c9cac9','#3a3d44'],poses:build({short:-.4,long:1.6,ahead:1}),limb:1.4,fat:1.2,fluff:1.8,tailSeg:.3,tailR:()=>2.4,ear:NONE,parts:buttons(['#fbfaf5','#d5d6d6'],'#cfcac2',2.9,6.4,7.2),skull:muzzle(5.4,3.8,1),snout:.4,eye:EYE(.6),mask:{at:[8,0,-4],r:4}});
wild('raccoon','Raccoon','แร็กคูน',{col:{sock:'#4b4e58',sockShade:'#33353d',paw:'#4b4e58'},size:.92,head:1.06,coat:['#8f939e','#696d79','#eef0f3','#c5c9d1','#6f7480','#50545f','#26282f'],poses:build({short:1.6,tail:[.2,.12,.1]}),leg:.9,fluff:2.4,tailSeg:2.9,tailR:i=>2.8+Math.sin(i/9*Math.PI)*1.6,rings:'#2f3138',ear:ROUND(.6),skull:muzzle(4.4,2.5,1.08),snout:-.6,eye:EYE(.76),mask:{at:[8,0,-5],r:6.4},paint(g,ax){both(ax,g,'#eef0f3',.45,.42,3.4,1.6);both(ax,g,'#2f3138',.6,.02,4.2,2.7,0,9)}});
wild('giraffe','Giraffe','ยีราฟ',{size:1.5,head:.72,coat:['#f3cf83','#cda255','#f8e2b0','#d8b878','#e9c070','#bf9244'],poses:build({short:-4.6,neck:13,ahead:1.6,slope:1.4,tail:[-1,.04,.14]}),runTail:-.5,leg:1.42,limb:.72,barrel:[5.8,5.8,6.6],longNeck:.62,neckR:.74,tailSeg:1.7,tailR:i=>i>7?2.2:.9,tip:'#5a3418',ear:SIDE(5,4),skull:slim(7.4,7,3.4),snout:.6,eyeR:7.8,eye:EYE(.92),marks:spots('#a8642a',2.6,5),neckSpots:'#a8642a',mask:{at:[10,0,-4],r:5},parts:h=>pair(h,['#a8642a','#7c4517'],(p,sg)=>horn(p,h.H,[[0,sg*2.6,6.6,1.1],[-.4,sg*3,12,1.1],[-.4,sg*3,12.6,2]]))});
wild('elephant','Elephant','ช้าง',{size:1.6,head:1.1,coat:['#9aa3b2','#737c8c','#a9b2c0','#808998','#8c95a5','#697282','#2d323c'],poses:build({short:.4,tail:[-1,.03,.12]}),runTail:-.6,limb:1.5,fat:1.3,tailSeg:1.5,tailR:i=>i>7?1.8:.9,ear:NONE,skull(p,hd,H){ball(p,hd,9);for(const sg of[-1,1])ball(p,H(1,sg*3.6,2.6),6.6)},eye:EYE(.6),features(){},mask:{at:[7,0,-4],r:4},
  parts(h){const p=new Path2D(),s=Math.sin(h.t*2.2)*1.2,up=h.lift*9;let q=h.H(7,0,-2),r=4;const c=[[10.6,0,-6],[12,s*.5,-10.6],[12.6+up*.3,s,-14.6+up],[14.4+up*.4,s*1.4,-17.4+up*2]];for(const v of c){const n=h.H(...v);n[2]=Math.max(h.alt+2,n[2]);cone(p,q,r,n,r-=.55);q=n}
    return[{p,c:['#9aa3b2','#737c8c'],k:h.hk+(depth(h.F)>0?.9:-.9)},...pair(h,['#8c95a5','#697282'],(p,sg)=>{const f=Math.sin(h.t*3)*.8;cone(p,h.H(-1,sg*8,4),4.4,h.H(-2.6-f,sg*13.4,3.4),6);cone(p,h.H(-2.6-f,sg*13.4,3.4),6,h.H(-2-f,sg*11.4,-4.6),4);cone(p,h.H(-1,sg*8,4),4.4,h.H(-2-f,sg*11.4,-4.6),4);return h.H(-2,sg*11,1)}),...pair(h,['#fffaf0','#ddd2bd'],(p,sg)=>horn(p,h.H,[[6,sg*3.8,-5,1.4],[10,sg*4.8,-8.4,1.1],[12.6,sg*4.8,-8,.5]]))]}});
wild('monkey','Monkey','ลิง',{size:.92,head:1.08,coat:['#a5713f','#7d5127','#f3d3a8','#d1ab7c','#f3d3a8','#d1ab7c'],poses:build({short:.6,neck:1,tail:[.9,.26,.12]}),limb:.8,barrel:[6.4,6,6],tailSeg:3.4,tailR:()=>1.4,flop:true,ear:NONE,parts:buttons(['#f3d3a8','#d1ab7c'],'#dba77c',3.6,9.6,.6),skull:muzzle(1.6,4,1),snout:-2.8,nose:'#8a5a34',eye:EYE(.84),mask:{at:[8.6,0,-4],r:6.4},paint(g,ax){both(ax,g,'#f3d3a8',.4,.05,3.2,3.6)}});
wild('koala','Koala','โคอาลา',{size:.96,head:1.26,coat:['#a3abb8','#7c8492','#eef1f4','#c8cdd6','#98a0ae','#727a88','#2f343d'],poses:build({short:1.8,long:-1.4}),leg:.86,limb:1.1,fat:1.08,tailSeg:.2,tailR:()=>2,ear:NONE,parts:buttons(['#98a0ae','#727a88'],'#e6dde0',6.2,10,4.6),skull:muzzle(1.4,3.8,1.06),snout:-3,eye:EYE(.64),mask:{at:[8,0,-7],r:5},features(g,ax){ax.on(g,0,-.12,10.9,()=>{g.fillStyle='#2b2a30';g.beginPath();g.ellipse(0,0,2,3,0,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.5)';g.beginPath();g.ellipse(-.6,-1.4,.5,.8,0,0,TAU);g.fill()},-.05)}});
wild('hippo','Pygmy hippo','ฮิปโปแคระ',{size:1,head:1.14,coat:['#7b6f7d','#584e5b','#c79aa4','#a27681','#6d626f','#4d4450','#2a232c'],poses:build({short:4,long:.4}),leg:.6,limb:1.2,stance:1.2,fat:1.28,tailSeg:.4,tailR:()=>1.6,ear:NONE,parts:buttons(['#6d626f','#4d4450'],'#c79aa4',2.2,5.8,6.8),skull(p,hd,H){ball(p,hd,8.4);cone(p,H(3,0,-2),6.6,H(8.4,0,-3.8),6.4);for(const sg of[-1,1])ball(p,H(9,sg*3,-3.4),4.4)},snout:1.6,col:{sock:'#7b6f7d',sockShade:'#584e5b',paw:'#6d626f'},eyeUp:.42,eye:EYE(.66),mask:{at:[11,0,-5],r:6.4},features:pigNose(0.01,.01,'#a27681','#4a3440')});
wild('crocodile','Crocodile','จระเข้',{size:1.26,head:.94,coat:['#6f9a4c','#4d7431','#d8dfa0','#b2ba78','#6f9a4c','#4d7431','#24351a'],poses:build({short:6.4,long:4.4,neck:-3.4,ahead:2,tail:[-.35,.07,.14]}),runTail:0,leg:.44,limb:.9,stance:1.5,reach:1.3,fat:.92,tailSeg:3.8,tailR:i=>5.4-i*.5,ear:NONE,skull(p,hd,H){ball(p,hd,7.2);for(const sg of[-1,1])ball(p,H(2,sg*4,4.4),3.6);cone(p,H(3,0,-1.6),6,H(16,0,-3),4);ball(p,H(17,0,-2.2),3.6)},eyeUp:.62,eyeR:8.8,eye:{k:.72,iris:['#a8780e','#ffe05a'],lid:'#24351a'},mask:{at:[8,0,-9],r:5},
  features(g,ax){const{H}=ax;for(const sg of[-1,1]){g.fillStyle='#24351a';const n=H(18,sg*1.4,.8);g.beginPath();g.arc(px(n),py(n),.6,0,TAU);g.fill();if(depth(ax.R)*sg<-.35)continue;g.fillStyle='#fffdf2';for(let i=0;i<5;i++){const a=H(7+i*2.4,sg*(5-i*.25),-3.6),b=H(8.6+i*2.4,sg*(5-i*.25),-3.6),c=H(7.8+i*2.4,sg*(5-i*.25),-5.6);g.beginPath();g.moveTo(px(a),py(a));g.lineTo(px(b),py(b));g.lineTo(px(c),py(c));g.fill()}}},
  parts(h){const p=new Path2D();for(let i=0;i<7;i++){const q=add(mix(h.hip,h.chest,i/6),h.up,h.B[1]*.86);for(const sg of[-1,1]){const a=add(q,h.side,sg*2.4);cone(p,a,1.7,add(a,h.up,2.8),.3)}}return[{p,c:['#587f39','#3f6127'],k:4}]}});

farm('pig','Pig','หมู',{size:1.06,head:1.08,coat:['#f7b3b8','#d98990','#fbc9cc','#e2a0a6','#f09ea6','#cc7a83','#6b3038'],poses:build({short:3,tail:[1.2,.8,.1]}),leg:.68,limb:.96,fat:1.3,tailSeg:1.2,tailR:()=>1.1,flop:true,ear:EARS.fold,skull:muzzle(4,4,1.06),snout:-.9,eye:EYE(.72),mask:{at:[8,0,-4],r:4},features:pigNose(3.6,2.9,'#f28f9b','#a84a58')});
farm('sheep','Sheep','แกะ',{col:{sock:'#3f3a3d',sockShade:'#2a2628',paw:'#3f3a3d'},size:1.1,head:.92,coat:['#fdfaf1','#d8d2c2','#3f3a3d','#2a2628','#3f3a3d','#2a2628','#2c2829'],poses:build({short:1.2,tail:[-.4,0,.1]}),limb:.66,fat:1.2,fluff:4.6,mane:9.8,tailSeg:.6,tailR:()=>3,flop:true,ear:SIDE(4.4,1,2),headCol:['#4a4447','#322d30'],skull:slim(7.8,5,3.4),snout:-1.4,eyeR:8.4,eye:EYE(.76,'#8a5a16','#e8c060','#d8d2c2'),nose:'#1a1718',mouth:'#8a8084',mask:{at:[8,0,-4],r:2},parts(h){const p=new Path2D();for(const[a,b,c,r]of[[1,0,8,4.4],[1,-4,7,3.6],[1,4,7,3.6],[-3,0,8,4.4],[-4,-5,5,4],[-4,5,5,4]])ball(p,h.H(a,b,c),r);return[{p,c:['#fdfaf1','#d8d2c2'],k:h.hk+.5}]}});
farm('goat','Goat','แพะ',{size:1.02,head:.86,coat:['#f3ece0','#cdc3b2','#b98a58','#94683a','#d9c7ab','#b39f80'],poses:build({short:-1.6,neck:1.6,tail:[1.2,0,.2]}),leg:1.12,limb:.72,barrel:[6.8,7,6.8],neckR:.82,tailSeg:.7,tailR:()=>1.9,flop:true,ear:SIDE(6,3,3),skull:slim(7.8,6.6,3),snout:-.2,eyeR:8.3,eye:EYE(.76,'#a8780e','#ffe08a'),mask:{at:[8,0,2],r:7},marks:[[.2,1.4,5.6,'#b98a58'],[.7,2,4,'#b98a58']],parts:h=>[...pair(h,['#8c8073','#665b50'],(p,sg)=>horn(p,h.H,[[0,sg*2.6,6.6,1.8],[-3,sg*3.6,12,1.4],[-8,sg*4.6,13.4,.7]])),(()=>{const p=new Path2D();cone(p,h.H(8,0,-6),2,h.H(7.4,0,-12),.5);return{p,c:['#f3ece0','#cdc3b2'],k:h.hk+(depth(h.F)>0?.7:-.7)}})()]});
farm('cow','Cow','วัว',{size:1.44,head:.92,coat:['#ffffff','#d6d6da','#2f2c31','#1d1b1f','#2f2c31','#1d1b1f'],poses:build({short:-.6,long:2,tail:[-1,.03,.16]}),runTail:-.5,limb:.96,fat:1.16,tailSeg:2,tailR:i=>i>7?2.4:.9,tip:'#2f2c31',flop:true,ear:SIDE(5,2.6,1),skull(p,hd,H){ball(p,hd,8.2);cone(p,H(3,0,-1.6),6,H(9,0,-4),5)},snout:-.4,eyeR:8.7,eyeUp:.16,eye:EYE(.78),col:{sock:'#ffffff',sockShade:'#d6d6da',paw:'#4a4448'},mask:{at:[8,0,-4],r:1},marks:[[.12,1.1,6,'#2f2c31'],[.45,2.3,6,'#2f2c31'],[.8,.9,5,'#2f2c31'],[.35,.1,4,'#2f2c31'],[.8,3,4,'#2f2c31']],paint(g,ax){patch(ax,g,'#2f2c31',.8,.4,4.6,5.6);patch(ax,g,'#f5b9b9',0,-.35,5.4,3.8)},features:pigNose(3.8,2.6,'#f5b9b9','#a86a70'),parts:h=>pair(h,['#e8d9b8','#bda981'],(p,sg)=>horn(p,h.H,[[0,sg*4.6,6.4,1.7],[.4,sg*8,9.4,1.2],[1,sg*8.4,12.4,.5]]))});
farm('buffalo','Water buffalo','ควาย',{size:1.56,head:.94,coat:['#5d626d','#41454f','#70757f','#52565f','#535862','#3b3f48','#1f2229'],poses:build({short:.2,long:2.2,ahead:1,tail:[-1,.03,.14]}),runTail:-.5,limb:1.16,fat:1.26,tailSeg:1.9,tailR:i=>i>7?2.2:.9,tip:'#2c2f37',flop:true,ear:SIDE(5,0,2),skull(p,hd,H){ball(p,hd,8.4);cone(p,H(3,0,-1.6),6.2,H(9.6,0,-4.4),5)},snout:.1,eyeR:8.8,eye:EYE(.66),mask:{at:[9,0,-5],r:5},col:{sock:'#b9b4ac',sockShade:'#938e87',paw:'#41454f'},features:pigNose(3.6,2.4,'#33363f','#16181d'),parts:h=>pair(h,['#a7a08f','#7b7565'],(p,sg)=>horn(p,h.H,[[-.6,sg*4.6,5.6,2.6],[-3,sg*10.6,6.4,2.1],[-5.6,sg*14,10,1.4],[-6.4,sg*12.8,14,.6]]))});
const crest=(c,n=6)=>h=>{const p=new Path2D(),l=[h.H(1,0,9),...Array.from({length:n},(_,i)=>{const q=mix(h.H(-4,0,6),add(h.chest,h.up,5),i/(n-1));return q})];l.forEach((q,i)=>ball(p,q,i?2.7:3));return[{p,c,k:h.hk-(depth(h.F)>0?.7:-.7)}]};
farm('horse','Horse','ม้า',{size:1.54,head:.8,coat:['#a8683a','#7c4722','#ffffff','#d6d6da','#a8683a','#7c4722'],poses:build({short:-4.4,long:1.6,neck:5.4,ahead:2,tail:[-.3,-.1,.14]}),runTail:.2,leg:1.4,limb:.78,barrel:[6.8,6.4,7],longNeck:.8,neckR:.86,tailSeg:2.3,tailR:i=>2+Math.sin(i/9*Math.PI)*1.6,tailCol:['#3a241a','#3a241a'],tailShade:['#241510','#241510'],ear:EARS.tiny,skull:slim(7.6,9.4,3.6),snout:2.2,eyeR:8,eyeAt:.62,eye:EYE(.84),mask:{at:[10,0,4],r:3},paint(g,ax){patch(ax,g,'#ffffff',0,.3,1.3,4)},parts:crest(['#3a241a','#241510'])});
farm('zebra','Zebra','ม้าลาย',{size:1.44,head:.84,coat:['#ffffff','#d3d5da','#2b2a30','#19181c','#ffffff','#d3d5da','#222127'],poses:build({short:-3.4,long:1.2,neck:4,ahead:1.6,tail:[-.7,-.02,.14]}),runTail:0,leg:1.28,limb:.78,barrel:[7,6.8,7],longNeck:.8,neckR:.9,tailSeg:1.9,tailR:i=>i>6?2.2:1.1,tip:'#2b2a30',ear:EARS.up,skull:slim(7.8,8.4,3.6),snout:1.6,eyeR:8.2,eyeAt:.6,eye:EYE(.8),stripes:bands('#2b2a30',1.45,6,-.4,3.6),neckBands:'#2b2a30',mask:{at:[14,0,-5],r:5.4},paint(g,ax){tabby('#2b2a30')(g,ax);for(const sg of[-1,1])for(const y of[-3.4,3.4])lineOn(ax,g,'#2b2a30',1.1,sg*.95,-.1,[[-sg*1.6,y],[sg*2.6,y]])},parts:crest(['#2b2a30','#19181c'])});
farm('deer','Deer','กวาง',{size:1.28,head:.8,coat:['#c98a4e','#9f652f','#fbeed8','#dbc6a4','#bd7d42','#935a28'],poses:build({short:-4,neck:3.4,ahead:1,tail:[.9,0,.2]}),leg:1.34,limb:.62,barrel:[6.4,6,6.4],longNeck:.72,neckR:.74,tailSeg:.6,tailR:()=>2.2,tailCol:['#fbeed8','#fbeed8'],tailShade:['#dbc6a4','#dbc6a4'],ear:SIDE(6,5,-2),skull:slim(7.6,6.8,2.5),snout:.1,eyeR:8.1,eye:EYE(1),mask:{at:[9.6,0,-5],r:5},col:{sock:'#7b4a22',sockShade:'#5a3315',paw:'#4a2c18'},marks:spots('#fbeed8',1.1,6).filter(m=>m[1]>.6&&m[1]<2.8),parts:h=>pair(h,['#e6cfa6','#b99c6c'],(p,sg)=>{const m=horn(p,h.H,[[-.6,sg*2.6,6.6,1.3],[-3,sg*6,13,1.1],[-1.6,sg*9.6,19,.8],[.6,sg*9,22.6,.5]]);horn(p,h.H,[[-2.600,sg*5.4,12,1],[2.6,sg*6.4,16,.5]]);horn(p,h.H,[[-1.8,sg*9,18,.9],[-5,sg*12.4,21.6,.5]]);return m})});

small('rabbit','Rabbit','กระต่าย',{size:.8,head:1.06,coat:['#f5efe6','#cfc5b7','#ffffff','#dcdad6','#ece2d4','#c2b5a3'],poses:build({short:1.6,long:-1.6}),leg:.86,limb:1.02,fat:1.04,tailSeg:.4,tailR:()=>3.4,ear:LONG(23),skull:muzzle(1.4,3.4,1.08),snout:-2.9,nose:'#e08a94',eye:EYE(.92,'#5a1f2c','#b0475a'),mask:{at:[8,0,-5],r:5},marks:saddle('#c8a888',.05,.6,4.6),paint(g,ax){both(ax,g,'#c8a888',.85,.35,3.6,5)}});
small('lop','Lop rabbit','กระต่ายหูตก',{size:.78,head:1.14,coat:['#a9774e','#825630','#f6e8d6','#d6c2a8','#936440','#6e4526'],poses:build({short:2,long:-1.6}),leg:.8,fat:1.1,fluff:2.2,tailSeg:.4,tailR:()=>3.4,tailCol:['#f6e8d6','#f6e8d6'],flop:true,ear:EARS.hang(12),skull:tufts(muzzle(1.2,3.6,1.12),[[-1,0,8.4,3.6],[2,3,7.6,3]]),snout:-3,nose:'#d98a90',eye:EYE(.9),mask:{at:[8,0,-5],r:5.4}});
small('hamster','Hamster','แฮมสเตอร์',{size:.6,head:1.24,coat:['#eeb469','#c78b3e','#fffaf0','#ddd1bc','#e0a052','#b87a30'],poses:build({short:4.2,long:-2.6}),leg:.56,limb:.74,fat:1.26,tailSeg:.2,tailR:()=>1.4,ear:NONE,parts:buttons(['#e0a052','#b87a30'],'#f2b9a4',2.9,6,7.6),skull(p,hd,H){ball(p,hd,9);for(const sg of[-1,1])ball(p,H(2,sg*5.4,-3.4),7);ball(p,H(6,0,-2.6),4)},snout:-2.6,nose:'#d9808a',eye:EYE(.94,'#170c0a','#3a211a'),mask:{at:[6,0,-7],r:9.4},marks:[[.5,-.7,7,'#fffaf0'],[.5,3.8,7,'#fffaf0']],paint(g,ax){both(ax,g,'#f7a9a0',.78,-.36,1.8,1.3)}});
small('capybara','Capybara','คาปิบารา',{size:1.12,head:1,coat:['#b07a48','#875628','#a06a3c','#784a22','#94602f','#6d421c'],poses:build({short:2.4,long:1}),leg:.76,limb:.96,fat:1.26,tailSeg:.1,tailR:()=>1.4,ear:NONE,parts:buttons(['#94602f','#6d421c'],'#6d421c',2.1,5.4,6.6),skull(p,hd,H){ball(p,hd,8.2);cone(p,H(2,0,-.6),7,H(10,0,-2.4),5.8)},snout:.8,eyeUp:.4,eyeR:8.8,eye:EYE(.6),mask:{at:[14,0,-3],r:6},legCol:['#8a5a30','#683f1b'],lazy:true});
small('squirrel','Squirrel','กระรอก',{size:.74,head:1.04,coat:['#c9692e','#9a4817','#fff0dc','#dcc6a6','#b95b22','#8b3f12'],poses:build({short:1.8,long:-1,tail:[1.7,-.02,.05]}),leg:.86,limb:.86,barrel:[7.6,6.6,6],tailSeg:3,tailR:i=>2.4+Math.sin(i/9*Math.PI)*4.6,tailCol:['#c9692e','#e58a4a'],tailShade:['#9a4817','#b5622a'],ear:EARS.spike,skull:muzzle(2.4,2.8,1),snout:-2.1,eye:EYE(.92),mask:{at:[7.6,0,-6],r:7},paint(g,ax){both(ax,g,'#fff0dc',.46,.05,3.4,3.8)}});
small('hedgehog','Hedgehog','เม่นแคระ',{size:.68,head:.96,coat:['#f1d9b6','#cdb088','#fbeed8','#dcc7a4','#d9b88c','#b39262'],poses:build({short:4.6,long:-1.8,neck:-1.6}),leg:.52,limb:.68,fat:1.12,tailSeg:.1,tailR:()=>1.2,ear:ROUND(.4),skull:slim(8.2,5.4,1.8),snout:-1.2,eyeR:8.6,eye:EYE(.82,'#170c0a','#3a211a'),mask:{at:[8,0,-4],r:5},
  parts(h){const p=new Path2D(),c=mix(h.hip,h.chest,.42);ball(p,add(c,h.up,1.4),10.6);cone(p,add(h.hip,h.up,1),9,add(h.chest,h.up,2.4),8.6);const f=[0,1,2].map(i=>(h.chest[i]-h.hip[i])/(Math.hypot(...sub(h.chest,h.hip))||1));for(let i=0;i<7;i++)for(let j=0;j<9;j++){const a=(j+(i%2)*.5)/9*Math.PI*1.1-.16,b=-1.2+i*.36,n=[0,1,2].map(k=>(h.side[k]*Math.cos(a)+h.up[k]*Math.sin(a))*Math.cos(b)+f[k]*Math.sin(b)),t=[0,1,2].map(k=>n[k]-f[k]*.45);const q=add(add(c,h.up,1.2),n,9.4);cone(p,q,1.9,add(q,t,5.4),.25)}return[{p,c:['#7a5a42','#54392a'],k:5}]}});
small('otter','Otter','นาก',{size:.96,head:.98,coat:['#8a5f40','#644028','#eed9bb','#ccb390','#7b5236','#573620'],poses:build({short:4,long:3.2,tail:[-.1,.05,.12]}),leg:.6,reach:1.24,barrel:[6.8,6.4,6.4],tailSeg:2.9,tailR:i=>3.6-i*.26,ear:NONE,parts:buttons(['#7b5236','#573620'],'#573620',2.1,7.4,4.6),skull:muzzle(1.8,4,1.12),snout:-2.4,eye:EYE(.74),neck:'#d9bf9b',neckShade:'#b79b76',mask:{at:[7.4,0,-6.4],r:8}});
small('turtle','Turtle','เต่า',{size:.86,head:.8,coat:['#9cc065','#74963f','#c6d98e','#a0b468','#9cc065','#74963f','#33451f'],poses:build({short:5.6,long:-1.2,neck:-3.4,ahead:4.4,tail:[-.2,0,.1]}),leg:.5,limb:.94,stance:1.5,fat:.9,tailSeg:.6,tailR:i=>1.8-i*.12,ear:NONE,skull:muzzle(1.4,4,.9),snout:-3,eye:EYE(.92),nose:'#4d6628',mask:{at:[8,0,-6],r:5},lazy:true,
  parts(h){const p=new Path2D(),rim=new Path2D(),c=add(mix(h.hip,h.chest,.45),h.up,2);const f=sub(h.chest,h.hip),l=Math.hypot(...f)||1,F=f.map(v=>v/l);for(const sg of[-1,1])cone(rim,add(add(c,F,-6.6),h.side,sg*4),7.4,add(add(c,F,6.2),h.side,sg*4),7);cone(p,add(add(c,F,-4),h.up,3.4),9.2,add(add(c,F,3.4),h.up,3.4),9);
    return[{p:rim,c:['#d8b46a','#ab8743'],k:4},{p,c:['#8a6238','#62411f'],k:4.1,after(g){g.save();g.clip(p);g.strokeStyle='#5a3b1c';g.lineWidth=1;for(const[x,y]of[[0,0],[-7.4,0],[7.4,0],[-3.7,5.6],[3.700,5.600],[-3.7,-5.6],[3.7,-5.6]]){const n=[0,1,2].map(k=>F[k]*x+h.side[k]*y+h.up[k]*(12-(x*x+y*y)*.07)),q=add(c,n,1);if(depth(n)<-2)continue;g.beginPath();for(let i=0;i<=6;i++){const a=i/6*TAU,v=add(add(q,F,Math.cos(a)*3.6),h.side,Math.sin(a)*3.6);v[2]-=Math.hypot(x,y)*.12;g[i?'lineTo':'moveTo'](px(v),py(v))}g.fillStyle='#b0824c';g.fill();g.stroke()}g.restore()}}]}});
small('frog','Frog','กบ',{size:.7,head:1.24,coat:['#7cc142','#559224','#eaf4b8','#c2cf88','#7cc142','#559224','#28440f'],poses:build({short:4.4,long:-2.4,neck:-2.6,ahead:.6}),leg:.62,limb:1.02,stance:1.5,fat:1.06,tailSeg:.05,tailR:()=>1,ear:NONE,skull(p,hd,H){ball(p,hd,8.4);for(const sg of[-1,1]){ball(p,H(2.4,sg*4.6,-2),6.4);ball(p,H(2.4,sg*5,6.4),4.2)}},eyeUp:.72,eyeAt:.62,eyeR:11,eye:{k:1.06,iris:['#c98a12','#ffe36a'],slit:false,lid:'#28440f'},mask:{at:[5,0,-8],r:8},marks:spots('#5fa32c',1.7,4).filter(m=>m[1]>.6),col:{sock:'#7cc142',sockShade:'#559224',paw:'#8fd052'},
  features(g,ax){ax.on(g,0,-.22,9.6,()=>{g.strokeStyle='#28440f';g.lineWidth=.8;g.lineCap='round';g.beginPath();g.moveTo(-6,-1.2);g.quadraticCurveTo(0,3,6,-1.2);g.stroke();g.fillStyle='#28440f';for(const s of[-1,1]){g.beginPath();g.arc(s*1.2,-2.6,.4,0,TAU);g.fill()}},.02);both(ax,g,'#f3a28c',.8,-.12,1.6,1.1)}});

/* birds: the front legs become wings */
const BIRD={...BEAST,two:true,ear:NONE,reach:.12,stance:.8,limb:.42,barrel:[7,8,7.6],skull(p,hd,H){ball(p,hd,8.8);ball(p,H(1.4,0,-1),8)},features(){},tailSeg:1.1,tailR:i=>2.6-i*.16,mask:{at:[4,0,-6],r:5}};
const bird=kind(BIRD,'bird',quadActs({swat:['Peck','จิก'],leap:['Hop','กระโดด'],groom:['Tilt head','เอียงคอ']}));
const beak=(c,l=4.6,r=2.5,d=0,w=0)=>h=>{const p=new Path2D();if(w)for(const s of[-1,1])cone(p,h.H(6.6,s*w*.5,-2.2),r,h.H(8+l,s*w,-3-d),r*.7);else cone(p,h.H(6.4,0,-1.8),r,h.H(8+l,0,-2.8-d),.6);return[{p,c,k:h.hk+(depth(h.F)>-.1?.8:-.8)}]};
bird('duck','Duck','เป็ด',{eyeAt:.72,col:{sock:'#f39a2c',sockShade:'#cb7413',paw:'#f39a2c'},size:.94,head:.82,coat:['#ffffff','#d4dae2','#ffffff','#d4dae2','#ffffff','#d4dae2','#3f444d'],poses:upright({hip:9.6,ch:10.6,len:5.6,ahead:5,neck:12.6,tail:[.8,.05,.16]}),leg:.72,longNeck:.62,neckR:.76,barrel:[7,8,7],eye:EYE(.74),wing:['#eef1f5','#c5ccd6'],parts:beak(['#f7a531','#cf7c14'],4.6,2.2,0,2)});
bird('chick','Chick','ลูกเจี๊ยบ',{eyeAt:.72,col:{sock:'#f08a2c',sockShade:'#c86613',paw:'#f08a2c'},size:.56,head:1.3,coat:['#ffdc55','#e0b128','#ffe78a','#ecc84c','#ffdc55','#e0b128','#6b4a10'],poses:upright({hip:9,ch:10,len:1.6,ahead:2,neck:8.4}),leg:.68,fat:1.02,fluff:2.4,tailSeg:.4,eye:EYE(.92,'#170c0a','#3a211a'),wing:['#ffd23c','#d9a81c'],parts:beak(['#f59a35','#cc7414'],2.4,2)});
bird('rooster','Rooster','ไก่ตัวผู้',{eyeAt:.72,col:{sock:'#e9b13c',sockShade:'#bd8519',paw:'#e9b13c'},size:1.04,head:.8,coat:['#b84e1e','#87330e','#2f5d49','#1d4031','#b84e1e','#87330e','#34160a'],neck:'#e8a13a',neckShade:'#bf7820',headCol:['#e8a13a','#bf7820'],poses:upright({hip:12,ch:13.4,len:4.8,ahead:4,neck:11.4,tail:[1.15,-.16,.05]}),leg:.92,longNeck:.8,neckR:.96,barrel:[6.6,7.6,7.2],tailSeg:2.6,tailR:i=>2.6+Math.sin(i/9*Math.PI)*3,tailCol:['#2f7a62','#1d4a5c'],tailShade:['#1d5443','#123340'],eye:EYE(.8,'#8a3a0e','#f09030'),wing:['#7b2f14','#571d09'],
  parts:h=>{const p=new Path2D();for(const[a,z,r]of[[5,8.6,2.4],[1.6,10.6,3],[-2,10.4,2.8],[-5,8.6,2.2]])ball(p,h.H(a,0,z),r);for(const s of[-1,1])cone(p,h.H(8,s*1.4,-5),1.8,h.H(8,s*1.4,-8.6),2.2);return[{p,c:['#e2342c','#ab1f1a'],k:h.hk+(depth(h.F)>0?.7:-.7)},...beak(['#f3c04a','#c8922a'],3.4,2.1,.6)(h)]}});
bird('penguin','Penguin','เพนกวิน',{col:{sock:'#f39a2c',sockShade:'#cb7413',paw:'#f39a2c'},size:.98,head:1.02,coat:['#2e3a4d','#1c2534','#ffffff','#d5dce5','#2e3a4d','#1c2534','#141a25'],poses:upright({hip:8.4,ch:15.4,len:1.6,ahead:1.6,neck:9.4,tail:[-.5,0,.04]}),leg:.6,limb:.6,barrel:[8.6,8.8,7.4],tailSeg:.5,eye:EYE(.74),wing:['#263143','#161e2b'],belly:'#ffffff',mask:{at:[7,0,-4],r:3},paint(g,ax){both(ax,g,'#ffffff',.46,-.06,3.8,4.6)},parts:beak(['#f7a531','#cf7c14'],3,1.9)});
bird('owl','Owl','นกฮูก',{col:{sock:'#e9b13c',sockShade:'#bd8519',paw:'#e9b13c'},size:.94,head:1.24,coat:['#a87b50','#7e562f','#f3e2c4','#d2ba92','#8d6239','#68431f'],poses:upright({hip:8.6,ch:12.6,len:1.8,ahead:1.6,neck:7.4,tail:[-.4,0,.04]}),leg:.6,limb:.62,barrel:[8.2,8.8,8.2],tailSeg:1,ear:EARS.up,flop:true,eye:{k:1.36,iris:['#d8860e','#ffd84a'],slit:false,lid:'#5a3a1e'},wing:['#8d6239','#68431f'],belly:'#f3e2c4',bellyMarks:'#a87b50',mask:{at:[4,0,-6],r:3},paint(g,ax){both(ax,g,'#f3e2c4',.47,.02,5,5.2)},parts:beak(['#f3c04a','#c8922a'],1.2,1.7,1.6)});

/* where each one lives (cats and dogs use the home named after their group) */
for(const[h,l]of Object.entries({wheel:'hamster hedgehog squirrel',pond:'duck frog turtle otter crocodile hippo',onsen:'capybara',perch:'owl rooster chick',tree:'panda redpanda koala monkey raccoon',rocks:'tiger lion snowleopard fox wolf giraffe elephant',ice:'penguin polarbear',hay:'pig sheep goat cow buffalo horse zebra deer',burrow:'rabbit lop'}))for(const id of l.split(' '))PETS[id].home=h;
/* shells and spines leave no room for a shirt or a cape */
for(const id of['turtle','hedgehog'])PETS[id].bareBack=true;
/* ---------- clothes ----------
   A pet wears at most one thing in each slot: hat, face, neck, body. Hats and things on the back are solids in the same
   space as the head or body, so they turn, tilt and roll with the pet. Nothing here runs for a pet without clothes. */
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=v=>{const l=Math.hypot(...v)||1;return[v[0]/l,v[1]/l,v[2]/l]};
/* the outline of any convex solid, from its corner points */
const hull=pts=>{
  const q=pts.map(p=>[px(p),py(p)]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),half=l=>{const o=[];for(const p of l){while(o.length>1){const a=o[o.length-2],b=o[o.length-1];if((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])>0)break;o.pop()}o.push(p)}o.pop();return o};
  const path=new Path2D();[...half(q),...half(q.reverse())].forEach((p,i)=>path[i?'lineTo':'moveTo'](p[0],p[1]));path.closePath();return path};
/* a level circle round the head, and the part of it that faces the viewer */
const hoop=(x,u,r,f=-1)=>Array.from({length:18},(_,i)=>x.H(f+Math.cos(i/18*TAU)*r,Math.sin(i/18*TAU)*r,u));
const front=(g,x,u,r,f=-1)=>{g.beginPath();let on=0;for(let i=0;i<=36;i++){const a=i/36*TAU,c=Math.cos(a),s=Math.sin(a);if(depth(add([x.F[0]*c,x.F[1]*c,x.F[2]*c],x.R,s))<0){on=0;continue}const p=x.H(f+c*r,s*r,u);g[on?'lineTo':'moveTo'](px(p),py(p));on=1}g.stroke()};
const solid=(x,...l)=>hull(l.flatMap(([u,r,f])=>hoop(x,u,r,f)));
const inside=(g,p,f)=>{g.save();g.clip(p);f();g.restore()};
const pom=(p,r)=>{const o=new Path2D();ball(o,p,r);return o};
const seg=(g,a,b)=>{g.beginPath();g.moveTo(px(a),py(a));g.lineTo(px(b),py(b));g.stroke()};
const loops=(x,c,k,w=5,h=3)=>{const p=new Path2D();for(const s of[-1,1])p.addPath(hull([c,add(add(c,x.R,s*w*k),x.U,h*k),add(add(c,x.R,s*w*k),x.U,-h*k),add(add(c,x.R,s*w*.8*k),x.F,1.2*k)]));return p};

const WEAR={
  hat:{
    party:{en:'Party hat',th:'หมวกปาร์ตี้',parts:x=>{const p=hull([...hoop(x,7.2,5),x.H(-2,0,20)]);return[{p,c:['#ef6f9a','#c4477a'],after:g=>inside(g,p,()=>{g.strokeStyle='#ffe08a';g.lineWidth=1.7;front(g,x,10.6,3.7,-1.3);front(g,x,14.4,2.1,-1.600)})},{p:pom(x.H(-2,0,20),2.3*x.hs),c:['#ffe08a','#dcae3c']}]}},
    straw:{en:'Straw hat',th:'หมวกฟาง',parts:x=>{const p=solid(x,[7.6,5.8],[12,5.2],[13.4,3.6]);return[{p:solid(x,[6.4,11.6],[7.4,11.4]),c:['#f3d58c','#c99e48'],after:g=>{g.strokeStyle='rgba(160,115,40,.55)';g.lineWidth=.6;front(g,x,7.4,9.4)}},{p,c:['#f7dd9b','#d1a856'],after:g=>inside(g,p,()=>{g.fillStyle='#d8402f';g.fill(solid(x,[7,6.1],[9.6,5.9]));g.fillStyle='#f7dd9b';g.fill(solid(x,[9.6,5.6],[12,5.2],[13.4,3.6]))})}]}},
    ngob:{en:'Thai farmer hat',th:'งอบ',parts:x=>{const p=solid(x,[6,11.6],[9.4,9.4],[13,5.6],[14.6,3]);return[{p,c:['#e6c27c','#b98d43'],after:g=>inside(g,p,()=>{g.strokeStyle='rgba(125,82,28,.6)';g.lineWidth=.6;front(g,x,8.4,10.2);front(g,x,11,8);for(let i=0;i<12;i++){const a=i/12*TAU,c=Math.cos(a),s=Math.sin(a);if(depth(add([x.F[0]*c,x.F[1]*c,x.F[2]*c].map((v,j)=>v+x.U[j]*.6),x.R,s))<0)continue;seg(g,x.H(-1+c*3,s*3,14.6),x.H(-1+c*11.6,s*11.6,6))}})}]}},
    beanie:{en:'Woolly hat',th:'หมวกไหมพรม',parts:x=>{const p=solid(x,[7.2,7.4],[10,6.7],[12.4,5],[14,2.6]),q=solid(x,[4.6,8.6],[7.4,8.100]);const l=[{p,c:['#4f9fd0','#2f77a6'],after:g=>inside(g,p,()=>{g.strokeStyle='#f4f8fb';g.lineWidth=1.4;front(g,x,10,6.8)})},{p:q,c:['#f4f8fb','#c6d4df'],after:g=>{g.strokeStyle='rgba(90,120,145,.5)';g.lineWidth=.6;for(let i=0;i<22;i++){const a=i/22*TAU,c=Math.cos(a),s=Math.sin(a);if(depth(add([x.F[0]*c,x.F[1]*c,x.F[2]*c],x.R,s))>.05)seg(g,x.H(-1+c*8.200,s*8.200,7),x.H(-1+c*8.6,s*8.6,5))}}},{p:pom(x.H(-1.6,0,15.4),2.9*x.hs),c:['#f4f8fb','#c6d4df']}];return[l[1],l[0],l[2]]}},
    crown:{en:'Crown',th:'มงกุฎ',parts:x=>{const n=6,q=(a,r,u)=>x.H(-1+Math.cos(a)*r,Math.sin(a)*r,u),side=a=>depth(add([x.F[0]*Math.cos(a),x.F[1]*Math.cos(a),x.F[2]*Math.cos(a)],x.R,Math.sin(a))),A=i=>(i+.5)/n*TAU,far=new Path2D(),near=new Path2D();
      for(let i=0;i<n;i++)(side(A(i))<0?far:near).addPath(hull([q(A(i)-.5,5.9,9.4),q(A(i)+.5,5.9,9.4),q(A(i)-.5,5.8,7.4),q(A(i)+.5,5.8,7.4),q(A(i),7.2,15.4)]));
      const tip=(g,s)=>{for(let i=0;i<n;i++)if(side(A(i))<0===s){const t=q(A(i),7.2,15.4),j=q(A(i),6,9.2);g.strokeStyle=LINE;g.lineWidth=.6;g.fillStyle='#fff3c4';g.beginPath();g.arc(px(t),py(t),1.3*x.hs,0,TAU);g.fill();g.stroke();if(side(A(i))>.12){g.fillStyle=i%2?'#2f9fd0':'#d8402f';g.beginPath();g.arc(px(j),py(j),1.35*x.hs,0,TAU);g.fill();g.stroke()}}};
      return[{p:far,c:['#d9a52c','#b07f14'],after:g=>tip(g,true)},{p:near,c:['#ffd24a','#d29a22'],after:g=>tip(g,false)}]}},
    tophat:{en:'Top hat',th:'หมวกทรงสูง',parts:x=>{const p=solid(x,[8,5],[16.4,5.7]);return[{p:solid(x,[7,8.6],[7.900,8.6]),c:['#3a3844','#211f29']},{p,c:['#3a3844','#211f29'],after:g=>{inside(g,p,()=>{g.fillStyle='#d8402f';g.fill(solid(x,[7.4,5.4],[10.4,5.500]));g.fillStyle='#3a3844';g.fill(solid(x,[10.4,5.2],[16.4,5.7]))});g.fillStyle='#4c4a58';if(depth(x.U)>.1)g.fill(solid(x,[16.4,5]))}}]}},
    santa:{en:'Santa hat',th:'หมวกซานตา',parts:x=>{const p=new Path2D(),h=x.hs,e=x.H(-6.4,8.6,9.4);cone(p,x.H(-1,0,8),6.2*h,x.H(-3,2.4,14.4),3.8*h);cone(p,x.H(-3,2.4,14.4),3.8*h,e,1.4*h);return[{p:solid(x,[5.6,7.800],[8.2,7.300]),c:['#ffffff','#d3dbe4']},{p,c:['#d8402f','#a92c22']},{p:pom(e,2.6*h),c:['#ffffff','#d3dbe4']}]}},
    flower:{en:'Flower',th:'ดอกไม้ทัดหู',parts:x=>{const h=x.hs,o=x.H(3.4,6.4,7.2),p=new Path2D(),q=i=>add(add(o,x.R,Math.cos(i*1.257)*2.700*h),x.U,Math.sin(i*1.257)*2.700*h);for(let i=0;i<5;i++)ball(p,q(i),2.300*h);const v=unit(sub(o,x.hd));return[{p,c:['#ff7fa8','#d9517f'],k:depth(v)>-.15?.8:-.8,after:g=>{g.strokeStyle='rgba(180,40,90,.6)';g.lineWidth=.6;for(let i=0;i<5;i++)seg(g,o,q(i));g.fillStyle='#ffd84f';g.beginPath();g.arc(px(o),py(o),1.7*h,0,TAU);g.fill()}}]}},
    bow:{en:'Ribbon',th:'โบว์ผูกหัว',parts:x=>{const h=x.hs,o=x.H(2.4,0,10);return[{p:loops(x,o,h,6,3.4),c:['#ef5f7f','#bf3b5b']},{p:pom(add(o,x.F,.8*h),1.9*h),c:['#ff86a0','#cf4b6b']}]}}
  },
  face:{
    round:{en:'Glasses',th:'แว่นกลม',rim:'#3a2c26',lens:'rgba(210,235,250,.28)',shape:g=>g.arc(0,0,3.7,0,TAU)},
    sun:{en:'Sunglasses',th:'แว่นดำ',rim:'#17161c',lens:'#25242e',glint:1,shape:g=>{g.moveTo(-4,-2.7);g.lineTo(4,-2.7);g.quadraticCurveTo(4.4,2.9,.6,3.1);g.quadraticCurveTo(-4.400,3.100,-4,-2.7);g.closePath()}},
    heart:{en:'Heart glasses',th:'แว่นหัวใจ',rim:'#c4325a',lens:'#ff7f9f',glint:1,shape:g=>{g.moveTo(0,3.900);g.bezierCurveTo(-6.6,-.6,-3.6,-5.600,0,-2.300);g.bezierCurveTo(3.6,-5.600,6.600,-.600,0,3.900);g.closePath()}},
    star:{en:'Star glasses',th:'แว่นดาว',rim:'#c98a12',lens:'#ffd84f',glint:1,shape:g=>{for(let i=0;i<10;i++){const a=i*TAU/10-Math.PI/2,r=i%2?2.500:4.900;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath()}},
    moustache:{en:'Moustache',th:'หนวด',tash:'#4a2c1c'}
  },
  neck:{
    scarf:{en:'Scarf',th:'ผ้าพันคอ',c:['#d8402f','#a92c22'],draw(g,n){
      const wag=Math.sin(n.t*3)*1.200,a=add(add(n.c,n.F,n.r*.72),n.R,n.r*.42);
      n.band(3.1,this.c);
      if(depth(n.F)>-.35||depth(n.R)>.3)for(const[d,l]of[[2.6,8],[0,10.5]]){const s=add(a,n.R,d-1),e=add([s[0],s[1],Math.max(n.floor+1.600,s[2]-l)],n.R,wag+d*.5),q=new Path2D();cone(q,s,1.900,e,2.300);n.shape(q,this.c);inside(g,q,()=>{g.strokeStyle='#ffe3a6';g.lineWidth=1.300;for(const u of[.62,.86]){const m=mix(s,e,u);g.beginPath();g.moveTo(px(m)-4,py(m));g.lineTo(px(m)+4,py(m));g.stroke()}})}}},
    bandana:{en:'Bandana',th:'ผ้าผูกคอ',draw(g,n){const c=['#2f9f7a','#1f7558'];n.band(1.900,c);if(depth(n.F)<-.1)return;const f=add(n.c,n.F,n.r*.76),q=hull([add(f,n.R,n.r*.72),add(f,n.R,-n.r*.72),add(add(n.c,n.F,n.f*1.05+1.5),[0,0,1],-3-n.d*1.250)]);n.shape(q,c);inside(g,q,()=>{g.fillStyle='#eafff6';const m=n.d*1.050;for(const[u,v]of[[-.4,.2],[0,.35],[.4,.2],[-.2,.8],[.22,.8],[0,1.250]]){const d=add(add(f,n.R,u*n.r),[0,0,1],-v*m);g.beginPath();g.arc(px(d),py(d),.75,0,TAU);g.fill()}})}},
    bowtie:{en:'Bow tie',th:'หูกระต่าย',draw(g,n){n.band(1.100,['#2c2a35','#191820']);if(depth(n.F)<-.05)return;const o=add(add(n.c,n.F,n.f+1.200),[0,0,1],-n.d*.6-1.800),x={F:n.F,R:n.R,U:[0,0,1]};n.shape(loops(x,o,1.150,5.4,3),['#5a4fcf','#3b329b']);n.shape(pom(add(o,n.F,.6),1.600),['#7d73ea','#4d43b5'])}},
    bell:{en:'Bell collar',th:'ปลอกคอกระดิ่ง',draw(g,n){n.band(1.500,['#d8402f','#a92c22']);if(depth(n.F)<-.05)return;const o=add(add(n.c,n.F,n.f+.8),[0,0,1],-n.d*.6-2.400),q=pom(o,3);n.shape(q,['#f7c948','#cc9420']);const X=px(o),Y=py(o);g.strokeStyle=LINE;g.lineWidth=.6;g.beginPath();g.moveTo(X-2.500,Y+.1);g.lineTo(X+2.500,Y+.1);g.moveTo(X,Y+.900);g.lineTo(X,Y+2.500);g.stroke()}},
    garland:{en:'Marigold garland',th:'พวงมาลัย',draw(g,n){
      const l=[];for(let i=0;i<16;i++){const a=i/16*TAU,v=add([n.e1[0]*Math.cos(a),n.e1[1]*Math.cos(a),n.e1[2]*Math.cos(a)],n.e2,Math.sin(a));l.push([add(n.c,v,n.r+.3),i,depth(v)])}
      if(depth(n.F)>-.2){const s=add(add(n.c,n.F,n.r),[0,0,1],-n.r*.5);for(let i=1;i<4;i++)l.push([[s[0],s[1],Math.max(n.floor+2,s[2]-i*2.500)],i===3?-1:i,2+i])}
      for(const[p,i,d]of l.sort((a,b)=>a[2]-b[2]))if(d>-.1)n.shape(pom(p,2.100),i<0?['#d8402f','#a92c22']:i%4===0?['#ffffff','#d9dfd2']:['#ffb02e','#dd7f12'])}}
  },
  body:{
    sailor:{en:'Striped shirt',th:'เสื้อลายทาง',cloth:['#f8fbff','#3f78b8']},
    rain:{en:'Raincoat',th:'เสื้อกันฝน',cloth:['#ffd23f','#ffd23f'],hem:'#e0a81a'},
    flowers:{en:'Songkran shirt',th:'เสื้อลายดอก',cloth:['#2fa7b8','#2fa7b8'],dots:['#ffe36b','#ff8fb0','#ffffff']},
    cape:{en:'Hero cape',th:'ผ้าคลุมฮีโร่',parts:x=>{const go=smooth((x.v-60)/90),w=Math.sin(x.t*(6+go*8))*(.6+go*1.400),at=(u,s,h)=>add(add(x.pos(u),x.side,s),x.up,h),r=x.B[2]+x.fur,p=hull([at(.98,3.600,r*.8),at(.98,-3.600,r*.8),at(.6,r*.8,r*.72),at(.6,-r*.8,r*.72),at(.45,0,r+1.200),at(-.12-go*.25,r+1.500,1+go*6+w),at(-.12-go*.25,-r-1.500,1+go*6-w),at(-.3-go*.3,4,r*.7+go*5-w),at(-.3-go*.3,-4,r*.7+go*5+w)]);return[{p,c:['#d8402f','#9f271e'],k:depth(x.up)>0?2.500:-6,after:g=>{g.strokeStyle='rgba(110,20,16,.5)';g.lineWidth=.8;for(const s of[-3.600,0,3.600])seg(g,at(.55,s*.8,r+.8),at(-.15-go*.25,s*1.500,r*.62+go*5))}}]}},
    pack:{en:'Backpack',th:'กระเป๋าเป้',parts:x=>{const at=(u,s,h)=>add(add(x.pos(u),x.side,s),x.up,h),r=(x.B[1]+x.B[2])/2+x.fur-.6,box=(a,b,w,h0,h1)=>[a,b].flatMap(u=>[-w,w].flatMap(s=>[at(u,s,r+h0),at(u,s*.86,r+h1)])),p=hull(box(.3,.84,4.600,-1,6)),q=hull(box(.36,.6,3.200,4.500,7.200)),k=depth(x.up)>0?3:-7;return[{p,c:['#3f9f8f','#27705f'],k},{p:q,c:['#ffb347','#d3821d'],k:k+.1}]}},
    wings:{en:'Angel wings',th:'ปีกนางฟ้า',parts:x=>[-1,1].map(s=>{const f=.35+Math.sin(x.t*(x.v>60?16:3.500))*(x.v>60?.4:.16),at=(u,o,h)=>add(add(x.pos(u),x.side,s*o),x.up,h),r=x.B[1]+x.fur,p=new Path2D(),a=at(.72,r*.45,r*.8);for(const[u,o,h,w]of[[.42,9,9,2.600],[.18,8.600,5.500,2.300],[.02,7,2.400,2]])cone(p,a,2.600,at(u,o+f*2,r*.6+h*(.5+f)),w);return{p,c:['#ffffff','#cfdcec'],k:Math.max(-7,depth(x.side)*s*11+depth(x.up)*4)}})}
  }
};
/* clothes that are solids of their own: hats and things on the back */
function dress(w,x){
  const l=[],h=w.hat&&WEAR.hat[w.hat],b=w.body&&WEAR.body[w.body];
  // seen from below, the brim hides the top
  if(h){const s=depth(x.U)>-.2?1:-1;h.parts(x).forEach((o,i)=>l.push({...o,k:x.hk+(o.k??s*(.5+i*.1))}))}
  if(b&&b.parts)l.push(...b.parts(x));
  return l;
}
/* the neck, measured once for whatever goes round it */
function wearNeck(g,item,o,ax,q){
  const K=q.K,mane=K.mane,A=unit(sub(o.hd,o.chest)),c=mane?mix(o.chest,o.hd,(K.maneAt||.36)+.12):o.n1,r=mane?mane*1.02:6.350*(K.neckR||1),e1=unit(cross(A,Math.abs(A[2])>.9?[1,0,0]:[0,0,1])),e2=cross(A,e1);
  const shape=(p,c2)=>{g.strokeStyle=LINE;g.lineWidth=1.700;g.stroke(p);cel(g,p,c2[0],c2[1],-.5,-.7)};
  const ring=(d,k)=>Array.from({length:18},(_,i)=>add(add(add(c,A,d),e1,Math.cos(i/18*TAU)*k),e2,Math.sin(i/18*TAU)*k));
  item.draw(g,{c,r,f:mane?r*.8:r,d:Math.min(r,8),F:unit(sub(ax.F,A.map(v=>v*dot3(ax.F,A)*.6))),R:ax.R,e1,e2,t:q.t,floor:q.alt||0,shape,band:(w,c2)=>shape(hull([...ring(-w,r),...ring(w,r*.97)]),c2)});
}
/* glasses lie on the face, one lens over each eye */
function wearFace(g,it,ax,K){
  if(it.tash){ax.on(g,0,K.snout==null?-.38:-.33,(K.snout==null?11.600:13.200+K.snout),()=>{g.scale(1.300,1.300);g.fillStyle=it.tash;g.strokeStyle='#23130b';g.lineWidth=.4;g.beginPath();g.moveTo(0,-.7);for(const s of[1,-1]){g.bezierCurveTo(s*1.800,-2,s*3.600,-.3,s*5.600,-1.600);g.bezierCurveTo(s*5,1.500,s*2,2,0,.6)}g.fill();g.stroke()},-.02);return}
  const at=K.eyeAt||.47,up=K.eyeUp||.02,R=(K.eyeR||9.200)+1,k=(K.eye&&K.eye.k||1)*1.040;
  g.strokeStyle=it.rim;g.lineWidth=1.100;g.lineCap='round';
  const P=(a,b,r=R)=>{const c=Math.cos(b);return[ax.F,ax.R,ax.U].reduce((q,v,i)=>add(q,v,r*[Math.cos(a)*c,Math.sin(a)*c,Math.sin(b)][i]),ax.hd)},out=(a,b)=>depth(sub(P(a,b),ax.hd))>0;
  for(const s of[-1,1]){g.beginPath();let on=0;for(let i=0;i<=6;i++){const a=s*lerp(at+.34*k,1.750,i/6),b=up+.08+i*.02;if(!out(a,b)){on=0;continue}const p=P(a,b);g[on?'lineTo':'moveTo'](px(p),py(p));on=1}g.stroke()}
  if(out(0,up+.1))seg(g,P(-at+.3*k,up+.06),P(at-.3*k,up+.06));
  for(const s of[-1,1])ax.on(g,s*at,up,R,()=>{g.scale(k,k);g.beginPath();it.shape(g);g.fillStyle=it.lens;g.fill();g.strokeStyle=it.rim;g.lineWidth=1;g.lineJoin='round';g.stroke();if(it.glint){g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=.8;g.beginPath();g.moveTo(-1.900,.3);g.lineTo(-.5,-1.500);g.stroke()}},.02);
}
/* a shirt is paint on the body: slices from the far end to the near end, with the bare rump as one of them */
function wearShirt(g,it,o,q){
  const from=.16,n=8,fur=(q.K.fluff||0)+.6,sl=[],pos=o.pos,ring=u=>{const d=unit(sub(pos(u+.06),pos(u-.06))),e=unit(sub(o.side,d.map(v=>v*dot3(o.side,d)))),f=cross(d,e),r=lerp(o.B[0],o.B[2],clamp(u,0,1))+fur;return Array.from({length:16},(_,i)=>add(add(pos(u),e,Math.cos(i/16*TAU)*r),f,Math.sin(i/16*TAU)*r))};
  const back=(u,k)=>{const c=pos(u);return ring(u).map(p=>mix(c,p,k))};sl.push([depth(pos(-.1)),hull([...ring(from),...ring(0),...back(-.2,.85),...back(-.4,.4)]),null]);
  for(let i=0;i<n;i++){const a=lerp(from,1.250,i/n),b=lerp(from,1.250,(i+1)/n);sl.push([depth(pos((a+b)/2)),hull([...ring(a),...ring(b)]),i===0&&it.hem||it.cloth[i%2]])}
  // once in shade, then again in full colour inside the same outline moved up, as cel does
  sl.sort((a,b)=>a[0]-b[0]);const lit=new Path2D();lit.addPath(o.p,new DOMMatrix([1,0,0,1,-.8,-2.300]));
  g.save();g.clip(o.p);const col=q.K.col;for(const k of[0,1]){if(k)g.clip(lit);for(const[,p,c]of sl){g.fillStyle=c||(k?col.cream:col.creamShade);g.fill(p);if(!k&&c){g.fillStyle='rgba(30,20,60,.22)';g.fill(p)}}}
  if(it.dots)for(let i=0;i<18;i++){const u=.26+(i%5)*.19,a=i*2.399,v=add([o.side[0]*Math.cos(a),o.side[1]*Math.cos(a),o.side[2]*Math.cos(a)],o.up,Math.sin(a));if(depth(v)<.1)continue;const p=add(pos(u),v,lerp(o.B[0],o.B[2],u)),X=px(p),Y=py(p);g.fillStyle=it.dots[i%3];for(let j=0;j<5;j++){g.beginPath();g.arc(X+Math.cos(j*1.257)*1.200,Y+Math.sin(j*1.257)*1.200,.95,0,TAU);g.fill()}g.fillStyle='#e8703a';g.beginPath();g.arc(X,Y,.7,0,TAU);g.fill()}
  g.restore();
}

/* ---------- long bodies: snake, dragon, koi ----------
   The head steers; every other point follows the exact path the head took, so nothing slides sideways.
   Special poses (coil, hoop, hanging) pull the same points to other places and hand back to the path. */
class Chain{
  constructor(x,y,K){
    this.K=K;const L=K.n*K.seg;this.L=L;this.box=K.box;
    this.x=x;this.y=y;this.z=K.lift;this.th=.4;this.v=0;this.t=Math.random()*9;this.phase=0;this.mode='follow';this.mt=0;this.idle=0;this.still=0;
    this.pts=[];for(let i=0;i<=K.n;i++)this.pts.push([x-Math.cos(this.th)*i*K.seg,y-Math.sin(this.th)*i*K.seg,K.lift]);
    this.trail=this.pts.map(p=>p.slice());this.fx=[];this.st=-1;this.rv=0;this.spinA=0;this.side=1;this.blink=2;this.blinkT=0;this.lookA=this.th;this.lookP=0;this.zz=0;this.tongue=0;this.breath=0;this.pet=0;
  }
  get calm(){return this.mode==='sleep'&&this.mt>2.5&&!this.K.fly}
  get canShake(){return this.mode!=='dizzy'}
  get canGrab(){return!['dizzy','leap','drop'].includes(this.mode)}
  near(m){return Math.hypot(m.x-this.x,m.y-this.y)<=62}
  on(m){return Math.hypot(m.x-this.x,m.y-this.y)<12}
  set(m){if(this.mode!==m){this.mode=m;this.mt=0}}
  shift(dx,dy){this.x+=dx;this.y+=dy;for(const p of[...this.pts,...this.trail]){p[0]+=dx;p[1]+=dy}if(this.c){this.c[0]+=dx;this.c[1]+=dy}}
  enter(x,y,th){this.th=th;this.x=x;this.y=y;this.z=this.K.lift;this.v=60;this.st=-1;this.rv=0;this.set('follow');this.mt=0;this.pts.forEach((p,i)=>{p[0]=x-Math.cos(th)*i*this.K.seg;p[1]=y-Math.sin(th)*i*this.K.seg;p[2]=this.K.lift});this.takePath()}
  /* carry on along the path from wherever the body is now */
  takePath(){this.trail=this.pts.map(p=>p.slice());const a=this.pts[0],b=this.pts[2];this.x=a[0];this.y=a[1];this.z=a[2];if(Math.hypot(a[0]-b[0],a[1]-b[1])>1)this.th=Math.atan2(a[1]-b[1],a[0]-b[0])}
  walk(){if(this.mode!=='follow'){this.takePath();this.set('follow')}}
  act(n,m){
    if(this.mode==='hang'||this.mode==='drop')return;
    if(n==='swat'){if(this.mode==='sleep'){this.walk();return}this.st=0;this.idle=0;this.hit=false}
    else if(n==='leap'){const d=Math.hypot(m.x-this.x,m.y-this.y)||1,a=d>30?Math.atan2(m.y-this.y,m.x-this.x):this.th,k=clamp(d-12,30,230);if(this.mode!=='follow')this.takePath();
      this.lp={x:this.x,y:this.y,z:this.z,a,k,T:.3+k*.0022};this.th=a;this.set('leap')}
    else if(n==='roll')this.spin(9*(Math.cos(this.th)>=0?1:-1));
    else if(n==='sleep')this.rest('sleep',m);
    else if(n==='coil')this.rest('coil',m);
    else if(n==='dizzy'){if(this.mode==='roll')return;this.set('dizzy')}
  }
  rest(mode,m){if(!this.K.coil)return;this.side=Math.sin(this.t*7)>0?1:-1;const p=this.pts[Math.min(5,this.K.n)];this.c=[p[0],p[1]];this.sleepAt=[m.x,m.y];if(mode==='sleep')this.idle=30;this.set(mode)}
  spin(k){if(['hang','leap','dizzy','drop'].includes(this.mode))return;
    if(this.mode!=='roll'){if(this.mode!=='follow'&&this.K.fly)this.takePath();this.spinA=0;const p=this.pts[Math.floor(this.K.n/2)];this.c=[p[0],p[1]];this.rollTh=Math.cos(this.th)>=0?0:Math.PI;this.set('roll');this.turns=TAU}
    else if(this.K.fly&&this.spinA>this.turns-2)this.turns=Math.min(this.turns+TAU,TAU*4);
    this.rv=clamp(this.rv+k,-13,13);this.idle=0}
  grab(){this.st=-1;this.hangV=this.pts.map(()=>[0,0]);this.hangY=this.pts.map(p=>p[1]);this.set('hang')}
  drop(maxY){if(this.mode!=='hang')return;if(this.K.fly)this.walk();else{this.floor=Math.min(this.pts[0][1],maxY);this.set('drop')}}

  update(dt,m){
    const K=this.K,P=this.pts,n=K.n;this.t+=dt;this.mt+=dt;if(m.moved)this.idle=0;else this.idle+=dt;
    const dx=m.x-this.x,dy=m.y-this.y,dist=Math.hypot(dx,dy)||1,aim=Math.atan2(dy,dx);
    const settle=(target,rate)=>{const k=1-Math.exp(-dt*rate);for(let i=0;i<=n;i++)for(let j=0;j<3;j++)P[i][j]+=(target[i][j]-P[i][j])*k;this.x=P[0][0];this.y=P[0][1];this.z=P[0][2]};
    // advance the head and lay the body along its path
    const go=(ax,ay,az)=>{this.x+=ax;this.y+=ay;this.z+=az;const T=this.trail,h=[this.x,this.y,this.z],f=T[0];
      if(Math.hypot(h[0]-f[0],h[1]-f[1],h[2]-f[2])>.6)T.unshift(h.slice());
      let a=h,j=0,acc=0,i=1;P[0]=h.slice();
      while(i<=n&&j<T.length){const b=T[j],d=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);if(acc+d>=K.seg){const u=(K.seg-acc)/(d||1);a=mix(a,b,u);P[i++]=a.slice();acc=0}else{acc+=d;a=b;j++}}
      for(;i<=n;i++){const p=P[i-1],q=P[i-2]||p;P[i]=add(p,sub(p,q),1)}
      if(T.length>j+30)T.length=j+30};
    const steer=(a,max)=>{this.th=wrap(this.th+clamp(wrap(a-this.th)*7,-max,max)*dt)};

    if(this.mode==='follow'||this.mode==='dizzy'){
      let want,a=aim;const diz=this.mode==='dizzy';
      if(K.fly){
        // circle the pointer once it is close
        const R=K.orbit;if(dist<R*2.2)a=aim-this.side*(Math.PI/2-clamp((dist-R)*.07,-.9,1.35));
        else this.side=Math.sin(aim-this.th)>0?-1:1;
        want=clamp((dist-R)*3.4,K.cruise,K.fast);if(this.idle>4)want*=.7;if(diz)want=K.cruise*.4;
        this.v+=clamp(want-this.v,-500*dt,380*dt);steer(a,diz?0:lerp(3.4,6.5,clamp(this.v/160,0,1)));
        this.phase+=this.v*dt*TAU/K.wave;const w=Math.sin(this.phase)*K.wiggle,h=this.th+w;
        const zt=K.lift+Math.sin(this.phase*.5)*K.bob;go(Math.cos(h)*this.v*dt,Math.sin(h)*this.v*dt,(zt-this.z)*Math.min(1,dt*5));
        if(this.idle>12&&!diz&&K.sleep==='coil')this.rest('sleep',m);
      }else{
        const gap=dist-22;want=gap>0?clamp(gap*3.4,0,K.fast):0;if(diz)want=0;
        this.v+=clamp(want-this.v,-600*dt,360*dt);if(this.v<2&&want<4)this.v=0;
        if(want>4)steer(aim,5.5);
        this.phase+=this.v*dt*TAU/K.wave;const h=this.th+Math.sin(this.phase)*K.wiggle*clamp(this.v/30,0,1);
        go(Math.cos(h)*this.v*dt,Math.sin(h)*this.v*dt,(K.lift-this.z)*Math.min(1,dt*7));
        if(this.v===0&&!diz){this.still+=dt;if(this.still>.55){this.still=0;this.rest('coil',m)}}else this.still=0;
      }
      if(diz&&this.mt>2.6)this.set('follow');
    }else if(this.mode==='coil'||this.mode==='sleep'){
      this.v=0;const sl=this.mode==='sleep',c=this.c,s=this.side,up=[];
      if(!sl&&Math.hypot(m.x-c[0],m.y-c[1])>44){this.walk()}
      else if(sl&&this.mt>.8&&Math.hypot(m.x-c[0],m.y-c[1])>55&&Math.hypot(m.x-this.sleepAt[0],m.y-this.sleepAt[1])>25)this.walk();
      else{
        if(!sl&&this.idle>11)this.rest('sleep',m);
        const br=Math.sin(this.t*1.7)*.4,base=K.fly?K.lift-6:0;let a=.6;const to=Math.atan2(m.y-c[1],m.x-c[0]);
        for(let i=n;i>=0;i--){const u=1-i/n,r=lerp(K.coil[0],K.coil[1],u);a+=K.seg/r*s;up[i]=[c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r,base+K.rad(i/n)+u*K.coil[2]+(sl?br*u:0)]}
        const hx=sl?[c[0]-s*2,c[1]+5,base+K.coil[2]+K.headR+2+br]:[c[0]+Math.cos(to)*6,c[1]+Math.sin(to)*6,base+K.rise+br*2+Math.sin(this.t*2.3)*.8],nk=sl?6:9;
        for(let i=0;i<nk;i++){const u=smooth(i/nk),q=up[i].slice();up[i]=mix(hx,q,u);if(!sl)up[i][2]=lerp(hx[2],q[2],Math.pow(i/nk,1.3))}
        settle(up,sl?3.2:5.5);
        if(sl){this.zz-=dt;if(this.zz<0&&this.mt>1.8){this.zz=1.25;this.fx.push(fxAt('z',this.x+4,this.y,this.z+9,2.4,{vx:5,vz:9}))}}
      }
    }else if(this.mode==='leap'){
      const l=this.lp,u=clamp(this.mt/l.T,0,1),e=u*u*(3-2*u),z=l.z+Math.sin(u*Math.PI)*(K.fly?10:9+l.k*.12);
      go(l.x+Math.cos(l.a)*l.k*e-this.x,l.y+Math.sin(l.a)*l.k*e-this.y,z-this.z);
      if(u>=1){this.v=60;this.set('follow');this.act('swat',m);if(!K.fly)this.puff(5)}
    }else if(this.mode==='roll'){
      if(K.fly){ // a loop in the air
        const w=11,v=w*K.loop,dir=this.rollTh?-1:1;this.spinA+=w*dt;
        go(Math.cos(this.spinA)*v*dt*dir,0,Math.sin(this.spinA)*v*dt);
        if(this.spinA>=this.turns){this.th=this.rollTh;this.v=v*.6;this.rv=0;this.set('follow')}
      }else{ // bites its tail and rolls away as a hoop
        const R=this.L/(TAU*.95),dir=this.rollTh?-1:1,sp=Math.max(5,Math.abs(this.rv));this.rv*=Math.exp(-dt*.9);
        this.spinA+=sp*dt;this.c[0]+=dir*R*sp*dt*Math.min(1,this.mt*2.5);const up=[];
        for(let i=0;i<=n;i++){const a=-this.spinA+i/n*TAU*.95;up.push([this.c[0]+Math.cos(a)*R*dir,this.c[1]+(i/n-.5)*3,R+K.rad(.4)+Math.sin(a)*R])}
        settle(up,Math.min(40,6+this.mt*60));if(this.mt>1.1&&sp<=6.5){this.rv=0;this.set('drop');this.floor=this.c[1];this.hangV=P.map(()=>[0,0]);this.hangY=P.map(p=>p[1])}
      }
    }else if(this.mode==='hang'||this.mode==='drop'){
      // a rope in the plane of the screen, held by the head
      const held=this.mode==='hang',H=K.fly?K.lift+34:Math.min(this.L*.95,70),y=held?m.y+H*C/S:this.floor;
      const gr=K.fly?(K.float||120):520;
      for(let i=0;i<=n;i++){this.hangY[i]+=((held?y:this.floor)-this.hangY[i])*Math.min(1,dt*14);P[i][1]=this.hangY[i];const V=this.hangV[i];V[1]-=gr*dt;V[0]+=Math.sin(this.t*(K.fly?9:3)-i*.5)*(K.fly?160:20)*dt;const f=Math.exp(-dt*(held?1.6:3));V[0]*=f;V[1]*=f;P[i][0]+=V[0]*dt;P[i][2]+=V[1]*dt}
      const old=P.map(p=>[p[0],p[2]]);if(held){P[0][0]=m.x;P[0][2]=H}
      for(let k=0;k<14;k++){for(let i=1;i<=n;i++){const a=P[i-1],b=P[i],ex=b[0]-a[0],ez=b[2]-a[2],d=Math.hypot(ex,ez)||.01,o=(d-K.seg)/d,wa=held&&i===1?0:.5;a[0]+=ex*o*wa;a[2]+=ez*o*wa;b[0]-=ex*o*(1-wa);b[2]-=ez*o*(1-wa)}for(let i=held?1:0;i<=n;i++)P[i][2]=Math.max(P[i][2],K.rad(i/n))}
      for(let i=0;i<=n;i++){this.hangV[i][0]=clamp(this.hangV[i][0]+(P[i][0]-old[i][0])/dt*.6,-600,600);this.hangV[i][1]=clamp(this.hangV[i][1]+(P[i][2]-old[i][1])/dt*.6,-600,600)}
      this.x=P[0][0];this.y=P[0][1];this.z=P[0][2];
      if(!held&&this.mt>.75)this.walk();
    }

    // where the head looks
    const a=P[0],b=P[Math.min(2,n)],free=['coil'].includes(this.mode);let la=Math.hypot(a[0]-b[0],a[1]-b[1])>.6?Math.atan2(a[1]-b[1],a[0]-b[0]):this.lookA,lp=clamp(Math.atan2(a[2]-b[2],Math.hypot(a[0]-b[0],a[1]-b[1])||.1)*.8,-1,1);
    if(free){la=aim;lp=.05}else if(this.mode==='sleep'){la=Math.PI/2-this.side*.5;lp=-.05}else if(this.mode==='hang'){la=Math.PI/2+.5;lp=.3}else if(this.mode==='follow'&&dist<70)la+=clamp(wrap(aim-la),-.6,.6);
    const k=1-Math.exp(-dt*(this.mode==='roll'||this.mode==='leap'?25:9));this.lookA=wrap(this.lookA+wrap(la-this.lookA)*k);this.lookP+=(lp-this.lookP)*k;
    // strike at the pointer
    if(this.st>=0){this.st+=dt/.42;if(this.st>.4&&!this.hit){this.hit=true;this.fx.push(fxAt(K.hit||'pow',m.x,m.y,0,K.hit?.6:.28,{r:K.hit==='fire'?4:9}));if(K.onHit)K.onHit(this,m)}if(this.st>=1)this.st=-1}
    this.aimPt=[m.x,m.y,4];
    // one that carries its head high lowers it to coil, roll or hang
    if(K.neck)this.nk=(this.nk||0)+((this.mode==='follow'||this.mode==='dizzy'?1:0)-(this.nk||0))*Math.min(1,dt*5);
    const over=dist<14&&m.speed>12&&m.speed<900&&(this.mode==='coil'||this.mode==='sleep');this.pet=clamp(this.pet+(over?dt*2:-dt),0,1.4);
    if(this.pet>.6&&Math.random()<dt*1.6)this.fx.push(fxAt('heart',this.x+(Math.random()-.5)*12,this.y,this.z+9,1.3,{vz:11}));
    this.blink-=dt;if(this.blink<0){this.blink=2+Math.random()*3;this.blinkT=.16}this.blinkT=Math.max(0,this.blinkT-dt);
    this.tongue-=dt;if(this.tongue<-1.6-Math.random()*2)this.tongue=.5;
    if(K.tick)K.tick(this,dt);
    this.fx=stepFx(this.fx,dt);
  }
  puff(n){for(let i=0;i<n;i++){const a=Math.random()*TAU;this.fx.push(fxAt('dust',this.x,this.y,1,.45,{vx:Math.cos(a)*22,vy:Math.sin(a)*22,vz:9,r:2}))}}

  draw(g){
    const K=this.K,n=K.n,P=this.pts.map(p=>p.slice());
    if(this.nk>.01)for(let i=0;i<12;i++)P[i][2]+=K.neck*this.nk*smooth(1-i/12);
    if(this.st>=0){const u=this.st,e=u<.4?smooth(u/.4):1-smooth((u-.4)/.6),q=this.aimPt,d=sub(q,P[0]),l=Math.hypot(...d)||1,r=Math.min(1,34/l,Math.max(0,l-6)/l);for(let i=0;i<9&&i<n;i++)P[i]=add(P[i],d,e*r*Math.pow(1-i/9,1.4))}
    if(this.mode==='dizzy')for(let i=0;i<7&&i<n;i++){const w=1-i/7;P[i]=add(P[i],[Math.cos(this.t*8)*4,Math.sin(this.t*8)*4,2],w)}
    const rad=i=>K.rad(i/n),hd=P[0],ax=headAxes(hd,this.lookA,this.lookP,this.mode==='dizzy'?Math.sin(this.t*8)*.4:0);this.headPos=hd;
    // shadow
    {const sh=new Path2D();for(let i=0;i<=n;i+=2){const h=clamp(1-P[i][2]/110,.4,1),r=(rad(i)+1)*h,x=P[i][0]+1,y=P[i][1]*S+1;sh.moveTo(x+r,y);sh.ellipse(x,y,r,r*S,0,0,TAU)}g.fillStyle=`rgba(20,25,25,${K.fly?.11:.17})`;g.fill(sh)}
    g.lineJoin='round';
    const items=[],mid=P[n>>1];
    // side vectors for anything attached to the body
    const frame=i=>{const a=P[Math.max(0,i-1)],b=P[Math.min(n,i+1)],d=sub(a,b),l=Math.hypot(d[0],d[1])||.01,L=Math.hypot(...d)||1;return{f:d.map(v=>v/L),r:[-d[1]/l,d[0]/l,0]}};
    const line=(i,w,style,cap,ox=0,oy=0,ext=0)=>{const a=P[i],b=P[i+1],x1=px(a),y1=py(a),x2=px(b),y2=py(b),d=Math.hypot(x2-x1,y2-y1)||.01,ex=(x2-x1)/d*ext,ey=(y2-y1)/d*ext;g.strokeStyle=style;g.lineWidth=w;g.lineCap=cap;g.beginPath();g.moveTo(x1-ex+ox,y1-ey+oy);g.lineTo(x2+ex+ox,y2+ey+oy);g.stroke()};
    for(let i=0;i<n;i++)items.push({k:depth(mix(P[i],P[i+1],.5))-i*.004,seg:i});
    if(K.parts)K.parts(this,{P,rad,frame,items,ax});
    items.push({k:depth(hd)+(this.mode==='sleep'||this.mode==='coil'?6:depth(ax.F)*3+1),draw:()=>K.head(g,ax,this)});
    items.sort((a,b)=>a.k-b.k);
    // pale halo and dark outline behind everything
    for(const[st,w]of[['rgba(255,252,244,.8)',4.1],[LINE,2.1]]){
      for(let i=0;i<n;i++)line(i,rad(i+.5)*2+w,st,'round');
      g.strokeStyle=st;g.lineWidth=w;g.lineJoin='round';for(const it of items)if(it.out)g.stroke(it.out);
      const p=new Path2D();K.skull(p,ax);g.stroke(p)}
    for(const it of items){
      if(it.draw){it.draw(g);continue}
      // a piece that points straight at the viewer has no length on the screen, so it needs a round end to be seen
      const i=it.seg,r=rad(i+.5),end=Math.hypot(px(P[i])-px(P[i+1]),py(P[i])-py(P[i+1]))<K.seg*.5?'round':'butt';
      if(end==='butt')line(i,r*2+1.7,LINE,'butt',0,0,.3);line(i,r*2,K.shade(i),i===n-1?'round':end,0,0,r*.22);line(i,r*1.55,K.skin(i),end,-.25,-r*.2,r*.22);
      if(K.shine)line(i,r*.45,K.shine,'butt',-r*.25,-r*.5,.2);
    }
    drawFx(g,this.fx);if(this.mode==='dizzy')stars(g,px(hd),py(hd)-11,this.t,11);
  }
}
const chainEyes=(g,ax,c,o)=>{let open=c.mode==='sleep'&&c.mt>.6?0:c.pet>.6?0:1;if(c.blinkT>0&&open)open=Math.abs(c.blinkT-.08)/.08;
  for(const sg of[-1,1])ax.on(g,sg*o.a,o.b,o.r,()=>eye(g,{sg,t:c.t,open,happy:c.pet>.6?1:0,dizzy:c.mode==='dizzy',pupil:c.st>=0||c.mode==='hang'?1:.35,...o}),.02)};
const lines=(w,col,fn)=>g=>{g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.beginPath();fn(g);g.stroke()};
const poly=(...ps)=>{const p=new Path2D();ps.forEach((v,i)=>p[i?'lineTo':'moveTo'](px(v),py(v)));p.closePath();return p};
const blob=(a,...ps)=>{const p=new Path2D();p.moveTo(px(a),py(a));for(let i=0;i<ps.length;i+=2)p.quadraticCurveTo(px(ps[i]),py(ps[i]),px(ps[i+1]),py(ps[i+1]));p.closePath();return p};

/* ---- green snake ---- */
const SNAKE={
  tone:['#5fc062','#37853f','#3f9a4c','#1f5a2b','#f6e9b0'],
  n:34,seg:2.4,lift:3.6,box:{w:230,h:220,up:125},wave:27,wiggle:.85,fast:180,coil:[13.5,7,6],rise:19,headR:5.6,sleep:'coil',
  rad:u=>u<.08?3.3:u<.6?3.9:lerp(3.9,1,(u-.6)/.4),
  skin:i=>i%6===4?'#f3d36a':i%6===5||i%6===3?'#3f9a4c':'#58b85c',shade:i=>i%6===4?'#cda63e':i%6===5||i%6===3?'#2b7038':'#37853f',shine:'rgba(220,255,200,.35)',
  skull(p,ax){const{H,hd}=ax;ball(p,hd,5.8);cone(p,H(1.6,0,-.2),5.6,H(6.6,0,-1.1),4.1)},
  head(g,ax,c){
    const T=this.tone,{H,F}=ax,p=new Path2D();
    // tongue first, so the snout covers its root
    if(c.tongue>0&&c.mode!=='sleep'){const l=4.5+Math.sin(c.tongue*40)*1.2,a=H(9,0,-2.4),b=H(10.5+l,0,-3),e1=H(12.6+l,1.5,-2.6+Math.sin(c.t*30)*.7),e2=H(12.6+l,-1.5,-2.6-Math.sin(c.t*30)*.7);
      lines(.95,'#d8402f',g=>{g.moveTo(px(a),py(a));g.lineTo(px(b),py(b));g.lineTo(px(e1),py(e1));g.moveTo(px(b),py(b));g.lineTo(px(e2),py(e2))})(g)}
    this.skull(p,ax);g.strokeStyle=LINE;g.lineWidth=1.1;g.stroke(p);cel(g,p,T[0],T[1],-.6,-1.6);
    // darker crown and pale jaw
    g.save();g.clip(p);ax.on(g,0,1.2,5.4,()=>{g.fillStyle=T[2];g.beginPath();g.moveTo(0,-4.2);g.lineTo(2.3,.4);g.lineTo(0,3.4);g.lineTo(-2.3,.4);g.closePath();g.fill()},.1);
    ax.on(g,0,-.75,8.2,()=>{g.fillStyle=T[4];g.beginPath();g.ellipse(0,1.2,4.6,3,0,0,TAU);g.fill()},.0);g.restore();
    chainEyes(g,ax,c,{a:.72,b:.42,r:6.2,k:.82,iris:['#f0a52a','#ffe27a'],lid:T[3]});
    ax.on(g,0,-.2,10.6,()=>{lines(.55,T[3],g=>{g.moveTo(-3,.4);g.quadraticCurveTo(0,2.4,3,.4)})(g);g.fillStyle=T[3];for(const s of[-1,1]){g.beginPath();g.arc(s*1.1,-1.3,.38,0,TAU);g.fill()}},.05);
  }
};
PETS.snake={en:'Green snake',th:'งูเขียว',make:(x,y)=>new Chain(x,y,SNAKE),acts:[['swat','Strike','ฉก'],['leap','Lunge','พุ่ง'],['coil','Coil up','ขดตัว'],['roll','Hoop','กลิ้งเป็นวง'],['dizzy','Get dizzy','มึน'],['sleep','Nap','นอน']]};

/* ---- dragon ---- */
const DRAGON={
  tone:['#e25a3d','#a52d20','#d5432f','#f2b632','#c9861d','#7a1d14','#f7d583'],
  n:44,seg:2.6,lift:26,fly:true,box:{w:300,h:290,up:185},wave:54,wiggle:.5,bob:7,fast:240,cruise:58,orbit:34,loop:15,float:60,coil:[19,9,7],rise:22,headR:6.4,sleep:'coil',hit:'fire',
  rad:u=>u<.05?3.6:u<.45?lerp(4,4.9,(u-.05)/.4):lerp(4.9,1.2,(u-.45)/.55),
  skin:i=>i%2?'#d5432f':'#e25a3d',shade:()=>'#f0bd55',shine:null,
  onHit(c,m){const a=c.headPos||c.pts[0];for(let i=0;i<16;i++){const u=.25+Math.random()*.5;c.fx.push(fxAt('fire',a[0],a[1],a[2],u,{vx:(m.x-a[0])/.4+(Math.random()-.5)*40,vy:(m.y-a[1])/.4+(Math.random()-.5)*40,vz:(3-a[2])/.4+Math.random()*20,r:2+Math.random()*2.6}))}},
  parts(c,{P,rad,frame,items}){
    const gold=this.tone[3],goldS=this.tone[4];
    // back spikes
    for(let i=2;i<this.n-3;i+=2){const p=P[i],f=frame(i),r=rad(i),h=lerp(5.2,2.6,i/this.n),up=[0,0,1],a=add(add(p,f.f,1.7),up,r*.7),b=add(add(p,f.f,-1.9),up,r*.7),t=add(add(p,f.f,-3.2),up,r+h),s=poly(a,t,b);
      items.push({k:depth(p)+r*S*.9,out:s,draw:g=>{g.strokeStyle=LINE;g.lineWidth=.8;g.stroke(s);cel(g,s,gold,goldS,-.3,-.3)}})}
    // four short legs that paddle
    for(const i of[10,25])for(const sg of[-1,1]){const p=P[i],f=frame(i),sw=Math.sin(c.phase*1.3+(i>12?2:0)+sg)*3,a=add(p,f.r,sg*3),k=add(add(add(p,f.r,sg*7),f.f,-2+sw*.4),[0,0,1],-3.5),e=add(add(add(p,f.r,sg*7.4),f.f,1.5+sw),[0,0,1],-8);
      const q=new Path2D();cone(q,a,3,k,2.2);cone(q,k,2.2,e,1.7);const cl=[-1,0,1].map(v=>add(add(add(e,f.f,3.2),f.r,v*2),[0,0,1],-1));
      items.push({k:depth(p)+f.r[1]*sg*C*4-1,out:q,draw:g=>{g.strokeStyle=LINE;g.lineCap='round';g.lineWidth=2.1;g.beginPath();for(const v of cl){g.moveTo(px(e),py(e));g.lineTo(px(v),py(v))}g.stroke();g.strokeStyle='#fff3d6';g.lineWidth=1;g.stroke();g.strokeStyle=LINE;g.lineWidth=1.1;g.stroke(q);cel(g,q,this.tone[2],this.tone[1],-.5,-.7)}})}
    // tail flame
    {const p=P[this.n],f=frame(this.n),w=Math.sin(c.t*6)*2,t=(l,s)=>add(add(p,f.f,-l),f.r,s),s=blob(add(p,f.f,2),t(4,6),t(11,5+w),t(8,2),t(17,w),t(8,-2),t(11,-5+w),t(4,-6),add(p,f.f,2));items.push({k:depth(p)+.1,out:s,draw:g=>{g.strokeStyle=LINE;g.lineWidth=.9;g.stroke(s);cel(g,s,gold,goldS,-.4,-.5)}})}
  },
  skull(p,ax){const{H,hd}=ax;ball(p,hd,6.6);ball(p,H(1.5,-3.2,-1.4),4.8);ball(p,H(1.5,3.2,-1.4),4.8);cone(p,H(5,0,-1.4),4.7,H(10.6,0,-1.6),3.7);ball(p,H(12,-1.9,.2),1.8);ball(p,H(12,1.9,.2),1.8)},
  head(g,ax,c){
    const{H,F}=ax,face=depth(F),w=a=>Math.sin(c.t*4+a);
    const horn=sg=>{const q=new Path2D();cone(q,H(-1.5,sg*3,4.6),1.8,H(-5.5,sg*4.6,9),1.4);cone(q,H(-5.5,sg*4.6,9),1.4,H(-11,sg*4.2,11.5),.6);cone(q,H(-5.5,sg*4.6,9),1.1,H(-5.5,sg*7.2,12.6),.5);g.strokeStyle=LINE;g.lineWidth=2;g.stroke(q);cel(g,q,'#fbe9c0','#d9b878',-.3,-.4)};
    const mane=()=>{for(const[a,z,l]of[[-1.3,1,9],[1.3,1,9],[-.75,4,10],[.75,4,10],[-1.7,-3,7],[1.7,-3,7],[0,5.6,10]]){const b=Math.sin(a)*5.6,q=blob(H(0,b-1.6,z),H(-4,b*1.5,z+1.5),H(-l,b*1.8+w(a)*1.2,z+w(a*2)),H(-4,b*1.2,z-1.5),H(0,b+1.6,z-1.4));g.strokeStyle=LINE;g.lineWidth=2;g.stroke(q);cel(g,q,this.tone[3],this.tone[4],-.4,-.5)}};
    const whisk=()=>{for(const sg of[-1,1]){const a=H(11,sg*2.6,-1),b=H(12,sg*9,1+w(sg)*1.5),e=H(3,sg*13+w(sg+1)*2,2+w(sg*2)*3);for(const[s,l]of[[LINE,2],['#f8cf62',1]])lines(l,s,g=>{g.moveTo(px(a),py(a));g.quadraticCurveTo(px(b),py(b),px(e),py(e))})(g)}};
    if(face>0)mane();horn(-1);horn(1);if(face<=.1)whisk();
    const p=new Path2D();this.skull(p,ax);g.strokeStyle=LINE;g.lineWidth=1.1;g.stroke(p);cel(g,p,this.tone[0],this.tone[1],-.6,-1.6);
    g.save();g.clip(p);ax.on(g,0,-.75,9.5,()=>{g.fillStyle=this.tone[6];g.beginPath();g.ellipse(0,1.4,4.6,3.2,0,0,TAU);g.fill()},0);g.restore();
    for(const sg of[-1,1])ax.on(g,sg*.6,.62,7.1,()=>lines(1.3,this.tone[3],g=>{g.moveTo(-2.4,.6-sg*.5);g.lineTo(2.4,.6+sg*.5)})(g));
    chainEyes(g,ax,c,{a:.62,b:.3,r:6.9,k:.8,iris:['#2c9c6a','#b7f0a8'],lid:this.tone[5]});
    ax.on(g,0,-.12,15.2,()=>{g.fillStyle=this.tone[5];for(const s of[-1,1]){g.beginPath();g.ellipse(s*1.7,-1.2,.55,.75,0,0,TAU);g.fill()}lines(.6,this.tone[5],g=>{g.moveTo(-3.2,1);g.quadraticCurveTo(-1.6,2.6,0,1.4);g.quadraticCurveTo(1.6,2.6,3.2,1)})(g);g.fillStyle='#fff';for(const s of[-1,1]){g.beginPath();g.moveTo(s*2.5,1.4);g.lineTo(s*2,3.1);g.lineTo(s*1.5,1.7);g.fill()}},.0);
    if(face<=0)mane();if(face>.1)whisk();
  }
};
PETS.dragon={en:'Dragon',th:'มังกร',make:(x,y)=>new Chain(x,y,DRAGON),acts:[['swat','Breathe fire','พ่นไฟ'],['leap','Dash','พุ่ง'],['roll','Loop','ตีลังกา'],['coil','Coil up','ขดตัว'],['dizzy','Get dizzy','มึน'],['sleep','Nap','นอน']]};

/* ---- koi: swims through the air as if the screen were a pond ---- */
const KOI={
  n:16,seg:2.5,lift:13,fly:true,box:{w:190,h:190,up:115},wave:26,wiggle:.42,bob:2.5,fast:210,cruise:30,orbit:25,loop:11,float:260,headR:5.6,hit:'ripple',
  rad:u=>u<.35?lerp(5,6.7,u/.35):u<.8?lerp(6.7,2.7,(u-.35)/.45):lerp(2.7,1.7,(u-.8)/.2),
  skin:i=>'#fffaf0',shade:i=>'#d9cbbd',shine:null,
  onHit(c,m){for(let i=0;i<5;i++)c.fx.push(fxAt('bubble',m.x+(Math.random()-.5)*8,m.y,4,.9+Math.random()*.5,{vz:16+Math.random()*10,r:1+Math.random()*1.4}))},
  tick(c,dt){if(Math.random()<dt*.7)c.fx.push(fxAt('bubble',c.x,c.y,c.z+4,1.2,{vz:14,r:.8+Math.random()}))},
  parts(c,{P,rad,frame,items}){
    const fin='#ffd9c2',finS='#f0a27c',out=(k,s,rays)=>items.push({k,out:s,draw:g=>{g.strokeStyle=LINE;g.lineWidth=.8;g.stroke(s);cel(g,s,fin,finS,-.4,-.6);if(rays)lines(.4,'rgba(200,100,60,.7)',g=>{for(const[a,b]of rays){g.moveTo(px(a),py(a));g.lineTo(px(b),py(b))}})(g)}});
    // patches of red, painted on the back
    for(const[i,s,r,col]of[[3,.25,4.6,'#e8512f'],[5,-.3,4,'#e8512f'],[9,.2,3.6,'#e8512f'],[10.4,-.2,2.6,'#e8512f'],[7,.55,1.4,'#33302f'],[12.5,.3,1.2,'#33302f'],[4,-.7,1.1,'#33302f']]){const a=Math.floor(i),p=mix(P[a],P[a+1],i-a),f=frame(a),R=rad(a),q=add(add(p,f.r,s*R*.8),[0,0,1],R*.62);
      items.push({k:depth(p)+R*.8+2.2,draw:g=>{const body=new Path2D();for(let j=Math.max(0,a-3);j<Math.min(this.n,a+4);j++)cone(body,P[j],rad(j)-.35,P[j+1],rad(j+1)-.35);g.save();g.clip(body);g.fillStyle=col;g.beginPath();g.ellipse(px(q),py(q),r,r*.82,Math.atan2(py(f.f),f.f[0]),0,TAU);g.fill();g.restore()}})}
    // side fins
    for(const[i,l]of[[4,11],[10,6]])for(const sg of[-1,1]){const p=P[i],f=frame(i),R=rad(i),fl=Math.sin(c.t*5+i)*2.4,a=add(add(p,f.r,sg*R*.75),f.f,2),b=add(add(p,f.r,sg*R*.75),f.f,-2.4),t=add(add(add(p,f.r,sg*(R+l*.8)),f.f,-l*.75),[0,0,1],fl-1),m=add(add(add(p,f.r,sg*(R+l*.8)),f.f,-l*.05),[0,0,1],fl*.6),m2=add(add(p,f.r,sg*(R+l*.15)),f.f,-l*.8);
      out(depth(p)+f.r[1]*sg*C*5-2.5,blob(a,m,t,m2,b),[[mix(a,b,.4),mix(m,t,.55)],[mix(a,b,.7),mix(t,m2,.3)]])}
    // back fin
    {const a=P[5],b=P[10],up=[0,0,1],t=add(P[8],up,rad(8)+5.5);out(depth(P[7])+rad(7)+1.6,blob(add(a,up,rad(5)*.8),add(P[6],up,rad(6)+6),t,add(P[10],up,rad(10)+3),add(b,up,rad(10)*.6)))}
    // tail fin follows the beat of the body
    {const e=P[this.n],f=frame(this.n),w=Math.sin(c.phase-3.6)*.5+Math.sin(c.t*3)*.12,cw=Math.cos(w),sw=Math.sin(w),B=f.f.map(v=>-v),D=[0,1,2].map(i=>B[i]*cw+f.r[i]*sw),R=[0,1,2].map(i=>f.r[i]*cw-B[i]*sw),T=(l,s,u=0)=>add(add(add(e,D,l),R,s),[0,0,1],u);
      out(depth(e)-.2,blob(T(-2,0),T(4,5,3),T(15,7,4),T(10,2,1),T(9,0),T(10,-2,-1),T(15,-7,-2),T(4,-5,-2),T(-2,0)),[[T(1,.6),T(11,4.6,2.6)],[T(1,-.6),T(11,-4.6,-1.4)],[T(1,.2),T(9,1.8,1)]])}
  },
  skull(p,ax){const{H,hd}=ax;ball(p,hd,5.4);cone(p,H(1,0,0),5.3,H(4.6,0,-.7),3.6)},
  head(g,ax,c){
    const{H,F}=ax,p=new Path2D();this.skull(p,ax);
    for(const sg of[-1,1]){const a=H(7,sg*1.6,-2),b=H(9.5,sg*4,-4+Math.sin(c.t*5+sg));for(const[s,l]of[[LINE,1.7],['#f0a27c',.8]])lines(l,s,g=>{g.moveTo(px(a),py(a));g.lineTo(px(b),py(b))})(g)}
    cel(g,p,'#fffaf0','#d9cbbd',-.5,-1.4);
    g.save();g.clip(p);ax.on(g,0,1.12,5.4,()=>{g.fillStyle='#e8512f';g.beginPath();g.ellipse(0,-.6,3,3.3,0,0,TAU);g.fill()},.05);g.restore();
    // gill line and mouth
    for(const sg of[-1,1])ax.on(g,sg*1.75,0,5.5,()=>lines(.55,'rgba(120,84,60,.8)',g=>{g.arc(-sg*1.4,0,3,sg>0?-.9:Math.PI-.9,sg>0?.9:Math.PI+.9)})(g));
    chainEyes(g,ax,c,{a:.85,b:.28,r:5.4,k:.6,iris:['#3a2a22','#8a6a4a'],lid:'#7a5a4a',slit:false});
    ax.on(g,0,-.3,8.1,()=>{const o=.7+Math.max(0,Math.sin(c.t*4))*.8;g.fillStyle='#a8503a';g.beginPath();g.ellipse(0,0,1.3,o,0,0,TAU);g.fill();g.strokeStyle='#f0a27c';g.lineWidth=.6;g.stroke()},.05);
  }
};
PETS.koi={en:'Koi',th:'ปลาคาร์ป',make:(x,y)=>new Chain(x,y,KOI),acts:[['swat','Nibble','ตอด'],['leap','Dart','พุ่ง'],['roll','Loop','ตีลังกา'],['dizzy','Get dizzy','มึน']]};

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

/* ---------- small flyers: butterfly, ghost, paper plane ----------
   (x, y) is the spot on the ground below, z the height. Each one moves by its own rules. */
class Flyer{
  constructor(x,y,box){this.box=box;this.x=x;this.y=y;this.z=18;this.vx=0;this.vy=0;this.th=.6;this.t=Math.random()*9;this.mode='follow';this.mt=0;this.idle=0;this.fx=[];this.zz=0;this.blink=2;this.blinkT=0;this.px=this.py=null;this.hx=this.hy=0}
  get headPos(){return[this.x,this.y,this.z]}
  get calm(){return false}
  get canShake(){return this.mode!=='dizzy'}
  get canGrab(){return!['dizzy','leap'].includes(this.mode)}
  get sx(){return this.x}get sy(){return this.y*S-this.z*C}
  near(m){return Math.hypot(m.x-this.sx,m.y*S-this.sy)<=70}
  on(){return false}
  set(m){if(this.mode!==m){this.mode=m;this.mt=0}}
  shift(dx,dy){this.x+=dx;this.y+=dy;this.moved&&this.moved(dx,dy)}
  enter(x,y,th){this.shift(x-this.x,y-this.y);this.th=th;this.vx=Math.cos(th)*60;this.vy=0;this.set('follow');this.mt=0;this.reset&&this.reset()}
  grab(){this.set('hang')}
  drop(){if(this.mode==='hang')this.set('follow')}
  begin(dt,m){this.t+=dt;this.mt+=dt;if(m.moved)this.idle=0;else this.idle+=dt;
    // smoothed speed of the hand, for carrying and throwing
    if(this.px==null){this.px=m.x;this.py=m.y}const k=1-Math.exp(-dt*16);this.hx+=((m.x-this.px)/dt-this.hx)*k;this.hy+=((m.y-this.py)/dt-this.hy)*k;this.px=m.x;this.py=m.y;
    this.blink-=dt;if(this.blink<0){this.blink=2+Math.random()*3;this.blinkT=.16}this.blinkT=Math.max(0,this.blinkT-dt)}
  spring(tx,ty,k,d,max,dt){this.vx+=((tx-this.x)*k-this.vx*d)*dt;this.vy+=((ty-this.y)*k-this.vy*d)*dt;const s=Math.hypot(this.vx,this.vy);if(s>max){this.vx*=max/s;this.vy*=max/s}this.x+=this.vx*dt;this.y+=this.vy*dt}
  turn(a,k,dt){this.th=wrap(this.th+wrap(a-this.th)*(1-Math.exp(-dt*k)))}
  snooze(dt){this.zz-=dt;if(this.zz<0){this.zz=1.3;this.fx.push(fxAt('z',this.x+5,this.y,this.z+7,2.4,{vx:5,vz:9}))}}
  sparks(n,sp,cols){for(let i=0;i<n;i++){const a=Math.random()*TAU,v=sp*(.4+Math.random()*.6);this.fx.push(fxAt('spark',this.x,this.y,this.z,.5+Math.random()*.4,{vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:Math.random()*20-6,r:1.4+Math.random()*1.4,c:cols[i%cols.length]}))}}
  shadow(g,rx,ry,a=.16){const u=clamp(1-this.z/120,.4,1);g.fillStyle=`rgba(20,25,25,${a*u})`;g.beginPath();g.ellipse(this.x,this.y*S+1,rx*u,ry*u,0,0,TAU);g.fill()}
}

/* ---- butterfly: a crooked path, and it settles on the pointer when the hand is still ---- */
const WING_UP=[[2.5,.5],[8,3],[12.5,9.5],[11.5,14.5],[5,13.5],[.5,8.5],[-.5,1]],WING_LOW=[[.5,.8],[1,7],[-2.5,11.8],[-8,11.5],[-10.8,8],[-8,3.5],[-3,.6]];
const SPARKS=['#2f86d6','#8fd3f5','#f8cf62'];
class Butterfly extends Flyer{
  constructor(x,y){super(x,y,{w:150,h:170,up:115});this.fp=0;this.open=.9;this.pitch=0;this.roll=0}
  reset(){this.pitch=0;this.roll=0}
  act(n,m){if(this.mode==='hang')return;this.idle=0;
    if(n==='swat'){this.sparks(9,46,SPARKS);const a=Math.random()*TAU;this.vx=Math.cos(a)*150;this.vy=Math.sin(a)*120-40;this.set('follow');this.busy=.7}
    else if(n==='leap'){const d=Math.hypot(m.x-this.x,m.y-this.y)||1;this.lp={x:this.x,y:this.y,z:this.z,tx:m.x,ty:m.y+15*C/S,T:.35+d*.0018,d};this.set('leap')}
    else if(n==='roll')this.spin(9);else if(n==='sleep'){this.idle=30;this.sleepAt=[m.x,m.y];this.set('sleep')}else if(n==='dizzy')this.set('dizzy')}
  spin(){if(['hang','leap','dizzy'].includes(this.mode))return;if(this.mode!=='roll'){this.c=[this.x,this.y];this.set('roll')}this.idle=0}
  update(dt,m){
    this.begin(dt,m);const t=this.t;let rate=17,amp=1,base=.35,pT=0,rT=0;const at=z=>m.y+z*C/S;this.busy=Math.max(0,(this.busy||0)-dt);
    if(this.mode==='follow'){
      const calm=this.idle>1.1&&!this.busy,w=calm?0:1,z=calm?7:17+Math.sin(t*3.1)*4,tx=m.x+w*(Math.sin(t*2.3)*13+Math.sin(t*5.3)*6),ty=at(z)+w*(Math.cos(t*2.9)*10+Math.sin(t*6.1)*5);
      this.spring(tx,ty,this.busy?5:calm?30:17,calm?9:5.2,210,dt);this.z+=(z-this.z)*Math.min(1,dt*4);
      if(Math.hypot(this.vx,this.vy)>14)this.turn(Math.atan2(this.vy,this.vx)+Math.sin(t*4)*.35,8,dt);rT=Math.sin(t*3.7)*.25;pT=.25;
      if(calm&&Math.hypot(tx-this.x,ty-this.y)<3)this.set('perch');
    }else if(this.mode==='perch'||this.mode==='sleep'){
      // wings open and close slowly; asleep they stay folded
      const sl=this.mode==='sleep',z=6;
      if(sl&&Math.hypot(m.x-this.sleepAt[0],m.y-this.sleepAt[1])>12||!sl&&m.speed>22){this.sparks(4,30,SPARKS);this.set('follow')}
      else{if(!sl){this.x+=(m.x-this.x)*Math.min(1,dt*18);this.y+=(at(z)-this.y)*Math.min(1,dt*18)}this.vx=this.vy=0;this.z+=(z-this.z)*Math.min(1,dt*8);this.turn(.95,2.5,dt);rate=0;pT=.35;
        const o=sl?1.32:lerp(.12,1.25,.5+.5*Math.sin(t*1.9));this.open+=(o-this.open)*Math.min(1,dt*5);
        if(!sl&&this.idle>11){this.sleepAt=[m.x,m.y];this.set('sleep')}if(sl&&this.mt>1.5)this.snooze(dt)}
    }else if(this.mode==='leap'){
      const l=this.lp,u=clamp(this.mt/l.T,0,1),e=smooth(u),ox=this.x,oy=this.y,sw=Math.sin(u*TAU*1.5)*Math.min(14,l.d*.12)*(1-u),a=Math.atan2(l.ty-l.y,l.tx-l.x);
      this.x=lerp(l.x,l.tx,e)-Math.sin(a)*sw;this.y=lerp(l.y,l.ty,e)+Math.cos(a)*sw;this.z=lerp(l.z,15,e)+Math.sin(u*Math.PI)*14;this.turn(Math.atan2(this.y-oy,this.x-ox),20,dt);rate=30;
      if(Math.random()<dt*34)this.sparks(1,10,SPARKS);if(u>=1){this.vx=this.vy=0;this.sparks(6,40,SPARKS);this.set('follow')}
    }else if(this.mode==='roll'){
      // a rising spiral
      const u=this.mt/1.7,a=this.mt*8.5,r=16*Math.sin(Math.min(1,u)*Math.PI);this.x=this.c[0]+Math.sin(a)*r;this.y=this.c[1]+(1-Math.cos(a))*r-r;this.z=16+30*Math.sin(Math.min(1,u)*Math.PI);this.th=wrap(a);rT=-.45;rate=26;if(Math.random()<dt*22)this.sparks(1,8,SPARKS);if(u>=1){this.vx=this.vy=0;this.set('follow')}
    }else if(this.mode==='hang'){
      const k=Math.min(1,dt*26);this.x+=(m.x-this.x)*k;this.y+=(at(9)-this.y)*k;this.z+=(9-this.z)*k;this.vx=this.hx;this.vy=this.hy;rate=34;const s=Math.hypot(this.hx,this.hy);if(s>20)this.turn(Math.atan2(this.hy,this.hx)+Math.PI,7,dt);rT=Math.sin(t*23)*.22;pT=.4;
    }else if(this.mode==='dizzy'){
      this.vx*=Math.exp(-dt*3);this.vy*=Math.exp(-dt*3);this.x+=this.vx*dt;this.y+=this.vy*dt;
      if(this.mt<1.1){this.th=wrap(this.th+dt*13);this.z+=(2.5-this.z)*Math.min(1,dt*(1+this.mt*4));rate=9;rT=.5}else{this.z=2.5;rate=0;this.open+=(.05+Math.sin(t*20)*.04-this.open)*Math.min(1,dt*8)}
      if(this.mt>2.7)this.set('follow')}
    if(rate){this.fp+=rate*dt;this.open=base+Math.sin(this.fp)*.95*amp}
    this.pitch+=(pT-this.pitch)*Math.min(1,dt*7);this.roll+=(rT-this.roll)*Math.min(1,dt*7);this.fx=stepFx(this.fx,dt);
  }
  draw(g){
    this.shadow(g,3+8*Math.abs(Math.cos(this.open)),3.4);
    const bob=['perch','sleep','dizzy'].includes(this.mode)?0:-Math.sin(this.fp)*1.7,O=[this.x,this.y,this.z+bob],{H,F,R,U}=headAxes(O,this.th,this.pitch,this.roll);
    const co=Math.cos(this.open),si=Math.sin(this.open),W=sg=>([a,b])=>H(a,sg*b*co,b*si+.6),wing=(pts,sg)=>{const q=pts.map(W(sg)),p=new Path2D(),n=q.length;const md=(a,b)=>mix(a,b,.5);let s=q[0];p.moveTo(px(s),py(s));for(let i=1;i<n-1;i++){const e=i===n-2?q[n-1]:md(q[i],q[i+1]);p.quadraticCurveTo(px(q[i]),py(q[i]),px(e),py(e))}p.closePath();return p};
    const sides=[-1,1].map(sg=>({sg,up:wing(WING_UP,sg),low:wing(WING_LOW,sg),k:depth(R)*sg,
      // which face of the wing the viewer sees
      top:depth([0,1,2].map(i=>U[i]*co-R[i]*sg*si))>0})).sort((a,b)=>a.k-b.k);
    const body=new Path2D();cone(body,H(5,0,.6),1.5,H(0,0,.6),1.7);cone(body,H(0,0,.6),1.6,H(-8,0,0),.8);ball(body,H(6.6,0,1),1.9);
    g.lineJoin=g.lineCap='round';
    for(const[st,lw]of[['rgba(255,252,244,.85)',3.6],[LINE,1.7]]){g.strokeStyle=st;g.lineWidth=lw;for(const s of sides){g.stroke(s.low);g.stroke(s.up)}g.stroke(body)}
    const paint=s=>{const w=W(s.sg);for(const[p,big]of[[s.low,0],[s.up,1]]){g.strokeStyle=LINE;g.lineWidth=.8;g.stroke(p);const a=w([0,1]),b=w(big?[9,13]:[-7,10.500]),q=g.createLinearGradient(px(a),py(a),px(b)+.01,py(b)+.01);
        if(s.top){const T=this.tone||['#9be0ff','#3d9be6','#2466b8','#1c2744'];q.addColorStop(0,T[0]);q.addColorStop(.55,T[1]);q.addColorStop(.8,T[2]);q.addColorStop(.84,T[3]);q.addColorStop(1,T[3])}else{q.addColorStop(0,'#d9b48a');q.addColorStop(.75,'#a97c56');q.addColorStop(1,'#6f4c36')}
        g.fillStyle=q;g.fill(p)}
      const dot=(v,r,c)=>{const o=w(v);g.fillStyle=c;g.beginPath();g.ellipse(px(o),py(o),r*Math.max(.35,Math.hypot(R[0]*co,(R[1]*S)*co-si*C)),r,Math.atan2(py(F),F[0])+Math.PI/2,0,TAU);g.fill()};
      if(s.top){dot([10,12.300],.8,'#fff');dot([7.500,13.200],.6,'#fff');dot([-8.500,9.300],.8,'#f8cf62')}else{dot([6,9],1.700,'#4a3024');dot([6,9],.9,'#f8cf62');dot([-5,8],1.900,'#4a3024');dot([-5,8],1,'#f8cf62')}
      g.strokeStyle=s.top?'rgba(20,50,100,.45)':'rgba(70,40,25,.45)';g.lineWidth=.35;g.beginPath();for(const[a,b]of[[[1.500,1.500],[9,10]],[[1,2],[5,11.500]],[[-1,2],[-6,9.500]]]){const u=w(a),v=w(b);g.moveTo(px(u),py(u));g.lineTo(px(v),py(v))}g.stroke()};
    paint(sides[0]);
    const folded=si>.72,near=()=>{g.strokeStyle=LINE;g.lineWidth=.7;g.stroke(body);cel(g,body,'#4a3b46','#2c222b',-.3,-.6);
      for(const sg of[-1,1]){const a=H(7.600,sg*.8,2),b=H(11,sg*2.500,5.500),e=H(13,sg*4.500+Math.sin(this.t*3+sg)*.4,5.800);lines(.6,LINE,g=>{g.moveTo(px(a),py(a));g.quadraticCurveTo(px(b),py(b),px(e),py(e))})(g);g.fillStyle=LINE;g.beginPath();g.arc(px(e),py(e),.75,0,TAU);g.fill();
        const n=[0,1,2].map(i=>F[i]*.5+R[i]*sg*.8);if(depth(n)>-.05){const y=H(7.300,sg*1.300,1.500);g.fillStyle='#fff';g.beginPath();g.arc(px(y),py(y),.75,0,TAU);g.fill();if(this.mode!=='sleep'){g.fillStyle='#111';g.beginPath();g.arc(px(y)+.1,py(y)+.1,.45,0,TAU);g.fill()}}}};
    if(folded){near();paint(sides[1])}else{paint(sides[1]);near()}
    drawFx(g,this.fx);if(this.mode==='dizzy'&&this.mt>.9)stars(g,this.sx,this.sy-9,this.t,9);
  }
}
PETS.butterfly={en:'Butterfly',th:'ผีเสื้อ',make:(x,y)=>new Butterfly(x,y),acts:[['swat','Startle','ตกใจ'],['leap','Flit','โฉบ'],['roll','Spiral up','บินวนขึ้น'],['dizzy','Tumble','ร่วง'],['sleep','Rest','พักปีก']]};

/* ---- little ghost: floats beside the pointer, vanishes, pops up again, stretches when pulled ---- */
class Ghost extends Flyer{
  constructor(x,y){super(x,y,{w:210,h:230,up:135});this.tx=0;this.ty=0;this.tvx=this.tvy=0;this.a=1;this.size=1;this.turnA=0;this.rv=0;this.side=1;this.boo=0;this.hide=0;this.fear=0;this.dim=1}
  reset(){this.a=this.dim=1;this.boo=this.hide=0;this.rv=0;this.turnA=0}
  act(n,m){if(this.mode==='hang')return;this.idle=0;
    if(n==='swat'){this.hide=0;if(this.mode==='sleep')this.set('follow');this.boo=1}
    else if(n==='leap'){this.lp={x:m.x-(m.x>this.x?26:-26),y:m.y+20*C/S,done:0};this.hide=0;this.set('leap')}
    else if(n==='roll')this.spin(9);else if(n==='hide'){this.hide=2.8;if(this.mode!=='follow')this.set('follow')}
    else if(n==='sleep'){this.idle=30;this.sleepAt=[m.x,m.y];this.set('sleep')}else if(n==='dizzy')this.set('dizzy')}
  spin(k){if(['hang','leap','dizzy'].includes(this.mode))return;this.set('roll');this.rv=clamp(this.rv+Math.abs(k)*1.6,0,26);this.idle=0}
  drop(){if(this.mode==='hang'){this.set('follow');this.boing=1}}
  update(dt,m){
    this.begin(dt,m);const t=this.t,osx=this.sx,osy=this.sy;let aT=1,zT=20+Math.sin(t*1.9)*3;
    if(Math.abs(m.x-this.x)>34)this.side=m.x>this.x?-1:1;const hx=m.x+this.side*25,hy=m.y+20*C/S+2;
    if(this.mode==='follow'){
      this.spring(hx,hy,15,6.4,230,dt);
      if(this.idle>6.5&&!this.hide&&!this.peeked){this.peeked=1;this.hide=2.8}if(m.moved)this.peeked=0;
      if(this.idle>13){this.sleepAt=[m.x,m.y];this.hide=0;this.set('sleep')}
    }else if(this.mode==='sleep'){this.vx*=Math.exp(-dt*4);this.vy*=Math.exp(-dt*4);zT=11+Math.sin(t*1.5)*2;if(this.mt>1)this.snooze(dt);if(this.mt>.6&&Math.hypot(m.x-this.x,m.y-this.y)>48&&Math.hypot(m.x-this.sleepAt[0],m.y-this.sleepAt[1])>20)this.set('follow')
    }else if(this.mode==='leap'){
      // gone in a puff, back somewhere else
      const l=this.lp;aT=this.mt<.42?0:1;this.vx=this.vy=0;
      if(this.mt>=.34&&!l.done){l.done=1;this.mist(7);this.shift(l.x-this.x,l.y-this.y);this.tx=this.ty=0;this.mist(7)}if(l.done===1&&this.mt>.5){l.done=2;this.boo=1}if(this.mt>.95)this.set('follow')
    }else if(this.mode==='roll'){
      this.turnA+=this.rv*dt;this.rv*=Math.exp(-dt*1.3);this.spring(hx,hy,12,6,200,dt);zT=30;if(this.rv<7&&Math.abs(wrap(this.turnA))<.4){this.rv=0;this.turnA=0;this.set('follow')}
    }else if(this.mode==='hang'){
      const k=Math.min(1,dt*30),z=20;this.x+=(m.x-this.x)*k;this.y+=(m.y+(z*C+17)/S-this.y)*k;this.vx=this.hx*.5;this.vy=this.hy*.5;zT=z;this.fear=1;
    }else if(this.mode==='dizzy'){this.vx*=Math.exp(-dt*4);this.vy*=Math.exp(-dt*4);this.x+=Math.cos(t*8)*22*dt;this.y+=Math.sin(t*8)*14*dt;zT=9;if(this.mt>2.6)this.set('follow')}
    if(this.mode!=='hang'&&this.mode!=='leap')this.fear=Math.max(0,this.fear-dt*1.5);
    this.z+=(zT-this.z)*Math.min(1,dt*5);this.turnA=wrap(this.turnA);
    this.hide=Math.max(0,this.hide-dt);this.a+=(aT-this.a)*Math.min(1,dt*(aT?12:14));const dT=this.hide?.28:1;this.dim+=(dT-this.dim)*Math.min(1,dt*5);
    this.boo=Math.max(0,this.boo-dt/.75);const b=this.boo;this.size=1+(b?Math.sin(smooth((1-b)*2.5)*Math.PI*.5)*.32*smooth(b*3):0);
    // the hem trails behind on a loose spring
    const mv=clamp((this.sx-osx)/dt,-600,600),mu=clamp((this.sy-osy)/dt,-600,600),hang=this.mode==='hang';
    this.tvx+=(-this.tx*(hang?70:85)-this.tvx*(hang?5:8))*dt;this.tvy+=(((hang?13:0)-this.ty)*(hang?70:85)-this.tvy*(hang?5:8))*dt;this.tx=clamp(this.tx+(this.tvx-mv*.85)*dt,-34,34);this.ty=clamp(this.ty+(this.tvy-mu*.85)*dt,-13,40);
    this.look=[clamp((m.x-this.sx)*.1,-3.4,3.4),clamp((m.y*S-this.sy)*.08,-2,2.6)];this.fx=stepFx(this.fx,dt);
  }
  mist(n){for(let i=0;i<n;i++){const a=i/n*TAU;this.fx.push(fxAt('mist',this.x+Math.cos(a)*5,this.y+Math.sin(a)*5,this.z,.5,{vx:Math.cos(a)*26,vy:Math.sin(a)*26,vz:6,r:3+Math.random()*2}))}}
  draw(g){
    this.shadow(g,10*this.size,4,.13*this.a*this.dim);
    if(this.a>.03){
      const t=this.t,ws=Math.cos(this.turnA),st=Math.hypot(0,this.ty)/22,k=1/Math.sqrt(1+Math.max(0,this.ty)*.028),w0=11.2*k*(.55+.45*Math.abs(ws)),L=21+this.ty;
      g.save();g.globalAlpha=this.a*this.dim;g.translate(this.sx,this.sy);const z=this.size*(.4+.6*this.a);g.scale(z,z);if(this.mode==='dizzy')g.rotate(Math.sin(t*8)*.25);
      // outline: a round head, sides that lean with the hem, three soft points below
      const at=u=>[this.tx*u*u,-3+L*u],W=u=>w0*lerp(1,.92,u)*(1-.12*Math.sin(u*Math.PI)),p=new Path2D(),l=[],r=[];
      for(let i=0;i<=5;i++){const u=i/5,q=at(u);l.push([q[0]-W(u),q[1]]);r.push([q[0]+W(u),q[1]])}
      p.moveTo(...l[5]);for(let i=4;i>0;i--)p.quadraticCurveTo(...l[i],(l[i][0]+l[i-1][0])/2,(l[i][1]+l[i-1][1])/2);p.lineTo(...l[0]);p.bezierCurveTo(-w0,-3-w0*1.34,w0,-3-w0*1.34,w0,-3);
      for(let i=1;i<5;i++)p.quadraticCurveTo(...r[i],(r[i][0]+r[i+1][0])/2,(r[i][1]+r[i+1][1])/2);p.lineTo(...r[5]);
      for(let i=0;i<3;i++){const x0=lerp(r[5][0],l[5][0],i/3),x1=lerp(r[5][0],l[5][0],(i+1)/3),y=l[5][1],h=5+Math.sin(t*5+i*2)*1.4;p.quadraticCurveTo(x0-(x0-x1)*.18,y+h,(x0+x1)/2-(x0-x1)*.04,y+h*.72);p.quadraticCurveTo(x1+(x0-x1)*.1,y+h*.5,x1,y-(i<2?1.5:0))}p.closePath();
      // topknot with a gold ring
      const ky=-3-w0*1.0,kn=new Path2D();kn.ellipse(this.tx*-.04,ky-5,3.5,3.9,0,0,TAU);const kr=new Path2D();kr.roundRect(-3,ky-2.4,6,2.6,1.2);
      const arm=sg=>{const c=this.hide>0&&this.hide<2.6||this.fear>.6,up=this.boo>.15,a=new Path2D(),x=sg*w0*.86*(ws<0?-1:1),y=3.5,ex=c&&this.hide?sg*4:up?sg*(w0+6):sg*(w0+3.2),ey=c&&this.hide?-1:up?-6+Math.sin(t*30)*.8:6+Math.sin(t*3+sg)*1.4;a.ellipse((x+ex)/2,(y+ey)/2,Math.hypot(ex-x,ey-y)/2+2.4,2.5,Math.atan2(ey-y,ex-x),0,TAU);return a},arms=[arm(-1),arm(1)];
      g.lineJoin='round';for(const[s,lw]of[['rgba(255,252,244,.85)',4.1],[LINE,2.1]]){g.strokeStyle=s;g.lineWidth=lw;for(const q of[p,kn,kr,...arms])g.stroke(q)}
      cel(g,kn,'#4a3a46','#2c222b',-.6,-.9);cel(g,kr,'#f2b632','#c9861d',0,-.7);
      const front=this.hide>0;if(!front)for(const a of arms)cel(g,a,'#fbf9ff','#cfc6e6',-.3,-.7);
      cel(g,p,'#fbf9ff','#cfc6e6',-1.6,-2.2);
      if(ws>.05){
        const lx=(this.look?this.look[0]:0)*(this.mode==='sleep'?0:1)+Math.sin(this.turnA)*8,ly=(this.look?this.look[1]:0)*(this.mode==='sleep'?0:1)-4;g.save();g.beginPath();g.clip(p);g.translate(lx,ly);g.scale(ws,1);
        let o=this.mode==='sleep'?0:1;if(this.blinkT>0&&o)o=Math.abs(this.blinkT-.08)/.08;const wide=this.boo>.15||this.fear>.5;
        for(const sg of[-1,1]){g.save();g.translate(sg*4.3,0);eye(g,{sg,t,open:o,dizzy:this.mode==='dizzy',k:wide?1:.86,slit:false,pupil:wide?0:1,iris:['#3b2a55','#7d63b8'],lid:'#4a3a66'});g.restore();g.fillStyle='rgba(240,130,150,.55)';g.beginPath();g.ellipse(sg*7.2,3.6,1.9,1.15,0,0,TAU);g.fill()}
        if(this.boo>.12){g.fillStyle='#4a2a4a';g.beginPath();g.ellipse(0,5.6,2.9,3.5,0,0,TAU);g.fill();g.fillStyle='#ef7f8f';g.beginPath();g.ellipse(0,7.4,1.8,1.3,0,0,TAU);g.fill()}
        else if(this.fear>.4||this.mode==='sleep'){g.fillStyle='#4a2a4a';g.beginPath();g.ellipse(0,4.4,1.1,1.3,0,0,TAU);g.fill()}
        else lines(.75,'#4a3a66',g=>{g.moveTo(-1.8,3.5);g.quadraticCurveTo(0,5.5,1.8,3.5)})(g);g.restore()}
      if(front)for(const a of arms){g.strokeStyle='rgba(74,58,102,.8)';g.lineWidth=.9;g.stroke(a);cel(g,a,'#fbf9ff','#cfc6e6',-.3,-.7)}
      g.restore();
    }
    drawFx(g,this.fx);if(this.mode==='dizzy')stars(g,this.sx,this.sy-25,this.t,11);
  }
}
PETS.ghost={en:'Little ghost',th:'ผีน้อย',make:(x,y)=>new Ghost(x,y),acts:[['swat','Boo','แฮ่'],['leap','Vanish','หายตัว'],['hide','Hide','แอบ'],['roll','Whirl','หมุนตัว'],['dizzy','Get dizzy','มึน'],['sleep','Nap','นอน']]};

/* ---- paper plane: cannot hover, so it circles, banks into turns and lands when nobody moves ---- */
class Plane extends Flyer{
  constructor(x,y){super(x,y,{w:170,h:200,up:140});this.v=90;this.bank=0;this.pitch=0;this.barrel=0;this.orb=1;this.trail=[];this.ball=0;this.balA=0;this.z=24}
  moved(){this.trail=[]}
  reset(){this.v=110;this.z=24;this.ball=0;this.pitch=this.bank=0}
  act(n,m){if(this.mode==='hang')return;this.idle=0;
    if(n==='swat'){if(this.mode==='land'&&this.v<8)this.lift();else if(!this.barrel)this.barrel=.001}
    else if(n==='leap'){this.lift();const ty=m.y+20*C/S;this.th=Math.atan2(ty-this.y,m.x-this.x);this.v=430;this.dash=Math.hypot(m.x-this.x,ty-this.y)/430+.12;this.set('leap')}
    else if(n==='roll')this.spin(9);else if(n==='sleep')this.set('land');else if(n==='dizzy'){this.bv=60;this.set('dizzy')}}
  lift(){if(this.mode==='land'){this.v=Math.max(this.v,70);this.set('follow')}}
  spin(){if(['hang','leap','dizzy'].includes(this.mode))return;if(this.mode!=='roll'){this.loop=0;this.lz=this.z;this.dir=Math.cos(this.th)>=0?1:-1;this.turns=TAU;this.set('roll')}else if(this.loop>this.turns-2)this.turns=Math.min(this.turns+TAU,TAU*4);this.idle=0}
  drop(){if(this.mode!=='hang')return;const s=Math.hypot(this.hx,this.hy);if(s>45){this.th=Math.atan2(this.hy,this.hx);this.v=clamp(s*1.05,110,460);this.set('glide')}else{this.v=60;this.set('follow')}}
  update(dt,m){
    this.begin(dt,m);const t=this.t,at=m.y+22*C/S,dx=m.x-this.x,dy=at-this.y,dist=Math.hypot(dx,dy)||1,aim=Math.atan2(dy,dx),oz=this.z;let w=0,zT=22+Math.sin(t*1.3)*6,free=true;
    const steer=(a,max)=>{w=clamp(wrap(a-this.th)*4.5,-max,max);this.th=wrap(this.th+w*dt)};
    if(this.mode==='follow'){
      const R=36;let a=aim;if(dist<R*2.1)a=aim-this.orb*(Math.PI/2-clamp((dist-R)*.05,-.8,1.3));else this.orb=Math.sin(aim-this.th)>0?-1:1;
      this.v+=clamp(clamp(dist*2.1,84,250)-this.v,-170*dt,300*dt);steer(a,lerp(2.9,4.4,clamp(this.v/200,0,1)));if(this.idle>5.5)this.set('land');
    }else if(this.mode==='glide'){this.v+=(100-this.v)*Math.min(1,dt*1.5);w=Math.sin(t*2)*.3;this.th=wrap(this.th+w*dt);zT=30;if(this.mt>1.1)this.set('follow')
    }else if(this.mode==='land'){
      this.v*=Math.exp(-dt*(this.z<4?3.4:1));if(this.z>4)steer(dist>38?aim:this.th+this.orb*-.5,2.6);zT=2.3;if(this.v<3)this.v=0;if((dist>75||m.speed>260)&&this.mt>1.2&&m.moved){this.puffs(3);this.lift()}
    }else if(this.mode==='leap'){zT=20;if(this.mt>this.dash){this.v=230;this.set('follow');this.barrel=this.barrel||.001}
    }else if(this.mode==='roll'){
      // loop the loop
      free=false;const q=9.5,r=17;this.loop+=q*dt;this.x+=Math.cos(this.loop)*r*q*dt*this.dir;this.z+=Math.sin(this.loop)*r*q*dt;this.pitch=wrap(this.loop);this.th+=wrap((this.dir>0?0:Math.PI)-this.th)*Math.min(1,dt*14);this.v=150;if(this.loop>=this.turns){this.pitch=0;this.set('follow')}
    }else if(this.mode==='hang'){
      free=false;const k=Math.min(1,dt*32);this.x+=(m.x-Math.cos(this.th)*2-this.x)*k;this.y+=(m.y+14*C/S-this.y)*k;this.z+=(14-this.z)*k;this.v=0;const s=Math.hypot(this.hx,this.hy);if(s>30)this.turn(Math.atan2(this.hy,this.hx),12,dt);this.pitch+=(.16-this.pitch)*Math.min(1,dt*8)
    }else if(this.mode==='dizzy'){
      // screwed up into a ball, bounces, unfolds again
      free=false;this.v*=Math.exp(-dt*1.9);this.x+=Math.cos(this.th)*this.v*dt*.5;this.y+=Math.sin(this.th)*this.v*dt*.5;this.bv-=420*dt;this.z+=this.bv*dt;if(this.z<6){this.z=6;if(this.bv<-40){this.bv*=-.52;this.puffs(3)}else this.bv=0}this.balA+=this.v*dt*.06;const out=this.mt>2.2;this.ball+=((out?0:1)-this.ball)*Math.min(1,dt*13);if(out&&this.ball<.06){this.ball=0;this.v=90;this.sparks(5,34,['#fff','#cfe3ee']);this.set('follow')}
    }
    if(free){this.x+=Math.cos(this.th)*this.v*dt;this.y+=Math.sin(this.th)*this.v*dt;this.z+=(zT-this.z)*Math.min(1,dt*(this.mode==='land'?1.5:2.6));const vz=(this.z-oz)/dt;this.pitch+=((this.mode==='land'&&this.z<4?0:clamp(vz/Math.max(60,this.v),-.5,.5))-this.pitch)*Math.min(1,dt*8)}
    this.bank+=((free?clamp(w*.24,-.95,.95):0)-this.bank)*Math.min(1,dt*7);
    if(this.barrel){this.barrel+=dt/.55;if(this.barrel>=1)this.barrel=0}
    const L=this.trail[0],s=L?Math.hypot(this.sx-L.x,this.sy-L.y):9;if(s>1.6&&this.mode!=='dizzy')this.trail.unshift({x:this.sx,y:this.sy,t:0});for(const p of this.trail)p.t+=dt;while(this.trail.length&&this.trail[this.trail.length-1].t>.75)this.trail.pop();
    this.fx=stepFx(this.fx,dt);
  }
  puffs(n){for(let i=0;i<n;i++){const a=Math.random()*TAU;this.fx.push(fxAt('dust',this.x,this.y,1,.4,{vx:Math.cos(a)*20,vy:Math.sin(a)*20,vz:8,r:1.6}))}}
  draw(g){
    this.shadow(g,9,4.4);g.lineJoin=g.lineCap='round';
    // dashed flight line
    {let d=0;for(let i=1;i<this.trail.length;i++){const a=this.trail[i-1],b=this.trail[i];d+=Math.hypot(a.x-b.x,a.y-b.y);if(d%9<4.5||i<4)continue;g.globalAlpha=clamp(1-b.t/.75,0,1)*.75;g.strokeStyle='#6f8f9f';g.lineWidth=1.1;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()}g.globalAlpha=1}
    const u=this.ball;
    if(u<.97){
      const {H}=headAxes([this.x,this.y,this.z],this.th,this.pitch,this.bank+(this.barrel?smooth(this.barrel)*TAU:0)),q=1-u,P=(a,b,c)=>H(a*q,b*q,c*q),N=P(15,0,.5),T=P(-10,0,-5.5);
      const faces=[];for(const sg of[-1,1]){const c=P(-10,sg*1.3,1.4),w=P(-11.5,sg*11.5,3.2);faces.push({p:[N,c,w],c:'#ffffff',d:'#c9dbe4',sg},{p:[N,T,c],c:'#dfeaf0',d:'#a9c1ce',sg,keel:1})}
      for(const f of faces){const[a,b,c]=f.p,e1=sub(b,a),e2=sub(c,a),n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]],l=Math.hypot(...n)||1;f.k=depth(mix(mix(a,b,.5),c,.34))+(f.keel?-.8:0);
        // light from the upper left, whichever side is showing
        const s=depth(n)>0?1:-1;f.l=clamp(.62+.38*s*(n[2]*.8-n[0]*.45-n[1]*.1)/l,.25,1);f.path=poly(...f.p)}
      faces.sort((a,b)=>a.k-b.k);
      for(const[st,lw]of[['rgba(255,252,244,.85)',4],[LINE,2]]){g.strokeStyle=st;g.lineWidth=lw;for(const f of faces)g.stroke(f.path)}
      const tone=l=>{const a=[168,193,207],b=[255,255,255];return`rgb(${a.map((v,i)=>Math.round(lerp(v,b[i],l))).join()})`};
      for(const f of faces){g.fillStyle=tone(f.l);g.fill(f.path);g.strokeStyle='#5a6f7a';g.lineWidth=.55;g.stroke(f.path);
        if(!f.keel){ // red stripe near the wing tip, like an airmail edge
          const[a,b,c]=f.p,s1=mix(a,c,.62),s2=mix(b,c,.62),s3=mix(b,c,.8),s4=mix(a,c,.8);g.save();g.clip(f.path);g.fillStyle='#d8402f';g.fill(poly(mix(a,c,.7),mix(b,c,.66),mix(b,c,.8),mix(a,c,.84)));g.fillStyle='#2f7fc1';g.fill(poly(mix(a,c,.52),mix(b,c,.44),mix(b,c,.56),mix(a,c,.64)));g.restore()}}
    }
    if(u>.03){const r=7.4*u,p=new Path2D(),pt=[];for(let i=0;i<9;i++){const a=i/9*TAU+this.balA,k=r*(1+.16*Math.sin(i*5.3)+.1*Math.cos(i*2.1));pt.push([this.sx+Math.cos(a)*k,this.sy+Math.sin(a)*k])}pt.forEach((v,i)=>p[i?'lineTo':'moveTo'](...v));p.closePath();
      g.strokeStyle='rgba(255,252,244,.85)';g.lineWidth=4;g.stroke(p);g.strokeStyle=LINE;g.lineWidth=2;g.stroke(p);cel(g,p,'#fdfeff','#b9ced9',-1,-1.6);g.strokeStyle='#7f98a5';g.lineWidth=.6;g.beginPath();for(const[i,j]of[[0,3],[3,6],[6,1],[1,5],[7,4]]){g.moveTo(...pt[i]);g.lineTo(lerp(pt[i][0],pt[j][0],.62),lerp(pt[i][1],pt[j][1],.62))}g.stroke()}
    drawFx(g,this.fx);
  }
}
PETS.plane={en:'Paper plane',th:'เครื่องบินกระดาษ',make:(x,y)=>new Plane(x,y),acts:[['swat','Barrel roll','ม้วนตัว'],['leap','Dart','พุ่ง'],['roll','Loop','ตีลังกา'],['dizzy','Crumple','ขยำ'],['sleep','Land','ลงจอด']]};
/* ---------- things: cars, trains, a flying saucer, and objects that should not move but do ----------
   Built from flat-sided blocks, rings and slabs in the same tilted view as the animals.
   K.move picks how one gets about: drive (cannot turn on the spot), hop, or float. */
const TONE=new Map,tone=(c,l)=>{const k=c+(l*24|0);let v=TONE.get(k);if(!v){const n=parseInt(c.slice(1),16);v='#'+[n>>16,n>>8&255,n&255].map(q=>Math.min(255,Math.round(q*l)).toString(16).padStart(2,'0')).join('');TONE.set(k,v)}return v};
const lit=n=>.74+.34*Math.max(0,n[2]*.85+n[1]*.28-n[0]*.32);
const poly3=(g,l)=>{g.beginPath();l.forEach((p,i)=>g[i?'lineTo':'moveTo'](px(p),py(p)));g.closePath()};
const ring=(ax,u,r,f=0,s=0,n=20)=>Array.from({length:n},(_,i)=>ax.H(f+Math.cos(i/n*TAU)*r,s+Math.sin(i/n*TAU)*r,u));
const wheelRing=(ax,f,s,u,r,n=14)=>Array.from({length:n},(_,i)=>ax.H(f+Math.cos(i/n*TAU)*r,s,u+Math.sin(i/n*TAU)*r));
/* draw flat on a surface: q is the middle, a points right and b up */
const flat=(g,q,a,b,f)=>{g.save();g.transform(a[0],py(a),-b[0],-py(b),px(q),py(q));f();g.restore()};
const peepers=(g,c,q,a,b,{gap=2.6,k=.7,iris=['#2c1710','#6a3d22'],lid='#3a2a22'}={})=>{let open=c.mode==='sleep'?0:1;if(c.blinkT>0&&open)open=Math.abs(c.blinkT-.08)/.08;for(const sg of[-1,1])flat(g,add(q,a,sg*gap),a,b,()=>eye(g,{sg,t:c.t,open,happy:c.joy>0?1:0,dizzy:c.mode==='dizzy',slit:false,k,iris,lid,pupil:c.mode==='hang'?1:.45,look:clamp(c.eyeX*sg*sg,-.7,.7)}))};
const grin=(g,q,a,b,w=2,c='#3a2015')=>flat(g,q,a,b,()=>{g.strokeStyle=c;g.lineWidth=.8;g.lineCap='round';g.beginPath();g.moveTo(-w,-.4);g.quadraticCurveTo(0,w*.8,w,-.4);g.stroke()});
/* a block with a level floor and roof; the roof may be shorter and narrower. Pictures go on its faces by u, v from 0 to 1. */
function block(ax,{x,w,z,t=x,c,on=[],l=1,top}){
  const [wb,wt]=Array.isArray(w)?w:[w,w],B=(i,s)=>ax.H(x[i],s*wb,z[0]),T=(i,s)=>ax.H(t[i],s*wt,z[1]),mid=ax.H((x[0]+x[1])/2,0,(z[0]+z[1])/2);
  const F={top:[T(0,-1),T(1,-1),T(1,1),T(0,1)],front:[B(1,-1),B(1,1),T(1,1),T(1,-1)],back:[B(0,-1),B(0,1),T(0,1),T(0,-1)],right:[B(0,1),B(1,1),T(1,1),T(0,1)],left:[B(0,-1),B(1,-1),T(1,-1),T(0,-1)]};
  return{p:hull([...F.front,...F.back]),l,k:depth(sub(mid,ax.o)),draw(g,me){for(const n in F){const q=F[n],m=mix(q[0],q[2],.5);let v=unit(cross(sub(q[1],q[0]),sub(q[3],q[0])));if(dot3(v,sub(m,mid))<0)v=v.map(e=>-e);if(depth(v)<=.01)continue;
    poly3(g,q);g.fillStyle=g.strokeStyle=tone(n==='top'&&top||c,lit(v));g.lineWidth=.3;g.fill();g.stroke();
    const P=(a,b)=>mix(mix(q[0],q[1],a),mix(q[3],q[2],a),b);
    for(const d of on){if(d[0]!==n&&!(d[0]==='side'&&(n==='left'||n==='right')))continue;if(typeof d[1]==='function'){d[1](g,P,unit(sub(q[1],q[0])),unit(sub(q[3],q[0])),me);continue}const[,a,b,e,f,col]=d;poly3(g,[P(a,b),P(e,b),P(e,f),P(a,f)]);g.fillStyle=col[0]==='#'&&col.length===7?tone(col,Math.min(1.04,lit(v)+.06)):col;g.fill()}}}};
}
const wheel=(ax,c,f,s,r,w=2.2,hub='#e8e4da')=>{const sg=Math.sign(s)||1,a=wheelRing(ax,f,s-sg*w/2,r,r),b=wheelRing(ax,f,s+sg*w/2,r,r),out=ax.R.map(v=>v*sg),near=depth(out)>0;
  return{p:hull([...a,...b]),l:near?1.5:.5,k:depth(sub(ax.H(f,s,r),ax.o)),draw(g){g.fillStyle='#2c2a30';g.fill(this.p);if(!near)return;const q=ax.H(f,s+sg*w/2,r);flat(g,q,ax.F,ax.U,()=>{g.fillStyle='#45424a';g.beginPath();g.arc(0,0,r*.94,0,TAU);g.fill();g.fillStyle=hub;g.beginPath();g.arc(0,0,r*.55,0,TAU);g.fill();g.strokeStyle='#8a8680';g.lineWidth=.7;g.rotate(c.whl/r);g.beginPath();for(let i=0;i<3;i++){const n=i*TAU/6;g.moveTo(-Math.cos(n)*r*.5,-Math.sin(n)*r*.5);g.lineTo(Math.cos(n)*r*.5,Math.sin(n)*r*.5)}g.stroke()})}}};
const lump=(p,c,k,l=1,after)=>({p,k,l,draw(g){cel(g,p,c[0],c[1],-.6,-1.2);if(after)inside(g,p,()=>after(g))}});
const spot=(P,u,v,r,c)=>g=>{const q=P(u,v);g.fillStyle=c;g.beginPath();g.arc(px(q),py(q),r,0,TAU);g.fill()};
const lamps=(c,v=.5,u=.16,r=1.5)=>(g,P,a,b)=>{for(const s of[u,1-u])flat(g,P(s,v),a,b,()=>{g.fillStyle=LINE;g.beginPath();g.arc(0,0,r+.45,0,TAU);g.fill();g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,TAU);g.fill()})};
const look=(v=.5,o)=>(g,P,a,b,me)=>peepers(g,me,P(.5,v),a,b,o);

class Thing extends Flyer{
  constructor(x,y,K){super(x,y,K.box||{w:170,h:170,up:105});this.K=K;this.v=0;this.z=K.move==='float'?K.alt:0;this.vz=0;this.th=.9;this.whl=0;this.pitch=this.bank=0;this.turnA=0;this.sq=this.sqv=0;this.lx=this.ly=this.lvx=this.lvy=0;this.hopT=0;this.joy=0;this.puffT=0;this.eyeX=0;this.vx=this.vy=0;
    this.cars=(K.cars||[]).map((_,i)=>[x-(i+1)*K.gap,y,0]);this.tape=[];if(K.init)K.init(this)}
  get sy(){return this.y*S-(this.z+this.K.tall*.45)*C}
  get headPos(){return[this.x,this.y,this.z+this.K.tall]}
  get calm(){return this.mode==='sleep'&&this.mt>2}
  get canGrab(){return!['dizzy','leap','fall'].includes(this.mode)}
  moved(dx,dy){for(const c of this.cars){c[0]+=dx;c[1]+=dy}this.tape=[]}
  reset(){this.v=60;this.bank=this.pitch=this.turnA=0;this.vz=0;this.z=this.K.move==='float'?this.K.alt:0;this.cars.forEach((c,i)=>{c[0]=this.x-Math.cos(this.th)*(i+1)*this.K.gap;c[1]=this.y;c[2]=0})}
  act(n,m){if(this.mode==='hang'||this.mode==='fall')return;this.idle=0;
    if(this.mode==='sleep'&&n!=='sleep')this.set('follow');
    if(n==='swat'){this.joy=.9;this.sqv-=3;const h=this.headPos;this.fx=this.fx.filter(e=>e.k!=='say');this.fx.push(fxAt('say',h[0],h[1],h[2]+6,1.1,{w:sayOf(this)}));if(this.K.hit)this.K.hit(this,m)}
    else if(n==='leap'){if(this.mode==='leap')return;const dx=m.x-this.x,dy=m.y-this.y,d=clamp(Math.hypot(dx,dy)-18,14,190),a=d>16?Math.atan2(dy,dx):this.th;this.lp={x:this.x,y:this.y,a,a0:this.th,d,T:.42+d*.0019,h:18+d*.12};this.dust(4);this.set('leap')}
    else if(n==='roll')this.spin(9);else if(n==='dizzy')this.set('dizzy');else if(n==='sleep'){this.set('sleep');this.at=[m.x,m.y]}}
  spin(k){if(['hang','leap','dizzy','fall'].includes(this.mode))return;if(this.mode!=='roll'){this.left=TAU;this.dir=k<0?-1:1;this.set('roll')}else if(this.left<2)this.left+=TAU;this.idle=0}
  drop(){if(this.mode!=='hang')return;if(this.K.move==='float'){this.set('follow');return}this.vz=0;this.set('fall')}
  dust(n){for(let i=0;i<n;i++){const a=Math.random()*TAU;this.fx.push(fxAt('dust',this.x,this.y,1,.5,{vx:Math.cos(a)*24,vy:Math.sin(a)*24,vz:9,r:1.8+Math.random()*1.4}))}}
  update(dt,m){
    this.begin(dt,m);const K=this.K,dx=m.x-this.x,dy=m.y-this.y,dist=Math.hypot(dx,dy)||1,aim=Math.atan2(dy,dx),ox=this.x,oy=this.y,oth=this.th;let bank=0,pitch=0;this.joy=Math.max(0,this.joy-dt);
    const far=dist>(K.stop||36)+22&&m.moved&&this.mt>.8;
    if(this.mode==='follow'){
      if(K.move==='drive'){
        const err=wrap(aim-this.th),stop=K.stop||36,R=K.radius||15;
        if(!K.cars&&dist<74&&dist>stop&&Math.abs(err)>1.9)this.back=true;if(Math.abs(err)<1||dist>100||dist<stop)this.back=false;
        let want=dist>stop?clamp((dist-stop)*3.2,26,K.fast||230)*lerp(1,.38,clamp(Math.abs(err)/1.6,0,1)):0;if(this.back)want=-62;
        this.v+=clamp(want-this.v,-620*dt,330*dt);if(!want&&Math.abs(this.v)<4)this.v=0;
        const w=clamp(err*5,-1,1)*Math.min(Math.abs(this.v)/R,4.6);this.th=wrap(this.th+w*dt);bank=clamp(-w*this.v*.0009,-.2,.2);pitch=clamp((want-this.v)*.0009,-.09,.12);
        this.x+=Math.cos(this.th)*this.v*dt;this.y+=Math.sin(this.th)*this.v*dt;this.whl+=this.v*dt;if(this.v>150&&want<90&&Math.random()<dt*30)this.dust(1);
      }else if(K.move==='hop'){
        const go=dist>(K.stop||30);
        if(this.hopT>0){if(go)this.turn(aim,6,dt);this.hopT+=dt/this.hopL;const u=Math.min(1,this.hopT);this.x+=Math.cos(this.th)*this.v*dt;this.y+=Math.sin(this.th)*this.v*dt;this.z=4*this.hopH*u*(1-u);if(u>=1){this.hopT=0;this.z=0;this.sqv=-6.5;this.rest=go&&dist>90?.02:.08}}
        else{this.rest=(this.rest||0)-dt;this.turn(go?aim:Math.PI/2+clamp(wrap(aim-Math.PI/2),-.9,.9),9,dt);if(go&&this.rest<0&&Math.abs(wrap(aim-this.th))<.7){this.hopL=.34;this.hopH=clamp(dist*.12,6,17);this.v=clamp((dist-(K.stop||30)+8)/.4,30,K.fast||240);this.hopT=.001;this.sqv=5}}
      }else{
        const side=K.over?0:this.x<m.x?-1:1;this.spring(m.x+side*(K.stop||30),m.y+(K.over?2:8),26,6,K.fast||260,dt);this.z+=(K.alt+Math.sin(this.t*1.7)*2.4-this.z)*Math.min(1,dt*3);
        const s=Math.hypot(this.vx,this.vy);this.turn(s>26?Math.atan2(this.vy,this.vx):Math.PI/2+clamp(-side*.5,-.6,.6),s>26?4:2.4,dt);pitch=-clamp(s*.0016,0,.34)*(K.lean||1);
      }
      if(this.idle>12)this.act('sleep',m);
    }else if(this.mode==='sleep'){this.v*=Math.exp(-dt*6);this.vx*=Math.exp(-dt*4);this.vy*=Math.exp(-dt*4);if(K.move==='float')this.z+=((K.low??4)-this.z)*Math.min(1,dt*1.6);else this.z*=Math.exp(-dt*12);this.hopT=0;if(this.mt>1.4)this.snooze(dt);if(far&&Math.hypot(m.x-this.at[0],m.y-this.at[1])>25)this.set('follow')}
    else if(this.mode==='leap'){const l=this.lp,u=Math.min(1,this.mt/l.T);this.x=l.x+Math.cos(l.a)*l.d*u;this.y=l.y+Math.sin(l.a)*l.d*u;this.th=wrap(l.a0+wrap(l.a-l.a0)*smooth(u*3));this.z=(K.move==='float'?K.alt:0)+4*l.h*u*(1-u);pitch=(1-2*u)*(K.move==='drive'?.5:.2);this.whl+=l.d/l.T*dt;if(u>=1){this.sqv=-8;this.hopT=0;this.v=40;this.dust(6);this.set('follow')}}
    else if(this.mode==='roll'){const q=Math.min(this.left,(K.move==='drive'?9.5:10.5)*dt);this.left-=q;if(K.move==='drive'){this.th=wrap(this.th+q*this.dir);this.v=70;this.x+=Math.cos(this.th)*70*dt;this.y+=Math.sin(this.th)*70*dt;this.whl+=130*dt;bank=.13*-this.dir;if(Math.random()<dt*26)this.dust(1)}else{this.turnA+=q*this.dir;const u=1-Math.min(1,this.left/TAU);if(K.move==='hop')this.z=Math.max(0,Math.sin(u*Math.PI)*16);this.x+=this.dir*42*dt}
      if(this.left<=0){this.turnA=0;this.sqv=-5;this.hopT=0;this.set('follow')}}
    else if(this.mode==='dizzy'){const f=Math.max(0,1-this.mt/1.7);this.v*=Math.exp(-dt*3);if(K.move==='drive')this.th=wrap(this.th+f*11*dt);bank=Math.sin(this.t*8)*.16;pitch=Math.cos(this.t*8)*.12;if(this.mt>2.1)this.set('follow')}
    else if(this.mode==='hang'){const k=Math.min(1,dt*22),h=K.held??12;this.x+=(m.x-this.x)*k;this.y+=(m.y+(h+K.tall*.9)*C/S-this.y)*k;this.z+=(h-this.z)*k;this.v=this.hopT=0;bank=clamp(this.hx*.0011,-.6,.6)+Math.sin(this.t*4)*.06;this.turn(1.1,3,dt);this.sq+=(.12-this.sq)*Math.min(1,dt*6)}
    else if(this.mode==='fall'){this.vz-=620*dt;this.z+=this.vz*dt;if(this.z<=0){this.z=0;if(this.vz<-150){this.vz*=-.3;this.sqv=-7;this.dust(5)}else{this.vz=0;this.sqv=-4;this.set('follow')}}}
    this.bank+=(bank-this.bank)*Math.min(1,dt*9);this.pitch+=(pitch-this.pitch)*Math.min(1,dt*9);
    // squash and wobble
    const k=K.jelly?150:260,d=K.jelly?5:13;this.sqv+=(-this.sq*k-this.sqv*d)*dt;this.sq=clamp(this.sq+this.sqv*dt,-.34,.3);
    if(K.jelly){const ax=(this.x-ox)/dt,ay=(this.y-oy)/dt;this.lvx+=(-this.lx*170-this.lvx*5-(ax-(this.oax||0))*2.2)*dt;this.lvy+=(-this.ly*170-this.lvy*5-(ay-(this.oay||0))*2.2)*dt;this.lvx=clamp(this.lvx,-90,90);this.lvy=clamp(this.lvy,-90,90);this.oax=ax;this.oay=ay;this.lx=clamp(this.lx+this.lvx*dt,-5,5);this.ly=clamp(this.ly+this.lvy*dt,-5,5)}
    this.eyeX+=(clamp(wrap(aim-this.th),-1,1)*.7-this.eyeX)*Math.min(1,dt*8);
    // carriages are towed: each one keeps its distance to the one in front, and falls when nothing holds it
    let q=[this.x-Math.cos(this.th)*K.gap*.5,this.y-Math.sin(this.th)*K.gap*.5,this.z];for(const c of this.cars){c[2]=Math.max(0,c[2]-170*dt);const e=sub(c,q),l=Math.hypot(...e)||1;for(let i=0;i<3;i++)c[i]=q[i]+e[i]/l*K.gap;c[2]=Math.max(0,c[2]);q=c}
    if(K.tick)K.tick(this,dt,m,wrap(this.th-oth));this.fx=stepFx(this.fx,dt);
  }
  axes(at=[this.x,this.y,this.z],th=this.th,pitch=this.pitch,bank=this.bank+this.turnA){
    const hc=this.K.tall*.5,s=1+this.sq,w=1-this.sq*.5,a=headAxes([0,0,0],th,pitch,bank),turned=Math.abs(this.turnA)>.01,o=turned?[at[0]-a.U[0]*hc,at[1]-a.U[1]*hc,at[2]+hc-a.U[2]*hc]:at,lx=this.lx,ly=this.ly,tall=this.K.tall;
    return{F:a.F,R:a.R,U:a.U,o,H:(f,r,u)=>{const p=add(add(add(o,a.F,f*w),a.R,r*w),a.U,u*s),k=(u/tall)**1.5||0;if(lx||ly){p[0]+=lx*k;p[1]+=ly*k}return p}}}
  draw(g){
    const K=this.K,ax=this.axes();g.lineJoin='round';g.lineCap='round';if(K.under)K.under(g,this,ax);
    const [a,b]=K.foot,foot=(x,y,z,th,a,b)=>{const u=clamp(1-z/110,.35,1),c=Math.cos(th),s=Math.sin(th);g.beginPath();for(let i=0;i<20;i++){const p=Math.cos(i/20*TAU)*a*u,q=Math.sin(i/20*TAU)*b*u;g.lineTo(x+1.5+c*p-s*q,(y+s*p+c*q)*S+1)}g.fillStyle=`rgba(20,25,25,${.17*u})`;g.fill()};
    foot(this.x,this.y,this.z,this.th,a,b);
    let items=K.parts(this,ax);
    // towed carriages: whole ones are sorted by how near they are
    if(this.cars.length){let q=[this.x-Math.cos(this.th)*K.gap*.5,this.y-Math.sin(this.th)*K.gap*.5,this.z];const all=[{k:depth([0,this.y,this.z]),items}];this.cars.forEach((c,i)=>{const e=sub(q,c),th=Math.atan2(e[1],e[0]),mid=mix(q,c,.5);foot(mid[0],mid[1],mid[2],th,K.gap*.52,6);all.push({k:depth([0,mid[1],mid[2]]),items:K.cars[i](this,this.axes(mid,Math.hypot(e[0],e[1])<2?this.th:th,Math.atan2(e[2],Math.hypot(e[0],e[1])),0))});q=c});all.sort((a,b)=>a.k-b.k);for(const o of all)this.solid(g,o.items)}
    else this.solid(g,items);
    if(K.over_)K.over_(g,this,ax);
    drawFx(g,this.fx);if(this.mode==='dizzy'){const h=this.headPos;stars(g,px(h),py(h)-3,this.t)}
  }
  solid(g,items){items.sort((a,b)=>a.l-b.l||a.k-b.k);for(const[s,w]of[['rgba(255,252,244,.8)',4.1],[LINE,2.1]]){g.strokeStyle=s;g.lineWidth=w;for(const i of items)if(!i.soft)g.stroke(i.p)}
    for(const i of items){if(!i.soft){g.strokeStyle=LINE;g.lineWidth=1;g.stroke(i.p)}i.draw(g,this)}}
}
const GLASS='#bfe6f2',DARK='#2c2a30';
const puffAt=(c,ax,f,u,dt,every,col='dust')=>{c.puffT-=dt;if(c.puffT<0&&c.mode!=='sleep'){c.puffT=every;const p=ax.H(f,0,u);c.fx.push(fxAt(col,p[0],p[1],p[2],.95,{vz:17,vx:-Math.cos(c.th)*8,vy:-Math.sin(c.th)*8,r:2.1}))}};

const THINGS={
  /* ---- on wheels ---- */
  car:{en:'Little red car',th:'รถแดงคันจิ๋ว',size:1.05,move:'drive',tall:15,foot:[14,8.4],fast:270,tick(c,dt){if(c.v>20)puffAt(c,c.axes(),-13,3,dt,.26)},
    parts:(c,ax)=>[...[-7.2,7.2].flatMap(f=>[-6.4,6.4].map(s=>wheel(ax,c,f,s,3.5))),
      block(ax,{x:[-12.5,12.5],w:[7,6.6],z:[2.6,8.6],t:[-11.6,11.4],c:'#e0412f',on:[['side',.02,.12,.98,.3,'#f6efe2'],['side',.5,.32,.515,.95,'#8f2016'],['front',.3,.16,.7,.42,'#5a1a14'],['front',lamps('#fff3b8',.62)],['back',lamps('#ffb0a0',.62)],['back',.36,.2,.64,.44,'#fdfaf0']]}),
      block(ax,{x:[-8.6,6.4],w:[6.4,5.2],z:[8.6,14.8],t:[-6.4,2.8],c:'#e0412f',top:'#fbf6ea',l:2,on:[['front',.07,.08,.93,.92,GLASS],['front',look(.5,{gap:2.5,k:.74})],['back',.1,.15,.9,.85,GLASS],['side',.08,.14,.47,.86,GLASS],['side',.54,.14,.93,.86,GLASS]]})]},
  tuktuk:{en:'Tuk-tuk',th:'ตุ๊กตุ๊ก',size:1.08,move:'drive',tall:20,foot:[14,8.4],fast:240,radius:11,tick(c,dt){if(c.v>12)puffAt(c,c.axes(),-13,3,dt,.2)},
    parts:(c,ax)=>[wheel(ax,c,9.8,.01,3.3,2.6),...[-6.8,6.8].map(s=>wheel(ax,c,-7.6,s,3.3)),
      block(ax,{x:[-12.6,6],w:7,z:[2.6,7.6],c:'#2468c8',on:[['side',.03,.62,.97,.8,'#ffd23c'],['side',.1,.18,.5,.5,'#e0412f'],['back',.1,.2,.9,.55,'#ffd23c'],['back',lamps('#ffb0a0',.75,.1,1.1)]]}),
      block(ax,{x:[6,13],w:[4.6,3.4],z:[3,9.4],t:[6,10],c:'#2468c8',l:1.2,on:[['front',.2,.12,.8,.34,'#ffd23c'],['front',lamps('#fff3b8',.66,.5,1.5)]]}),
      block(ax,{x:[-11.8,-7.6],w:6.2,z:[7.6,13],c:'#e0412f',l:2}),
      ...[[-11.6,-6.4],[-11.6,6.4]].map(([f,s])=>{const p=hull([ax.H(f-.5,s,7.6),ax.H(f+.5,s,7.6),ax.H(f-.5,s,17),ax.H(f+.5,s,17)]);return{p,l:2.2,k:depth(sub(ax.H(f,s,10),ax.o)),draw(g){g.fillStyle='#e9e4d8';g.fill(p)}}}),
      block(ax,{x:[5.6,6.8],w:[5.4,5.8],z:[8.4,17],c:'#e9e4d8',l:2.3,on:[['front',.06,.06,.94,.94,GLASS],['back',.06,.06,.94,.94,GLASS],['front',look(.52,{gap:2.5,k:.8})]]}),
      block(ax,{x:[-13.4,9],w:[7.8,6.6],z:[17,20],t:[-12.4,7.6],c:'#ffd23c',top:'#2468c8',l:3,on:[['front',(g,P,a,b)=>flat(g,P(.5,.5),a,b,()=>{g.fillStyle='#e0412f';g.font='700 3px system-ui,sans-serif';g.textAlign='center';g.fillText('TUK TUK',0,1)})]]})]},
  bus:{en:'Bangkok bus',th:'รถเมล์แดง',size:1.2,move:'drive',tall:18,foot:[19,8.6],fast:200,radius:20,stop:40,tick(c,dt){if(c.v>12)puffAt(c,c.axes(),-18,3,dt,.22)},
    parts:(c,ax)=>[...[-10.6,10.6].flatMap(f=>[-6.8,6.8].map(s=>wheel(ax,c,f,s,3.4))),
      block(ax,{x:[-18,18],w:[7.4,7],z:[2.6,17.6],t:[-17.4,17],c:'#d9382c',top:'#f6efe2',on:[['side',0,.46,1,.56,'#f6efe2'],...[.05,.2,.35,.5,.65,.8].map(u=>['side',u,.6,u+.12,.9,GLASS]),['side',.83,.08,.93,.88,'#8fc2d2'],['front',.06,.44,.94,.8,GLASS],['front',.3,.84,.7,.97,'#24211f'],['front',(g,P,a,b)=>flat(g,P(.5,.905),a,b,()=>{g.fillStyle='#ffd23c';g.font='700 2.2px system-ui,sans-serif';g.textAlign='center';g.fillText('8',0,.8)})],['front',look(.62,{gap:2.9,k:.86})],['front',.28,.14,.72,.26,'#7d1a13'],['front',lamps('#fff3b8',.27,.13,1.3)],['back',.12,.5,.88,.82,GLASS],['back',lamps('#ffb0a0',.24,.12,1.2)]]})]},
  racer:{en:'Racing car',th:'รถแข่งสูตรหนึ่ง',size:1.1,move:'drive',tall:12,foot:[17,9.6],fast:380,radius:19,stop:38,tick(c,dt){if(c.v>250&&Math.random()<dt*20)c.sparks(1,30,['#ffd84a','#f59a35'])},
    parts:(c,ax)=>{const h=ax.H(-2.6,0,8.4),p=new Path2D();ball(p,h,3.6);const face=depth(ax.F);return[...[[-9.6,7.6,4.2,3.4],[10,7,3.7,2.8]].flatMap(([f,s,r,w])=>[-s,s].map(v=>wheel(ax,c,f,v,r,w,'#ffd23c'))),
      block(ax,{x:[14,17.6],w:7.2,z:[1.2,2.4],c:'#f6efe2',l:1,on:[]}),
      block(ax,{x:[6,17],w:[2.8,2],z:[1.8,5.6],t:[6,13],c:'#1f9e8a',l:1.1,on:[['top',.2,.35,.95,.65,'#ffffff']]}),
      block(ax,{x:[-13,6.4],w:[4.6,3.2],z:[1.8,7],t:[-12,4.4],c:'#1f9e8a',l:1.2,on:[['side',.2,.2,.62,.8,'#ffffff'],['side',(g,P,a,b)=>flat(g,P(.41,.48),a,b,()=>{g.fillStyle='#1c2a2a';g.font='700 4px system-ui,sans-serif';g.textAlign='center';g.fillText('9',0,1.4)})]]}),
      {p,l:2,k:0,draw(g,me){cel(g,p,'#ffd23c','#d79c1c',-.6,-1.2);inside(g,p,()=>{if(face>-.35){const q=add(h,ax.F,3.1);flat(g,q,ax.R,ax.U,()=>{g.fillStyle='#1c2a2a';g.beginPath();g.roundRect(-3.1,-1.7,6.2,3,1.2);g.fill()});peepers(g,me,add(h,ax.F,3.3),ax.R,ax.U,{gap:1.35,k:.42})}})}},
      ...[-5,5].map(s=>block(ax,{x:[-15.4,-13.8],w:.5,z:[4,9.6],c:'#1c2a2a',l:1.3})).slice(0,1),
      block(ax,{x:[-17,-13],w:7,z:[9.4,10.8],c:'#f6efe2',l:3,on:[['back',.1,.2,.9,.8,'#e0412f']]})]}},
  train:{en:'Steam train',th:'รถไฟจักรไอน้ำ',size:1.1,move:'drive',tall:18,foot:[14,6.6],gap:22,fast:210,radius:24,stop:42,box:{w:270,h:250,up:125},rail:true,tick(c,dt){if(Math.abs(c.v)>8||c.joy)puffAt(c,c.axes(),8,21,dt,c.joy?.06:.17,'mist')},
    parts:(c,ax)=>{const disc=(f,r)=>Array.from({length:18},(_,i)=>ax.H(f,Math.cos(i/18*TAU)*r,10+Math.sin(i/18*TAU)*r)),p=hull([...disc(-4,5.2),...disc(12,5.2)]),st=hull([...ring(ax,14,1.7,8),...ring(ax,20,2.9,8)]),dome=new Path2D();ball(dome,ax.H(1.6,0,15),2.4);const face=depth(ax.F)>0;return[...[-8,0,7.6].flatMap(f=>[-5.6,5.6].map(s=>wheel(ax,c,f,s,3.1,1.6,'#e0412f'))),
      block(ax,{x:[-12.4,13],w:5.2,z:[2.8,5.4],c:'#c8362a'}),block(ax,{x:[13,15.6],w:[5,3],z:[1,4.6],t:[13,13.4],c:'#e9b13c',l:1.1}),
      {p,l:2,k:depth(ax.F)*4,draw(g,me){cel(g,p,'#3b7a57','#26543b',-.5,-1.8);inside(g,p,()=>{g.strokeStyle='#e9b13c';g.lineWidth=1.1;for(const f of[1,6.4]){const l=disc(f,5.2);g.beginPath();let on=0;l.concat([l[0]]).forEach((q,i)=>{const a=i/18*TAU,n=depth(add([0,0,0].map((_,j)=>ax.R[j]*Math.cos(a)),ax.U,Math.sin(a)))>0;if(n){g[on?'lineTo':'moveTo'](px(q),py(q));on=1}else on=0});g.stroke()}});
        if(face){poly3(g,disc(12,5.2));g.fillStyle='#2b2f33';g.fill();g.strokeStyle=LINE;g.lineWidth=.8;g.stroke();poly3(g,disc(12.1,4.3));g.fillStyle='#d8dde0';g.fill();peepers(g,me,ax.H(12.2,0,11),ax.R,ax.U,{gap:1.9,k:.66});grin(g,ax.H(12.2,0,7.9),ax.R,ax.U,1.5)}}},
      block(ax,{x:[-12.4,-4],w:6,z:[5.4,16],c:'#3b7a57',l:2,on:[['side',.2,.48,.8,.88,'#ffe9a8'],['front',.08,.6,.34,.9,'#ffe9a8'],['front',.66,.6,.92,.9,'#ffe9a8'],['back',.2,.45,.8,.88,'#2b2f33']]}),
      block(ax,{x:[-13.4,-3],w:[7,5.4],z:[16,18],t:[-12.8,-3.6],c:'#c8362a',l:3}),lump(dome,['#f3c95b','#bf8a26'],1,2.5),lump(st,['#2b2f33','#17191c'],depth(ax.F)>0?2:0,2.6)]},
    cars:[(c,ax)=>wagon(c,ax,'#3b7a57',{load:'coal'}),(c,ax)=>wagon(c,ax,'#d98a2c',{win:true}),(c,ax)=>wagon(c,ax,'#c8362a',{win:true,top:true})]},
  skytrain:{en:'Skytrain',th:'รถไฟฟ้า',size:1.12,move:'drive',tall:16,foot:[13,6.4],gap:25,fast:300,radius:25,stop:42,box:{w:270,h:250,up:125},rail:true,
    parts:(c,ax)=>[block(ax,{x:[-11.6,12.4],w:6,z:[2.2,15.4],t:[-11.6,9],c:'#f4f6f8',on:[...metro,['front',.08,.4,.92,.9,'#27303c'],['front',look(.64,{gap:2.3,k:.74,iris:['#1f6fb0','#8fd6ff']})],['front',lamps('#fff3b8',.2,.16,1)]]})],
    cars:[(c,ax)=>[block(ax,{x:[-11.6,11.6],w:6,z:[2.2,15.4],c:'#f4f6f8',on:metro})],(c,ax)=>[block(ax,{x:[-12.4,11.6],w:6,z:[2.2,15.4],t:[-9,11.6],c:'#f4f6f8',on:[...metro,['back',.08,.4,.92,.9,'#27303c'],['back',lamps('#ff8a7a',.2,.16,1)]]})]]},
  /* ---- in the air ---- */
  ufo:{en:'Flying saucer',th:'จานบิน',size:1.06,move:'float',alt:30,low:2,tall:16,foot:[13,13],fast:330,stop:26,lean:1.3,init(c){c.beam=0},hit(c){c.beam=1.3},tick(c,dt){c.beam=Math.max(0,c.beam-dt)},
    under(g,c){if(!(c.beam>0))return;const k=Math.min(1,c.beam*3,(1.3-c.beam)*6),x=c.x,y=c.y*S,t=y-c.z*C;const q=g.createLinearGradient(0,t,0,y);q.addColorStop(0,'rgba(190,255,150,.85)');q.addColorStop(1,'rgba(190,255,150,.15)');g.globalAlpha=k;g.fillStyle=q;g.beginPath();g.moveTo(x-5,t);g.lineTo(x+5,t);g.lineTo(x+17,y);g.ellipse(x,y,17,17*S,0,0,Math.PI);g.closePath();g.fill();g.globalAlpha=1},
    parts:(c,ax)=>{const hullP=hull([...ring(ax,0,6),...ring(ax,3.4,14),...ring(ax,5,14),...ring(ax,8,7)]),dome=hull([...ring(ax,7.6,6.8),...ring(ax,11,6.2),...ring(ax,14,4),...ring(ax,15.6,1)]),h=ax.H(0,0,10),al=new Path2D();ball(al,h,3.9);
      return[{p:hullP,l:1,k:0,draw(g){cel(g,hullP,'#c3ccd8','#8a94a6',-.4,-1.4);inside(g,hullP,()=>{poly3(g,ring(ax,7,9.6));g.fillStyle='#dfe5ee';g.fill()});for(let i=0;i<10;i++){const a=i/10*TAU+c.t*.9,q=ax.H(Math.cos(a)*13.4,Math.sin(a)*13.4,4.2);if((q[1]-ax.o[1])<-2)continue;g.fillStyle=(i+(c.t*3|0))%2?'#ff6f8a':'#ffe27a';g.strokeStyle=LINE;g.lineWidth=.5;g.beginPath();g.arc(px(q),py(q),1.25,0,TAU);g.fill();g.stroke()}}},
        {p:dome,l:2,k:0,draw(g,me){g.fillStyle='#cdf3f4';g.fill(dome);cel(g,al,'#8fd65a','#5fa632',-.5,-1);const v=[Math.sin(clamp(me.eyeX,-.6,.6)),1,0],f=unit([v[0]*.5,.9,.35]),q=add(h,f,3.3);flat(g,q,[1,0,0],[0,-.5,.85],()=>{for(const s of[-1,1]){g.fillStyle='#17201a';g.beginPath();g.ellipse(s*1.7,0,1.15,me.mode==='sleep'||me.blinkT>0?.25:1.7,s*.35,0,TAU);g.fill();if(me.mode!=='sleep'){g.fillStyle='#fff';g.beginPath();g.arc(s*1.7-.35,-.7,.4,0,TAU);g.fill()}}});g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=1.1;const a=ax.H(0,0,12);g.beginPath();g.arc(px(a)-.5,py(a),4.6,Math.PI*1.05,Math.PI*1.4);g.stroke()}}]}},
  balloon:{en:'Hot-air balloon',th:'บอลลูน',size:1.16,move:'float',alt:14,low:0,tall:44,foot:[7,7],fast:150,stop:24,lean:.6,held:4,init(c){c.burn=0},hit(c){c.burn=1;c.vz=0},tick(c,dt){c.burn=Math.max(0,c.burn-dt);if(c.mode==='follow'&&c.burn>0)c.z+=dt*26},
    parts:(c,ax)=>{const pr=[[15,3],[19,7.6],[24,11.6],[30,13.6],[36,12.6],[41,8.6],[44,2.6]],p=hull(pr.flatMap(([u,r])=>ring(ax,u,r,0,0,16))),top=block(ax,{x:[-3.4,3.4],w:3.4,z:[0,6],c:'#b9793e',l:1,on:[['side',0,.7,1,.86,'#8d5526'],['front',0,.7,1,.86,'#8d5526'],['back',0,.7,1,.86,'#8d5526']]});
      return[top,{p:hull([ax.H(-3,-3,6),ax.H(3,3,6),ax.H(-3,3,6),ax.H(3,-3,6),ax.H(-2,0,16),ax.H(2,0,16)]),soft:true,l:1.5,k:0,draw(g){g.strokeStyle=LINE;g.lineWidth=.7;for(const[a,b]of[[-3,-3],[3,3],[-3,3],[3,-3]])seg(g,ax.H(a,b,6),ax.H(a,b,16.5));if(c.burn>0||Math.sin(c.t*2.2)>.8){const q=ax.H(0,0,9),n=3+Math.random()*1.4+(c.burn>0?3:0);g.fillStyle='#f59a35';g.beginPath();g.ellipse(px(q),py(q)-n*.6,1.8,n,0,0,TAU);g.fill();g.fillStyle='#ffe28a';g.beginPath();g.ellipse(px(q),py(q)-n*.3,.9,n*.55,0,0,TAU);g.fill()}}},
        {p,l:2,k:0,draw(g,me){cel(g,p,'#ef5b45','#b83a2a',-1,-1.6);inside(g,p,()=>{const N=12;for(let i=0;i<N;i++){const a=i/N*TAU,b=(i+1)/N*TAU,n=[Math.cos((a+b)/2+me.th),Math.sin((a+b)/2+me.th),.15];if(depth(n)<-.12||!(i%2))continue;const l=pr.map(([u,r])=>ax.H(Math.cos(a)*r,Math.sin(a)*r,u)).concat([...pr].reverse().map(([u,r])=>ax.H(Math.cos(b)*r,Math.sin(b)*r,u)));poly3(g,l);g.fillStyle='#ffe3a1';g.fill()}
          g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=1.8;const q=ax.H(0,0,33);g.beginPath();g.arc(px(q)-1,py(q),10,Math.PI*1.05,Math.PI*1.35);g.stroke()})
          const v=unit([Math.cos(me.th)*.6,1,0]),q=add(ax.H(0,0,30),v,13);peepers(g,me,q,unit([v[1],-v[0],0]).map(e=>e),[0,0,1],{gap:3.6,k:1.05});grin(g,add(q,[0,0,1],-5),[v[1],-v[0],0],[0,0,1],2)}}]}},

  /* ---- objects that should stay on the shelf ---- */
  paper:{en:'Runaway toilet roll',th:'ทิชชู่หนีออกจากบ้าน',size:1,move:'drive',tall:15,foot:[8,8.4],radius:9,stop:30,fast:260,box:{w:230,h:210,up:110},
    tick(c){const l=c.tape[0],p=[c.x-Math.cos(c.th)*1,c.y-Math.sin(c.th)*1,c.z];if(!l||Math.hypot(p[0]-l[0],p[1]-l[1],p[2]-l[2])>4){c.tape.unshift(p);if(c.tape.length>18)c.tape.pop()}},
    under(g,c){const T=[[c.x,c.y,c.z],...c.tape];if(T.length<3)return;const L=[],R=[];T.forEach((p,i)=>{const a=T[Math.max(0,i-1)],b=T[Math.min(T.length-1,i+1)],dx=a[0]-b[0],dy=a[1]-b[1],l=Math.hypot(dx,dy)||1,w=5.6;L.push([p[0]-dy/l*w,p[1]+dx/l*w,p[2]+Math.sin(i*1.1+c.t)*.3]);R.unshift([p[0]+dy/l*w,p[1]-dx/l*w,p[2]])});poly3(g,[...L,...R]);g.strokeStyle='rgba(255,252,244,.8)';g.lineWidth=3.4;g.stroke();g.strokeStyle=LINE;g.lineWidth=1.8;g.stroke();g.fillStyle='#f3f1ea';g.fill();g.strokeStyle='#c9c5b8';g.lineWidth=.6;g.setLineDash([1.4,1.4]);for(let i=3;i<T.length-1;i+=4)seg(g,L[i],R[R.length-1-i]);g.setLineDash([])},
    parts:(c,ax)=>{const r=7.6,a=wheelRing(ax,0,-6.4,r,r,24),b=wheelRing(ax,0,6.4,r,r,24),p=hull([...a,...b]),sg=depth(ax.R)>0?1:-1,near=ax.R.map(v=>v*sg);return[{p,l:1,k:0,draw(g,me){cel(g,p,'#ffffff','#cfd0d6',-.8,-2);
      if(depth(near)>.03)flat(g,ax.H(0,sg*6.4,r),ax.F,ax.U,()=>{g.fillStyle='#f1efe8';g.beginPath();g.arc(0,0,r,0,TAU);g.fill();g.strokeStyle='#c9c5b8';g.lineWidth=.6;g.beginPath();for(let i=0;i<60;i++){const n=i*.42+me.whl/r,q=2.8+i*.075;g.lineTo(Math.cos(n)*q,Math.sin(n)*q)}g.stroke();g.fillStyle='#a87c50';g.beginPath();g.arc(0,0,3,0,TAU);g.fill();g.fillStyle='#4a3420';g.beginPath();g.arc(0,0,2.1,0,TAU);g.fill()});
      const n=unit(add(ax.F,[0,0,1],.55));if(depth(n)>.3){const q=add(ax.H(0,0,r),n,r),u=unit(sub([0,0,1],n.map(e=>e*n[2])));peepers(g,me,q,ax.R,u,{gap:2.5,k:.8});grin(g,add(q,u,-3.4),ax.R,u,1.6)}}}]}},
  vacuum:{en:'Robot vacuum with a kitten',th:'หุ่นดูดฝุ่นกับลูกแมว',size:1.06,move:'drive',tall:24,foot:[12.4,12.4],radius:4,stop:34,fast:190,held:6,init(c){c.rider=PETS.kitten.make(0,0);c.rider.mode='sit';c.rider.hold=true},
    tick(c,dt,m,w){const q=c.rider;q.hold=true;q.x=c.x;q.y=c.y;q.alt=0;q.v=0;q.th=wrap(c.th);q.plant();q.idle=0;q.mode=c.mode==='sleep'?'sleep':c.mode==='hang'?'sit':'sit';q.mt=1;q.update(dt,{x:c.x+Math.cos(c.th)*32,y:c.y+Math.sin(c.th)*32,vx:0,speed:0,moved:false});q.fx=[];q.x=c.x;q.y=c.y;if(c.v>60&&Math.random()<dt*7)c.fx.push(fxAt('spark',c.x+Math.cos(c.th)*14,c.y+Math.sin(c.th)*14,1,.4,{c:'#ffe27a',vz:12,r:1.2}))},
    parts:(c,ax)=>{const p=hull([...ring(ax,1,11.6),...ring(ax,5.6,12),...ring(ax,6.8,11)]);return[{p,l:1,k:0,draw(g,me){cel(g,p,'#4a505c','#2b2f38',-.4,-1.8);inside(g,p,()=>{poly3(g,ring(ax,6.8,10.2));g.fillStyle='#e8ebef';g.fill();g.strokeStyle='#a9b0bb';g.lineWidth=.7;g.stroke()});const q=ax.H(9,0,6.9);g.fillStyle=me.mode==='sleep'?'#d8402f':'#4fd68a';g.beginPath();g.ellipse(px(q),py(q),1.1,.8,0,0,TAU);g.fill()}}]},
    over_(g,c,ax){const p=ax.H(-1,0,6.6);g.save();g.translate(px(p),py(p));g.scale(.68,.68);g.translate(-c.rider.x,-c.rider.y*S);c.rider.draw(g);g.restore()}},
  raincloud:{en:'Grumpy rain cloud',th:'เมฆฝนขี้โมโห',size:1.06,move:'float',alt:40,low:14,over:true,tall:16,foot:[14,8],fast:300,lean:.2,init(c){c.rain=[];c.bolt=0},
    hit(c,m){c.bolt=.42;c.zig=Array.from({length:6},(_,i)=>[(Math.random()-.5)*(i&&i<5?9:0),i/5]);c.to=[m.x,m.y]},
    tick(c,dt){c.bolt=Math.max(0,c.bolt-dt);if(c.mode!=='sleep'&&Math.random()<dt*(c.mode==='roll'?90:24))c.rain.push([c.x+(Math.random()-.5)*22,c.y+(Math.random()-.5)*7,c.z,0]);for(const r of c.rain){r[3]+=360*dt;r[2]-=r[3]*dt;if(r[2]<=0&&Math.random()<.35)c.fx.push(fxAt('ripple',r[0],r[1],0,.35,{r:4}))}c.rain=c.rain.filter(r=>r[2]>0)},
    under(g,c){g.strokeStyle='#4f9bd0';g.lineWidth=1.1;g.beginPath();for(const r of c.rain){const y=r[1]*S-r[2]*C;g.moveTo(r[0],y);g.lineTo(r[0],y+3.4)}g.stroke();if(c.bolt>0&&c.zig){const a=[c.x,c.y*S-c.z*C],b=[c.to[0],c.to[1]*S];for(const[s,w]of[[LINE,3.6],['#ffe27a',2.1]]){g.strokeStyle=s;g.lineWidth=w;g.beginPath();c.zig.forEach(([o,u],i)=>g[i?'lineTo':'moveTo'](lerp(a[0],b[0],u)+o,lerp(a[1],b[1],u)));g.stroke()}}},
    parts:(c,ax)=>{const p=new Path2D(),w=Math.sin(c.t*2)*.5;for(const[f,u,r]of[[0,8,8.6],[-9,5,6.2],[9.4,5.200,6.4],[-4.600,11,6],[5,11.600,5.4],[-4,3.600,5.4],[4.600,3.600,5.6],[13.6,3.4,4],[-13.4,3.2,3.8]])ball(p,[ax.o[0]+f*(1-c.sq*.5),ax.o[1],ax.o[2]+u*(1+c.sq)+(r<6?w:0)],r);const cols=c.bolt>0?['#8b93ad','#5e6684']:c.mode==='sleep'?['#eef1f6','#c3cad8']:['#9aa4bd','#6d7793'];return[{p,l:1,k:0,draw(g,me){g.fillStyle=cols[1];g.fill(p);g.save();g.clip(p);g.translate(-1,-3);g.fillStyle=cols[0];g.fill(p);g.restore();const q=[ax.o[0]+me.eyeX*3,ax.o[1]+8,ax.o[2]+10.6];peepers(g,me,q,[1,0,0],[0,0,1],{gap:3.6,k:.95});if(me.mode!=='sleep')flat(g,q,[1,0,0],[0,0,1],()=>{g.strokeStyle=LINE;g.lineWidth=1.2;g.beginPath();g.moveTo(-6.4,-5);g.lineTo(-1.800,-3);g.moveTo(6.4,-5);g.lineTo(1.8,-3);g.moveTo(-1.6,5.2);g.quadraticCurveTo(0,3.600,1.600,5.2);g.stroke()})}}]}},
  pudding:{en:'Caramel pudding',th:'พุดดิ้งดึ๋งดั๋ง',size:1,move:'hop',tall:15,foot:[10,10],jelly:true,
    parts:(c,ax)=>{const body=hull([...ring(ax,0,10),...ring(ax,5,9),...ring(ax,12.6,7)]),top=hull([...ring(ax,10.8,7.6),...ring(ax,13.4,6.4)]),ch=new Path2D();ball(ch,ax.H(0,0,16),2.7);const a=ax.H(0,0,18.4),b=ax.H(-1.6,1.4,22.4);return[
      {p:body,l:1,k:0,draw(g,me){cel(g,body,'#ffd971','#dba63a',-.8,-1.8);inside(g,body,()=>{g.fillStyle='#8a4517';for(const[n,l]of[[.4,4.4],[1.5,2.6],[2.6,5],[3.8,3],[5.1,4]]){const v=[Math.cos(n),Math.sin(n),0];if(depth(add([0,0,0].map((_,j)=>ax.F[j]*v[0]),ax.R,v[1]))<0)continue;const q=ax.H(v[0]*7.600,v[1]*7.600,11.5),r=ax.H(v[0]*8.4,v[1]*8.4,11.500-l),d=new Path2D();cone(d,q,1.700,r,1.4);g.fill(d)}});if(depth(ax.F)>0){const q=ax.H(9,0,5.800);peepers(g,me,q,ax.R,ax.U,{gap:3,k:.84});grin(g,ax.H(9.400,0,2.6),ax.R,ax.U,1.700)}}},
      lump(top,['#a5571f','#74380f'],0,2,g=>{g.strokeStyle='rgba(255,230,190,.7)';g.lineWidth=1;const q=ax.H(0,0,13.4);g.beginPath();g.ellipse(px(q),py(q),4.600,2.7,0,Math.PI*1.05,Math.PI*1.5);g.stroke()}),
      lump(ch,['#e2333f','#a81a2a'],0,3),{p:hull([a,b]),soft:true,l:4,k:0,draw(g){g.strokeStyle=LINE;g.lineWidth=1.8;seg(g,a,b);g.strokeStyle='#5f9a3a';g.lineWidth=.9;seg(g,a,b)}}]}},
  toast:{en:'Buttered toast',th:'ขนมปังปิ้งเนยเยิ้ม',size:.98,move:'hop',tall:19,foot:[5,9],
    parts:(c,ax)=>slab(c,ax,[[-7.4,0],[7.4,0],[8,1],[8,10],[9.6,12.4],[9,16],[6,18.4],[0,19],[-6,18.4],[-9,16],[-9.600,12.4],[-8,10],[-8,1]],2,['#b8712c','#8a4d18'],'#f6d79c',(g,me,o)=>{flat(g,o(13.4),ax.R,ax.U,()=>{g.fillStyle='#ffe25a';g.strokeStyle='#d9a52a';g.lineWidth=.6;g.beginPath();g.moveTo(-4,-3);g.lineTo(3.6,-3.4);g.lineTo(4.4,1.4);g.quadraticCurveTo(3.8,4.4,2.700,1.800);g.lineTo(-3,2);g.quadraticCurveTo(-3.800,6,-4.600,1.600);g.closePath();g.fill();g.stroke()});peepers(g,me,o(7),ax.R,ax.U,{gap:3,k:.8});grin(g,o(3.6),ax.R,ax.U,1.700)})},
  onigiri:{en:'Rice ball',th:'ข้าวปั้นโอนิกิริ',size:.98,move:'hop',tall:18,foot:[7,9.4],
    parts:(c,ax)=>{const pts=[[-7,0],[7,0],[9.4,1.6],[9.6,4.4],[4,15],[2,17.4],[-2,17.4],[-4,15],[-9.600,4.4],[-9.4,1.6]],l=slab(c,ax,pts,3.6,['#ffffff','#d3d6de'],'#ffffff',(g,me,o)=>{g.fillStyle='#dfe2e8';for(const[a,b]of[[-3,14],[1.600,15],[-6,8.600],[6,8.6],[0,12.6],[3.800,11.800]]){const q=add(add(o(b),ax.R,a),ax.U,0);g.beginPath();g.ellipse(px(q),py(q),.9,.5,a,0,TAU);g.fill()}const n=[[-3.800,0],[3.800,0],[3.800,5],[-3.8,5]].map(([a,b])=>add(o(b),ax.R,a));poly3(g,n);g.fillStyle='#23362c';g.fill();peepers(g,me,o(9),ax.R,ax.U,{gap:2.700,k:.76});g.fillStyle='rgba(244,143,150,.7)';for(const s of[-1,1]){const q=add(o(7),ax.R,s*5.200);g.beginPath();g.ellipse(px(q),py(q),1.2,.8,0,0,TAU);g.fill()}},g=>{const n=[[-3.8,0],[3.8,0],[3.8,5],[-3.8,5]].map(([a,b])=>add(ax.H(-3.600,0,b),ax.R,a));poly3(g,n);g.fillStyle='#23362c';g.fill()});return l}},
  cactus:{en:'Potted cactus',th:'กระบองเพชรในกระถาง',size:1.02,move:'hop',tall:26,foot:[7.6,7.6],
    parts:(c,ax)=>{const w=Math.sin(c.t*2.6)*.7-c.sq*6,pot=hull([...ring(ax,0,5.4),...ring(ax,6.4,7)]),rim=hull([...ring(ax,6,7.8),...ring(ax,8.4,7.8)]),b=new Path2D();cone(b,ax.H(0,0,9),5.8,ax.H(0,w*.3,20),5.2);const arm=s=>{const p=new Path2D(),a=ax.H(0,s*4,13+s),m=ax.H(0,s*9.6,14+s),e=ax.H(0,s*9.8+w*.6,19+s*1.6+w*s*.6);cone(p,a,2.4,m,2.4);cone(p,m,2.4,e,2.2);return{p,l:1.500+(depth(ax.R)*s>0?.6:-.2),k:0,draw(g){cel(g,p,'#58ad5e','#357a42',-.5,-1)}}};const q=ax.H(0,w*.3,25.4),fl=new Path2D();for(let i=0;i<5;i++)ball(fl,add(add(q,[1,0,0],Math.cos(i*TAU/5)*2.2),[0,0,1],Math.sin(i*TAU/5)*1.700),1.700);return[
      {p:pot,l:1,k:0,draw(g){cel(g,pot,'#d9774a','#a34f29',-.8,-1)}},lump(rim,['#e88a5a','#b55e33'],0,1.200),arm(-1),arm(1),
      {p:b,l:2,k:0,draw(g,me){cel(g,b,'#66bd68','#3d8a49',-.8,-1.6);inside(g,b,()=>{g.strokeStyle='#3d8a49';g.lineWidth=.7;for(const n of[-1.100,-.4,.4,1.1]){const v=[Math.sin(n)*5.400,0];g.beginPath();const s=ax.o[0]+v[0];g.moveTo(s,py(ax.H(0,0,9)));g.lineTo(s,py(ax.H(0,0,23)));g.stroke()}g.strokeStyle='#f4f9dc';g.lineWidth=.6;for(let i=0;i<9;i++){const x=ax.o[0]+((i*37)%9-4)*1.150,y=py(ax.H(0,0,10+(i*5)%13));g.beginPath();g.moveTo(x-.9,y-.6);g.lineTo(x+.9,y+.6);g.moveTo(x+.9,y-.6);g.lineTo(x-.9,y+.6);g.stroke()}});if(depth(ax.F)>0){peepers(g,me,ax.H(5.2,0,17.400),ax.R,ax.U,{gap:2.5,k:.76});grin(g,ax.H(5.500,0,14.2),ax.R,ax.U,1.500)}}},
      lump(fl,['#ff8fb8','#d95c8d'],0,3,g=>{g.fillStyle='#ffe27a';g.beginPath();g.arc(px(q),py(q),1.3,0,TAU);g.fill()})]}}
};
/* a flat piece with thickness, such as a slice of bread */
function slab(c,ax,pts,t,edge,fill,face,back){const f=pts.map(([s,u])=>ax.H(t,s,u)),b=pts.map(([s,u])=>ax.H(-t,s,u)),p=hull([...f,...b]),toward=depth(ax.F)>0,m=pts.reduce((a,q)=>a+q[1],0)/pts.length;
  return[{p,l:1,k:0,draw(g,me){cel(g,p,edge[0],edge[1],-.6,-1.2);const n=(toward?1:-1)*t,l=pts.map(([s,u])=>ax.H(n,s*.86,m+(u-m)*.87));poly3(g,l);g.fillStyle=fill;g.fill();if(toward)face(g,me,u=>ax.H(t+.1,0,u));else if(back)back(g)}}]}
const metro=[['side',0,.42,1,.84,'#27303c'],['side',0,.22,1,.32,'#1f5fb8'],['side',0,.14,1,.2,'#e0412f'],...[.06,.3,.58,.82].map(u=>['side',u,.48,u+.12,.8,'#a9d7ea']),['side',.2,.06,.27,.82,'#dfe5ea'],['side',.73,.06,.8,.82,'#dfe5ea'],['top',.2,.25,.42,.75,'#c3cad2'],['top',.58,.25,.8,.75,'#c3cad2']];
function wagon(c,ax,col,{load,win,top}){const l=[...[-6,6].flatMap(f=>[-5.4,5.4].map(s=>wheel(ax,c,f,s,2.700,1.600,'#e9b13c'))),block(ax,{x:[-9.600,9.600],w:5.800,z:[2.600,win?13.600:9.600],c:col,on:win?[['side',0,.12,1,.2,'#ffe9a8'],...[.08,.31,.54,.77].map(u=>['side',u,.45,u+.15,.85,'#ffe9a8']),['back',.35,.1,.65,.85,'#5a2a18'],['front',.35,.1,.65,.85,'#5a2a18']]:[['side',.04,.4,.96,.52,'#e9b13c']]})];
  if(win)l.push(block(ax,{x:[-10.600,10.600],w:[6.600,4.600],z:[13.600,16],t:[-10,10],c:top?'#2b2f33':'#7a3f1c',l:2}));if(top)l.push(block(ax,{x:[-3.600,3.600],w:3.600,z:[16,19.4],c:'#e0412f',l:3,on:[['side',.2,.25,.8,.8,'#ffe9a8'],['front',.2,.25,.8,.8,'#ffe9a8'],['back',.2,.25,.8,.8,'#ffe9a8']]}));
  if(load){const p=new Path2D();for(const[f,s,u]of[[-6,-2,10],[-6,2,10],[-2,-2.4,11],[-2,2.400,11],[2,-2,11],[2,2,11.400],[6,-2,10],[6,2,10]])ball(p,ax.H(f,s,u),3);l.push(lump(p,['#3a3a44','#1f1f27'],0,2))}return l}
/* rails appear under a train and are gone once it has passed */
const rails=(g,c)=>{const K=c.K;if(c.z>1||c.mode==='hang')return;const n=[[c.x+Math.cos(c.th)*17,c.y+Math.sin(c.th)*17],[c.x,c.y],[c.x-Math.cos(c.th)*K.gap*.5,c.y-Math.sin(c.th)*K.gap*.5],...c.cars.filter(q=>q[2]<1)],pts=[];for(let i=1;i<n.length;i++){const a=n[i-1],b=n[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(1,Math.round(l/5.500));for(let j=0;j<k;j++)pts.push([lerp(a[0],b[0],j/k),lerp(a[1],b[1],j/k)])}pts.push(n[n.length-1]);const A=[],B=[];g.strokeStyle='rgba(110,78,48,.75)';g.lineWidth=2;g.beginPath();pts.forEach((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,q=w=>[p[0]-dy/l*w,(p[1]+dx/l*w)*S];A.push(q(4.200));B.push(q(-4.200));g.moveTo(...q(6.400));g.lineTo(...q(-6.400))});g.stroke();g.strokeStyle='#8d949c';g.lineWidth=1;for(const l of[A,B]){g.beginPath();l.forEach((p,i)=>g[i?'lineTo':'moveTo'](...p));g.stroke()}};
const RIDE=[['swat','Honk','บีบแตร'],['leap','Jump','กระโดดข้าม'],['roll','Donut','ดริฟต์วน'],['dizzy','Spin out','หมุนคว้าง'],['sleep','Park','จอดพัก']],ODD=[['swat','Say hi','ทักทาย'],['leap','Leap','กระโจน'],['roll','Somersault','ตีลังกา'],['dizzy','Get dizzy','มึน'],['sleep','Nap','นอน']];
for(const[id,K]of Object.entries(THINGS)){if(K.rail)K.under=rails;PETS[id]={en:K.en,th:K.th,size:K.size,like:id in{car:1,tuktuk:1,bus:1,racer:1,train:1,skytrain:1,ufo:1,balloon:1}?'ride':'odd',make:(x,y)=>new Thing(x,y,K),acts:K.move==='drive'?RIDE:ODD}}
PETS.ufo.acts=[['swat','Beam','ยิงลำแสง'],...ODD.slice(1)];PETS.balloon.acts=[['swat','Burner','พ่นไฟ'],...ODD.slice(1)];PETS.raincloud.acts=[['swat','Thunder','ฟ้าผ่า'],...ODD.slice(1)];PETS.paper.acts=PETS.vacuum.acts=[['swat','Say hi','ทักทาย'],...RIDE.slice(1,4),['sleep','Nap','นอน']];
/* ---------- more animals, and the groups of the picker ----------
   Same recipe as in zoo.js: numbers and colours on the shared skeletons. */
/* cats */
cat('suphalak','Suphalak (copper)','แมวศุภลักษณ์',{coat:['#8a4f33','#673620','#99593a','#744027','#7d452b','#5c2f1b','#2a130b'],eye:GOLD,poses:build({long:.8,neck:.6}),barrel:[7,6.2,6.6],limb:.88,mask:{at:[7,0,-4],r:4},ear:EARS.tall});
cat('abyssinian','Abyssinian','อะบิสซิเนียน',{size:1.02,head:.92,coat:['#c98548','#a0632c','#f1d3a6','#d1b07f','#b87238','#905322'],eye:GREEN,poses:build({short:-1.4,neck:1.2,tail:[.8,.04,.1]}),limb:.78,barrel:[6.6,5.8,6],leg:1.12,ear:EARS.huge,tailR:i=>2.2-i*.1,tip:'#4a2814',mask:{at:[8,0,-4.6],r:6},stripes:bands('rgba(120,70,30,.35)',.8,7,.8,2.3)});
cat('norwegian','Norwegian forest cat','นอร์วีเจียน',{size:1.3,head:.96,coat:['#7d828c','#5b6069','#ffffff','#d4d9e0','#6c717b','#4c515a','#23262b'],poses:build({long:1.4,tail:[.7,.12,.1]}),fluff:3.4,mane:12,bare:true,neck:'#ffffff',neckShade:'#d4d9e0',limb:1.14,tailSeg:3,tailR:i=>3+Math.sin(i/9*Math.PI)*3.800,rings:'#4a4f59',ear:EARS.spike,eye:GREEN,stripes:bands('#484d57',1.700,6,.5,2.600),mask:{at:[8,0,-5],r:7.400},paint:tabby('#484d57')});
cat('devonrex','Devon Rex','เดวอน เร็กซ์',{size:.92,head:1,coat:['#b9a3a0','#917b79','#efe0da','#cfbdb6','#a8918e','#80696a','#3a2a2c'],poses:build({neck:1,tail:[1,.05,.12]}),limb:.72,barrel:[6.6,5.6,5.8],neckR:.76,tailR:i=>1.900-i*.1,ear:EARS.huge,eye:{iris:['#8a6a14','#f0dc7a'],k:1.200},mask:{at:[7.600,0,-4],r:5},marks:spots('rgba(130,105,103,.5)',.9,7)});
cat('turkishvan','Turkish Van','เตอร์กิช แวน',{size:1.14,coat:['#ffffff','#d8dce4','#ffffff','#d8dce4','#d9824a','#ad5d2a'],eye:{odd:['#c98a12','#ffdf6a']},poses:build({long:1,tail:[.7,.1,.1]}),fluff:2,tailSeg:2.900,tailR:i=>2.600+Math.sin(i/9*Math.PI)*2.600,tailCol:['#d9824a','#d9824a'],tailShade:['#ad5d2a','#ad5d2a'],mask:{at:[7,0,-4],r:4},paint(g,ax){both(ax,g,'#d9824a',.7,.85,3.800,4)}});
cat('kitten','Grey kitten','ลูกแมวเทา',{size:.62,head:1.34,coat:['#a7aebb','#7f8794','#ffffff','#d8dde5','#989fac','#717986'],poses:build({short:2.4,long:-2.6,tail:[1.2,-.02,.14]}),leg:.76,fat:.96,limb:.86,tailSeg:2,tailR:i=>2.200-i*.12,eye:{iris:['#2f86d6','#9be2ff'],k:1.200},stripes:bands('#737b89',1.300,4,.5,2.600),mask:{at:[8,0,-5],r:7},paint:tabby('#737b89')});

/* dogs */
breed('akita','Akita','อาคิตะ',{size:1.3,head:1,coat:['#d98f4e','#ae672b','#fffaf0','#ddd2c0','#cc8040','#a05d24'],poses:dogPoses({short:-1.4,tail:[1.8,.46,.08]}),leg:1.12,limb:1.16,fat:1.08,fluff:2,neck:'#fffaf0',neckShade:'#ddd2c0',tailSeg:2,tailR:i=>3+Math.sin(i/9*Math.PI)*2.200,scarf:['#c8412f','#962c1e'],mask:{at:[7.400,0,-5],r:9.400},paint(g,ax){both(ax,g,'#fffaf0',.4,.5,1.500,1)}});
breed('jackrussell','Jack Russell','แจ็ค รัสเซลล์',{size:.8,head:.98,coat:['#ffffff','#d6dade','#ffffff','#d6dade','#b9713a','#8d5022'],poses:dogPoses({short:.2,tail:[1.300,0,.26]}),leg:.96,limb:.82,barrel:[6.400,6,6.600],tailSeg:1.300,tailR:()=>1.700,flop:true,ear:EARS.fold,scarf:['#3f9f6a','#2a744a'],marks:[[.12,1.400,4.600,'#b9713a']],mask:{at:[8,0,-4],r:4},paint(g,ax){both(ax,g,'#b9713a',.75,.35,3.800,5)}});
breed('cocker','Cocker spaniel','ค็อกเกอร์ สแปเนียล',{size:.94,head:.98,coat:['#d08a45','#a56526','#e2a868','#bb8444','#bd7836','#925619'],poses:dogPoses({short:1.400,tail:[.9,0,.26]}),leg:.86,fluff:2.200,cuff:3.600,skirt:['#dc9c58','#b27434'],tailSeg:.9,tailR:()=>2.200,flop:true,ear:EARS.hang(12.500),skull:tufts(muzzle(4,3.800,1),[[-1,0,8,3.400]]),snout:-.600,mask:{at:[8,0,-4],r:4}});
breed('rottweiler','Rottweiler','ร็อตไวเลอร์',{size:1.36,head:1.02,coat:['#2b2829','#171516','#b9672c','#8d4918','#2b2829','#171516','#0f0d0e'],poses:dogPoses({short:-1.200,long:.8,tail:[.6,.04,.2]}),leg:1.08,limb:1.26,barrel:[7.800,7.800,8.800],tailSeg:2.200,flop:true,ear:EARS.fold,skull:jowl(4.200,3.600,.6),snout:-.200,mask:{at:[8,0,-5],r:6.200},eye:EYE(.72),scarf:['#d8402f','#a92c22'],paint(g,ax){both(ax,g,'#b9672c',.36,.52,1.300,1)}});
breed('aussie','Australian shepherd','ออสเตรเลียน เชพเพิร์ด',{size:1.12,head:.92,coat:['#8b95a6','#667083','#ffffff','#d6dbe3','#5c6473','#434a58','#23272f'],poses:dogPoses({short:-1,long:.8,tail:[.2,0,.14]}),leg:1.04,fluff:3,mane:10.400,bare:true,neck:'#ffffff',neckShade:'#d6dbe3',tailSeg:.5,tailR:()=>3,flop:true,ear:EARS.fold,skull:muzzle(5.200,3.200),eye:{k:.84,iris:['#1f6fb0','#9adcff'],slit:false,lid:'#2c3641',odd:['#5a3418','#a8703a']},marks:[...spots('#4a5160',2.400,4)],mask:{at:[8,0,-5],r:7},paint(g,ax){patch(ax,g,'#ffffff',0,.5,1.400,5);both(ax,g,'#b9713a',.8,-.12,1.600,1.600)}});
breed('afghan','Afghan hound','อัฟกัน ฮาวด์',{size:1.34,head:.8,coat:['#e4c592','#ba9860','#f2ddb6','#cfb585','#c9a468','#a07d43'],poses:dogPoses({short:-4,neck:3.400,tail:[1.300,.5,.1]}),leg:1.340,limb:.9,cuff:3.800,barrel:[6,5.600,6.800],longNeck:.8,skirt:['#ead0a2','#c1a16c'],neck:'#e4c592',neckShade:'#ba9860',bare:true,tailSeg:2.200,tailR:()=>1.700,flop:true,ear:EARS.hang(16),skull:slim(7.400,9,2.800),snout:1.600,nose:'#2a2020',mask:{at:[12,0,-4],r:5}});
breed('bullterrier','Bull terrier','บูลเทอร์เรีย',{size:1.02,head:1.04,coat:['#ffffff','#d9d5d0','#ffffff','#d9d5d0','#fbeeea','#d8c2bc'],poses:dogPoses({short:.4,tail:[.5,0,.2]}),limb:1.100,barrel:[7.200,7,8],tailSeg:1.900,tailR:i=>2.200-i*.16,ear:EARS.spike,skull(p,hd,H){ball(p,hd,8.200);cone(p,H(2,0,.4),7,H(12,0,-3.400),4)},snout:1,eyeR:8.800,eyeAt:.62,eye:EYE(.58),mask:{at:[8,0,-4],r:3},scarf:['#2c2a35','#191820'],paint(g,ax){patch(ax,g,'#3a3234',.85,.2,3.800,4.600)}});
breed('puppy','Spotty puppy','ลูกหมาแต้ม',{size:.6,head:1.360,coat:['#fff6e8','#dccbb2','#ffffff','#e0d6c8','#8f5c36','#6b3f20'],poses:dogPoses({short:3,long:-2.600,tail:[1.300,.06,.28]}),leg:.68,limb:.94,fat:1.080,tailSeg:1.200,tailR:i=>2.200-i*.14,flop:true,ear:EARS.hang(7),skull:muzzle(2.200,3.800,1.060),snout:-2,eye:EYE(1),marks:[[.25,1.500,5,'#8f5c36'],[.8,2.400,3.600,'#8f5c36']],mask:{at:[8,0,-5],r:5},paint(g,ax){patch(ax,g,'#8f5c36',.8,.25,4.200,5)}});

/* safari */
wild('cheetah','Cheetah','เสือชีตาห์',{size:1.36,head:.8,coat:['#ecb95c','#c08c30','#fff3d6','#dcc89c','#dba648','#ae7e26'],poses:build({short:-3.600,long:2,neck:1.600,tail:[.1,.14,.1]}),leg:1.260,limb:.78,barrel:[5.800,5.600,7],tailSeg:3.200,tailR:()=>1.700,rings:'#33271c',ear:ROUND(.45),skull:muzzle(2.800,3.800,1.040),snout:-1.600,eye:EYE(.84,'#a86a14','#f0b840'),marks:spots('#33271c',1.300,7),mask:{at:[8,0,-5],r:6},paint(g,ax){for(const s of[-1,1])lineOn(ax,g,'#33271c',1.100,s*.4,-.3,[[s*.8,-2],[-s*.4,2.600]])}});
wild('blackpanther','Black panther','เสือดำ',{size:1.44,head:.94,coat:['#2f2f3b','#1d1d27','#383845','#23232e','#2a2a35','#191922','#0e0e14'],poses:build({short:-.4,long:2.200,tail:[.2,.14,.1]}),limb:1.100,tailSeg:3.300,tailR:()=>2.200,ear:ROUND(.45),skull:muzzle(3,4.200,1.080),snout:-1.400,nose:'#0e0e14',eye:EYE(.84,'#6f9a14','#e4ff7a','#14141c'),marks:spots('#23232d',2.200,6),mask:{at:[8,0,-5],r:4}});
wild('rhino','Rhinoceros','แรด',{size:1.6,head:1.040,coat:['#a5a8ad','#7b7e85','#b2b5ba','#888b92','#979aa0','#6e7178','#33353a'],poses:build({short:1.400,long:2,ahead:1.400,tail:[-.9,.03,.12]}),runTail:-.4,leg:.9,limb:1.400,fat:1.300,tailSeg:1.300,tailR:i=>i>7?1.700:.9,ear:SIDE(1.500,7,-5),skull(p,hd,H){ball(p,hd,8.200);cone(p,H(3,0,-1.800),6.400,H(11,0,-4),5)},snout:1,eyeR:8.600,eyeAt:.66,eye:EYE(.56),features:pigNose(.01,.01,'#7b7e85','#4c4e54'),stripes:[[.25,-.4,3.500,1,'#8a8d94'],[.8,-.4,3.500,1,'#8a8d94']],mask:{at:[9,0,-5],r:4},
  parts(h){const a=new Path2D(),b=new Path2D(),k=h.hk+(depth(h.F)>-.2?.8:-.8);horn(a,h.H,[[12.600,0,-.6,2.900],[15,0,5.400,1.700],[15,0,10,.4]]);horn(b,h.H,[[8,0,2.400,2.200],[9,0,7,.5]]);return[{p:b,c:['#efe6d2','#c4b797'],k},{p:a,c:['#efe6d2','#c4b797'],k:k+.05}]}});
wild('camel','Camel','อูฐ',{size:1.52,head:.76,coat:['#d9ab6c','#ae813f','#e8c692','#c29c62','#cc9c5a','#a07434'],poses:build({short:-4.400,long:1.400,neck:7,ahead:3.600,tail:[-.9,.03,.14]}),runTail:-.4,leg:1.380,limb:.82,longNeck:.72,neckR:.8,tailSeg:1.700,tailR:i=>i>7?2:.9,tip:'#7a5526',ear:EARS.tiny,skull:slim(7.400,7.600,3.800),snout:.8,eyeR:8,eyeAt:.6,eye:EYE(.8),mask:{at:[10,0,-4],r:4},
  parts(h){const p=new Path2D();for(const u of[.22,.74]){const q=mix(h.hip,h.chest,u);cone(p,add(q,h.up,4),6.600,add(q,h.up,12),3)}return[{p,c:['#cf9e5c','#a27636'],k:depth(h.up)>0?2.500:-6}]}});

/* forest */
wild('brownbear','Brown bear','หมีสีน้ำตาล',{size:1.56,head:1.040,coat:['#8a5a36','#643c1f','#c9986a','#a37548','#7b4e2d','#573318'],poses:build({short:.4,long:.8}),limb:1.360,fat:1.220,fluff:2,tailSeg:.3,tailR:()=>2.400,ear:NONE,parts:buttons(['#7b4e2d','#573318'],'#c9986a',3.400,6.800,7.200),skull:muzzle(4,3.800,1.060),snout:-.6,eye:EYE(.64),mask:{at:[10.600,0,-4],r:5.600}});
wild('sunbear','Sun bear','หมีหมา',{size:1.16,head:1.020,coat:['#34303a','#201d25','#d9a766','#b07f40','#2e2a33','#1b181f','#121015'],poses:build({short:1,long:.2}),limb:1.140,fat:1.100,tailSeg:.2,tailR:()=>2,ear:NONE,parts:buttons(['#2e2a33','#1b181f'],'#6a5a50',2.600,6.800,6.800),skull:muzzle(4.200,3.800,1.040),snout:-.4,eye:EYE(.66),marks:[[1.050,-.9,6,'#f0b040'],[1.050,4.040,6,'#f0b040']],mask:{at:[10,0,-3.600],r:6.400},neck:'#f0b040',neckShade:'#c98a20'});
wild('skunk','Skunk','สกั๊งค์',{size:.78,head:.98,coat:['#2d2a33','#1a181f','#2d2a33','#1a181f','#2d2a33','#1a181f','#0f0e13'],poses:build({short:2.600,long:.2,tail:[1.500,-.03,.08]}),leg:.72,fluff:2,tailSeg:3,tailR:i=>3+Math.sin(i/9*Math.PI)*4.200,tailCol:['#ffffff','#ffffff'],tailShade:['#d3d7e0','#d3d7e0'],ear:ROUND(.3),skull:slim(8.200,5,2.200),snout:-1.600,eyeR:8.700,eye:EYE(.78),marks:saddle('#ffffff',0,1,3),mask:{at:[8,0,-4],r:3},paint(g,ax){patch(ax,g,'#ffffff',0,.75,1.700,6)}});
wild('reindeer','Reindeer','กวางเรนเดียร์',{size:1.4,head:.82,coat:['#8f6b4c','#694a30','#f0e6d8','#cbbda9','#80603f','#5c4126'],poses:build({short:-3.400,neck:2.600,ahead:1.200,tail:[.9,0,.2]}),leg:1.260,limb:.74,barrel:[6.800,6.600,7],fluff:1.600,longNeck:.84,neckR:.96,neck:'#f0e6d8',neckShade:'#cbbda9',tailSeg:.6,tailR:()=>2.200,ear:SIDE(5,4,-1),skull:slim(7.800,6.800,3.200),snout:.2,nose:'#e0332a',eyeR:8.200,eye:EYE(.92),mask:{at:[10,0,-5],r:5},
  parts:h=>pair(h,['#d9c09a','#a98f66'],(p,sg)=>{const m=horn(p,h.H,[[-.6,sg*2.800,6.600,1.500],[-4.600,sg*7,12,1.300],[-3.600,sg*11.400,18.600,1.100],[.6,sg*11,23.600,.6]]);horn(p,h.H,[[-3,sg*5.400,10,1.100],[3.600,sg*5.600,13.600,.7]]);horn(p,h.H,[[-4,sg*9.600,16,1],[-8.600,sg*13.400,19.600,.6]]);horn(p,h.H,[[-2.600,sg*11.400,20,.9],[2.600,sg*14,21,.5]]);return m})});
wild('boar','Wild boar','หมูป่า',{size:1.14,head:1.060,coat:['#6b5547','#4a382d','#8a7262','#665143','#5e4a3d','#403026','#211611'],poses:build({short:1.600,ahead:.8,tail:[-.4,.06,.16]}),leg:.8,limb:.86,fat:1.200,fluff:1.800,tailSeg:1.400,tailR:i=>i>7?1.700:.9,ear:EARS.up,skull:slim(8.400,8.400,3.400),snout:1,eyeR:8.900,eye:EYE(.62),features:pigNose(2.900,2.400,'#a07d70','#3d2820'),mask:{at:[12,0,-4],r:4},
  parts:h=>[...crest(['#3d2c22','#291c15'],7)(h),...pair(h,['#fff6e2','#d9cba9'],(p,sg)=>horn(p,h.H,[[9.600,sg*3,-5,1.200],[11.600,sg*4.400,-1.600,.5]]))]});

/* farm */
farm('donkey','Donkey','ลา',{size:1.26,head:.92,coat:['#9a948f','#726c68','#f0ece4','#cdc7bd','#8b8580','#645f5b'],poses:build({short:-2.200,long:.8,neck:3.400,ahead:1.600,tail:[-.9,.02,.14]}),runTail:-.4,leg:1.140,limb:.8,longNeck:.84,neckR:.9,tailSeg:1.900,tailR:i=>i>7?2.200:.9,tip:'#3a3532',ear:LONG(20,2.500),skull:slim(7.800,8,3.800),snout:1,eyeR:8.300,eyeAt:.6,eye:EYE(.84),mask:{at:[12.600,0,-4],r:5},marks:saddle('#6a6460',0,1,1.500),parts:crest(['#4a4440','#322d2a'])});
farm('alpaca','Alpaca','อัลปากา',{size:1.2,head:.86,coat:['#fbf1e0','#d8c9b0','#fbf1e0','#d8c9b0','#efe0c8','#c9b797'],poses:build({short:-1.200,neck:8.400,ahead:2,tail:[.6,0,.14]}),leg:1,limb:.96,cuff:3.600,fat:1.100,fluff:4,longNeck:1,neckR:1.040,tailSeg:.6,tailR:()=>3,ear:EARS.tiny,skull:tufts(slim(7.800,4.800,3.400),[[-1,0,8.600,4.400],[2,3,7.600,3.400],[-4,4,6,3.400]]),snout:-1.400,eyeR:8.400,eye:EYE(.94),mask:{at:[9,0,-4],r:3}});
farm('highland','Highland cow','วัวไฮแลนด์',{size:1.4,head:1,coat:['#c97836','#9c551c','#dc9455','#b5702f','#b96b2c','#8d4a16'],poses:build({short:.8,long:1.200,tail:[-1,.03,.16]}),runTail:-.5,leg:.94,limb:1.100,cuff:3.600,fat:1.180,fluff:3.200,skirt:['#d08446','#a5612a'],tailSeg:1.900,tailR:i=>i>7?2.600:1,flop:true,ear:SIDE(5,1.500,2),skull(p,hd,H){ball(p,hd,8.400);cone(p,H(3,0,-1.600),6.200,H(9,0,-4.200),5)},snout:-.4,eyeR:8.700,fringe:true,eye:EYE(.7),mask:{at:[8,0,-4],r:1},features:pigNose(3.600,2.500,'#efb39b','#9a5a44'),
  paint(g,ax){ax.on(g,0,.34,9.200,()=>{g.strokeStyle='#8d4a16';g.lineWidth=.9;g.lineCap='round';g.beginPath();for(const x of[-6,-4,-2,0,2,4,6]){g.moveTo(x*.4,-6);g.quadraticCurveTo(x*.9,-1,x,4.600)}g.stroke()},-.1)},parts:h=>[...pair(h,['#efe2c6','#c2b08a'],(p,sg)=>horn(p,h.H,[[0,sg*5,6,1.900],[1,sg*11,6.600,1.500],[2,sg*15,11,.6]])),(()=>{const p=new Path2D();for(const[a,b,c,r]of[[1,0,8.600,4],[3.600,-3,7,3.400],[3.600,3,7,3.400],[6.400,0,5.200,3.200]])ball(p,h.H(a,b,c),r);return{p,c:['#d98d4e','#ac6829'],k:h.hk+.5}})()]});

/* small ones */
small('guineapig','Guinea pig','หนูแกสบี้',{size:.68,head:1.120,coat:['#ffffff','#d9d5ce','#ffffff','#d9d5ce','#c27a3c','#965722'],poses:build({short:4.400,long:-.8}),leg:.5,limb:.76,fat:1.260,fluff:1.800,tailSeg:.05,tailR:()=>1.200,flop:true,ear:EARS.fold,skull:muzzle(1.800,4.200,1.120),snout:-2.400,nose:'#d98a90',eye:EYE(.84,'#170c0a','#3a211a'),marks:[[.1,1.500,6,'#3a3134'],[.62,1.500,5,'#c27a3c']],mask:{at:[8,0,-5],r:4},paint(g,ax){patch(ax,g,'#c27a3c',.85,.3,4.400,6);patch(ax,g,'#3a3134',-.85,.3,4.400,6)}});
small('mouse','Mouse','หนูน้อย',{size:.54,head:1.200,coat:['#b9bdc9','#8e93a1','#f0f1f5','#cdd0d9','#adb1be','#848997'],poses:build({short:3.600,long:-1.800,tail:[.3,.1,.16]}),leg:.6,limb:.64,fat:1.060,tailSeg:3.200,tailR:i=>1.300-i*.07,tailCol:['#f0b0ae','#f0b0ae'],tailShade:['#c98482','#c98482'],ear:NONE,parts:buttons(['#adb1be','#848997'],'#f4bcbc',5,7.400,8),skull:slim(8.200,5.600,1.800),snout:-1,nose:'#e2737c',eyeR:8.700,eye:EYE(.92,'#170c0a','#3a211a'),mask:{at:[8,0,-6],r:5}});
small('chinchilla','Chinchilla','ชินชิลล่า',{size:.76,head:1.120,coat:['#a9b0bd','#7d8593','#f1f3f6','#cdd2da','#98a0ae','#6f7785'],poses:build({short:2.400,long:-1.600,tail:[1.200,.1,.08]}),leg:.72,limb:.8,fat:1.220,fluff:2.600,tailSeg:1.900,tailR:i=>2.600+Math.sin(i/9*Math.PI)*2.600,tailCol:['#8b93a1','#6d7583'],tailShade:['#69717f','#525a67'],ear:NONE,parts:buttons(['#98a0ae','#6f7785'],'#e9c4c4',4.600,6.600,8.600),skull:muzzle(1.600,3.400,1.120),snout:-2.800,nose:'#c98a92',eye:EYE(1,'#170c0a','#3a211a'),mask:{at:[8,0,-6],r:5.400}});
small('ferret','Ferret','เฟอร์เร็ต',{col:{sock:'#5b4437',sockShade:'#3e2c22',paw:'#5b4437'},size:.82,head:.92,coat:['#e9d7b8','#bfa983','#fff8ea','#dccfb6','#cdb78f','#a48e66'],poses:build({short:4.400,long:3.600,tail:[.4,.06,.12]}),leg:.54,limb:.78,reach:1.260,barrel:[6,5.600,5.800],tailSeg:2.400,tailR:i=>2.400+Math.sin(i/9*Math.PI)*1,tailCol:['#a48464','#5b4437'],tailShade:['#7d6146','#3e2c22'],ear:ROUND(.35),skull:muzzle(3,3.200,1),snout:-1.600,nose:'#d98a90',eye:EYE(.78),mask:{at:[8.400,0,-5.500],r:5.400},paint(g,ax){both(ax,g,'#5b4437',.55,.04,3.800,2.600,0,9)}});

/* water and ice */
small('seal','Seal','แมวน้ำ',{size:1.12,head:.98,coat:['#aab4c2','#7f8a9a','#dfe5ec','#b9c2cd','#9ca7b5','#737e8d'],poses:build({short:6.600,long:2.800,neck:2.600,ahead:1,tail:[-.1,.02,.08]}),leg:.42,limb:.86,stance:1.700,reach:1.200,barrel:[6,7.600,7.800],fat:1.100,tailSeg:1.200,tailR:i=>2+i*.32,ear:NONE,skull:muzzle(1.800,4.200,1.100),snout:-2.400,eye:EYE(1.060,'#170c0a','#3a211a'),marks:spots('#8692a3',1.400,5),mask:{at:[8,0,-5],r:5.600}});
small('axolotl','Axolotl','แอกโซลอเติล',{size:.86,head:1.240,coat:['#ffc4cf','#e592a3','#ffe2e6','#ecb9c2','#ffc4cf','#e592a3','#7a3444'],poses:build({short:5.600,long:1.800,neck:-2,tail:[0,.04,.16]}),leg:.46,limb:.6,stance:1.300,fat:.92,tailSeg:2.900,tailR:i=>4-i*.36,ear:NONE,skull(p,hd,H){ball(p,hd,8);for(const s of[-1,1])ball(p,H(2.600,s*4.400,-1.600),6.200)},eyeAt:.86,eyeUp:.16,eyeR:9.600,eye:EYE(.56,'#2a1016','#54222e','#7a3444'),mask:{at:[8,0,-6],r:5},
  features(g,ax){ax.on(g,0,-.2,9.800,()=>{g.strokeStyle='#a84a5e';g.lineWidth=.8;g.lineCap='round';g.beginPath();g.moveTo(-3.800,-.8);g.quadraticCurveTo(0,2.200,3.800,-.8);g.stroke()},.02);both(ax,g,'#ff9db0',.95,-.2,1.500,1)},
  parts:h=>[-1,0,1].flatMap(i=>pair(h,['#f0708c','#c4486a'],(p,sg)=>{const w=Math.sin(h.t*3+i)*.7;return horn(p,h.H,[[-2,sg*7,2+i*3,1.800],[-4.600,sg*(12.400-Math.abs(i)),4+i*6+w,1.900],[-7,sg*(16-Math.abs(i)),5+i*7.400+w,.8]])}))});
small('platypus','Platypus','ตุ่นปากเป็ด',{col:{sock:'#e39a3c',sockShade:'#b8741c',paw:'#e39a3c'},size:.92,head:.98,coat:['#84604a','#5f4231','#c9a27f','#a37d5b','#755340','#523828'],poses:build({short:5.400,long:1.600,neck:-1.600,tail:[-.05,.02,.08]}),leg:.48,limb:.84,stance:1.300,fat:1.060,tailSeg:1.700,tailR:i=>2.600+Math.sin(i/9*Math.PI)*3,ear:NONE,skull(p,hd,H){ball(p,hd,8.400)},eyeUp:.28,eyeAt:.66,eyeR:8.600,eye:EYE(.7),features(){},mask:{at:[6,0,-8],r:6},parts:beak(['#5d6a7c','#3f4a5a'],6.600,3,.8,3.200)});
small('beaver','Beaver','บีเวอร์',{size:1,head:1.060,coat:['#9a6238','#71431f','#c99565','#a27243','#895530','#643a1a'],poses:build({short:3.800,long:.2,tail:[-.2,.03,.08]}),leg:.6,limb:.9,fat:1.240,tailSeg:1.900,tailR:i=>i<2?2.400:3.200+Math.sin((i-2)/7*Math.PI)*2.600,tailCol:['#5b4a42','#5b4a42'],tailShade:['#3f322c','#3f322c'],ear:NONE,parts:h=>[...buttons(['#895530','#643a1a'],'#643a1a',2.400,6.800,6.600)(h),(()=>{const q=[[9.600,-1.700,-5],[9.600,1.700,-5],[9.400,-1.500,-8.600],[9.400,1.500,-8.600]].map(v=>h.H(...v));return{p:hull([...q,h.H(10.600,-1.500,-8),h.H(10.600,1.500,-8)]),c:['#fffaf0','#e2d9c2'],k:h.hk+(depth(h.F)>0?.7:-.7)}})()],skull:muzzle(2.800,4.200,1.120),snout:-1.400,eye:EYE(.74),mask:{at:[9,0,-4.600],r:5.400}});

/* birds */
const hook=(c,l=2.600)=>h=>{const p=new Path2D();cone(p,h.H(6,0,-.4),3.400,h.H(7.600+l,0,-2),2.400);cone(p,h.H(7.600+l,0,-2),2.400,h.H(7.800+l,0,-6),.6);return[{p,c,k:h.hk+(depth(h.F)>-.1?.8:-.8)}]};
bird('parrot','Macaw','นกแก้วมาคอว์',{eyeAt:.7,col:{sock:'#5c6068',sockShade:'#3e4249',paw:'#5c6068'},size:.98,head:1,coat:['#e23f33','#ad231c','#f7c02f','#cc9312','#e23f33','#ad231c','#3a100c'],poses:upright({hip:9,ch:13.600,len:2.800,ahead:2.400,neck:8.200,tail:[-.7,0,.05]}),leg:.6,limb:.5,barrel:[6.800,7.800,7.400],tailSeg:2.900,tailR:i=>2.800-i*.16,tailCol:['#e23f33','#2f7fd0'],tailShade:['#ad231c','#1d5a9c'],eye:EYE(.66),wing:['#2f7fd0','#1d5a9c'],marks:[[.75,.25,3.600,'#f7c02f'],[.75,2.900,3.600,'#f7c02f']],mask:{at:[4,0,-6],r:2},paint(g,ax){both(ax,g,'#fff4e6',.62,-.04,3.600,3.600)},parts:hook(['#33363d','#1d1f25'])});
bird('crow','Crow','อีกา',{eyeAt:.7,col:{sock:'#3a3d48',sockShade:'#24262f',paw:'#3a3d48'},size:.9,head:.94,coat:['#34374a','#1f2130','#34374a','#1f2130','#34374a','#1f2130','#0f101a'],poses:upright({hip:10,ch:12,len:4,ahead:3.600,neck:8.800,tail:[-.1,0,.06]}),leg:.72,barrel:[6.600,7.400,7],tailSeg:1.900,tailR:i=>2.800-i*.1,eye:EYE(.66,'#6a5a14','#e0c84a','#0f101a'),wing:['#282b3b','#171824'],mask:{at:[4,0,-6],r:2},parts:beak(['#3d3f4c','#23252e'],5.400,2.600)});
bird('flamingo','Flamingo','ฟลามิงโก',{eyeAt:.72,col:{sock:'#f08a9a',sockShade:'#c85f72',paw:'#f08a9a'},size:1.24,head:.64,coat:['#ff9fb2','#dd6f88','#ffc3cd','#e895a5','#ff9fb2','#dd6f88','#6a2434'],poses:upright({hip:24,ch:25.400,len:4.600,ahead:5.600,neck:17,tail:[.2,.02,.08]}),leg:1.900,limb:.32,longNeck:.42,neckR:.62,barrel:[6,7.200,6.400],tailSeg:.8,eye:EYE(.8,'#8a6a14','#ffe27a'),wing:['#ff86a0','#cf5a78'],mask:{at:[4,0,-6],r:2},parts:h=>{const p=new Path2D(),q=new Path2D(),k=h.hk+(depth(h.F)>-.1?.8:-.8);cone(p,h.H(6,0,-1),3,h.H(12,0,-3),2.600);cone(q,h.H(12,0,-3),2.700,h.H(13.600,0,-8),1);return[{p,c:['#ffe9e4','#d9bdb6'],k},{p:q,c:['#33303a','#1d1b22'],k:k+.05}]}});
bird('toucan','Toucan','นกทูแคน',{eyeAt:.72,col:{sock:'#5b7fae',sockShade:'#3e5c86',paw:'#5b7fae'},size:.98,head:.98,coat:['#2b2a35','#191820','#fff3d0','#dbc99a','#2b2a35','#191820','#0e0d13'],neck:'#ffe27a',neckShade:'#d9b440',poses:upright({hip:9,ch:13,len:2.800,ahead:2.600,neck:8.400,tail:[-.5,0,.05]}),leg:.6,limb:.5,barrel:[6.800,7.600,7.200],tailSeg:2,tailR:i=>2.600-i*.1,eye:EYE(.7,'#1f5f9a','#8fd6ff'),wing:['#211f2a','#121118'],mask:{at:[8,0,-8],r:7},paint(g,ax){both(ax,g,'#ffe9a8',.66,-.02,3.800,3.800)},
  parts:h=>{const p=new Path2D(),k=h.hk+(depth(h.F)>-.1?.8:-.8),a=h.H(6,0,-.6),b=h.H(13,0,.2),c=h.H(20,0,-3.600);cone(p,a,4.200,b,3.800);cone(p,b,3.800,c,1.500);return[{p,c:['#ffa62e','#d9760f'],k,after:g=>inside(g,p,()=>{const t=new Path2D();ball(t,c,3.600);g.fillStyle='#2b2a35';g.fill(t);g.fillStyle='#ffd65a';g.beginPath();g.arc(px(b),py(b)-3,2,0,TAU);g.fill()})}]}});
bird('goose','Goose','ห่าน',{eyeAt:.72,col:{sock:'#f08a2c',sockShade:'#c26412',paw:'#f08a2c'},size:1.2,head:.72,coat:['#b7a894','#8d7e6b','#f3ede2','#cfc6b6','#b7a894','#8d7e6b','#37302a'],headCol:['#8a7a68','#665848'],neck:'#9a8a77',neckShade:'#75664f',poses:upright({hip:11,ch:12,len:6.600,ahead:6,neck:16,tail:[.5,.05,.12]}),leg:.84,longNeck:.54,neckR:.66,barrel:[7.200,8.200,7.400],eye:EYE(.74),wing:['#8d7e6b','#665848'],mask:{at:[4,0,-6],r:2},parts:beak(['#f59a35','#cc7414'],4.200,2.400,0,1)});

/* scales and wings: a gecko, two more snakes and two more butterflies */
small('gecko','Leopard gecko','ตุ๊กแกเสือดาว',{size:.72,head:1.060,coat:['#f8cf5a','#cc9a26','#fff3cf','#dcca98','#f8cf5a','#cc9a26','#4a3410'],poses:build({short:6,long:2.200,neck:-2.600,ahead:1,tail:[-.05,.1,.16]}),leg:.5,limb:.62,stance:1.500,fat:.82,tailSeg:2.900,tailR:i=>i<1?2.600:4.200-i*.36,rings:'#6a4a1c',ear:NONE,skull(p,hd,H){ball(p,hd,7.600);for(const s of[-1,1])ball(p,H(1.600,s*4.400,2.400),4.200);cone(p,H(3,0,-1.400),6,H(9,0,-2.600),3.800)},eyeUp:.4,eyeAt:.66,eyeR:9.400,eye:{k:.92,iris:['#7a5a14','#ffe9a0'],lid:'#7a5a1c'},marks:spots('#5a3d16',1.300,6),mask:{at:[8,0,-7],r:5},paint(g,ax){for(const q of[[0,.9],[.4,.6],[-.4,.6],[.8,.9],[-.8,.9]])patch(ax,g,'#5a3d16',...q,1,1)},features(g,ax){ax.on(g,0,-.26,12.200,()=>{g.strokeStyle='#7a5a1c';g.lineWidth=.7;g.lineCap='round';g.beginPath();g.moveTo(-4,-.6);g.quadraticCurveTo(0,1.800,4,-.6);g.stroke()},0)}});
const serpent=(id,en,th,o)=>{const K={...SNAKE,...o};PETS[id]={en,th,make:(x,y)=>new Chain(x,y,K),like:'snake',acts:PETS.snake.acts}};
serpent('cobra','King cobra','งูจงอาง',{tone:['#8a7a4e','#5f5230','#6e6039','#3a3018','#f3e2b0'],skin:i=>i%5===4?'#e8d59a':'#8a7a4e',shade:i=>i%5===4?'#bfa968':'#5f5230',shine:'rgba(255,245,200,.25)',
  // the hood opens behind the head
  parts(c,{P,frame,items}){const f=frame(3),up=c.mode==='follow'&&c.v>90?.7:1,q=i=>P[i],pt=(i,s)=>add(q(i),f.r,s*up),s=blob(pt(1,3),pt(1,14),pt(4,13),pt(8,11),pt(10,3),pt(10,0),pt(10,-3),pt(8,-11),pt(4,-13),pt(1,-14),pt(1,-3),pt(0,0),pt(1,3));items.push({k:depth(P[2])+(c.mode==='sleep'?5:.5),out:s,draw:g=>{g.strokeStyle=LINE;g.lineWidth=.9;g.stroke(s);cel(g,s,'#a08e5c','#6e6039',-.5,-1);inside(g,s,()=>{g.strokeStyle='#e8d59a';g.lineWidth=1.500;const a=pt(3,-6),b=pt(6,0),d=pt(3,6);g.beginPath();g.moveTo(px(a),py(a));g.lineTo(px(b),py(b));g.lineTo(px(d),py(d));g.stroke()})}})}});
serpent('cornsnake','Corn snake','งูคอร์นสเนก',{tone:['#f0924a','#c0621e','#d8502c','#7a2a10','#fff0d2'],skin:i=>i%5<2?'#d8502c':'#f3a55e',shade:i=>i%5<2?'#a83618':'#c97632',shine:'rgba(255,240,210,.35)'});
const flutter=(id,en,th,tone)=>{PETS[id]={en,th,make:(x,y)=>{const b=new Butterfly(x,y);b.tone=tone;return b},like:'butterfly',acts:PETS.butterfly.acts}};
flutter('monarch','Monarch butterfly','ผีเสื้อจักรพรรดิ',['#ffd27a','#f58a1f','#d8590f','#231a1c']);
flutter('sakura','Pink butterfly','ผีเสื้อสีชมพู',['#ffe6f0','#ff9cc4','#e0609a','#5a2342']);

/* fantasy */
wild('unicorn','Unicorn','ยูนิคอร์น',{size:1.48,head:.82,coat:['#ffffff','#d5d3ea','#ffe6f3','#e6c4d8','#ffffff','#d5d3ea','#4b4468'],poses:build({short:-4.200,long:1.400,neck:5.400,ahead:2,tail:[-.1,-.1,.14]}),runTail:.3,leg:1.380,limb:.78,barrel:[6.800,6.400,7],longNeck:.8,neckR:.86,tailSeg:2.400,tailR:i=>2.200+Math.sin(i/9*Math.PI)*2.200,tailCol:['#ff9cc8','#8fc7ff'],tailShade:['#d86fa0','#629bd6'],ear:EARS.tiny,skull:slim(7.600,8.600,3.600),snout:1.700,nose:'#c98ab0',eyeR:8,eyeAt:.62,eye:EYE(.94,'#5a3fb0','#c9b3ff','#4b4468'),mask:{at:[13,0,-4],r:5},paint(g,ax){both(ax,g,'#ffc2dc',.95,-.3,1.700,1.100)},
  parts(h){const p=new Path2D(),a=h.H(3.600,0,7.400),b=h.H(8,0,20);cone(p,a,2,b,.4);return[...crest(['#ff9cc8','#d86fa0'])(h),{p,c:['#ffe08a','#d9a83a'],k:h.hk+(depth(h.F)>-.4?.8:-.8),after:g=>inside(g,p,()=>{g.strokeStyle='#c48f22';g.lineWidth=.8;for(const u of[.2,.42,.64]){const q=mix(a,b,u);g.beginPath();g.moveTo(px(q)-3,py(q)+1);g.lineTo(px(q)+3,py(q)-1);g.stroke()}})}]}});
wild('kitsune','Many-tailed fox','จิ้งจอกเก้าหาง',{size:1.08,head:.96,coat:['#fffaf2','#d9d0c8','#ffffff','#e0dcd8','#fffaf2','#d9d0c8','#4a2a2e'],poses:build({short:-.8,long:1,tail:[.9,.02,.08]}),limb:.78,barrel:[6.400,6,6.600],tailSeg:3,tailR:i=>2.400+Math.sin(i/9*Math.PI)*3.800,tip:'#e8553f',ear:EARS.tall,skull:slim(8.600,6.800,2),snout:-.2,eye:EYE(.8,'#b8301c','#ffb347','#4a2a2e'),mask:{at:[8.600,0,-6],r:6},paint(g,ax){for(const s of[-1,1])lineOn(ax,g,'#e8553f',1.200,s*.85,.12,[[-s*1.500,.8],[s*2.600,-1.600]]);patch(ax,g,'#e8553f',0,.62,1,1.800)},
  parts(h){const f=unit(sub(h.chest,h.hip)),r=add(h.hip,f,-5),l=[];for(const s of[-1,1])for(const i of[1,2]){const p=new Path2D(),t=new Path2D(),w=Math.sin(h.t*2.400+i*s)*1.600,a=add(add(add(r,f,-7),h.side,s*i*4.400),h.up,8+w),b=add(add(add(r,f,-11),h.side,s*i*8.400+w),h.up,17-i*3),e=add(add(add(r,f,-12),h.side,s*i*10+w),h.up,23-i*4);cone(p,r,2.200,a,4.600);cone(p,a,4.600,b,4.400);cone(p,b,4.400,e,1.300);l.push({p,c:['#fffaf2','#d9d0c8'],k:depth(sub(b,h.hip))*.4-1-i*.1,after:g=>inside(g,p,()=>{ball(t,e,4.600);g.fillStyle='#e8553f';g.fill(t)})})}return l}});
bird('phoenix','Phoenix','นกฟีนิกซ์',{eyeAt:.72,col:{sock:'#f7c02f',sockShade:'#c98f12',paw:'#f7c02f'},size:1.16,head:.82,coat:['#f2582c','#bd2f14','#ffc23a','#d98f16','#f2582c','#bd2f14','#5a1408'],neck:'#ff8a2e',neckShade:'#d4600f',poses:upright({hip:12,ch:13.600,len:4.600,ahead:3.800,neck:12,tail:[.5,-.12,.09]}),leg:.86,longNeck:.72,neckR:.84,barrel:[6.400,7.400,7],tailSeg:3.300,tailR:i=>2.600+Math.sin(i/9*Math.PI)*3.400,tailCol:['#f2582c','#ffd84a'],tailShade:['#bd2f14','#e09a1c'],eye:EYE(.84,'#1f7f8a','#a0f0e8'),wing:['#ffb02e','#dc7a14'],mask:{at:[4,0,-6],r:2},
  parts:h=>{const p=new Path2D(),w=Math.sin(h.t*5);for(const[a,z,l]of[[3,8,5],[0,8.600,7.600],[-3.400,7.600,6]])cone(p,h.H(a,0,z),2.200,h.H(a-4,w*.8,z+l),.7);return[{p,c:['#ffd84a','#e8871c'],k:h.hk+(depth(h.F)>0?.7:-.7)},...beak(['#ffd257','#c98f1c'],3.600,2.100,.6)(h)]}});
{const K={...DRAGON,tone:['#4f9fd8','#2a6ba6','#3f8cc8','#e9f3ff','#a9c8ea','#1d3f66','#fff2c8'],skin:i=>i%2?'#3f8cc8':'#4f9fd8',shade:()=>'#e9f3ff',hit:'spark',onHit(c,m){const a=c.headPos||c.pts[0];for(let i=0;i<16;i++)c.fx.push(fxAt('spark',a[0],a[1],a[2],.3+Math.random()*.5,{c:i%2?'#bfe9ff':'#ffffff',vx:(m.x-a[0])/.4+(Math.random()-.5)*40,vy:(m.y-a[1])/.4+(Math.random()-.5)*40,vz:(3-a[2])/.4+Math.random()*20,r:1.600+Math.random()*1.600}))}};
PETS.icedragon={like:'dragon',en:'Ice dragon',th:'มังกรน้ำแข็ง',make:(x,y)=>new Chain(x,y,K),acts:[['swat','Breathe frost','พ่นไอเย็น'],...PETS.dragon.acts.slice(1)]}}

{const p=PETS.plane;delete PETS.plane;PETS.plane=p}
/* the groups of the picker, in order */
const GROUPS={cat:['Cats','แมว'],dog:['Dogs','หมา'],small:['Small','ตัวจิ๋ว'],farm:['Farm','ในฟาร์ม'],forest:['Forest','ป่าไม้'],safari:['Safari','ซาฟารี'],bird:['Birds','นก'],water:['Water & ice','น้ำและหิมะ'],scale:['Scales & wings','งูและแมลง'],magic:['Fantasy','แฟนตาซี'],ride:['Vehicles','รถและยาน'],odd:['Odd things','ของแปลก']};
for(const[k,l]of Object.entries({small:'hamster rabbit lop hedgehog squirrel guineapig mouse chinchilla ferret',farm:'pig sheep goat cow buffalo horse donkey alpaca highland',forest:'fox wolf redpanda panda koala raccoon deer brownbear sunbear skunk reindeer boar',safari:'tiger lion snowleopard cheetah blackpanther elephant giraffe zebra rhino camel monkey hippo',bird:'chick duck rooster owl parrot crow flamingo toucan goose',water:'penguin polarbear otter capybara koi seal axolotl platypus beaver',scale:'snake cobra cornsnake crocodile turtle frog gecko butterfly monarch sakura',magic:'dragon icedragon unicorn kitsune phoenix ghost jian dao',ride:'car tuktuk bus racer train skytrain plane balloon ufo',odd:'paper vacuum raincloud pudding toast onigiri cactus'}))for(const id of l.split(' '))PETS[id].group=k;
for(const id in PETS)PETS[id].group||=PETS[id].kin;
/* their homes */
for(const[h,l]of Object.entries({wheel:'guineapig mouse chinchilla ferret',pond:'goose flamingo platypus beaver axolotl',perch:'parrot crow toucan phoenix',tree:'brownbear sunbear',rocks:'cheetah blackpanther rhino camel gecko kitsune',ice:'seal',hay:'donkey alpaca highland reindeer boar unicorn',burrow:'skunk'}))for(const id of l.split(' '))PETS[id].home=h;
/* what they like to eat, where the group's food would be wrong */
for(const[f,l]of Object.entries({farm:'giraffe elephant hippo rhino camel panda koala reindeer beaver',cat:'penguin polarbear otter seal platypus flamingo axolotl',fruit:'monkey redpanda raccoon brownbear sunbear unicorn parrot toucan phoenix crow capybara boar',bug:'frog gecko hedgehog skunk'}))for(const id of l.split(' '))PETS[id].eats=f;
/* and what they say */
const SAY={cat:['Meow','เหมียว'],dog:['Woof','โฮ่ง'],wild:['Grrr','กรรร'],farm:['Moo','มอ'],small:['Squeak','จี๊ด'],bird:['Tweet','จิ๊บ']},WORDS={kitten:['Mew','แง้ว'],puppy:['Yip','บ๊อก'],chihuahua:['Yap','แบ๊ก'],pomeranian:['Yap','แบ๊ก'],husky:['Awoo','อู้วว'],wolf:['Awoo','บรู๋วว'],fox:['Yip','แอ๊ก'],kitsune:['Kon','คอน'],lion:['Roar','โฮกกก'],tiger:['Roar','โฮกกก'],brownbear:['Roar','โฮกก'],polarbear:['Roar','โฮกก'],cheetah:['Chirp','เจี๊ยว'],elephant:['Toot','แปร๋น'],monkey:['Ooh ooh','เจี๊ยก'],giraffe:['Hmm','ฮืมม'],camel:['Bleh','แบร่'],rhino:['Snort','ฟืด'],hippo:['Honk','ฮึ่ม'],panda:['Baa','แบะ'],koala:['Snore','คร่อก'],crocodile:['Snap','งับ'],pig:['Oink','อู๊ด'],boar:['Oink','อู๊ด'],sheep:['Baa','แบ๊ะ'],goat:['Maa','แมะ'],horse:['Neigh','ฮี้'],zebra:['Neigh','ฮี้'],unicorn:['Neigh','ฮี้'],donkey:['Hee-haw','ฮี้ฮ่อ'],alpaca:['Hum','ฮืมม'],deer:['Eee','ปี๊บ'],reindeer:['Ho ho','โฮะโฮะ'],frog:['Ribbit','อ๊บอ๊บ'],gecko:['Gek-ko','ตุ๊กแก'],seal:['Arf','อ๋อง'],otter:['Eep','อี๊ด'],turtle:['...','...'],axolotl:['Blub','บลุบ'],rabbit:['Sniff','ฟุดฟิด'],lop:['Sniff','ฟุดฟิด'],capybara:['...','...'],duck:['Quack','ก้าบ'],goose:['Honk','แกว๊ก'],rooster:['Cock-a-doodle-doo','เอ้กอี๊เอ้กเอ้ก'],penguin:['Honk','แอ๊ก'],owl:['Hoo','ฮูก'],parrot:['Hello','แก้วจ๋า'],crow:['Caw','กา กา'],flamingo:['Honk','แอ๊ก'],toucan:['Croak','แกร๊ก'],phoenix:['Skree','กี๊ซ'],car:['Beep beep','ปี๊นๆ'],tuktuk:['Tuk tuk tuk','ตุ๊กๆๆ'],bus:['Honk','ปู๊นน'],racer:['Vroom','แว้นน'],train:['Choo choo','ปู๊นๆ'],skytrain:['Mind the gap','โปรดระวังช่องว่าง'],ufo:['Bzzt','วื้ดๆ'],balloon:['Fwoosh','ฟู่'],paper:['Freedom!','อิสระแล้ว'],vacuum:['Vrrr','วืดด'],raincloud:['Boom','เปรี้ยง'],pudding:['Boing','ดึ๋ง'],toast:['Ding','ติ๊ง'],onigiri:['Eat rice','กินข้าวยัง'],cactus:['No hugs','อย่ากอด']};
for(const id in PETS)PETS[id].say=WORDS[id]||SAY[PETS[id].kin];

/* ---------- a duck and her ducklings ----------
   One pet, four animals: each duckling has its own legs and walks after the one in front, so the line bends the way
   a real one does. They keep their own size, so their places are in their own units: page place divided by R. */
class Brood extends Quad{
  constructor(x,y,K,k){super(x,y,K);this.R=.6;this.box={w:290,h:250,up:130};
    this.kids=[0,1,2].map(i=>{const q=new Quad((x-26-i*17)/this.R,y/this.R,k);q.th=.2;q.id='duckling';q.t+=i*1.7;q.plant();return q})}
  line(){const c=Math.cos(this.th),s=Math.sin(this.th),R=this.R;this.kids.forEach((k,i)=>{const d=25+i*17;k.enter((this.x-c*d)/R,(this.y-s*d)/R,this.th)})}
  shift(dx,dy){super.shift(dx,dy);for(const k of this.kids)k.shift(dx/this.R,dy/this.R)}
  enter(x,y,th){super.enter(x,y,th);this.line()}
  act(n,m){super.act(n,m);if(n==='dance'&&this.dance>0)for(const k of this.kids){k.act('sit',m);k.act('dance',m)}
    if(n==='say')this.answer=.55;if(n==='swat')this.answer=.3}
  update(dt,m){super.update(dt,m);const R=this.R,z=this.mode==='sleep'&&this.mt>.9;
    if(this.answer>0&&(this.answer-=dt)<=0){const k=this.kids[Math.random()*3|0];k.say=1.5}
    this.kids.forEach((k,i)=>{
      const o=i?this.kids[i-1]:this,f=i?1:R,ox=o.x/f,oy=o.y/f,q={x:0,y:0,vx:0,speed:0,moved:true};
      // asleep they lie down around her; otherwise each keeps behind the one in front
      const S0=[[-15,9],[15,10],[0,17]][i],tx=z?(this.x+S0[0])/R:ox,ty=z?(this.y+S0[1])/R:oy,dx=tx-k.x,dy=ty-k.y,d=Math.hypot(dx,dy)||1,far=d-(z?5:i?27:36);
      if(d>150){k.shift(dx*(1-150/d),dy*(1-150/d))}
      if(k.dance>0&&this.dance>0){q.x=k.x;q.y=k.y+31}
      else if(far>3){if(k.mode==='sleep')k.set('follow');if(k.mode==='sit')k.set('follow');k.still=0;k.dance=0;const l=29+Math.min(far*1.6,130);q.x=k.x+dx/d*l;q.y=k.y+dy/d*l}
      else{q.moved=!z;const a=z?1.2:Math.atan2(m.y/R-k.y,m.x/R-k.x);q.x=k.x+Math.cos(a)*31;q.y=k.y+Math.sin(a)*31;k.idle=Math.min(k.idle,3);if(z&&k.mode==='sit'&&k.mt>.2+i*.25)k.act('sleep',q)}
      k.update(dt,q)})}
  draw(g){const R=this.R,all=[...this.kids.map(k=>({y:k.y*R,k})),{y:this.y-this.alt*.01}].sort((a,b)=>a.y-b.y);
    for(const a of all)if(a.k){g.save();g.scale(R,R);a.k.draw(g);g.restore()}else super.draw(g)}
}
{const K=PETS.duck.make(0,0).K,D={...K,fast:640};
bird('duckling','Duckling','ลูกเป็ด',{eyeAt:.72,col:{sock:'#f08a2c',sockShade:'#c86613',paw:'#f08a2c'},size:.56,head:1.24,coat:['#ffdf66','#dfb535','#ffeb9c','#ecd062','#ffdf66','#dfb535','#5e430f'],poses:upright({hip:9,ch:10,len:2.4,ahead:2.8,neck:9}),leg:.68,fat:1,fluff:2,tailSeg:.6,eye:EYE(.88,'#170c0a','#3a211a'),wing:['#ffd445','#d6a626'],parts:beak(['#f7a531','#cf7c14'],3.4,1.9,0,1.7)});
const k={...PETS.duckling.make(0,0).K,fast:D.fast};
PETS.ducks={...PETS.duck,en:'Duck family',th:'ครอบครัวเป็ด',make:(x,y)=>new Brood(x,y,K,k),home:'none'}}
PETS.duckling.group=PETS.ducks.group='bird';PETS.duckling.home='pond';PETS.duckling.eats=PETS.ducks.eats=PETS.duck.eats;PETS.duckling.say=['Peep','จิ๊บ'];PETS.ducks.say=PETS.duck.say;

/* ---- naga: the river serpent of Thai temples. It glides on the ground with its head held high ---- */
const NAGA={...SNAKE,
  tone:['#23a57d','#0f6a55','#1a8a69','#f4c332','#c98d17','#0b3f35','#ffe9a6','#e2502f'],
  n:42,seg:2.7,lift:4.6,box:{w:300,h:270,up:165},wave:40,wiggle:.72,fast:200,coil:[16,8.5,8],rise:31,neck:24,headR:6.4,hit:'ripple',
  rad:u=>u<.06?3.7:u<.4?lerp(4.2,5,(u-.06)/.34):lerp(5,1.1,(u-.4)/.6),
  skin:i=>i%4===3?'#f4c332':i%2?'#1f9a75':'#25aa82',shade:i=>i%4===3?'#c98d17':'#0f6a55',shine:'rgba(220,255,225,.32)',
  // breathes water, as the ones on temple stairs do
  onHit(c,m){const a=c.headPos||c.pts[0];for(let i=0;i<18;i++){const T=.3+Math.random()*.25;c.fx.push(fxAt('bubble',a[0],a[1],a[2],T+.15,{vx:(m.x-a[0])/T+(Math.random()-.5)*36,vy:(m.y-a[1])/T+(Math.random()-.5)*36,vz:(3-a[2])/T+Math.random()*16,r:1+Math.random()*1.7}))}},
  parts(c,{P,rad,frame,items}){
    const gold=this.tone[3],goldS=this.tone[4];
    // small gold flames along the back
    for(let i=3;i<this.n-4;i+=3){const p=P[i],f=frame(i),r=rad(i),h=lerp(6.4,2.4,i/this.n),up=[0,0,1],a=add(add(p,f.f,2.1),up,r*.7),b=add(add(p,f.f,-2.3),up,r*.7),t=add(add(p,f.f,-4.4),up,r+h),s=blob(a,add(add(p,f.f,1),up,r+h*.7),t,add(add(p,f.f,-1.2),up,r+h*.3),b);
      items.push({k:depth(p)+r*S*.9,out:s,draw:g=>{g.strokeStyle=LINE;g.lineWidth=.8;g.stroke(s);cel(g,s,gold,goldS,-.3,-.3)}})}
    {const p=P[this.n],f=frame(this.n),w=Math.sin(c.t*3)*2,t=(l,s)=>add(add(p,f.f,-l),f.r,s),s=blob(add(p,f.f,2),t(5,5),t(9,3+w),t(8,1),t(19,w*1.6),t(8,-2),t(10,-4+w),t(4,-5),add(p,f.f,2));items.push({k:depth(p)+.1,out:s,draw:g=>{g.strokeStyle=LINE;g.lineWidth=.9;g.stroke(s);cel(g,s,gold,goldS,-.4,-.5)}})}
  },
  skull(p,ax){const{H,hd}=ax;ball(p,hd,6.7);ball(p,H(1,-2.9,-1.6),4.9);ball(p,H(1,2.9,-1.6),4.9);cone(p,H(4,0,-1.2),5,H(9.4,0,-1.2),3.9);cone(p,H(9.4,0,-.4),3.5,H(12.6,0,2.4),1.5)},
  head(g,ax,c){
    const{H,F}=ax,T=this.tone,face=depth(F),w=a=>Math.sin(c.t*2.6+a);
    const paint=(q,a,b,halo)=>{if(halo){g.strokeStyle='rgba(255,252,244,.8)';g.lineWidth=3.6;g.stroke(q)}g.strokeStyle=LINE;g.lineWidth=1.9;g.stroke(q);cel(g,q,a,b,-.4,-.6)};
    // the crest: a tall flame that leans back, with a red heart
    const crest=halo=>{paint(blob(H(5,0,4.6),H(7.5,0,12),H(1.5,w(0)*.6,25+w(1)*.6),H(1,0,16),H(-3,w(1)*.6,20),H(-2.6,0,12.5),H(-8,w(2)*.6,13.5),H(-6,0,7.5),H(-10,w(3)*.5,5.5),H(-6,0,2),H(-4,0,1)),T[3],T[4],halo);
      const q=blob(H(3.4,0,5.4),H(4.6,0,11),H(1.2,w(0)*.4,18),H(.4,0,11.500),H(-3.4,0,7),H(-1,0,5),H(3.4,0,5.4));g.fillStyle=T[7];g.fill(q)};
    // ear fins
    const fin=(s,halo)=>paint(blob(H(1.5,s*4.6,3.4),H(-.5,s*8,8.5),H(-7.5,s*10+w(s)*.8,11),H(-5,s*9,5.5),H(-10,s*10.5+w(s+1)*.6,4.2),H(-6,s*8.5,1.5),H(-8.5,s*9+w(s+2)*.5,-2.2),H(-3.5,s*7,-3),H(.5,s*4.6,-3)),T[3],T[4],halo);
    const front=depth(ax.R)>0?1:-1;
    fin(-front,1);if(face>.05)crest(1);
    const p=new Path2D();this.skull(p,ax);g.strokeStyle=LINE;g.lineWidth=1.1;g.stroke(p);cel(g,p,T[0],T[1],-.6,-1.6);
    g.save();g.clip(p);ax.on(g,0,-.8,9.4,()=>{g.fillStyle=T[6];g.beginPath();g.ellipse(0,1.5,5,3.2,0,0,TAU);g.fill()},0);
    // a gold band over the brow
    ax.on(g,0,.95,6.6,()=>{g.fillStyle=T[3];g.beginPath();g.moveTo(-5,-1.4);g.quadraticCurveTo(0,1.4,5,-1.4);g.quadraticCurveTo(2,1.8,0,5);g.quadraticCurveTo(-2,1.8,-5,-1.4);g.fill()},.05);g.restore();
    chainEyes(g,ax,c,{a:.68,b:.34,r:7,k:.86,iris:['#c8321f','#ffb347'],lid:T[5]});
    for(const s of[-1,1])ax.on(g,s*.66,.78,7.2,()=>lines(1.2,T[3],g=>{g.moveTo(-2.6,.5-s*.6);g.lineTo(2.6,.5+s*.6)})(g));
    ax.on(g,0,-.16,13.2,()=>{g.fillStyle=T[5];for(const s of[-1,1]){g.beginPath();g.ellipse(s*1.500,-1.4,.5,.7,0,0,TAU);g.fill()}lines(.65,T[5],g=>{g.moveTo(-3.4,1.200);g.quadraticCurveTo(0,3.200,3.4,1.200)})(g);g.fillStyle='#fff';for(const s of[-1,1]){g.beginPath();g.moveTo(s*2.7,1.500);g.lineTo(s*2.2,3.500);g.lineTo(s*1.600,2);g.fill()}},0);
    // the beard
    if(face>-.2){const q=blob(H(8,1.4,-4.4),H(9,1,-8),H(6.5,w(2)*.8,-11.5),H(6,-1,-7),H(6,-1.4,-4.6),H(7,0,-4),H(8,1.4,-4.4));paint(q,T[3],T[4])}
    fin(front);if(face<=.05)crest();
  }
};
PETS.naga={en:'Naga',th:'พญานาค',like:'snake',group:'magic',home:PETS.snake.home,eats:PETS.snake.eats,make:(x,y)=>new Chain(x,y,NAGA),acts:[['swat','Spray water','พ่นน้ำ'],...PETS.snake.acts.slice(1)]};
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
  // an uneven stone; n picks its shape
  const rock=(g,x,y,z,r,h,top,side,n=1)=>{const[a,b]=P(x,y,z+h),[,d]=P(x,y,z),m=11,q=i=>{const u=i/m*TAU,k=r*(.93+.09*Math.sin(i*2.7+n*1.9));return[Math.cos(u)*k,Math.sin(u)*k*S]},lay=(p,c)=>{for(let i=0;i<m;i++){const s=q(i),e=q(i+1),v=[a+(s[0]+e[0])/2,c+(s[1]+e[1])/2],w=q((i+1)%m),y2=q((i+2)%m);if(!i)p.moveTo(...v);p.quadraticCurveTo(a+w[0],c+w[1],a+(w[0]+y2[0])/2,c+(w[1]+y2[1])/2)}p.closePath()};
    const l=new Path2D(),t=new Path2D();for(let i=0;i<=4;i++)lay(l,lerp(d,b,i/4));lay(t,b);g.strokeStyle=LN;g.lineWidth=2.2;g.stroke(l);g.fillStyle=side;g.fill(l);g.fillStyle=top;g.fill(t)};
  const water=(g,r,c,c2,bank,bank2,ph)=>{shade(g,r+6,(r+6)*S,2);if(bank)board(g,0,0,-3,r+5,3,bank,bank2);const p=new Path2D();p.ellipse(0,0,r,r*S,0,0,TAU);g.fillStyle=c2;g.fill(p);g.save();g.clip(p);g.fillStyle=c;g.beginPath();g.ellipse(0,3.5,r,r*S,0,0,TAU);g.fill();g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=1.1;g.beginPath();for(let i=0;i<7;i++){const x=-r*.7+(i*29%(r*1.4))+Math.sin(ph+i)*2.5,y=-r*.4+(i*17%(r*.95));g.moveTo(x-4,y);g.quadraticCurveTo(x,y-1.8,x+4,y)}g.stroke();g.restore();ink(g,p)};
  const lily=(g,x,y,r,flower)=>{const[a,b]=P(x,y,.5),p=new Path2D();p.moveTo(a,b);p.ellipse(a,b,r,r*S,0,.5,TAU-.1);p.closePath();g.fillStyle='#6fb04a';g.fill(p);ink(g,p,.9);if(flower){g.fillStyle=flower;g.strokeStyle=LN;g.lineWidth=.6;for(let i=0;i<5;i++){g.beginPath();g.ellipse(a-1+Math.cos(i*1.257)*2,b-2+Math.sin(i*1.257)*1.4,1.9,1.4,i*1.257,0,TAU);g.fill();g.stroke()}g.fillStyle='#f8cf62';g.beginPath();g.arc(a-1,b-2,1.1,0,TAU);g.fill()}};
  const straw=(g,a,b,r)=>{g.strokeStyle='#cf9f35';g.lineWidth=.9;g.beginPath();for(let i=0;i<34;i++){const u=i*2.4,k=Math.sqrt(i/34)*r,x=a+Math.cos(u)*k,y=b+Math.sin(u)*k*S,v=i*1.7;g.moveTo(x,y);g.lineTo(x+Math.cos(v)*4.5,y+Math.sin(v)*2)}g.stroke()};
  const rnd=(a,b)=>a+Math.random()*(b-a);
  const KINDS={
    cat:{en:'cat condo',th:'คอนโดแมว',w:92,h:100,up:72,body:[-34,-62,34,22],spots:{floor:[5,8,5],mid:[15,2,33],top:[-11,-2,61]},door:'floor',rim:'top',
      hop:.6,quiet:'top',
      plan:(s,q,r)=>s==='floor'?r<.7?[['scratch',rnd(2,3.4)],['watch',rnd(1.5,3)]]:[['watch',rnd(2,5)]]:s==='mid'?r<.55?[['bat',rnd(1.6,3.2)],['watch',rnd(1.5,3)]]:r<.85?[['groom',3],['watch',2]]:[['watch',rnd(3,6)]]:q||r<.55?[['groom',2.8],['sleep',q?rnd(40,80):rnd(14,26)],['stretch',1.3],['watch',2]]:[['watch',rnd(3,6)]],
      back(g,t){
        shade(g,38,24,3);board(g,0,0,0,34,5,'#6cb6ac','#3f857c','#8fd0c6');post(g,-13,-5,5,58,4.6);post(g,17,-3,5,29,4.2);
        board(g,15,0,29,18,4,'#f7ead2','#d6b98c','#e8cfa4');
        // the nest on top: back of its edge, then the cushion
        board(g,-11,-4,56,19,4,'#6cb6ac','#3f857c');const r=ring(g,-11,-4,60,19,5,4,'#8fd0c6','#4f998f',false);g.fillStyle=r.c1;g.fill(r.top);ink(g,r.edge,.9);
        // toy on a string
        const o=P(6,3,57),L=17,x=o[0]+Math.sin(t)*L,y=o[1]+Math.cos(t)*L;g.strokeStyle='#5a4a44';g.lineWidth=.8;g.beginPath();g.moveTo(...o);g.lineTo(x,y);g.stroke();
        const b=new Path2D();b.arc(x,y+2.6,3.5,0,TAU);g.fillStyle='#ef6f6a';g.fill(b);g.fillStyle='#f7a49a';g.beginPath();g.arc(x-1,y+1.4,1.2,0,TAU);g.fill();ink(g,b,.9)},
      front(g){const r=ring(g,-11,-4,60,19,5,4,'#8fd0c6','#4f998f',true);g.fillStyle=r.c2;g.fill(r.side);ink(g,r.out,.9);g.fillStyle=r.c1;g.fill(r.top);ink(g,r.edge,.9)}},
    dog:{en:'dog bed',th:'ที่นอนหมา',w:92,h:72,up:40,body:[-33,-24,33,24],spots:{bed:[0,0,3]},door:'bed',rim:'bed',hop:0,plan:(s,q)=>[['circle',2.3],['sleep',q?rnd(50,90):rnd(14,28)],['stretch',1.3],['watch',rnd(3,6)],['groom',2.8],['watch',rnd(2,4)]],
      back(g){
        shade(g,36,24,4);const[a,b]=P(0,0,0),f=new Path2D();f.ellipse(a,b-2,31,31*S,0,0,TAU);g.fillStyle='#f6e6cb';g.fill(f);ink(g,f);
        g.save();g.clip(f);g.fillStyle='#e6cfa8';for(const[x,y]of[[-10,-3],[9,-6],[0,5],[-17,6],[17,4]]){g.beginPath();g.ellipse(x,y,2.2,1.8,0,0,TAU);for(const d of[-2.4,0,2.4]){g.moveTo(x+d+.9,y-2.8+Math.abs(d)*.3);g.arc(x+d,y-2.8+Math.abs(d)*.3,.9,0,TAU)}g.fill()}g.restore();
        const r=ring(g,0,0,0,33,8,6,'#7d9fd0','#5478ab',false);g.fillStyle=r.c1;g.fill(r.top);ink(g,r.edge)},
      front(g){const r=ring(g,0,0,0,33,8,6,'#7d9fd0','#5478ab',true);g.fillStyle=r.c2;g.fill(r.side);ink(g,r.out);g.fillStyle=r.c1;g.fill(r.top);ink(g,r.edge);
        // name plate with a bone
        const y=33*S+.4;g.fillStyle='#fffaf0';g.strokeStyle=LN;g.lineWidth=.7;const p=new Path2D();p.roundRect(-7,y-4,14,6,2);g.fill(p);g.stroke(p);g.fillStyle='#c98a4b';g.beginPath();g.rect(-3,y-1.8,6,1.6);for(const x of[-3.4,3.4])for(const d of[-1,1]){g.moveTo(x+1.1,y-1+d);g.arc(x,y-1+d,1.1,0,TAU)}g.fill()}},
    /* wheel, water, trees... : plan(spot, quiet, r) gives what to do on a spot; r is a random number from 0 to 1 */
    wheel:{en:'running wheel',th:'จักรวิ่ง',w:128,h:100,up:62,body:[-46,-54,46,24],spots:{run:[-14,0,5],floor:[31,8,4]},door:'floor',rim:'run',hop:.75,
      plan:(s,q,r)=>s==='run'?[['run',q?rnd(3,5):rnd(5,11)],['watch',1.5],['hop','floor']]:q||r<.4?[['circle',1.4],['sleep',q?rnd(40,80):rnd(12,22)],['stretch',1.3]]:r<.7?[['groom',2.8]]:[['watch',rnd(2,4)]],
      back(g,t,ph){shade(g,50,24,4);board(g,0,0,0,46,4,'#e9c98f','#b98a4c','#f3dcae');
        // wood shavings to sleep on
        g.fillStyle='#f8ecd0';g.strokeStyle='#cfa869';g.lineWidth=.6;{const[a,b]=P(31,8,4);g.beginPath();g.ellipse(a,b,15,9,0,0,TAU);g.fill();g.beginPath();for(let i=0;i<22;i++){const u=i*2.4,r=3+(i*37%11);const x=a+Math.cos(u)*r,y=b+Math.sin(u)*r*.6;g.moveTo(x,y);g.quadraticCurveTo(x+2,y-1.6,x+3.4,y+.2)}g.stroke()}
        const R=31,c=P(-14,-9,35),f=P(-14,9,35);g.strokeStyle=LN;g.lineWidth=5;g.beginPath();const l=P(-31,-9,3),m=P(5,-9,3);g.moveTo(...l);g.lineTo(...c);g.lineTo(...m);g.stroke();g.strokeStyle='#8f9bb0';g.lineWidth=3;g.stroke();
        const e=new Path2D();e.ellipse(c[0],c[1],R,R*C,0,0,TAU);g.fillStyle='#dff1f4';g.fill(e);ink(g,e);
        g.strokeStyle='#8cc3cf';g.lineWidth=1.5;g.beginPath();for(let i=0;i<8;i++){const a=ph+i/8*TAU;g.moveTo(...c);g.lineTo(c[0]+Math.cos(a)*R*.96,c[1]+Math.sin(a)*R*C*.96)}g.stroke();
        // the running floor with its rungs
        const w=new Path2D();w.ellipse(c[0],c[1],R,R*C,0,0,Math.PI);w.lineTo(f[0]-R,f[1]);w.ellipse(f[0],f[1],R,R*C,0,Math.PI,0,true);w.closePath();g.fillStyle='#a9d6de';g.fill(w);g.strokeStyle='#5f9fae';g.lineWidth=1;g.beginPath();for(let i=0;i<16;i++){const a=(ph+i/16*TAU)%TAU;if(Math.sin(a)<.05)continue;const x=Math.cos(a)*R,y=Math.sin(a)*R*C;g.moveTo(c[0]+x,c[1]+y);g.lineTo(f[0]+x,f[1]+y)}g.stroke();ink(g,w)},
      front(g){const R=31,f=P(-14,9,35);g.strokeStyle=LN;g.lineWidth=5;const e=new Path2D();e.ellipse(f[0],f[1],R,R*C,0,0,TAU);g.stroke(e);g.strokeStyle='#ef8f6a';g.lineWidth=3;g.stroke(e)}},
    pond:{en:'pond',th:'บ่อน้ำ',w:132,h:96,up:52,body:[-52,-34,52,34],spots:{water:[-6,6,0],pad:[27,-5,6]},water:['water'],swim:[12,7],door:'water',hop:.55,
      plan:(s,q,r)=>s==='water'?q||r<.2?[['swim',3],['doze',q?rnd(40,80):rnd(12,20)]]:[['swim',rnd(6,13)],['watch',rnd(1.5,3)]]:q||r<.45?[['groom',2.6],['sleep',q?rnd(40,80):rnd(12,22)],['stretch',1.3]]:[['watch',rnd(3,6)]],
      back(g,t,ph){water(g,46,'#7cc4dc','#4d9dbd','#9cc46a','#6c9a42',ph);
        for(const[x,h]of[[-38,20],[-33,28],[-28,17]]){const a=P(x,-22,0),b=P(x+Math.sin(ph*.8+x)*1.4,-22,h);g.strokeStyle='#4f7f35';g.lineWidth=1.8;g.beginPath();g.moveTo(...a);g.quadraticCurveTo(a[0]-1,(a[1]+b[1])/2,...b);g.stroke();g.strokeStyle=LN;g.lineWidth=4.6;g.beginPath();g.moveTo(...b);g.lineTo(b[0],b[1]+6);g.stroke();g.strokeStyle='#8a5530';g.lineWidth=3;g.stroke()}
        rock(g,27,-5,0,17,5,'#b9bdb4','#858a80');lily(g,-30,16,8);lily(g,8,24,6,'#f48fb1')}},
    onsen:{en:'hot spring',th:'ออนเซ็น',w:132,h:96,up:52,body:[-52,-34,52,34],spots:{water:[-6,4,0],pad:[28,-5,6]},water:['water'],swim:[8,4],door:'water',hop:.25,
      plan:(s,q,r)=>s==='water'?r<.55||q?[['watch',2],['doze',q?rnd(50,90):rnd(16,30)]]:[['swim',rnd(4,7)],['watch',rnd(3,6)]]:[['groom',2.6],['watch',rnd(2,4)]],
      back(g,t,ph){water(g,44,'#a5dcd6','#5fa9a6','#8b8f8c','#60645f',ph);for(let i=0;i<15;i++){const a=i/15*TAU+.2,x=Math.cos(a)*46,y=Math.sin(a)*46;if(Math.sin(a)<.96)rock(g,x,y,-1,6+(i*5%3),5+(i*7%4),i%2?'#a9ada9':'#969a97','#6f736f',i)}
        rock(g,28,-5,0,16,5,'#b4b8b2','#7b7f7a');for(const[x,y]of[[-30,14],[-24,20],[12,24]]){const[a,b]=P(x,y,1);g.beginPath();g.arc(a,b,3,0,TAU);g.fillStyle='#f5a63a';g.strokeStyle=LN;g.lineWidth=.8;g.fill();g.stroke();g.fillStyle='#5f9a3a';g.fillRect(a-.6,b-3.6,1.6,1.2)}
        // steam
        g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=2;g.beginPath();for(const x of[-34,-6,18]){const s=Math.sin(ph+x)*2;g.moveTo(x,-22);g.bezierCurveTo(x+5+s,-28,x-5-s,-34,x+2,-41)}g.stroke()}},
    perch:{en:'bird stand',th:'คอนนก',w:96,h:92,up:60,body:[-36,-42,36,22],spots:{bar:[0,0,35],floor:[12,9,5]},door:'floor',hop:.6,quiet:'bar',
      plan:(s,q,r)=>s==='bar'?q||r<.4?[['groom',2.8],['sleep',q?rnd(40,80):rnd(14,24)],['flap',1.2]]:r<.7?[['call',1.8],['watch',2]]:[['flap',1.1],['watch',rnd(2,5)]]:r<.7?[['eat',rnd(2,4),-2.5],['watch',2]]:[['watch',rnd(2,4)]],
      back(g){shade(g,36,23,3);board(g,0,0,0,32,5,'#f2dfb6','#c29a5c','#e2c48c');g.fillStyle='#e0a83a';for(let i=0;i<14;i++){const[a,b]=P(-6+(i*13%17),-2+(i*7%13),5);g.beginPath();g.ellipse(a,b,1.1,.8,i,0,TAU);g.fill()}
        post(g,0,-4,5,31,3.4);const p=new Path2D();cone(p,[-27,0,32],3.6,[27,0,32],3.6);g.fillStyle='#8a5530';g.fill(p);g.save();g.clip(p);g.fillStyle='#a96d42';g.fillRect(-32,P(0,0,36)[1]-1,64,3.6);g.restore();ink(g,p);
        for(const s of[-1,1]){const[a,b]=P(s*27,0,37),q=new Path2D();q.moveTo(a-6,b-3);q.lineTo(a-4.6,b+4);q.lineTo(a+4.600,b+4);q.lineTo(a+6,b-3);q.closePath();g.fillStyle=s<0?'#6fb7dc':'#ef8f6a';g.fill(q);ink(g,q);const o=new Path2D();o.ellipse(a,b-3,6,2.6,0,0,TAU);g.fillStyle=s<0?'#c9ecf8':'#f3cf6a';g.fill(o);ink(g,o,.9)}}},
    tree:{en:'tree house',th:'บ้านต้นไม้',w:120,h:140,up:108,body:[-44,-92,44,22],spots:{floor:[8,10,4],low:[20,2,31],high:[-15,1,56]},door:'floor',hop:.6,quiet:'high',
      plan:(s,q,r)=>s==='floor'?[['watch',rnd(2,4)]]:s==='low'?r<.6?[['eat',rnd(2.5,5),Math.PI*.95],['watch',2]]:[['groom',2.6],['watch',rnd(2,4)]]:q||r<.55?[['groom',2.6],['sleep',q?rnd(40,80):rnd(14,26)],['stretch',1.3]]:[['watch',rnd(3,6)]],
      back(g){shade(g,40,25,3);board(g,0,0,0,37,4,'#a7cf72','#6c9a42','#bfe08c');
        const leaf=(l,c,c2)=>{const p=new Path2D();for(const[x,y,z,r]of l)ball(p,[x,y,z],r);g.strokeStyle=LN;g.lineWidth=2.4;g.stroke(p);cel(g,p,c,c2,-1.4,-2.6)};
        leaf([[-26,-10,84,14],[-6,-12,98,17],[14,-12,90,15],[24,-10,76,11],[-4,-10,82,16]],'#7fb84e','#558a30');
        const t=new Path2D();cone(t,[2,-7,3],8,[1,-7,40],6);cone(t,[1,-7,40],6,[-4,-9,78],4.4);cone(t,[1,-7,46],4,[18,-9,70],2.6);g.strokeStyle=LN;g.lineWidth=2.2;g.stroke(t);cel(g,t,'#a06a40','#774a28',-1.6,0);
        board(g,20,0,27,16,4,'#e2b77a','#ab7a40','#f0d09c');board(g,-15,-1,52,17,4,'#e2b77a','#ab7a40','#f0d09c');
        leaf([[36,-4,40,5],[39,-2,34,4]],'#8cc65a','#5f9738');leaf([[4,-3,37,4],[1,-2,42,4.4],[5,-3,46,3.4]],'#8cc65a','#5f9738')}},
    rocks:{en:'sunny rocks',th:'ลานหิน',w:124,h:90,up:48,body:[-46,-36,46,26],spots:{floor:[12,8,5],ledge:[-15,-4,21]},door:'floor',hop:.55,quiet:'ledge',
      plan:(s,q,r)=>q||r<.35?[['circle',1.5],['sleep',q?rnd(40,80):rnd(14,28)],['stretch',1.3],['watch',2]]:s==='ledge'&&r<.7?[['call',1.8],['watch',rnd(2,4)]]:r<.75?[['groom',2.8],['watch',2]]:[['watch',rnd(3,6)]],
      back(g){shade(g,46,29,4);rock(g,0,0,0,44,5,'#dcc79c','#a98f61',3);
        for(const[x,y,h]of[[-38,-16,12],[-33,-20,16],[37,-12,10],[33,-17,13]]){g.strokeStyle='#6c9a42';g.lineWidth=2;g.beginPath();for(const d of[-3,0,3]){const a=P(x,y,4),b=P(x+d*1.6,y,4+h-Math.abs(d));g.moveTo(...a);g.quadraticCurveTo(a[0],b[1]+3,...b)}g.stroke()}
        rock(g,-15,-5,5,24,16,'#cbb78f','#97804f',8);rock(g,33,8,4,6,5,'#cbb78f','#97804f',2)}},
    ice:{en:'ice floe',th:'ก้อนน้ำแข็ง',w:128,h:90,up:46,body:[-48,-34,48,30],spots:{floor:[12,6,6],block:[-17,-5,21]},door:'floor',hop:.55,quiet:'floor',
      plan:(s,q,r)=>s==='floor'&&r<.45&&!q?[['eat',rnd(2.5,4.5),-.25],['watch',2]]:q||r<.6?[['groom',2.4],['sleep',q?rnd(40,80):rnd(12,24)],['stretch',1.2]]:[['flap',1.2],['watch',rnd(2,5)]],
      back(g,t,ph){water(g,46,'#6fb6d8','#3f86b0',null,null,ph);rock(g,0,0,0,40,6,'#f4fbff','#b4d8ea',5);rock(g,-17,-6,6,20,15,'#ffffff','#bfdfee',9);
        // a hole with a fish looking out
        const[a,b]=P(29,-2,6),h=new Path2D();h.ellipse(a,b,8,5,0,0,TAU);g.fillStyle='#3f86b0';g.fill(h);ink(g,h,.9);const f=new Path2D();f.ellipse(a,b-2,3,4,0,0,TAU);g.fillStyle='#f0a04b';g.fill(f);ink(g,f,.8);g.fillStyle=LN;for(const s of[-1,1]){g.beginPath();g.arc(a+s*1.4,b-3,.6,0,TAU);g.fill()}}},
    hay:{en:'hay bed',th:'คอกฟาง',w:128,h:92,up:44,body:[-48,-30,48,28],spots:{bed:[-6,4,3]},door:'bed',rim:'bed',hop:0,
      plan:(s,q,r)=>q||r<.3?[['circle',1.6],['sleep',q?rnd(50,90):rnd(14,28)],['stretch',1.3],['watch',2]]:r<.75?[['eat',rnd(3,6),-.35],['watch',rnd(2,4)]]:[['groom',2.6],['watch',rnd(2,5)]],
      back(g){shade(g,46,28,4);
        for(const z of[9,17]){const p=new Path2D(),a=P(-42,-24,z),b=P(42,-24,z);p.rect(a[0],a[1]-2,b[0]-a[0],4);g.fillStyle='#d9a566';g.fill(p);ink(g,p)}for(const x of[-40,-13,13,40]){const p=new Path2D(),a=P(x,-24,23),b=P(x,-24,0);p.roundRect(a[0]-2.8,a[1],5.6,b[1]-a[1],2);g.fillStyle='#e8bb7f';g.fill(p);ink(g,p)}
        const f=new Path2D(),[a,b]=P(-4,2,0);f.ellipse(a,b-1,36,36*S,0,0,TAU);g.fillStyle='#f4d679';g.fill(f);ink(g,f);straw(g,a,b,30);
        const r=ring(g,-4,2,0,38,8,4,'#f7dd8b','#d2a63e',false);g.fillStyle=r.c1;g.fill(r.top);ink(g,r.edge);
        // feeding tub
        const[c,d]=P(31,-9,0),q=new Path2D();q.moveTo(c-11,d-12);q.lineTo(c-8.500,d+1);q.quadraticCurveTo(c,d+4.500,c+8.500,d+1);q.lineTo(c+11,d-12);q.closePath();g.fillStyle='#d8574a';g.fill(q);ink(g,q);const o=new Path2D();o.ellipse(c,d-12,11,5,0,0,TAU);g.fillStyle='#8cc65a';g.fill(o);ink(g,o);g.strokeStyle='#5f9738';g.lineWidth=1.2;g.beginPath();for(let i=0;i<7;i++){const x=c-7+i*2.300;g.moveTo(x,d-11);g.lineTo(x+(i%2?1.6:-1.2),d-16-(i*5%3))}g.stroke()},
      front(g){const r=ring(g,-4,2,0,38,8,4,'#f7dd8b','#d2a63e',true);g.fillStyle=r.c2;g.fill(r.side);ink(g,r.out);g.fillStyle=r.c1;g.fill(r.top);ink(g,r.edge);g.strokeStyle='#b98a26';g.lineWidth=.8;g.beginPath();for(let i=0;i<15;i++){const a=.2+i*.195,x=-4+Math.cos(a)*34,y=2*S+Math.sin(a)*34*S-3;g.moveTo(x-2,y);g.lineTo(x+2.4,y+(i%2?1.600:-1.600))}g.stroke()}},
    burrow:{en:'carrot patch',th:'สวนแครอต',w:120,h:84,up:44,body:[-44,-32,44,26],spots:{grass:[9,8,3],mound:[-15,-5,20]},door:'grass',hop:.5,quiet:'grass',
      plan:(s,q,r)=>s==='grass'&&!q&&r<.6?[['eat',rnd(2.5,5),-.3],['watch',2]]:q||r<.75?[['groom',2.8],['sleep',q?rnd(40,80):rnd(12,24)],['stretch',1.3]]:[['watch',rnd(2,5)]],
      back(g){shade(g,43,27,3);board(g,0,0,0,41,3,'#a7cf72','#8a5f38','#bfe08c');
        const[a,b]=P(-15,-5,3),p=new Path2D();p.moveTo(a-24,b+4);p.bezierCurveTo(a-23,b-20,a-10,b-17,a,b-17);p.bezierCurveTo(a+12,b-17,a+22,b-18,a+24,b+4);p.ellipse(a,b+4,24,9,0,0,Math.PI);cel(g,p,'#93c25c','#6c9a42',-1,-3);ink(g,p);
        const h=new Path2D();h.ellipse(a+3,b+3,9,8,0,0,TAU);g.fillStyle='#b07c4c';g.fill(h);ink(g,h,.9);const i=new Path2D();i.ellipse(a+3,b+4,6.4,6,0,0,TAU);g.fillStyle='#4a2f22';g.fill(i);
        for(const[x,y]of[[27,-14],[33,-5],[31,5]]){const[c,d]=P(x,y,3),q=new Path2D();q.moveTo(c-3,d-5);q.quadraticCurveTo(c,d-8,c+3,d-5);q.lineTo(c+1.6,d+1);q.lineTo(c-1.6,d+1);q.closePath();g.strokeStyle='#4f8a2c';g.lineWidth=1.8;g.beginPath();for(const u of[-3,0,3]){g.moveTo(c,d-6);g.lineTo(c+u,d-13+Math.abs(u)*.5)}g.stroke();g.fillStyle='#f08a34';g.fill(q);ink(g,q,.9);g.fillStyle='#7a5231';g.beginPath();g.ellipse(c,d+1,5,2,0,0,TAU);g.fill()}}}
  };
  return KINDS;
})();
/* back and front are two canvases the host has placed under and over the pet */
function createHome(back,front,pilot){
  for(const c of[back,front])c.style.cssText+=';position:fixed;left:0;top:0;margin:0;pointer-events:none;display:none';
  let kind=null,K=null,x=0,y=0,k=2,live=false,spot=null,steps=[],st=null,ang=0,av=0,drawn=0,away=0,lx=0,ly=0,rx=null,ry=null,flip=0,ph=0,swimA=0,wet=false;
  const pickOf=l=>l[Math.floor(Math.random()*l.length)];
  const at=n=>{const s=K.spots[n];return[(x+s[0]*k)/k,(y+(s[1]*S-s[2]*C)*k)/(S*k)]};
  const place=()=>{for(const c of[back,front])c.style.transform=`translate(${Math.round(x-K.w/2*k)}px,${Math.round(y-K.up*k)}px)`};
  const paint=(c,f)=>{const r=Math.min(devicePixelRatio||1,3),w=Math.ceil(K.w*k*r),h=Math.ceil(K.h*k*r);if(c.width!==w||c.height!==h){c.width=w;c.height=h;c.style.width=w/r+'px';c.style.height=h/r+'px'}
    const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.setTransform(r*k,0,0,r*k,K.w/2*k*r,K.up*k*r);g.lineJoin=g.lineCap='round';f(g)};
  // while nobody is inside, the front edge belongs to the picture behind the pet
  let inside=false;const under=()=>paint(back,g=>{K.back(g,ang,ph);if(!inside&&K.front)K.front(g)});
  const draw=()=>{under();if(K.front)paint(front,g=>K.front(g));back.style.display='block';place()};
  const edge=v=>{if(v===inside)return;inside=v;under();front.style.display=v?'block':'none'};
  // water hides whatever is below its surface: cut the pet's own picture there
  const dip=d=>{const st=pilot.canvas.style;if(!d){if(wet){wet=false;st.clipPath=''}return}wet=true;const b=pilot.cat.box,s=pilot.scale,X=b.w/2*s,Y=(b.up-d*C)*s,a=24*s;st.clipPath=`path('M0 0H${b.w*s}V${Y.toFixed(1)}H${X+a}A${a} ${(a*.3).toFixed(1)} 0 0 1 ${X-a} ${Y.toFixed(1)}H0Z')`};
  const inWater=n=>K.water&&K.water.includes(n),deep=cat=>Math.max(1.5,Math.min(cat.P.hipZ,cat.P.chZ)-1.5);
  const splash=cat=>{cat.fx=cat.fx.filter(e=>e.k!=='dust');for(let i=0;i<9;i++){const a=i/9*TAU;cat.fx.push(fxAt('bubble',cat.x+Math.cos(a)*9,cat.y+Math.sin(a)*6,deep(cat)+2,.7,{vx:Math.cos(a)*18,vy:Math.sin(a)*10,vz:26,r:1.4+i%3*.5}))}};
  const go=(...l)=>steps.push(...l);
  /* what to do next */
  const think=()=>{
    const quiet=away>18,names=Object.keys(K.spots);
    if(spot&&names.length>1&&Math.random()<(quiet&&spot===K.quiet?.12:K.hop))go(['hop',quiet&&K.quiet&&spot!==K.quiet?K.quiet:pickOf(names.filter(s=>s!==spot))]);
    go(...K.plan(steps.length?steps[0][1]:spot,quiet,Math.random()));
  };
  const guide=(dt,cat,m)=>{
    if(cat.mode==='hang'){edge(false);dip(0);cat.nod=cat.flap=0;cat.doze=false;spot=null;steps=[];st=null;rx=m.x;ry=m.y;return}
    // the real pointer, in the pet's units
    const mx=m.x,my=m.y,moved=rx!=null&&Math.hypot(mx-rx,my-ry)>.4;rx=mx;ry=my;away=moved?0:away+dt;
    const real=Math.atan2(my-cat.y,mx-cat.x),near=Math.hypot(mx-cat.x,my-cat.y),look=(a,d=24)=>{m.x=cat.x+Math.cos(a)*d;m.y=cat.y+Math.sin(a)*d};
    m.moved=false;cat.idle=0;cat.hold=false;cat.nod=cat.flap=0;cat.doze=false;
    if(!st){if(!steps.length)think(cat);const s=steps.shift();st={n:s[0],a:s[1],b:s[2],t:0}}
    st.t+=dt;const done=()=>{st=null},n=st.n,fixed=spot&&cat.mode!=='leap'&&!st.up;
    if(fixed&&n!=='run'){const p=at(spot),w=inWater(spot);if(w){const d=deep(cat);dip(d);p[0]+=Math.cos(swimA)*K.swim[0];p[1]+=Math.sin(swimA)*K.swim[1]+d*C/S}else dip(0);cat.x+=(p[0]-cat.x)*Math.min(1,dt*10);cat.y+=(p[1]-cat.y)*Math.min(1,dt*10);if(n!=='circle')cat.v=0}
    // knocked over or rolled: let it finish, watching the pointer
    if(['dizzy','fall','roll'].includes(cat.mode)){look(real);return}
    if(n==='hop'||n==='walk'){
      const p=at(st.a);m.x=p[0];m.y=p[1];const d=Math.hypot(p[0]-cat.x,p[1]-cat.y);
      if(n==='walk'){if(cat.mode==='sit'||cat.mode==='sleep')cat.set('follow');if(d<44||st.t>9){st.n='hop';st.t=0}return}
      if(cat.mode==='leap')return;
      if(st.up){cat.sw=null;spot=st.a;cat.x=p[0];cat.y=p[1];cat.v=0;cat.plant();cat.set('sit');edge(spot===K.rim);if(inWater(spot)){swimA=Math.PI/2;cat.y+=deep(cat)*C/S;cat.plant();splash(cat)}look(real);done();return}
      if(cat.mode!=='crouch'){edge(false);dip(0);cat.sw=null;cat.set('crouch');return}
      if(cat.mt>.32){const h=10+Math.max(0,cat.y-p[1])*.35+d*.08;cat.lp={x0:cat.x,y0:cat.y,x1:p[0],y1:p[1],T:.3+d*.003,h};if(d>4)cat.th=Math.atan2(p[1]-cat.y,p[0]-cat.x);dip(0);cat.set('leap');st.up=true}
      return}
    if(near<17&&m.speed>12){m.x=mx;m.y=my}else{look(real);m.speed=0}
    if(n==='sleep'){
      if(!st.on){st.on=true;cat.set('sleep');cat.sleepAt=[m.x,m.y]}
      else if(cat.mode!=='sleep'||st.t>st.a)done();
      return}
    if(n==='stretch'){if(!st.on){st.on=true;cat.set('stretch')}else if(cat.mode!=='stretch')done();return}
    if(cat.mode==='sleep')cat.set('stretch');if(cat.mode==='stretch')return;
    if(n==='circle'){
      // round and round before lying down
      st.a0=st.a0??cat.th;if(cat.mode!=='follow')cat.set('follow');look(st.a0+st.t*5.4,31);if(st.t>st.a){cat.v=0;done()}return}
    if(n==='run'){
      // stay on the spot while the feet and the wheel turn
      const p=at(spot),dx=cat.x-p[0],dy=cat.y-p[1];cat.x=p[0];cat.y=p[1];for(const l of cat.legs){l.x-=dx;l.y-=dy}
      if(cat.mode!=='follow')cat.set('follow');cat.still=0;const e=Math.min(1,st.t/1.2,Math.max(0,(st.a-st.t)/.9));m.x=cat.x+29+e*36;m.y=cat.y;ph=(ph-cat.v*dt/26+TAU*9)%TAU;if(st.t>st.a){cat.v=0;done()}return}
    if(n==='doze'){ // afloat, eyes shut
      if(cat.mode!=='follow')cat.set('follow');cat.still=0;cat.v=0;if(moved&&near<30){done();return}cat.doze=st.t>.4;cat.th=wrap(cat.th+wrap(3-cat.th)*Math.min(1,dt*3));cat.plant();look(cat.th,24);cat.zz-=dt;if(cat.doze&&cat.zz<0){cat.zz=1.3;const h=cat.headPos;if(h)cat.fx.push(fxAt('z',h[0]+4,h[1],h[2]+9,2.4,{vx:5,vz:9}))}if(st.t>st.a)done();return}
    if(n==='swim'){
      swimA=(swimA+dt*.55)%TAU;if(cat.mode!=='follow')cat.set('follow');cat.still=0;cat.v=0;const a=Math.atan2(Math.cos(swimA)*K.swim[1],-Math.sin(swimA)*K.swim[0]);cat.th=wrap(cat.th+wrap(a-cat.th)*Math.min(1,dt*4));cat.plant();look(cat.th+clamp(wrap(real-cat.th),-.7,.7),24);if(st.t>st.a)done();return}
    if(cat.mode==='follow')cat.set('sit');
    if(n==='groom'){if(!st.on){st.on=true;cat.groomT=st.a}if(st.t>st.a)done()}
    else if(n==='eat'){cat.hold=true;const a=st.b;cat.th=wrap(cat.th+wrap(a-cat.th)*Math.min(1,dt*6));look(a);cat.nod=st.t>.5?.85+Math.sin(st.t*10)*.2:0;if(st.t>st.a)done()}
    else if(n==='call'){cat.nod=st.t>.3&&st.t<st.a-.3?-.8:0;cat.flap=cat.nod?1:0;if(st.t>st.a)done()}
    else if(n==='flap'){cat.flap=1;if(st.t>st.a)done()}
    else if(n==='scratch'||n==='bat'){
      // both paws in turn, at the post or at the toy
      const a=n==='bat'?Math.PI*.96:Math.PI*1.12;cat.hold=true;cat.th=wrap(cat.th+wrap(a-cat.th)*Math.min(1,dt*7));look(a);
      if(st.t>.45&&!cat.sw&&st.t<st.a){flip^=1;cat.sw={t:n==='bat'?0:.08,i:flip,hit:1,z:n==='bat'?9:15};if(n==='bat')st.hit=.24}
      if(st.hit&&(st.hit-=dt)<=0){st.hit=0;av-=5+Math.random()*3}
      if(st.t>st.a+.4)done()}
    else{ // watch; a pointer that comes close is worth a paw
      if(near<34&&moved&&!cat.sw&&Math.random()<dt*1.6){m.x=mx;m.y=my;cat.startSwat(m)}
      if(st.t>st.a)done()}
  };
  const step=(dt,cat,m)=>{guide(dt,cat,m);
    if(ang||av){av+=(-ang*62-av*1.5)*dt;ang+=av*dt;if(Math.abs(ang)+Math.abs(av)*.1<.012)ang=av=0;drawn+=dt;if(drawn>.03||!ang){drawn=0;under()}}
    else if(st&&(st.n==='run'||wet&&!cat.doze)){if(wet)ph+=dt;drawn+=dt;if(drawn>(wet?.09:.03)){drawn=0;under()}}};
  const api={
    get kind(){return kind},get live(){return live},get spot(){return spot},get doing(){return st&&st.n},get x(){return x},get y(){return y},
    has:n=>!!Homes[n],
    /* put the furniture down with its middle at (nx, ny) on the page */
    show(n,nx,ny){if(!Homes[n])return;if(live)api.call();kind=n;K=Homes[n];k=pilot.scale;ang=av=0;x=nx;y=ny;draw()},
    remove(){if(!kind)return;if(live)api.call();dip(0);inside=false;kind=K=null;back.style.display=front.style.display='none'},
    move(nx,ny){if(!kind)return;const dx=(nx-x)/k,dy=(ny-y)/(S*k);x=nx;y=ny;place();if(live&&spot)pilot.cat.shift(dx,dy)},
    hit(px,py){if(!kind)return false;const[a,b,c,d]=K.body;return px>x+a*k&&px<x+c*k&&py>y+b*k&&py<y+d*k},
    /* the pet moves in: from the pointer's hand straight to the nearest spot, or walking */
    stay(px,py){if(!kind)return;live=true;spot=null;st=null;away=0;rx=null;const c=pilot.cat;if(c.mode==='hang'){c.y-=c.alt*C/S;c.alt=0;c.plant();c.set('follow')}let n=K.door;if(px!=null){let best=1e9;for(const s in K.spots){const q=K.spots[s],d=Math.hypot(px-x-q[0]*k,py-y-(q[1]*S-q[2]*C-12)*k);if(d<best){best=d;n=s}}}
      steps=[[px!=null?'hop':'walk',n]];pilot.guide(step)},
    call(){if(!live)return;live=false;spot=null;st=null;steps=[];edge(false);dip(0);const c=pilot.cat;c.hold=false;c.sw=null;c.nod=c.flap=0;c.doze=false;if(['sit','sleep','crouch'].includes(c.mode))c.set('stretch');pilot.guide(null)},
    resize(){if(!kind)return;const o=k;k=pilot.scale;if(o!==k)draw();if(live&&spot&&!inWater(spot)){const p=at(spot),c=pilot.cat;c.shift(p[0]-c.x,p[1]-c.y)}}
  };
  return api;
}
/* ---------- toys: a ball to chase and a snack to eat ----------
   Uses the pilot's guide hook, so the pet runs to the toy with its own legs. The toy has one small canvas of its own,
   which exists on the screen only while there is a toy. */
const FETCH=/^(wolf|fox|seal|otter|ferret)$/;
function createPlay(canvas,pilot,area){
  const g=canvas.getContext('2d'),pics={};let toy=null,bw=0;
  canvas.style.cssText+=';position:fixed;left:0;top:0;margin:0;pointer-events:none;will-change:transform;display:none';
  const pic=id=>pics[id]||=Object.assign(new Image(),{src:'data:image/svg+xml,'+encodeURIComponent(baitSvg(id))});
  const end=()=>{if(!toy)return;toy=null;const c=pilot.cat;c.nod=0;canvas.style.display='none';pilot.guide(null)};
  const love=(c,n)=>{const h=c.headPos||[c.x??c.X,c.y??c.Y/S,14];for(let i=0;i<n;i++)c.fx.push(fxAt('heart',h[0]+(i-(n-1)/2)*7,h[1],h[2]+8+i%2*4,1.3,{vz:11}))};
  const place=c=>c instanceof Blade?[c.X,c.Y/S]:[c.x,c.y];
  const edges=()=>{const k=pilot.scale,a=area();return[14,a.top/(k*S)+14,a.w/k-14,a.bottom/(k*S)-6]};
  const begin=(k,x,y,o)=>{const c=pilot.cat;c.nod=0;toy={k,x,y,z:0,vx:0,vy:0,vz:0,r:0,t:0,st:'fly',mt:0,n:0,size:1,wait:0,...o};pic(pilot.pet);canvas.style.display='block';
    if(c.mode==='sleep'&&c instanceof Quad)c.set('stretch');c.dance=0;pilot.guide(guide)};
  const state=s=>{toy.st=s;toy.mt=0};
  const kick=(a,v)=>{toy.vx=Math.cos(a)*v;toy.vy=Math.sin(a)*v;toy.vz=70};

  function guide(dt,c,m){
    const T=toy,quad=c instanceof Quad,hand=[m.x,m.y],[l,t,r,b]=edges();
    if(c.mode==='hang'||!pilot.isShown()){end();return}
    T.t+=dt;T.mt+=dt;T.wait-=dt;
    // the toy flies, bounces and rolls to a stop
    if(T.st!=='carry'){
      T.vz-=300*dt;T.z+=T.vz*dt;
      if(T.z<=0){T.z=0;T.vz=T.vz<-28?-T.vz*.52:0;const f=Math.exp(-dt*(T.k==='ball'?1.5:9));T.vx*=f;T.vy*=f}
      T.x+=T.vx*dt;T.y+=T.vy*dt;T.r+=T.vx*dt/4.2;
      if(T.x<l||T.x>r){T.x=clamp(T.x,l,r);T.vx*=-.7}if(T.y<t||T.y>b){T.y=clamp(T.y,t,b);T.vy*=-.7}
    }
    const [x,y]=place(c),dx=T.x-x,dy=T.y-y,d=Math.hypot(dx,dy)||1,slow=Math.hypot(T.vx,T.vy)<70&&T.z<8;
    // aim a little past the toy: pets stop short of whatever they follow
    const goal=()=>{const k=quad?Math.min(15,d*.5):0;m.x=T.x+dx/d*k;m.y=T.y+dy/d*k;m.moved=T.st!=='eat'};
    const there=quad?d<29:c.near({x:T.x,y:T.y});
    if(T.t>16){end();return}
    if(T.st==='fly'){goal();
      if(T.k==='snack'){if(there&&T.z<1||T.mt>7&&d<70)state('eat')}
      else if(T.fetch){if(there&&slow){c.sw=null;state('carry')}}
      else if(there&&slow&&T.wait<0){if(T.n===3){love(c,3);state('done')}else{c.act('swat',m);state('hit')}}
    }else if(T.st==='hit'){goal();if(T.mt>.3){T.n++;T.wait=.5;kick(Math.atan2(dy,dx)+(Math.random()-.5)*1.2,120+Math.random()*50);state('fly')}}
    else if(T.st==='eat'){goal();if(quad)c.nod=Math.min(1,T.mt*4)*(.85+Math.sin(T.t*13)*.15);
      if(T.mt>.5+T.n*.65){T.n++;T.size=Math.max(0,1-T.n*.34);if(!quad)c.act('swat',m);for(let i=0;i<3;i++)c.fx.push(fxAt('dust',T.x,T.y,3,.4,{vx:(Math.random()-.5)*40,vy:(Math.random()-.5)*30,vz:16,r:1}));if(T.n===3){c.nod=0;love(c,3);state('done')}}}
    else if(T.st==='carry'){
      // back to the hand, which may be anywhere
      m.x=clamp(hand[0],l,r);m.y=clamp(hand[1],t,b);m.moved=true;const h=c.headPos||[x,y,10],f=(c.K.head||1)*9;T.x=h[0]+Math.cos(c.th)*f;T.y=h[1]+Math.sin(c.th)*f;T.z=Math.max(1,h[2]-7);
      if(Math.hypot(m.x-x,m.y-y)<40&&T.mt>.6||T.mt>9){T.vz=20;T.vx=Math.cos(c.th)*30;T.vy=Math.sin(c.th)*30;love(c,3);state('done')}
    }else if(T.mt>1.3){end();return}
    draw(c);
  }
  function draw(c){
    const T=toy,k=pilot.scale,r=Math.min(devicePixelRatio||1,3),W=26;
    if(bw!==k*r){bw=k*r;canvas.width=canvas.height=Math.ceil(W*k*r);canvas.style.width=canvas.style.height=canvas.width/r+'px'}
    canvas.style.zIndex=T.y>place(c)[1]-3?3:1;canvas.style.opacity=T.st==='done'?clamp((1.3-T.mt)*3,0,1):1;
    const ox=(T.x-W/2)*k,oy=(T.y*S-W+6)*k;canvas.style.transform=`translate(${ox}px,${oy}px)`;
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,canvas.width,canvas.height);g.setTransform(bw,0,0,bw,W/2*bw,(W-6)*bw);
    // high up, the toy leaves the little canvas; moving the canvas keeps it in view
    const up=T.z*C,lift=Math.max(0,up-6);if(lift)canvas.style.transform=`translate(${ox}px,${oy-lift*k}px)`;
    if(up-lift<7&&!lift&&T.size>0){g.fillStyle='rgba(20,25,25,.16)';g.beginPath();g.ellipse(0,0,4.4*T.size,2.6*T.size,0,0,TAU);g.fill()}
    g.translate(0,-(up-lift)-4);
    if(T.k==='snack'){const p=pic(pilot.pet),q=12*T.size;if(p.complete&&p.naturalWidth&&q>1)g.drawImage(p,-q/2,-q/2+(12-q)*.35,q,q);return}
    const [a,b,line]=T.look;g.rotate(T.r);g.beginPath();g.arc(0,0,4.2,0,TAU);g.strokeStyle='rgba(255,252,244,.8)';g.lineWidth=3.2;g.stroke();g.strokeStyle=LINE;g.lineWidth=1.8;g.stroke();g.fillStyle=a;g.fill();
    g.save();g.clip();g.fillStyle=b;g.strokeStyle=line;g.lineWidth=.9;
    if(T.wool){g.beginPath();for(const[i,j]of[[-3,1],[-1.200,1],[.8,1],[2.800,1],[-2,-1],[0,-1],[2,-1]]){g.moveTo(i*1.300-j*2,-5);g.quadraticCurveTo(i*1.300+j*2,0,i*1.300-j*2,5)}g.stroke()}
    else if(T.fetch){g.beginPath();g.arc(-5,0,4,-1.200,1.200);g.moveTo(5-4*Math.cos(1.200),4*Math.sin(1.200));g.arc(5,0,4,Math.PI-1.200,Math.PI+1.200);g.stroke()}
    else for(let i=0;i<3;i++){g.beginPath();g.moveTo(0,0);g.arc(0,0,5,i*TAU/3,i*TAU/3+TAU/6);g.fill()}
    g.restore();
  }
  return{get on(){return!!toy},get toy(){return toy},get scale(){return pilot.scale},kick(a,v){if(toy){kick(a,v);toy.wait=.6}},stop:end,
    // thrown from a point on the page to somewhere open
    ball(sx,sy){const id=pilot.pet,k=pilot.scale,[l,t,r,b]=edges(),x=clamp(sx/k,l,r),y=clamp(sy/(S*k),t,b),q=lerp(l,r,.12+Math.random()*.76),w=lerp(t,b,.2+Math.random()*.7),T=.95,fetch=PETS[id].kin==='dog'||FETCH.test(id),wool=PETS[id].kin==='cat';
      begin('ball',x,y,{vx:(q-x)/T,vy:(w-y)/T,vz:142,fetch,wool,look:fetch?['#d8e84a','#d8e84a','#ffffff']:wool?['#ef6f8a','#ef6f8a','#b8405c']:['#ffffff','#e8553f','#ffffff']})},
    snack(){const c=pilot.cat,[x,y]=place(c),[l,t,r,b]=edges();let q=x,w=y;for(let i=0;i<12;i++){const a=Math.random()*TAU,d=65+Math.random()*50;q=clamp(x+Math.cos(a)*d,l,r);w=clamp(y+Math.sin(a)*d,t,b);if(Math.hypot(q-x,w-y)>45)break}begin('snack',q,w,{z:34})}};
}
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
