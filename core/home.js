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
