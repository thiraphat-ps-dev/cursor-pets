'use strict';
/* Cursor Pets for Windows and macOS: one see-through, click-through window over the display the
   pointer is on. Only mouse events are used, and nothing is stored or sent anywhere. */
const {app,BrowserWindow,Tray,Menu,screen,globalShortcut,ipcMain,nativeImage,systemPreferences,dialog,shell}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const mac=process.platform==='darwin',HOTKEY='CommandOrControl+Alt+C';
const DEFAULTS={on:true,pet:'cat',scale:1.5,leap:true,drag:true,wheel:true,shake:true,capture:false,wear:{},pals:[],home:null};
// --self-test=<folder>: run for a few seconds with fixed settings, write down what happened, then quit
const TEST=(process.argv.find(a=>a.startsWith('--self-test='))||'').slice(12);
let pets={},clothes={},conf={...DEFAULTS},win=null,tray=null,display=null,ready=false,hooked=false,first=false,waiting=0,placing=0,movedAt=0,poll=0,last={x:NaN,y:NaN};

if(!app.requestSingleInstanceLock())app.quit();
else app.whenReady().then(start);

const file=()=>path.join(app.getPath('userData'),'settings.json');
const load=()=>{if(TEST){conf={...DEFAULTS,pet:'dragon',scale:3,capture:true,pals:['corgi'],wear:{corgi:{hat:'party',body:'cape'}}};return}first=!fs.existsSync(file());try{conf={...DEFAULTS,...JSON.parse(fs.readFileSync(file(),'utf8'))}}catch{}
  if(!Array.isArray(conf.pals))conf.pals=[];if(!conf.wear||typeof conf.wear!=='object')conf.wear={};
  const h=conf.home;if(!h||![h.x,h.y].every(Number.isFinite))conf.home=null};
const save=o=>{Object.assign(conf,o);if(!TEST)try{fs.writeFileSync(file(),JSON.stringify(conf))}catch{}apply()};
const send=(...a)=>{if(ready&&win&&!win.isDestroyed())win.webContents.send('cat',...a)};
const th=()=>app.getLocale().startsWith('th'),t=(e,h)=>th()?h:e;

function start(){
  if(mac)app.dock.hide();
  load();
  display=screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  win=new BrowserWindow({...area(display),show:false,frame:false,transparent:true,backgroundColor:'#00000000',hasShadow:false,resizable:false,movable:false,
    minimizable:false,maximizable:false,fullscreenable:false,focusable:false,acceptFirstMouse:true,skipTaskbar:true,alwaysOnTop:true,enableLargerThanScreen:true,
    webPreferences:{preload:path.join(__dirname,'preload.js'),backgroundThrottling:false,spellcheck:false}});
  win.setIgnoreMouseEvents(true);
  win.setAlwaysOnTop(true,'screen-saver');
  if(mac)win.setVisibleOnAllWorkspaces(true,{visibleOnFullScreen:true});
  ipcMain.on('home',(_,o)=>{
    if(!o)return;if(o.cancel||Number.isFinite(o.x)){if(!placing)return;endPlacing();o.cancel?apply():save({home:{display:display.id,x:o.x,y:o.y,live:true}})}
    else if(conf.home&&typeof o.live==='boolean')save({home:{...conf.home,live:o.live}});
  });
  ipcMain.on('ready',(_,p,w)=>{pets=p;clothes=w;ready=true;if(!Object.hasOwn(pets,conf.pet))conf.pet='cat';conf.pals=conf.pals.filter(id=>Object.hasOwn(pets,id)).slice(0,2);apply();if(TEST)selfTest();else if(first)welcome()});
  win.loadFile('overlay.html');
  screen.on('display-metrics-changed',()=>place(wanted()));
  screen.on('display-removed',()=>place(wanted()));

  let icon=nativeImage.createFromPath(path.join(__dirname,'icons','32.png'));
  if(mac){const big=nativeImage.createFromPath(path.join(__dirname,'icons','512.png'));icon=nativeImage.createEmpty();
    for(const k of[1,2])icon.addRepresentation({scaleFactor:k,width:18*k,height:18*k,buffer:big.resize({width:18*k,height:18*k,quality:'best'}).toPNG()})}
  tray=new Tray(icon);tray.setToolTip('Cursor Pets');
  globalShortcut.register(HOTKEY,()=>save({on:!conf.on}));
  hook();menu();
}
// one pixel short, so the system does not take it for a full-screen app
const area=d=>({x:d.bounds.x,y:d.bounds.y,width:d.bounds.width,height:d.bounds.height-1});
function place(d){display=d;win.setBounds(area(d));send('home');if(conf.on)tell();if(placing)send('place',true)}
/* The window can only be on one display. It goes where the pointer goes, but stays with a pet that is at home. */
const homeDisplay=()=>screen.getAllDisplays().find(d=>d.id===conf.home.display)||screen.getPrimaryDisplay();
const wanted=()=>!placing&&conf.on&&conf.home&&conf.home.live&&pets[conf.pet]?.home?homeDisplay():screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
const tell=()=>send('conf',{...conf,here:!!conf.home&&homeDisplay().id===display.id});
// for a moment the window takes the clicks, so that one click can put the home down; never for longer than half a minute
function startPlacing(){
  if(!conf.on||!pets[conf.pet]?.home)return;
  endPlacing();placing=setTimeout(()=>{endPlacing();apply()},30000);
  const d=wanted();if(d.id!==display.id)place(d);else send('place',true);
  win.setIgnoreMouseEvents(false);
}
function endPlacing(){if(!placing)return;clearTimeout(placing);placing=0;win.setIgnoreMouseEvents(true);send('place',false)}

function apply(){
  if(!ready)return;
  if(!conf.on)endPlacing();
  const d=wanted();if(d.id!==display.id)place(d);
  tell();win.setContentProtection(!conf.capture);
  clearTimeout(poll);
  if(conf.on){win.showInactive();watch()}else{send('hide');win.hide()}
  menu();
}
// look at the pointer 60 times a second while it moves, 20 times once it has rested for two seconds
function watch(){track();poll=setTimeout(watch,Date.now()-movedAt<2000?16:50)}
function track(){
  const p=screen.getCursorScreenPoint();if(p.x===last.x&&p.y===last.y)return;last=p;movedAt=Date.now();
  const d=wanted();if(d.id!==display.id)place(d);
  send('move',p.x-display.bounds.x,p.y-display.bounds.y);
}

/* Clicks and the wheel need a system-wide listener. macOS only allows it after the user grants
   Accessibility; until then the cat still follows the pointer. The listener can see key presses too; the app never subscribes to them. */
function hook(ask){
  if(hooked)return;
  if(mac&&!systemPreferences.isTrustedAccessibilityClient(!!ask))return;
  try{
    const {uIOhook}=require('uiohook-napi');
    uIOhook.on('mousedown',e=>{if(e.button===1&&conf.on){track();send('press')}});
    uIOhook.on('mouseup',e=>{if(e.button===1&&conf.on){track();send('release')}});
    uIOhook.on('wheel',e=>{if(e.direction===3&&conf.on&&e.rotation)send('wheel',Math.sign(e.rotation)*100)});
    uIOhook.start();hooked=true;app.on('will-quit',()=>uIOhook.stop());
  }catch(e){console.error('Mouse clicks are not available:',e.message)}
}

// ask macOS once, then notice by ourselves when the user has flipped the switch
function allow(){
  hook(true);menu();if(hooked||waiting)return;
  waiting=setInterval(()=>{hook();if(hooked){clearInterval(waiting);waiting=0;menu()}},1500);
}
async function welcome(){
  save({});
  const ask=mac&&!hooked,{response}=await dialog.showMessageBox({type:'info',title:'Cursor Pets',icon:nativeImage.createFromPath(path.join(__dirname,'icons','512.png')),
    message:t('Your pet is following the mouse','มีตัวตามเมาส์แล้ว'),
    detail:t(`Click the cat icon in the ${mac?'menu bar':'system tray'} to change pets, size and moves, or to quit.`,`คลิกไอคอนแมว${mac?'บนแถบเมนู':'ที่มุมขวาล่าง'}เพื่อเปลี่ยนตัว ขนาด ท่าทาง หรือปิดแอป`)
      +(ask?'\n\n'+t('To react to clicks, dragging and scrolling, it needs Accessibility in System Settings. It uses the mouse only, ignores key presses, and stores or sends none of it. Following works without it.','ถ้าอยากให้ตอบสนองตอนคลิก ลาก และเลื่อน ต้องอนุญาต Accessibility ใน System Settings แอปใช้แค่เมาส์ ไม่สนใจคีย์บอร์ด และไม่เก็บหรือส่งข้อมูลไปไหน ถ้าไม่อนุญาตก็ยังตามเมาส์ได้'):''),
    buttons:ask?[t('Allow clicks','อนุญาตให้รู้จังหวะคลิก'),t('Not now','ไว้ก่อน')]:['OK'],defaultId:0,cancelId:ask?1:0});
  if(ask&&response===0)allow();
}

function selfTest(){
  let thrown=false;const log=[],js=c=>win.webContents.executeJavaScript(c),t0=Date.now();let native=false;try{native=!!require('uiohook-napi').uIOhook}catch(e){native=e.message}
  const timer=setInterval(async()=>{
    const p=screen.getCursorScreenPoint(),o=await js('({pet:pilot.pet,mode:pilot.cat.mode,shown:pilot.isShown(),x:Math.round(pilot.m.sx),y:Math.round(pilot.m.sy),px:Math.round(pilot.cat.x*3),py:Math.round(pilot.cat.y*3*CursorPets.S),pals:pals.filter(p=>p.pilot.isShown()).length,hat:pals[0]&&pals[0].pilot.wear&&pals[0].pilot.wear.hat,ball:play.on})').catch(e=>({error:e.message}));
    // after the test has scrolled: a pet at play does not roll
    if(!thrown&&Date.now()-t0>10000){thrown=true;send('play','ball')}
    log.push({t:Date.now()-t0,cursor:p,visible:win.isVisible(),...o});
    if(Date.now()-t0<12000)return;
    clearInterval(timer);fs.mkdirSync(TEST,{recursive:true});
    // part two: ask for a home, let the script outside click once, and see the cat move in
    save({pet:'cat'});startPlacing();const asked=!!placing;fs.writeFileSync(path.join(TEST,'placing'),'');
    for(let i=0;i<50&&placing;i++)await new Promise(r=>setTimeout(r,200));
    const clicked=conf.home&&{...conf.home};await new Promise(r=>setTimeout(r,7000));
    const den=await js('({kind:home.kind,live:home.live,spot:home.spot,x:Math.round(home.x),y:Math.round(home.y),veil:document.body.classList.contains("placing")})').catch(e=>({error:e.message}));
    fs.writeFileSync(path.join(TEST,'overlay.png'),(await win.webContents.capturePage()).toPNG());
    fs.writeFileSync(path.join(TEST,'result.json'),JSON.stringify({version:app.getVersion(),platform:process.platform,arch:process.arch,electron:process.versions.electron,native,hooked,display:display.bounds,tray:!!tray,home:{asked,clicked,...den},log},null,1));app.quit();
  },300);
}

function menu(){
  const friends=conf.pals.filter(id=>pets[id]); // none until the page has sent its list
  const who=f=>Object.entries(pets).filter(([,p])=>f(p)).map(([id,p])=>({label:t(p.en,p.th),type:'radio',checked:conf.pet===id,click:()=>save({pet:id})}));
  const box=(label,k)=>({label,type:'checkbox',checked:conf[k],click:i=>save({[k]:i.checked})});
  // friends: up to two walk along
  const pal=id=>({label:t(pets[id].en,pets[id].th),click:()=>save({pals:[...conf.pals.filter(p=>p!==id),id]})});
  const groups=f=>[...new Map(Object.values(pets).map(p=>[p.group[0],p.group])).values()].map(([en,th])=>({label:t(en,th),submenu:f(p=>p.group[0]===en)}));
  // each pet keeps its own clothes
  const mine=conf.wear[conf.pet]||{},slots=pets[conf.pet]?.slots||[],dress=o=>save({wear:{...conf.wear,[conf.pet]:o}}),any=l=>l[Math.floor(Math.random()*l.length)];
  const SLOT={hat:['Head','หัว'],face:['Face','หน้า'],neck:['Neck','คอ'],body:['Body','ตัว']};
  const wear=slots.length?[{label:t('Surprise me','สุ่มชุด'),click:()=>{const o={};for(const s of slots)if(Math.random()<.75)o[s]=any(clothes[s])[0];dress(Object.keys(o).length?o:{hat:'party'})}},
    {label:t('Take everything off','ถอดหมด'),enabled:slots.some(s=>mine[s]),click:()=>dress({})},{type:'separator'},
    ...slots.map(s=>({label:t(...SLOT[s]),submenu:[['',t('Nothing','ไม่ใส่'),t('Nothing','ไม่ใส่')],...clothes[s]].map(([k,e,h])=>({label:t(e,h),type:'radio',checked:(mine[s]||'')===k,click:()=>dress({...mine,[s]:k})}))}))]:[];
  const den=pets[conf.pet]?.home;
  const act=(label,n)=>({label,click:()=>send('act',n)});
  tray.setContextMenu(Menu.buildFromTemplate([
    {label:t('Show','แสดง'),type:'checkbox',checked:conf.on,accelerator:HOTKEY,registerAccelerator:false,click:i=>save({on:i.checked})},
    ...(mac&&!hooked?[{label:t('Allow clicks and scrolling…','อนุญาตให้รู้จังหวะคลิกและเลื่อน…'),click:allow}]:[]),
    {type:'separator'},
    {label:t('Follower','ตัวละคร'),submenu:groups(who)},
    {label:t('Pick one for me','สุ่มตัวให้หน่อย'),click:()=>save({pet:any(Object.keys(pets).filter(id=>id!==conf.pet))})},
    {label:t('Friends (up to 2)','เพื่อน (ชวนได้ 2 ตัว)'),submenu:[...friends.map(id=>({label:t(`Send ${pets[id].en} home`,`ให้${pets[id].th}กลับบ้าน`),click:()=>save({pals:conf.pals.filter(p=>p!==id)})})),
      ...(friends.length===1?[{type:'separator'}]:[]),...(friends.length<2?groups(f=>Object.keys(pets).filter(id=>f(pets[id])&&!conf.pals.includes(id)).map(pal)):[])]},
    {label:t('Clothes','แต่งตัว'),enabled:!!wear.length,submenu:wear},
    {label:t('Home','บ้าน'),enabled:conf.on&&!!den,submenu:!den?[]:conf.home?[{label:conf.home.live?t('Come with me','มากับฉัน'):t(`Go to the ${den[0]}`,`ไป${den[1]}`),click:()=>save({home:{...conf.home,live:!conf.home.live}})},
      {label:t(`Move the ${den[0]}…`,`ย้าย${den[1]}…`),click:startPlacing},{label:t(`Put the ${den[0]} away`,`เก็บ${den[1]}`),click:()=>save({home:null})}]:[{label:t(`Place the ${den[0]}…`,`วาง${den[1]}…`),click:startPlacing}]},
    {label:t('Size','ขนาด'),submenu:[[1,'S'],[1.5,'M'],[2,'L'],[3,'XL']].map(([v,l])=>({label:l,type:'radio',checked:conf.scale===v,click:()=>save({scale:v})}))},
    {label:t('Moves','ท่าทาง'),submenu:(pets[conf.pet]?.acts||[]).map(([n,e,h])=>act(t(e,h),n))},
    {label:t('Throw a ball','โยนบอล'),enabled:conf.on,click:()=>send('play','ball')},
    {label:t('Give a snack','ให้ขนม'),enabled:conf.on,click:()=>send('play','snack')},
    {type:'separator'},
    box(t('Leap at far clicks','กระโจนเมื่อคลิกไกล'),'leap'),box(t('Hang on while dragging','เกาะเมาส์ตอนลาก'),'drag'),
    box(t('Roll when scrolling','กลิ้งตอนเลื่อนล้อ'),'wheel'),box(t('Get dizzy when shaken','มึนเมื่อเขย่าเมาส์'),'shake'),
    box(t('Show in screenshots','ให้ติดในภาพหน้าจอ'),'capture'),
    {type:'separator'},
    {label:t('Website and updates','เว็บไซต์และรุ่นใหม่'),click:()=>shell.openExternal('https://thiraphat-ps-dev.github.io/cursor-pets/')},
    {label:t('Quit','ออก'),click:()=>app.quit()}
  ]));
}
