'use strict';
/* Cursor Pets for Windows and macOS: one see-through, click-through window over the display the
   pointer is on. Only mouse events are used, and nothing is stored or sent anywhere. */
const {app,BrowserWindow,Tray,Menu,screen,globalShortcut,ipcMain,nativeImage,systemPreferences,dialog,shell,nativeTheme}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const mac=process.platform==='darwin',HOTKEY='CommandOrControl+Alt+C';
const DEFAULTS={on:true,pet:'cat',scale:1.5,leap:true,drag:true,wheel:true,shake:true,capture:false,wear:{},pals:[],home:null,calm:true,eco:false,roam:true};
// --self-test=<folder>: run for a few seconds with fixed settings, write down what happened, then quit
const TEST=(process.argv.find(a=>a.startsWith('--self-test='))||'').slice(12);
let pets={},clothes={},conf={...DEFAULTS},win=null,tray=null,display=null,ready=false,hooked=false,first=false,waiting=0,placing=0,chooser=null,full=false,askFull=null,seen=null,movedAt=0,poll=0,last={x:NaN,y:NaN};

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
  spaces();
  ipcMain.on('home',(_,o)=>{
    if(!o)return;if(o.cancel||Number.isFinite(o.x)){if(!placing)return;endPlacing();o.cancel?apply():save({home:{display:display.id,x:o.x,y:o.y,live:true}})}
    else if(conf.home&&typeof o.live==='boolean')save({home:{...conf.home,live:o.live}});
  });
  ipcMain.on('choose',(e,o)=>{if(chooser&&e.sender===chooser.webContents&&o)chosen(o)});
  ipcMain.on('ready',(_,p,w)=>{pets=p;clothes=w;ready=true;if(!Object.hasOwn(pets,conf.pet))conf.pet='cat';conf.pals=conf.pals.filter(id=>Object.hasOwn(pets,id)).slice(0,2);apply();if(TEST)selfTest();else if(first)welcome()});
  win.loadFile('overlay.html');
  screen.on('display-metrics-changed',()=>place(wanted()));
  screen.on('display-removed',()=>place(wanted()));

  let icon=nativeImage.createFromPath(path.join(__dirname,'icons','32.png'));
  if(mac){const big=nativeImage.createFromPath(path.join(__dirname,'icons','512.png'));icon=nativeImage.createEmpty();
    for(const k of[1,2])icon.addRepresentation({scaleFactor:k,width:18*k,height:18*k,buffer:big.resize({width:18*k,height:18*k,quality:'best'}).toPNG()})}
  tray=new Tray(icon);tray.setToolTip('Cursor Pets');
  globalShortcut.register(HOTKEY,()=>save({on:!conf.on}));
  if(!mac)tray.on('click',choose);
  hook();watchFull();menu();
}
// one pixel short, so the system does not take it for a full-screen app
const area=d=>({x:d.bounds.x,y:d.bounds.y,width:d.bounds.width,height:d.bounds.height-1});
function place(d){display=d;win.setBounds(area(d));send('home');if(conf.on)tell();if(placing)send('place',true)}
/* The window can only be on one display. It goes where the pointer goes, but stays with a pet that is at home. */
const homeDisplay=()=>screen.getAllDisplays().find(d=>d.id===conf.home.display)||screen.getPrimaryDisplay();
const living=()=>!!(conf.on&&conf.home&&conf.home.live&&pets[conf.pet]?.home);
const wanted=()=>!placing&&living()?homeDisplay():screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
// the part of the display between the menu bar and the taskbar, as shares of its height
const open=()=>{const b=display.bounds,w=display.workArea||b;return[(w.y-b.y)/b.height,(w.y+w.height-b.y)/b.height]};
const tell=()=>{send('conf',{...conf,open:open(),here:!!conf.home&&homeDisplay().id===display.id});if(chooser)chooser.webContents.send('conf',{...conf,login:login(),th:th()})};

/* The window with pictures. It exists only while it is open. */
function choose(){
  if(!ready)return;
  if(chooser){if(chooser.isMinimized())chooser.restore();chooser.show();chooser.focus();return}
  chooser=new BrowserWindow({width:1000,height:720,minWidth:760,minHeight:520,show:false,title:'Cursor Pets',icon:path.join(__dirname,'icons','512.png'),backgroundColor:nativeTheme.shouldUseDarkColors?'#22282b':'#dfe7df',fullscreenable:false,
    webPreferences:{preload:path.join(__dirname,'chooser-preload.js'),spellcheck:false}});
  chooser.removeMenu?.();
  chooser.once('ready-to-show',()=>{chooser?.show();if(mac)app.focus({steal:true})});
  chooser.on('closed',()=>{chooser=null});
  chooser.webContents.setWindowOpenHandler(()=>({action:'deny'}));chooser.webContents.on('will-navigate',e=>e.preventDefault());
  chooser.loadFile('chooser.html');
}
// what the chooser may change, one thing at a time
function chosen(o){
  const has=id=>typeof id==='string'&&Object.hasOwn(pets,id);
  if(o.ready)tell();
  else if(has(o.pet))save({pet:o.pet});
  else if(Array.isArray(o.pals))save({pals:[...new Set(o.pals.filter(has))].slice(0,2)});
  else if(o.wear&&typeof o.wear==='object')save({wear:{...conf.wear,[conf.pet]:Object.fromEntries((pets[conf.pet].slots||[]).filter(s=>clothes[s].some(([k])=>k===o.wear[s])).map(s=>[s,o.wear[s]]))}});
  else if([1,1.5,2,3].includes(o.scale))save({scale:o.scale});
  else if(o.place)startPlacing();
  else if(o.away)save({home:null});
  else if(typeof o.live==='boolean'&&conf.home)save({home:{...conf.home,live:o.live}});
  else if(typeof o.login==='boolean')setLogin(o.login);
  else if(typeof o.calm==='boolean')setCalm(o.calm);
  else if(typeof o.eco==='boolean')save({eco:o.eco});
  else if(typeof o.roam==='boolean')save({roam:o.roam});
  else if(o.on===true)save({on:true});
}

/* Opening with the computer is kept by the system, not in our settings. */
const login=()=>{try{return app.getLoginItemSettings().openAtLogin}catch{return false}};
async function setLogin(v){
  let err='';try{app.setLoginItemSettings({openAtLogin:v})}catch(e){err=e.message}
  apply();
  if(!v||login())return;
  const {response}=await dialog.showMessageBox({type:'info',title:'Cursor Pets',message:t('The computer did not accept it','เครื่องยังไม่ยอมให้เปิดเอง'),
    detail:mac?t('Add Cursor Pets yourself in System Settings → General → Login Items.','เพิ่ม Cursor Pets เองได้ที่ System Settings → General → Login Items'):err||t('Please add it in Settings → Apps → Startup.','ลองเปิดที่ Settings → Apps → Startup'),
    buttons:mac?[t('Open settings','เปิดการตั้งค่า'),t('Not now','ไว้ก่อน')]:['OK'],cancelId:1});
  if(mac&&response===0)shell.openExternal('x-apple.systempreferences:com.apple.LoginItems-Settings.extension');
}

/* Out of the way while a film, a game or slides fill the screen. macOS gives such an app a space of its own, so there
   the window simply stays out of it. Windows is asked every two seconds. */
const spaces=()=>{if(mac)win.setVisibleOnAllWorkspaces(true,{visibleOnFullScreen:!conf.calm,skipTransformProcessType:true})};
const out=()=>conf.on&&!full;
function setCalm(v){conf.calm=v;spaces();checkFull();save({})}
function checkFull(){
  let now=false;if(askFull&&conf.calm)try{seen=askFull(living()?win.getNativeWindowHandle():null);now=seen.full}catch(e){seen={error:e.message}}
  if(now!==full){full=now;return true}
}
function watchFull(){
  if(mac||process.platform!=='win32')return;
  try{askFull=require('./fullscreen.js')()}catch(e){console.error('Full screen is not noticed:',e.message);return}
  setInterval(()=>{if(conf.on&&conf.calm&&!placing&&checkFull())apply()},2000);
}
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
  if(!out())endPlacing();
  const d=wanted();if(d.id!==display.id)place(d);
  tell();win.setContentProtection(!conf.capture);
  clearTimeout(poll);
  if(out()){win.showInactive();watch()}else{send('hide');win.hide()}
  menu();
}
/* Look at the pointer 60 times a second while it moves (30 when saving power), 20 times once it has rested for two seconds.
   Timers on Windows tick every 15.6 ms and round up: asking for 16 gives 31, asking for 10 gives 16. */
const LOOK=mac?[16,32]:[10,25];
function watch(){track();poll=setTimeout(watch,Date.now()-movedAt<2000?LOOK[conf.eco?1:0]:50)}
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
    uIOhook.on('mousedown',e=>{if(e.button===1&&out()){track();send('press')}});
    uIOhook.on('mouseup',e=>{if(e.button===1&&out()){track();send('release')}});
    uIOhook.on('wheel',e=>{if(e.direction===3&&out()&&e.rotation)send('wheel',Math.sign(e.rotation)*100)});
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
    detail:t(`Click the cat icon in the ${mac?'menu bar':'system tray'} to choose pets by picture, dress them, or quit.`,`คลิกไอคอนแมว${mac?'บนแถบเมนู':'ที่มุมขวาล่าง'}เพื่อเลือกตัวแบบเห็นรูป แต่งตัว หรือปิดแอป`)
      +(ask?'\n\n'+t('To react to clicks, dragging and scrolling, it needs Accessibility in System Settings. It uses the mouse only, ignores key presses, and stores or sends none of it. Following works without it.','ถ้าอยากให้ตอบสนองตอนคลิก ลาก และเลื่อน ต้องอนุญาต Accessibility ใน System Settings แอปใช้แค่เมาส์ ไม่สนใจคีย์บอร์ด และไม่เก็บหรือส่งข้อมูลไปไหน ถ้าไม่อนุญาตก็ยังตามเมาส์ได้'):''),
    buttons:ask?[t('Allow clicks','อนุญาตให้รู้จังหวะคลิก'),t('Not now','ไว้ก่อน')]:['OK'],defaultId:0,cancelId:ask?1:0});
  if(ask&&response===0)allow();
}

function selfTest(){
  let thrown=false;const log=[],js=c=>win.webContents.executeJavaScript(c),t0=Date.now();let native=false;try{native=!!require('uiohook-napi').uIOhook}catch(e){native=e.message}
  // how evenly it draws, and what that costs, in both kinds of motion
  const drew={},gauge=async(name,next)=>{
    const use=app.getAppMetrics().map(m=>m.type+' '+m.cpu.percentCPUUsage.toFixed(2)).join(', ');
    const r=await js(`(()=>{const g=(window.T||[]).slice(1).map((t,i)=>t-T[i]).sort((a,b)=>a-b);window.T=[];window.eye||(window.eye=new MutationObserver(()=>T.push(performance.now()))).observe($('cat'),{attributes:true,attributeFilter:['style']});return{pictures:g.length,fps:Math.round(1000*g.length/(g.reduce((a,b)=>a+b,0)||1)),p50:Math.round(g[g.length>>1]),p95:Math.round(g[g.length*.95|0])}})()`).catch(e=>({error:e.message}));
    if(name)drew[name]={...r,cpu:use};if(next)save({eco:next==='eco'});
  };
  const steps=[[3000,'','smooth'],[6000,'smooth','eco'],[9000,'eco','smooth']];
  const timer=setInterval(async()=>{
    if(steps.length&&Date.now()-t0>steps[0][0])gauge(...steps.shift().slice(1));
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
    // part three: the window with pictures, opening with the computer, and staying out of the way of a full screen
    const more={};fs.writeFileSync(path.join(TEST,'overlay.png'),(await win.webContents.capturePage()).toPNG());
    choose();await new Promise(r=>setTimeout(r,4000));more.pictures=await chooser.webContents.executeJavaScript('document.querySelectorAll(".grid button").length').catch(e=>e.message);
    fs.writeFileSync(path.join(TEST,'chooser.png'),(await chooser.webContents.capturePage()).toPNG());
    await chooser.webContents.executeJavaScript('document.querySelector("[data-pet=tabby]").click()');await new Promise(r=>setTimeout(r,300));for(let i=0;i<40&&!more.friend;i++){more.friend=await js('life.doing(pals[0].pilot)').catch(e=>'error '+e.message);if(!more.friend)await new Promise(r=>setTimeout(r,250))}more.picked=conf.pet;chooser.close();
    const was=login();try{app.setLoginItemSettings({openAtLogin:true});more.login=login();app.setLoginItemSettings({openAtLogin:was})}catch(e){more.login=e.message}
    more.asks=!!askFull;fs.writeFileSync(path.join(TEST,'fullscreen'),'');
    for(let i=0;i<60&&!full&&!mac;i++)await new Promise(r=>setTimeout(r,250));more.hid=full&&!win.isVisible();more.seen=seen;
    for(let i=0;i<60&&full;i++)await new Promise(r=>setTimeout(r,250));more.back=win.isVisible();
    fs.writeFileSync(path.join(TEST,'overlay-end.png'),(await win.webContents.capturePage()).toPNG());
    fs.writeFileSync(path.join(TEST,'result.json'),JSON.stringify({version:app.getVersion(),platform:process.platform,arch:process.arch,electron:process.versions.electron,native,hooked,display:display.bounds,tray:!!tray,drew,home:{asked,clicked,...den},more,log},null,1));app.quit();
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
    {label:t('Choose with pictures…','เลือกแบบเห็นรูป…'),click:choose},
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
    {label:t('Motion','ความลื่น'),submenu:[[false,t('Smooth (60 pictures a second)','ลื่น (60 FPS)')],[true,t('Save power (30 pictures a second)','ประหยัด (30 FPS)')]].map(([v,label])=>({label,type:'radio',checked:conf.eco===v,click:()=>save({eco:v})}))},
    {label:t('Moves','ท่าทาง'),submenu:(pets[conf.pet]?.acts||[]).map(([n,e,h])=>act(t(e,h),n))},
    {label:t('Throw a ball','โยนบอล'),enabled:conf.on,click:()=>send('play','ball')},
    {label:t('Give a snack','ให้ขนม'),enabled:conf.on,click:()=>send('play','snack')},
    {type:'separator'},
    box(t('Wander while the mouse rests','เดินเล่นเองตอนเมาส์นิ่ง'),'roam'),
    box(t('Leap at far clicks','กระโจนเมื่อคลิกไกล'),'leap'),box(t('Hang on while dragging','เกาะเมาส์ตอนลาก'),'drag'),
    box(t('Roll when scrolling','กลิ้งตอนเลื่อนล้อ'),'wheel'),box(t('Get dizzy when shaken','มึนเมื่อเขย่าเมาส์'),'shake'),
    box(t('Show in screenshots','ให้ติดในภาพหน้าจอ'),'capture'),
    {label:t('Hide while something is full screen','ซ่อนตอนมีอะไรเต็มจอ'),type:'checkbox',checked:conf.calm,click:i=>setCalm(i.checked)},
    {label:t('Open when the computer starts','เปิดเองตอนเปิดเครื่อง'),type:'checkbox',checked:login(),click:i=>setLogin(i.checked)},
    {type:'separator'},
    {label:t('Website and updates','เว็บไซต์และรุ่นใหม่'),click:()=>shell.openExternal('https://thiraphat-ps-dev.github.io/cursor-pets/')},
    {label:t('Quit','ออก'),click:()=>app.quit()}
  ]));
}
