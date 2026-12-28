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
