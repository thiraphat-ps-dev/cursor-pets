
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
