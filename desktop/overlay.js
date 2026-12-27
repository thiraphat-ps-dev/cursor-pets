'use strict';
const pilot=CursorPets.createPilot(document.getElementById('cat'),{size:()=>({w:innerWidth,h:innerHeight}),scale:1.5,hidden:true,saver:true});
const on={
  conf(c){pilot.setPet(c.pet);pilot.setScale(c.scale);for(const k of['leap','drag','wheel','shake'])pilot.opts[k]=c[k];if(c.on)pilot.start()},
  move:(x,y)=>pilot.move(x,y),
  press:()=>pilot.press(pilot.m.sx,pilot.m.sy),
  release:()=>pilot.release(),
  wheel:d=>pilot.wheel(d),
  act:n=>pilot.act(n),
  // the window moved to another display: walk in again from its edge
  home:()=>pilot.hide(),
  hide(){pilot.hide();pilot.stop()}
};
host.on((k,...a)=>on[k]&&on[k](...a));
CursorPets.lang=(navigator.language||'').startsWith('th')?'th':'en';
host.ready(Object.fromEntries(Object.entries(CursorPets.PETS).map(([id,p])=>[id,{en:p.en,th:p.th,group:CursorPets.GROUPS[p.group],acts:p.acts}])));
