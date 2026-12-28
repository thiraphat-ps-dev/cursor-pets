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
