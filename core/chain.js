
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
