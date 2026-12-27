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
