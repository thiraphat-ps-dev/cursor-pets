'use strict';
/* Windows only: does the window in use cover the whole display the pets are on? Answers yes for films, slides and games,
   no for a maximised window, the desktop, or this app. */
module.exports=()=>{
  const koffi=require('koffi'),u=koffi.load('user32.dll'),s=koffi.load('shell32.dll');
  const RECT=koffi.struct({l:'long',t:'long',r:'long',b:'long'}),POINT=koffi.struct({x:'long',y:'long'}),INFO=koffi.struct({size:'uint32',monitor:RECT,work:RECT,flags:'uint32'});
  const ptr='intptr_t',front=u.func('__stdcall','GetForegroundWindow',ptr,[]),rect=u.func('__stdcall','GetWindowRect','int',[ptr,koffi.out(koffi.pointer(RECT))]),
    style=u.func('__stdcall','GetWindowLongW','long',[ptr,'int']),name=u.func('__stdcall','GetClassNameW','int',[ptr,koffi.out(koffi.pointer('char16_t')),'int']),
    owner=u.func('__stdcall','GetWindowThreadProcessId','uint32',[ptr,koffi.out(koffi.pointer('uint32'))]),of=u.func('__stdcall','MonitorFromWindow',ptr,[ptr,'uint32']),
    at=u.func('__stdcall','MonitorFromPoint',ptr,[POINT,'uint32']),cursor=u.func('__stdcall','GetCursorPos','int',[koffi.out(koffi.pointer(POINT))]),
    info=u.func('__stdcall','GetMonitorInfoW','int',[ptr,koffi.inout(koffi.pointer(INFO))]),state=s.func('__stdcall','SHQueryUserNotificationState','int',[koffi.out(koffi.pointer('int'))]);
  const CAPTION=0xC00000,NEAREST=2;
  // ours: the pets' window when they are at home, or nothing when they follow the pointer
  const ask=ours=>{
    const w=front();if(!w)return{full:false};
    const pid=[0];owner(w,pid);if(pid[0]===process.pid)return{full:false,why:'own window'};
    const m=of(w,NEAREST),p={};cursor(p);const here=ours?of(Number(ours.readBigInt64LE()),NEAREST):at(p,NEAREST);
    const buf=['\0'.repeat(64)];name(w,buf,64);const cls=buf[0],r={},i={size:koffi.sizeof(INFO)};rect(w,r);info(m,i);const M=i.monitor;
    const covers=r.l<=M.l&&r.t<=M.t&&r.r>=M.r&&r.b>=M.b,bare=(style(w,-16)&CAPTION)!==CAPTION,desk=/^(Progman|WorkerW|Shell_TrayWnd)$/.test(cls);
    // a game that owns the display, or presentation mode
    const q=[0];const owned=state(q)===0&&(q[0]===3||q[0]===4);
    return{full:here===m&&!desk&&(covers&&bare||owned),cls,covers,bare,state:q[0]};
  };
  return ask;
};
