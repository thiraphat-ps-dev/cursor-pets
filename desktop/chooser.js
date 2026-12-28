'use strict';
/* Choose with pictures. This page only shows the settings and asks the app to change them; the app answers with the new ones. */
const {PETS,GROUPS,WEAR,Homes,portrait}=CursorPets,$=i=>document.getElementById(i);
const TEXT={
  en:{pets:'Followers',wear:'Clothes',find:'Find a follower',none:n=>`Nothing is called “${n}”.`,any:'Surprise me',pals:'Friends',add:'Bring a friend',now:'Now pick the friend…',home:'Home',place:n=>`Place the ${n}`,move:'Move it',go:'Go home',call:'Come with me',away:'Put it away',size:'Size',off:'Take everything off',anyWear:'Pick clothes for me',bye:n=>`Send ${n} home`,slot:{hat:'Head',face:'Face',neck:'Neck',body:'Body'},roam:'Wander while the mouse rests',login:'Open when the computer starts',calm:'Hide while something is full screen',motion:'Motion',smooth:'Smooth 60',eco:'Saver 30',hidden:'The pets are hidden right now.',show:'Show them'},
  th:{pets:'ตัวละคร',wear:'แต่งตัว',find:'ค้นหาตัวละคร',none:n=>`ไม่มีตัวที่ชื่อ “${n}”`,any:'สุ่มตัวให้หน่อย',pals:'เพื่อน',add:'ชวนเพื่อน',now:'เลือกเพื่อนได้เลย…',home:'บ้าน',place:n=>`วาง${n}`,move:'ย้าย',go:'กลับบ้าน',call:'มากับฉัน',away:'เก็บ',size:'ขนาด',off:'ถอดหมด',anyWear:'สุ่มชุดให้',bye:n=>`ให้${n}กลับบ้าน`,slot:{hat:'หัว',face:'หน้า',neck:'คอ',body:'ตัว'},roam:'เดินเล่นเองตอนเมาส์นิ่ง',login:'เปิดเองตอนเปิดเครื่อง',calm:'ซ่อนตอนมีอะไรเต็มจอ',motion:'ความลื่น',smooth:'ลื่น 60',eco:'ประหยัด 30',hidden:'ตอนนี้ซ่อนตัวละครอยู่',show:'แสดง'}
};
let conf=null,T=TEXT.en,L='en',group='cat',tab='pets',asking=false,shown='';
const el=(tag,o={},...kids)=>{const e=Object.assign(document.createElement(tag),o);e.append(...kids);return e};
const pic=(css,draw,first)=>{const c=el('canvas'),r=Math.min(3,Math.ceil(devicePixelRatio||1));c.width=c.height=css*r;later(()=>c.isConnected&&draw(c),first);return c};
// a page of pictures is drawn a few at a time, so the window opens at once
const jobs=[];let busy=false;
const later=(f,first)=>{first?jobs.unshift(f):jobs.push(f);if(!busy){busy=true;setTimeout(work)}};
const work=()=>{const t=performance.now();while(jobs.length&&performance.now()-t<12)jobs.shift()();if(jobs.length)setTimeout(work);else busy=false};
const button=(cls,text,f,o={})=>el('button',{className:cls,textContent:text,onclick:f,...o});
const press=(b,v)=>b.setAttribute('aria-pressed',!!v);
const any=l=>l[Math.random()*l.length|0];

function choose(id){
  if(asking){asking=false;host.tell({pals:[...conf.pals.filter(p=>p!==id),id]});return}
  host.tell({pet:id});
}
const card=id=>{const b=el('button',{onclick:()=>choose(id)},pic(72,c=>portrait(c,id,{fit:1.02})),PETS[id][L]);b.dataset.pet=id;return b};
const dress=o=>host.tell({wear:o});

function list(){
  const word=$('find').value.trim().toLowerCase(),box=$('list'),kind=tab==='wear'?'wear '+conf.pet:'pets '+(word||group);
  if(shown!==kind){
    // clothes keep their place on the page when the pet changes
    const y=shown.startsWith('wear')&&tab==='wear'?box.scrollTop:0;shown=kind;
    if(tab==='wear'){
      const id=conf.pet;box.replaceChildren(el('div',{className:'row'},
        button('b',T.anyWear,()=>{const o={};for(const s of slotsOf(id))if(Math.random()<.75)o[s]=any(Object.keys(WEAR[s]));dress(Object.keys(o).length?o:{hat:'party'})}),
        button('b',T.off,()=>dress({}),{id:'off'})),
        ...slotsOf(id).flatMap(s=>[el('h2',{textContent:T.slot[s]}),el('div',{className:'grid'},...Object.entries(WEAR[s]).map(([k,w])=>{
          const b=el('button',{onclick:()=>{const o=outfitOf(id,conf.wear);o[s]===k?delete o[s]:o[s]=k;dress(o)}},pic(72,c=>portrait(c,id,{wear:{[s]:k},head:s!=='body',back:s==='body'&&!w.cloth,fit:1.02})),w[L]);
          b.dataset.slot=s;b.dataset.thing=k;return b}))]));
    }else{
      const ids=Object.keys(PETS).filter(id=>word?(PETS[id].en+' '+PETS[id].th).toLowerCase().includes(word):PETS[id].group===group);
      box.replaceChildren(ids.length?el('div',{className:'grid'},...ids.map(card)):el('div',{className:'none',textContent:T.none($('find').value.trim())}));
    }
    box.scrollTop=y;
  }
  const on=outfitOf(conf.pet,conf.wear);
  for(const b of box.querySelectorAll('[data-pet]'))press(b,b.dataset.pet===conf.pet);
  for(const b of box.querySelectorAll('[data-thing]'))press(b,on[b.dataset.slot]===b.dataset.thing);
  if($('off'))$('off').disabled=!Object.keys(on).length;
}
function rail(){
  const lead=g=>Object.keys(PETS).find(id=>PETS[id].group===g);
  if(!$('groups').children.length)$('groups').append(...Object.entries(GROUPS).map(([g,n])=>{const b=el('button',{onclick:()=>{group=g;tab='pets';$('find').value='';update()}},pic(34,c=>portrait(c,lead(g),{fit:1.02})),n[L==='th'?1:0]);b.dataset.group=g;return b}));
  for(const b of $('groups').children)b.setAttribute('aria-current',tab==='pets'&&!$('find').value.trim()&&b.dataset.group===group);
}
let drawn='';
function side(){
  const id=conf.pet,on=outfitOf(id,conf.wear),den=homeOf(id),key=JSON.stringify([id,on,conf.pals,conf.wear,conf.home,conf.on,asking,conf.scale,conf.login,conf.calm,conf.eco,conf.roam]);
  if(key===drawn)return;drawn=key;
  $('name').textContent=PETS[id][L];$('big').width=316;portrait($('big'),id,{wear:on,fit:1.04});
  const full=conf.pals.length>1;
  $('pals').replaceChildren(...conf.pals.map(p=>{const n=T.bye(PETS[p][L]),b=el('button',{className:'friend',title:n,onclick:()=>host.tell({pals:conf.pals.filter(q=>q!==p)})},pic(44,c=>portrait(c,p,{wear:outfitOf(p,conf.wear),fit:1.02}),true));b.setAttribute('aria-label',n);return b}),
    ...(full?[]:[button('b'+(asking?' on':''),asking?T.now:T.add,()=>{asking=!asking;if(asking)tab='pets';update()})]));
  $('denS').hidden=!den;
  if(den){const H=Homes[den],h=conf.home;
    $('denT').textContent=T.home;
    $('den').replaceChildren(pic(76,c=>{const g=c.getContext('2d'),u=c.width/Math.max(H.w,H.h);g.setTransform(u,0,0,u,c.width/2,c.width/2+u*(H.up-H.h/2));g.lineJoin=g.lineCap='round';H.back(g,0,0);H.front&&H.front(g)},true),
      el('div',{className:'row'},...(h?[button('b',h.live?T.call:T.go,()=>host.tell({live:!h.live})),button('b',T.move,()=>host.tell({place:true}),{disabled:!conf.on}),button('b',T.away,()=>host.tell({away:true}))]:[button('b',T.place(H[L]),()=>host.tell({place:true}),{disabled:!conf.on})])))}
  $('size').replaceChildren(...[[1,'S'],[1.5,'M'],[2,'L'],[3,'XL']].map(([v,n])=>{const b=button('',n,()=>host.tell({scale:v}));press(b,conf.scale===v);return b}));
  $('motion').replaceChildren(...[false,true].map(v=>{const b=button('',v?T.eco:T.smooth,()=>host.tell({eco:v}));press(b,!!conf.eco===v);return b}));
  $('checks').replaceChildren(...['roam','login','calm'].map(k=>el('label',{},el('input',{type:'checkbox',checked:!!conf[k],onchange:e=>host.tell({[k]:e.target.checked})}),T[k])));
  $('note').replaceChildren(...(conf.on?[]:[T.hidden+' ',button('b',T.show,()=>host.tell({on:true}))]));
}
function update(){
  if(tab==='wear'&&!slotsOf(conf.pet).length)tab='pets';
  press($('tPets'),tab==='pets');press($('tWear'),tab==='wear');$('tWear').disabled=!slotsOf(conf.pet).length;$('find').hidden=tab==='wear';
  list();rail();side();
}
host.on(c=>{
  if(!conf){
    L=c.th?'th':'en';T=TEXT[L];document.documentElement.lang=L;group=PETS[c.pet].group;
    $('tPets').textContent=T.pets;$('tWear').textContent=T.wear;$('find').placeholder=T.find;$('find').setAttribute('aria-label',T.find);$('any').textContent=T.any;$('palsT').textContent=T.pals;$('sizeT').textContent=T.size;$('motionT').textContent=T.motion;
  }
  conf=c;update();
});
$('tPets').onclick=()=>{tab='pets';update()};
$('tWear').onclick=()=>{tab='wear';asking=false;update()};
$('find').oninput=()=>update();
$('any').onclick=()=>{asking=false;const id=any(Object.keys(PETS).filter(p=>p!==conf.pet));group=PETS[id].group;tab='pets';$('find').value='';host.tell({pet:id})};
addEventListener('keydown',e=>{if(e.key==='Escape'){if(asking){asking=false;update()}else if($('find').value){$('find').value='';update()}else close()}});
host.tell({ready:true});
