'use strict';
const {PETS,GROUPS,WEAR,Homes,createPilot,createPlay,createHome}=CursorPets,box=()=>({w:innerWidth,h:innerHeight}),$=i=>document.getElementById(i);
const pilot=createPilot($('cat'),{size:box,scale:1.5,hidden:true,saver:true});
const play=createPlay($('toy'),pilot,()=>({w:innerWidth,top:0,bottom:innerHeight}));
// what a pet can wear, and what it has on; the settings file may hold anything
const slots=id=>PETS[id].kin?Object.keys(WEAR).filter(s=>s!=='body'||!PETS[id].bareBack):[];
const outfit=(id,all)=>{const o={},w=(all||{})[id]||{};for(const s of slots(id))if(typeof w[s]==='string'&&Object.hasOwn(WEAR[s],w[s]))o[s]=w[s];return o};
// friends keep to both sides of the pointer
let pals=[],size=1.5;
const clampTo=(v,b)=>Math.max(0,Math.min(b,v));
const together=()=>pals.forEach((p,i)=>p.pilot.move(clampTo(pilot.m.sx+(i?1:-1)*36*size,innerWidth),clampTo(pilot.m.sy+14*size,innerHeight)));
const invite=id=>{const c=document.createElement('canvas');$('cat').before(c);return{id,canvas:c,pilot:createPilot(c,{size:box,scale:size,pet:id,hidden:true,saver:true})}};
const everyone=f=>[pilot,...pals.map(p=>p.pilot)].forEach(f);
/* The home. The app keeps where it stands and whether the pet is in; this page only draws it.
   While it is being placed the window takes clicks, and the furniture sticks to the pointer. */
const home=createHome($('hback'),$('hfront'),pilot),homeOf=id=>PETS[id].home||PETS[id].kin;let placing=false;
const fit=(x,y)=>{const k=pilot.scale,w=54*k;return[Math.max(w,Math.min(innerWidth-w,x)),Math.max(Math.min(100*k,innerHeight/2),Math.min(innerHeight-28*k,y))]};
const hand=()=>fit(pilot.m.sx,pilot.m.sy+12*pilot.scale);
const leave=()=>{if(home.live){home.call();host.home({live:false})}};
const settle=h=>{
  if(!h||!home.has(homeOf(pilot.pet))){home.remove();return}
  const at=fit(h.x*innerWidth,h.y*innerHeight);
  if(!home.kind)home.show(homeOf(pilot.pet),...at);else if(home.x!==at[0]||home.y!==at[1])home.move(...at);
  if(h.live&&!home.live){play.stop();if(!pilot.isShown())pilot.enter(...at);home.stay()}else if(!h.live&&home.live)home.call();
};
pilot.opts.dropped=(x,y)=>{if(!home.kind||placing)return false;if(home.hit(x,y+20)||home.hit(x,y+60)){home.stay(x,y+30);host.home({live:true});return true}leave();return false};
let held=false;
addEventListener('pointerdown',e=>{held=placing&&e.button===0});
addEventListener('pointerup',e=>{if(!placing)return;if(e.button===2){host.home({cancel:true});return}if(!held)return;held=false;
  pilot.m.sx=e.clientX;pilot.m.sy=e.clientY;const[x,y]=hand();host.home({x:x/innerWidth,y:y/innerHeight})});
addEventListener('contextmenu',e=>e.preventDefault());
const on={
  conf(c){
    if(c.pet!==pilot.pet)play.stop();
    if(c.pet!==pilot.pet)home.remove();
    size=c.scale;pilot.setPet(c.pet);
    const ids=(Array.isArray(c.pals)?c.pals:[]).filter(id=>Object.hasOwn(PETS,id)).slice(0,2);
    for(const p of pals)if(!ids.includes(p.id)){p.pilot.stop();p.canvas.remove()}
    const came=ids.some(id=>!pals.some(p=>p.id===id));
    pals=[...new Set(ids)].map(id=>pals.find(p=>p.id===id)||invite(id));
    pilot.setWear(outfit(pilot.pet,c.wear));for(const p of pals)p.pilot.setWear(outfit(p.id,c.wear));
    everyone(p=>{if(p.scale!==size*(PETS[p.pet].size||1))p.setScale(size);if(c.on)p.start()});
    for(const k of['leap','drag','wheel','shake'])pilot.opts[k]=c[k];
    if(came&&pilot.isShown())together();
    if(placing){home.resize();return}
    settle(c.on&&c.here?c.home:null);home.resize();
  },
  // start or stop placing the home
  place(v){placing=v;held=false;play.stop();home.remove();document.body.classList.toggle('placing',v);
    if(v){$('tip').textContent=CursorPets.lang==='th'?'คลิกเพื่อวางบ้าน · คลิกขวาเพื่อยกเลิก':'Click to put it here · right-click to cancel';home.show(homeOf(pilot.pet),...hand())}},
  move(x,y){pilot.move(x,y);together();if(placing)home.move(...hand())},
  // at home, only a press on the pet itself counts
  press(){const m=pilot.m;if(placing)return;if(home.live){const k=pilot.scale,c=pilot.cat;if(Math.hypot(m.sx-c.x*k,m.sy-(c.y*CursorPets.S-10)*k)>20*k)return}pilot.press(m.sx,m.sy)},
  release:()=>pilot.release(),
  wheel:d=>pilot.wheel(d),
  act(n){play.stop();n==='dance'?everyone(p=>p.act(n)):pilot.act(n)},
  play(n){if(!pilot.isShown()||placing)return;play.stop();leave();n==='ball'?play.ball(pilot.m.sx,pilot.m.sy):play.snack()},
  // the window moved to another display: walk in again from its edge
  home(){play.stop();home.remove();everyone(p=>p.hide())},
  hide(){play.stop();home.remove();everyone(p=>{p.hide();p.stop()})}
};
host.on((k,...a)=>on[k]&&on[k](...a));
CursorPets.lang=(navigator.language||'').startsWith('th')?'th':'en';
const order=Object.keys(GROUPS);
host.ready(Object.fromEntries(Object.entries(PETS).sort((a,b)=>order.indexOf(a[1].group)-order.indexOf(b[1].group)).map(([id,p])=>[id,{en:p.en,th:p.th,group:GROUPS[p.group],acts:p.acts,slots:slots(id),home:home.has(homeOf(id))?[Homes[homeOf(id)].en,Homes[homeOf(id)].th]:null}])),
  Object.fromEntries(Object.entries(WEAR).map(([s,l])=>[s,Object.entries(l).map(([k,w])=>[k,w.en,w.th])])));
