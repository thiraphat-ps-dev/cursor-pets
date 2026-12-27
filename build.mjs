// Joins core/*.js into one script and puts it where each version needs it. Run: node build.mjs
//   index.html          the web page as a single file, from src/index.html
//   extension/pets.js   the browser extension
//   desktop/pets.js     the Windows and macOS app
import {readFileSync,writeFileSync} from 'node:fs';
const at=p=>new URL(p,import.meta.url),read=p=>readFileSync(at(p),'utf8').replace(/\r\n/g,'\n');
const pets=['base','cat','chain','blade','flyers','pilot'].map(f=>read(`core/${f}.js`)).join('');
for(const d of['extension','desktop'])writeFileSync(at(d+'/pets.js'),pets);
const tag='<script src="core/pets.js"></script>',page=read('src/index.html');
if(!page.includes(tag))throw Error('src/index.html no longer loads core/pets.js');
writeFileSync(at('index.html'),page.replace(tag,()=>'<script>\n'+pets+'</script>'));
console.log('built',Math.round(pets.length/1024)+' KB of pets');
