'use strict';
const {PETS,GROUPS,WEAR,createPilot,createPlay}=CursorPets,box=()=>({w:innerWidth,h:innerHeight}),$=i=>document.getElementById(i);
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
const on={
  conf(c){
    if(c.pet!==pilot.pet)play.stop();
    size=c.scale;pilot.setPet(c.pet);
    const ids=(Array.isArray(c.pals)?c.pals:[]).filter(id=>Object.hasOwn(PETS,id)).slice(0,2);
    for(const p of pals)if(!ids.includes(p.id)){p.pilot.stop();p.canvas.remove()}
    const came=ids.some(id=>!pals.some(p=>p.id===id));
    pals=[...new Set(ids)].map(id=>pals.find(p=>p.id===id)||invite(id));
    pilot.setWear(outfit(pilot.pet,c.wear));for(const p of pals)p.pilot.setWear(outfit(p.id,c.wear));
    everyone(p=>{if(p.scale!==size*(PETS[p.pet].size||1))p.setScale(size);if(c.on)p.start()});
    for(const k of['leap','drag','wheel','shake'])pilot.opts[k]=c[k];
    if(came&&pilot.isShown())together();
  },
  move(x,y){pilot.move(x,y);together()},
  press:()=>pilot.press(pilot.m.sx,pilot.m.sy),
  release:()=>pilot.release(),
  wheel:d=>pilot.wheel(d),
  act(n){play.stop();n==='dance'?everyone(p=>p.act(n)):pilot.act(n)},
  play(n){if(!pilot.isShown())return;play.stop();n==='ball'?play.ball(pilot.m.sx,pilot.m.sy):play.snack()},
  // the window moved to another display: walk in again from its edge
  home(){play.stop();everyone(p=>p.hide())},
  hide(){play.stop();everyone(p=>{p.hide();p.stop()})}
};
host.on((k,...a)=>on[k]&&on[k](...a));
CursorPets.lang=(navigator.language||'').startsWith('th')?'th':'en';
const order=Object.keys(GROUPS);
host.ready(Object.fromEntries(Object.entries(PETS).sort((a,b)=>order.indexOf(a[1].group)-order.indexOf(b[1].group)).map(([id,p])=>[id,{en:p.en,th:p.th,group:GROUPS[p.group],acts:p.acts,slots:slots(id)}])),
  Object.fromEntries(Object.entries(WEAR).map(([s,l])=>[s,Object.entries(l).map(([k,w])=>[k,w.en,w.th])])));
