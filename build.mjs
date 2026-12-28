// Joins core/*.js into one script and puts it where each version needs it. Run: node build.mjs
//   index.html          the web page as a single file, from src/index.html
//   extension/pets.js   the browser extension
//   desktop/pets.js     the Windows and macOS app
//   extension/pointers  the themed pointers as files
//   cursor-pets-extension.zip  the extension, for the download button
import {mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {crc32} from 'node:zlib';
import vm from 'node:vm';
const at=p=>new URL(p,import.meta.url),read=p=>readFileSync(at(p),'utf8').replace(/\r\n/g,'\n');
const pets=['base','cat','zoo','wear','chain','blade','flyers','things','more','family','home','play','life','pilot'].map(f=>read(`core/${f}.js`)).join('');
for(const d of['extension','desktop'])writeFileSync(at(d+'/pets.js'),pets);
const tag='<script src="core/pets.js"></script>',page=read('src/index.html');
if(!page.includes(tag))throw Error('src/index.html no longer loads core/pets.js');
writeFileSync(at('index.html'),page.replace(tag,()=>'<script>\n'+pets+'</script>'));

const box=vm.createContext({Path2D:class{}});vm.runInContext(pets,box);mkdirSync(at('extension/pointers'),{recursive:true});
for(const id in box.CursorPets.PETS)writeFileSync(at(`extension/pointers/${id}.svg`),decodeURIComponent(box.CursorPets.pointerCss(id).match(/svg\+xml,([^"]+)"/)[1])+'\n');

// a plain zip without compression or dates, so the same files always give the same bytes
const files=readdirSync(at('extension'),{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>(f.parentPath.replace(/\\/g,'/').replace(/\/$/,'')+'/'+f.name).split('/extension/').pop()).sort(),parts=[],index=[];let offset=0;
for(const f of files){
  const raw=readFileSync(at('extension/'+f)),data=/\.png$/.test(f)?raw:Buffer.from(raw.toString('utf8').replace(/\r\n/g,'\n')),name=Buffer.from('cursor-pets-extension/'+f),h=Buffer.alloc(30),c=Buffer.alloc(46);
  h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt16LE(0x5c21,12);h.writeUInt32LE(crc32(data),14);h.writeUInt32LE(data.length,18);h.writeUInt32LE(data.length,22);h.writeUInt16LE(name.length,26);
  c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(20,4);h.copy(c,6,4,30);c.writeUInt32LE(offset,42);
  parts.push(h,name,data);index.push(c,name);offset+=30+name.length+data.length;
}
const dir=Buffer.concat(index),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(dir.length,12);end.writeUInt32LE(offset,16);
writeFileSync(at('cursor-pets-extension.zip'),Buffer.concat([...parts,dir,end]));
console.log('built',Math.round(pets.length/1024)+' KB of pets');
