'use strict';
/* Puts the pet on the page. It reads pointer movement only, and nothing leaves the browser. */
(()=>{
  if(!(document.documentElement instanceof HTMLElement))return;
  const DEFAULTS={on:true,pet:'cat',scale:1.5,leap:true,drag:true,wheel:true,shake:true,bait:true,off:[]};
  CursorPets.lang=(navigator.language||'').startsWith('th')?'th':'en';
  let host=null,pilot=null,conf={...DEFAULTS};
  const allowed=()=>conf.on&&!conf.off.includes(location.hostname);
  const build=()=>{
    host=document.createElement('div');host.setAttribute('aria-hidden','true');
    host.style.cssText='all:initial;position:fixed;left:0;top:0;width:0;height:0;z-index:2147483647;pointer-events:none';
    const c=document.createElement('canvas');host.attachShadow({mode:'closed'}).append(c);document.documentElement.append(host);
    pilot=CursorPets.createPilot(c,{size:()=>({w:innerWidth,h:innerHeight}),scale:conf.scale,pet:conf.pet,hidden:true,saver:true});
  };
  // The page only inherits this pointer, so links keep the hand and text boxes keep their own.
  // Files of the extension are used because strict pages refuse pictures written into the style.
  let sheet=null,wearing='';
  const wear=id=>{
    if(id===wearing)return;wearing=id;
    if(!sheet){sheet=new CSSStyleSheet();document.adoptedStyleSheets=[...document.adoptedStyleSheets,sheet]}
    sheet.replaceSync(id?`html{cursor:url("${chrome.runtime.getURL(`pointers/${id}.svg`)}") 16 16,auto}`:'');
  };
  const apply=()=>{
    wear(allowed()&&conf.bait?conf.pet:'');
    if(!allowed()){if(pilot){pilot.stop();pilot.hide()}return}
    if(!pilot)build();
    pilot.setPet(conf.pet);pilot.setScale(conf.scale);for(const k of['leap','drag','wheel','shake'])pilot.opts[k]=conf[k];
    pilot.start();
  };
  const live=()=>pilot&&allowed();
  const on=(t,f)=>addEventListener(t,e=>{if(live())f(e)},{capture:true,passive:true});
  // the pet stays hidden until the pointer first moves, then walks in
  on('pointermove',e=>{if(e.pointerType!=='touch')pilot.move(e.clientX,e.clientY)});
  on('pointerdown',e=>{if(!e.button&&e.pointerType!=='touch')pilot.press(e.clientX,e.clientY)});
  on('pointerup',()=>pilot.release());
  on('pointercancel',()=>pilot.release(true));
  on('blur',e=>{if(e.target===window)pilot.release(true)});
  on('wheel',e=>{if(!e.ctrlKey)pilot.wheel(e.deltaMode?e.deltaY*30:e.deltaY)});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&pilot)pilot.hide()});

  chrome.storage.local.get(DEFAULTS).then(v=>{conf=v;apply()});
  chrome.storage.onChanged.addListener((ch,area)=>{if(area!=='local')return;for(const k in ch)conf[k]=ch[k].newValue??DEFAULTS[k];apply()});
  chrome.runtime.onMessage.addListener((msg,_,reply)=>{
    if(msg.ask==='host')reply(location.hostname);
    else if(msg.act&&live()){if(!pilot.isShown())pilot.enter(innerWidth/2,innerHeight/2);pilot.act(msg.act)}
  });
})();
