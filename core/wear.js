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
