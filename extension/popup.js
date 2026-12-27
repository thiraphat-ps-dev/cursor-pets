'use strict';
const DEFAULTS={on:true,pet:'cat',scale:1.5,leap:true,drag:true,wheel:true,shake:true,bait:true,off:[]};
const $=i=>document.getElementById(i),T=(k,...a)=>chrome.i18n.getMessage(k,a);
document.documentElement.lang=chrome.i18n.getUILanguage();
document.querySelectorAll('[data-t]').forEach(e=>e.textContent=T(e.dataset.t));
const TH=chrome.i18n.getUILanguage().startsWith('th'),{PETS}=CursorPets;
let dogs;for(const id in PETS){const o=new Option(PETS[id][TH?'th':'en'],id);if(PETS[id].kin){if(!dogs){dogs=document.createElement('optgroup');dogs.label=TH?'หมา':'Dogs';$('pet').append(dogs)}dogs.append(o)}else $('pet').append(o)}
$('on').setAttribute('aria-label',T('name'));
(async()=>{
  const conf=await chrome.storage.local.get(DEFAULTS),save=o=>{Object.assign(conf,o);chrome.storage.local.set(o)};
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  const host=await chrome.tabs.sendMessage(tab.id,{ask:'host'}).catch(()=>null);
  if(host===null){$('note').hidden=false;$('note').textContent=T('cannot')}
  $('siteRow').hidden=!host;if(host)$('siteText').textContent=T('site',host);
  const sync=()=>{$('on').checked=conf.on;$('body').disabled=!conf.on;$('scale').value=conf.scale;$('pet').value=conf.pet;$('acts').replaceChildren(...PETS[conf.pet].acts.map(([n,en,th])=>{const b=document.createElement('button');b.textContent=TH?th:en;b.onclick=()=>chrome.tabs.sendMessage(tab.id,{act:n}).catch(()=>{});return b}));$('site').checked=!conf.off.includes(host);for(const k of['bait','leap','drag','wheel','shake'])$(k).checked=conf[k]};
  sync();
  for(const k of['on','bait','leap','drag','wheel','shake'])$(k).onchange=e=>{save({[k]:e.target.checked});sync()};
  $('pet').onchange=e=>{save({pet:e.target.value});sync()};
  $('scale').oninput=e=>save({scale:+e.target.value});
  $('site').onchange=e=>save({off:e.target.checked?conf.off.filter(h=>h!==host):[...conf.off,host]});
})();
