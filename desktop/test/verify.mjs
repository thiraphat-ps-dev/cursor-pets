// Reads what the app wrote down in its self-test and decides whether it really followed the mouse.
import {readFileSync} from 'node:fs';
const r=JSON.parse(readFileSync(process.argv[2],'utf8')),l=r.log.filter(e=>!e.error),late=l.slice(8),span=k=>Math.max(...late.map(e=>e[k]))-Math.min(...late.map(e=>e[k]));
const modes=[...new Set(l.map(e=>e.mode))];
console.log(`${r.platform} ${r.arch}, Electron ${r.electron}, display ${r.display.width}x${r.display.height}, click listener ${r.hooked?'on':'off'}, modes ${modes.join(' ')}`);
console.log('drew',JSON.stringify(r.drew));
console.log('home',JSON.stringify(r.home));
console.log('more',JSON.stringify(r.more));
const checks={
  'the page answered every time':l.length===r.log.length&&l.length>=20,
  'the pet is on screen':late.every(e=>e.visible&&e.shown),
  'the pointer moved':span('x')>200,
  'the pointer it saw is the real one':late.filter(e=>Math.hypot(e.x+r.display.x-e.cursor.x,e.y+r.display.y-e.cursor.y)<60).length>late.length*.8,
  'the pet moved after it':span('px')>100,
  'it drew in both kinds of motion':r.drew.smooth?.pictures>20&&r.drew.eco?.pictures>20,
  'a friend came along in a party hat':late.every(e=>e.pals===1&&e.hat==='party'),
  'the ball was thrown':late.some(e=>e.ball),
  'one click put the home down':!!r.home.asked&&!!r.home.clicked&&!r.home.veil&&Math.abs(r.home.x-600)<90,
  'the cat moved in':r.home.kind==='cat'&&r.home.live&&!!r.home.spot,
  'the window with pictures works':r.more.pictures>=20&&r.more.picked==='tabby',
  'a friend goes for a walk while the mouse rests':/^(on|busy|together)$/.test(r.more.friend),
  'it hides under a full screen and comes back (Windows)':r.platform==='darwin'||r.more.asks&&r.more.hid&&r.more.back,
  'the click library loads':r.native===true,
  'the click listener runs (macOS needs permission first)':r.hooked||r.platform==='darwin',
  'scrolling reached the pet, when clicks are allowed':!r.hooked||modes.includes('roll'),
};
for(const[k,v]of Object.entries(checks))console.log(v?'ok  ':'FAIL',k);
process.exit(Object.values(checks).every(Boolean)?0:1);
