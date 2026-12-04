import {missile} from '../assets/pixel-source/missiles.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {createFrame,painterFor,composite,hex} from '../vendor/pixelfx/src/core/index.js';
import {encodePNG} from '../vendor/pixelfx/tools/lib/png.mjs';
import {loadEffect,renderFrames,spriteSheet,contactSheet} from '../vendor/pixelfx/tools/lib/fxlib.mjs';
const out='public/assets/pixel/spells',round=+(process.env.SPELL_ROUND||1),review=`artifacts/spell-rebuild/round-${round}`;mkdirSync(out,{recursive:true});mkdirSync(review,{recursive:true});
const gold=['#34223e','#68423e','#a66a36','#d99f40','#ffe381','#fff4c7','#ffffff'];
const recipes=[
 ['ice-lance','ice/ice-lance',{length:24},1],['sun-lance','ice/ice-lance',{length:32,palette:gold},1],
 ['ice-hit','ice/snowflake-burst',{},.6],['fire-hit','explosions/small-explosion',{},.45],
 ['storm-hit','lightning/zap-hit',{},.7],['void-hit','shadow/dark-explosion',{},.45],
 ['sun-hit','holy/smite',{},.55],['sun-parry','lightning/thunderclap',{palette:gold,reach:72},1],['spell-charge','lightning/charge-up',{},.7],['gold-windup','lightning/charge-up',{palette:gold},.7],
 ['ice-field','ice/ice-spikes',{},1],['fire-field','shadow/shadow-flames',{palette:['#391628','#84272b','#c64c36','#ff9858','#ffe8a4','#ffffff']},1],
 ['storm-field','lightning/lightning-strike',{},1],['void-field','shadow/hex-sigil',{},1],
 ['sun-field','holy/holy-pillar',{},1],['stone-field','ice/ice-spikes',{palette:['#292537','#534450','#84675d','#b5a086','#e3d4ab','#fff5cb']},1],
];
const crops={'ice-field':[20,32,196,64],'stone-field':[20,32,196,64],'storm-field':[72,0,96,238],'void-field':[48,26,72,72],'sun-field':[48,0,96,208]};
function cropFrames(r,box){const [cx,cy,w,h]=box;const crop=(data)=>{const a=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const sx=cx+x,sy=cy+y;if(sx>=0&&sx<r.w&&sy>=0&&sy<r.h)a.set(data.subarray((sy*r.w+sx)*4,(sy*r.w+sx)*4+4),(y*w+x)*4);}return a;};return {...r,w,h,frames:r.frames.map(f=>({...f,clear:crop(f.clear),color:crop(f.color)}))};}
const sheets={};for(const [key,id,opts,scale] of recipes){const fx=await loadEffect(id);let r=renderFrames(fx,{fps:20,actor:false,options:{...opts,light:.25}});if(round>=3&&crops[key])r=cropFrames(r,crops[key]);const sheet=spriteSheet(fx,r,key);writeFileSync(`${out}/${key}.png`,sheet.png);writeFileSync(`${out}/${key}.json`,JSON.stringify(sheet.json));writeFileSync(`${review}/${key}-contact.png`,contactSheet(fx,r,{max:8,zoom:1}));sheets[key]={key:'spell-'+key,file:'spells/'+key+'.png',width:r.w,height:r.h,frames:r.n,fps:r.fps,loop:fx.meta.loop,pivot:crops[key]&&round>=3?[r.w/2,r.h/2]:key==='sun-parry'?[fx.meta.origin[0],fx.meta.origin[1]-22]:key==='ice-hit'?[fx.meta.origin[0],fx.meta.origin[1]-48]:key==='void-hit'?[fx.meta.origin[0],fx.meta.origin[1]-54]:key==='spell-charge'||key==='gold-windup'?[fx.meta.origin[0]+15,fx.meta.origin[1]-21]:key==='ice-lance'?[fx.meta.origin[0]-12,fx.meta.origin[1]]:key==='sun-lance'?[fx.meta.origin[0]-16,fx.meta.origin[1]]:fx.meta.origin,source:id,scale};}
// Six original elemental missiles: sphere, flame seed, spark, ink diamond, sun and stone.
// The opaque rim encloses exactly a 7px core at scale1; wisps are decorative.
const n=48,cell=32,f=createFrame(cell*8,cell*6),p=painterFor(f);
for(let family=0;family<6;family++)for(let i=0;i<8;i++){missile(p.place(i*cell+16,family*cell+16),family,i,round);}
const rgba=composite(f,new Uint8ClampedArray(f.w*f.h*4),null);writeFileSync(`${out}/missiles.png`,encodePNG(f.w,f.h,rgba));writeFileSync(`${review}/missiles.png`,encodePNG(f.w,f.h,rgba));
sheets.missiles={key:'spell-missiles',file:'spells/missiles.png',width:32,height:32,frames:48,fps:12,loop:true,pivot:[16,16],source:'original elemental Painter animation',scale:1};
const manifest={version:2,skill:'patch-gg/pixelfx',round,sheets};writeFileSync('src/spells/manifest.json',JSON.stringify(manifest,null,2));writeFileSync(`${out}/manifest.json`,JSON.stringify(manifest,null,2));console.log('Spell assets',Object.keys(sheets).length,'round',round);
