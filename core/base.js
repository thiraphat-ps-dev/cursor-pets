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
