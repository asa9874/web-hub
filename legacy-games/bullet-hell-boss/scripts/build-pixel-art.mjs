import {mkdirSync,writeFileSync,copyFileSync} from 'node:fs';
import {join} from 'node:path';
import {createFrame,painterFor,composite,hex} from '../vendor/pixelfx/src/core/index.js';
import {encodePNG} from '../vendor/pixelfx/tools/lib/png.mjs';
import {loadEffect,renderFrames,spriteSheet,contactSheet} from '../vendor/pixelfx/tools/lib/fxlib.mjs';
import {mage} from '../assets/pixel-source/actors.mjs';
import {arena} from '../assets/pixel-source/arena.mjs';
const round=+(process.env.PIXEL_ROUND||3),out='public/assets/pixel',review=`artifacts/pixel-rebuild/round-${round}`;mkdirSync(out,{recursive:true});mkdirSync(review,{recursive:true});
const write=(path,w,h,data)=>writeFileSync(path,encodePNG(w,h,data));
const rgba=(f)=>composite(f,new Uint8ClampedArray(f.w*f.h*4),null);
function atlas(name,cell,n,draw){const cols=8,rows=Math.ceil(n/cols),a=createFrame(cell*cols,cell*rows);for(let i=0;i<n;i++){const f=createFrame(cell,cell),p=painterFor(f);draw(p,i);const bytes=rgba(f);for(let y=0;y<cell;y++)for(let x=0;x<cell;x++){const j=y*cell+x,k=(y+Math.floor(i/cols)*cell)*a.w+x+i%cols*cell;a.color[k]=new Uint32Array(bytes.buffer)[j];}}write(`${out}/${name}.png`,a.w,a.h,rgba(a));return a;}
for(const boss of [false,true]){const name=boss?'boss':'player',cell=boss?80:64;const a=atlas(name,cell,24,(p,i)=>{p.place(cell/2,boss?70:59);mage(p,i,{boss,round});});write(`${review}/${name}-sheet.png`,a.w,a.h,rgba(a));const f=createFrame(cell,cell);mage(painterFor(f).place(cell/2,boss?70:59),0,{boss,round});write(`${out}/${name}-portrait.png`,cell,cell,rgba(f));}
// Three distinct character directions to inspect, at the same scale.
const alternatives=createFrame(360,110),ap=painterFor(alternatives);ap.rect(0,0,360,110,hex('#101a2c'));for(let v=0;v<3;v++){mage(ap.place(58+v*120,84),0,{variant:v,round});ap.place(0,0);ap.text(['HOODED MAGE','ARMORED SCOUT','SCARF RUNNER'][v],60+v*120,96,hex('#b3d6c9'),{align:'center'});}write(`${review}/directions.png`,360,110,rgba(alternatives));
const bg=createFrame(640,360);arena(painterFor(bg),{round});write(`${out}/arena.png`,640,360,rgba(bg));write(`${review}/arena.png`,640,360,rgba(bg));
// Menu key art is a fresh PixelFX composition, not a retained raster illustration.
const key=createFrame(640,360);arena(painterFor(key),{round});mage(painterFor(key).place(452,310),0,{round});mage(painterFor(key).place(544,254),12,{boss:true,round});write(`${out}/menu.png`,640,360,rgba(key));
// Compact projectile atlas: hard stepped rims and a controlled emissive core.
atlas('bullets',24,8,(p,i)=>{p.place(12,12);const pal=(i===0?['#123b57','#267e9c','#75ddea','#edfff5']:i===5?['#563817','#ae7934','#f1c96a','#fff4bd']:['#4a1b3e','#a93365','#ed6688','#ffe1c0']).map(hex);if(i===2){p.poly([[-8,0],[-3,-3],[6,-2],[9,0],[6,2],[-3,3]],pal[0]);p.line(-5,-1,7,-1,pal[2]);p.line(-1,0,8,0,pal[3]);}else if(i===3||i===5){p.poly([[0,-8],[6,0],[0,8],[-6,0]],pal[0]);p.poly([[0,-6],[4,0],[0,6],[-4,0]],pal[1]);p.line(0,-5,0,4,pal[2]);p.px(0,-2,pal[3]);if(i===5){p.line(-9,0,9,0,pal[2]);p.line(0,-9,0,9,pal[2]);p.rect(-1,-1,3,3,pal[3]);}}else if(i===7){for(let j=0;j<8;j++){const a=j*Math.PI/4;p.line(Math.cos(a)*6,Math.sin(a)*6,Math.cos(a)*9,Math.sin(a)*9,pal[2]);}p.rect(-2,-2,5,5,pal[3]);}else{const r=i===0?3:i===4?4:i===6?2:5;p.circle(0,0,r+1,pal[0]);p.circle(0,0,r,pal[1]);p.circle(-1,-1,r-1,pal[2]);p.rect(-1,-2,2,2,pal[3]);}});
const recipes=[['hit','impacts/hit-spark',{height:0,palette:['#152c3f','#22536f','#3688a2','#79dacb','#edffe6','#ffffff']},.55],['land','impacts/heavy-landing',{},.75],['phase','holy/feather-burst',{palette:['#26203f','#543963','#a46c9f','#d7abd0','#fff0d1','#ffffff'],glow:'#bd8dca'},1.2],['defeat','spawn/poof',{},1],['slash','melee/sword-slash',{},1],['flame','fire/spirit-flame',{},.7]];
const sheets={};for(const [key,id,options,scale] of recipes){const fx=await loadEffect(id),r=renderFrames(fx,{fps:24,actor:false,options:{...options,light:.4}}),sheet=spriteSheet(fx,r,key);writeFileSync(`${out}/${key}.png`,sheet.png);writeFileSync(`${out}/${key}.json`,JSON.stringify(sheet.json));writeFileSync(`${review}/${key}-contact.png`,contactSheet(fx,r,{max:9,zoom:1}));sheets[key]={key:`pixel-${key}`,file:`${key}.png`,width:r.w,height:r.h,frames:r.n,fps:r.fps,loop:fx.meta.loop,pivot:key==='parry'?[fx.meta.origin[0],fx.meta.origin[1]-24]:fx.meta.origin,source:id,scale};console.log(key,r.n,'frames');}
const manifest={generator:'patch-gg/pixelfx + original source in assets/pixel-source',round,pixelScale:2,actors:{player:{cell:64,frames:24,pivot:[32,59]},boss:{cell:80,frames:24,pivot:[40,40]}},sheets};writeFileSync('src/pixel/manifest.json',JSON.stringify(manifest,null,2));writeFileSync(`${out}/manifest.json`,JSON.stringify(manifest,null,2));
copyFileSync('vendor/pixelfx/LICENSE',`${out}/PIXELFX-LICENSE.txt`);copyFileSync('vendor/pixelfx/NOTICE.md',`${out}/PIXELFX-NOTICE.md`);
mkdirSync(`${out}/previews`,{recursive:true});
console.log('Actor assets built; run build-spell-previews.ts after generating spell art.');
