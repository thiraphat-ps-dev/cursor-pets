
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
