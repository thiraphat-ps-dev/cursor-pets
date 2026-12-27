'use strict';
/* Cursor Pets for Windows and macOS: one see-through, click-through window over the display the
   pointer is on. Only mouse events are used, and nothing is stored or sent anywhere. */
const {app,BrowserWindow,Tray,Menu,screen,globalShortcut,ipcMain,nativeImage,systemPreferences,dialog,shell}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const mac=process.platform==='darwin',HOTKEY='CommandOrControl+Alt+C';
const DEFAULTS={on:true,pet:'cat',scale:1.5,leap:true,drag:true,wheel:true,shake:true,capture:false};
// --self-test=<folder>: run for a few seconds with fixed settings, write down what happened, then quit
const TEST=(process.argv.find(a=>a.startsWith('--self-test='))||'').slice(12);
let pets={},conf={...DEFAULTS},win=null,tray=null,display=null,ready=false,hooked=false,first=false,waiting=0,movedAt=0,poll=0,last={x:NaN,y:NaN};

if(!app.requestSingleInstanceLock())app.quit();
else app.whenReady().then(start);

const file=()=>path.join(app.getPath('userData'),'settings.json');
const load=()=>{if(TEST){conf={...DEFAULTS,pet:'dragon',scale:3,capture:true};return}first=!fs.existsSync(file());try{conf={...DEFAULTS,...JSON.parse(fs.readFileSync(file(),'utf8'))}}catch{}};
const save=o=>{Object.assign(conf,o);if(!TEST)try{fs.writeFileSync(file(),JSON.stringify(conf))}catch{}apply()};
const send=(...a)=>{if(ready&&win&&!win.isDestroyed())win.webContents.send('cat',...a)};
const th=()=>app.getLocale().startsWith('th'),t=(e,h)=>th()?h:e;

function start(){
  if(mac)app.dock.hide();
  load();
  display=screen.getDisplayNearestPoint(screen.getCursorScreenPoint());
  win=new BrowserWindow({...area(display),show:false,frame:false,transparent:true,backgroundColor:'#00000000',hasShadow:false,resizable:false,movable:false,
    minimizable:false,maximizable:false,fullscreenable:false,focusable:false,skipTaskbar:true,alwaysOnTop:true,enableLargerThanScreen:true,
    webPreferences:{preload:path.join(__dirname,'preload.js'),backgroundThrottling:false,spellcheck:false}});
  win.setIgnoreMouseEvents(true);
  win.setAlwaysOnTop(true,'screen-saver');
  if(mac)win.setVisibleOnAllWorkspaces(true,{visibleOnFullScreen:true});
  ipcMain.on('ready',(_,p)=>{pets=p;ready=true;apply();if(TEST)selfTest();else if(first)welcome()});
  win.loadFile('overlay.html');
  screen.on('display-metrics-changed',()=>place(screen.getDisplayNearestPoint(screen.getCursorScreenPoint())));
  screen.on('display-removed',()=>place(screen.getPrimaryDisplay()));

  let icon=nativeImage.createFromPath(path.join(__dirname,'icons','32.png'));
  if(mac){const big=nativeImage.createFromPath(path.join(__dirname,'icons','512.png'));icon=nativeImage.createEmpty();
    for(const k of[1,2])icon.addRepresentation({scaleFactor:k,width:18*k,height:18*k,buffer:big.resize({width:18*k,height:18*k,quality:'best'}).toPNG()})}
  tray=new Tray(icon);tray.setToolTip('Cursor Pets');
  globalShortcut.register(HOTKEY,()=>save({on:!conf.on}));
  hook();menu();
}
// one pixel short, so the system does not take it for a full-screen app
const area=d=>({x:d.bounds.x,y:d.bounds.y,width:d.bounds.width,height:d.bounds.height-1});
function place(d){display=d;win.setBounds(area(d));send('home')}

function apply(){
  if(!ready)return;
  send('conf',conf);win.setContentProtection(!conf.capture);
  clearTimeout(poll);
  if(conf.on){win.showInactive();watch()}else{send('hide');win.hide()}
  menu();
}
// look at the pointer 60 times a second while it moves, 20 times once it has rested for two seconds
function watch(){track();poll=setTimeout(watch,Date.now()-movedAt<2000?16:50)}
function track(){
  const p=screen.getCursorScreenPoint();if(p.x===last.x&&p.y===last.y)return;last=p;movedAt=Date.now();
  const d=screen.getDisplayNearestPoint(p);if(d.id!==display.id)place(d);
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
  const log=[],js=c=>win.webContents.executeJavaScript(c),t0=Date.now();let native=false;try{native=!!require('uiohook-napi').uIOhook}catch(e){native=e.message}
  const timer=setInterval(async()=>{
    const p=screen.getCursorScreenPoint(),o=await js('({pet:pilot.pet,mode:pilot.cat.mode,shown:pilot.isShown(),x:Math.round(pilot.m.sx),y:Math.round(pilot.m.sy),px:Math.round(pilot.cat.x*3),py:Math.round(pilot.cat.y*3*CursorPets.S)})').catch(e=>({error:e.message}));
    log.push({t:Date.now()-t0,cursor:p,visible:win.isVisible(),...o});
    if(Date.now()-t0<9000)return;
    clearInterval(timer);fs.mkdirSync(TEST,{recursive:true});fs.writeFileSync(path.join(TEST,'overlay.png'),(await win.webContents.capturePage()).toPNG());
    fs.writeFileSync(path.join(TEST,'result.json'),JSON.stringify({version:app.getVersion(),platform:process.platform,arch:process.arch,electron:process.versions.electron,native,hooked,display:display.bounds,tray:!!tray,log},null,1));app.quit();
  },300);
}

function menu(){
  const who=f=>Object.entries(pets).filter(([,p])=>f(p)).map(([id,p])=>({label:t(p.en,p.th),type:'radio',checked:conf.pet===id,click:()=>save({pet:id})}));
  const box=(label,k)=>({label,type:'checkbox',checked:conf[k],click:i=>save({[k]:i.checked})});
  const act=(label,n)=>({label,click:()=>send('act',n)});
  tray.setContextMenu(Menu.buildFromTemplate([
    {label:t('Show','แสดง'),type:'checkbox',checked:conf.on,accelerator:HOTKEY,registerAccelerator:false,click:i=>save({on:i.checked})},
    ...(mac&&!hooked?[{label:t('Allow clicks and scrolling…','อนุญาตให้รู้จังหวะคลิกและเลื่อน…'),click:allow}]:[]),
    {type:'separator'},
    {label:t('Follower','ตัวละคร'),submenu:[...[['cat','Cats','แมว'],['dog','Dogs','หมา'],['wild','Wild','สัตว์ป่า'],['farm','Farm','ในฟาร์ม'],['small','Small','ตัวเล็ก'],['bird','Birds','นก']].map(([k,en,th])=>({label:t(en,th),submenu:who(p=>p.kin===k)})),{type:'separator'},...who(p=>!p.kin)]},
    {label:t('Size','ขนาด'),submenu:[[1,'S'],[1.5,'M'],[2,'L'],[3,'XL']].map(([v,l])=>({label:l,type:'radio',checked:conf.scale===v,click:()=>save({scale:v})}))},
    {label:t('Moves','ท่าทาง'),submenu:(pets[conf.pet]?.acts||[]).map(([n,e,h])=>act(t(e,h),n))},
    {type:'separator'},
    box(t('Leap at far clicks','กระโจนเมื่อคลิกไกล'),'leap'),box(t('Hang on while dragging','เกาะเมาส์ตอนลาก'),'drag'),
    box(t('Roll when scrolling','กลิ้งตอนเลื่อนล้อ'),'wheel'),box(t('Get dizzy when shaken','มึนเมื่อเขย่าเมาส์'),'shake'),
    box(t('Show in screenshots','ให้ติดในภาพหน้าจอ'),'capture'),
    {type:'separator'},
    {label:t('Website and updates','เว็บไซต์และรุ่นใหม่'),click:()=>shell.openExternal('https://thiraphat-ps-dev.github.io/cursor-pets/')},
    {label:t('Quit','ออก'),click:()=>app.quit()}
  ]));
}
