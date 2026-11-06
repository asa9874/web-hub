import {mkdirSync,writeFileSync} from 'node:fs';
import {createFrame,painterFor,composite,hex} from '../vendor/pixelfx/src/core/index.js';
import {encodePNG} from '../vendor/pixelfx/tools/lib/png.mjs';
import {LaboratoryWorld} from '../src/lab/world';
import {patternLibrary} from '../src/library/registry';
import {emptyInput} from '../src/core/types';
import {C} from '../src/core/config';
mkdirSync('public/assets/pixel/previews',{recursive:true});
for(const d of patternLibrary){const w=new LaboratoryWorld({id:d.id,repeat:false});let best:any=null,score=0;
 for(let tick=0;tick<1500;tick++){w.update(C.step,emptyInput());if(tick%12)continue;const s=w.labSnapshot(),n=s.hazardObjects.length+s.enemies;if(n>score){score=n;best=s;}}
 const f=createFrame(128,56),p=painterFor(f),c=hex('#'+d.color.toString(16));p.rect(0,0,128,56,hex('#0c192b'));p.line(2,52,126,52,hex('#365566'));
 if(best){for(const h of best.hazardObjects){const x=h.x/10,y=(h.y-120)/10;if(h.kind==='sigil')p.ring(x,y,3,1,c,.8);else if(h.kind==='line')p.line(x,y,h.x2/10,(h.y2-120)/10,c);else if(h.kind==='circle'||h.kind==='ring')p.ring(x,y,h.radius/10,1,c);else{const l=x-h.width/20,t=y-h.height/20;p.rect(l,t,h.width/10,h.height/10,c,.25);p.line(l,t,l+h.width/10,t,c);}}for(const b of best.projectileStates)p.circle(b.x/10,(b.y-120)/10,1,c);}
 writeFileSync(`public/assets/pixel/previews/${d.id}.png`,encodePNG(128,56,composite(f,new Uint8ClampedArray(128*56*4),null)));
}console.log('18 previews generated from actual new spell simulations');
