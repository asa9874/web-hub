import {it,expect} from 'vitest';
import {readFileSync,existsSync} from 'node:fs';
import manifest from '../src/spells/manifest.json';
import {LibraryProjectiles} from '../src/library/projectiles';
import {LaboratoryWorld} from '../src/lab/world';
import {emptyInput} from '../src/core/types';
import {C} from '../src/core/config';
it('all seventeen new spell atlases have valid alpha, pivots and complete loader frame ranges',()=>{
 expect(Object.keys(manifest.sheets)).toHaveLength(17);
 for(const s of Object.values(manifest.sheets)){
  const bytes=readFileSync('public/assets/pixel/'+s.file);expect(bytes[25]).toBe(6);expect(s.pivot[0]).toBeGreaterThanOrEqual(0);expect(s.pivot[0]).toBeLessThan(s.width);expect(s.pivot[1]).toBeLessThan(s.height);
  if(s.key==='spell-missiles'){expect(bytes.readUInt32BE(16)).toBe(256);expect(bytes.readUInt32BE(20)).toBe(192);expect(s.frames).toBe(48);}
  else{const json=JSON.parse(readFileSync('public/assets/pixel/'+s.file.replace('.png','.json'),'utf8'));expect(json.frames).toHaveLength(s.frames);expect(bytes.readUInt32BE(16)).toBe(json.meta.size.w);expect(bytes.readUInt32BE(20)).toBe(json.meta.size.h);}
 }
 for(const key of ['parry','hurt','charge','gold-charge','burst','bolt'])expect(existsSync('public/assets/pixel/'+key+'.png')).toBe(false);
});
it('pooled missiles reset spear geometry and ownership on reuse',()=>{
 const p=new LibraryProjectiles(),b=p.fire({x:500,y:500,angle:0,speed:500,special:true,length:32},9)!;expect(b.length).toBe(32);const index=p.items.indexOf(b);expect(p.extra[index].owner).toBe(9);p.release(index);const fresh=p.spawn('enemy',500,500,0,100)!;expect(fresh).toBe(b);expect(fresh.length).toBe(0);expect(p.extra[index].owner).toBe(0);
});
it('the emitted Winter Lance follows its captured warning line when the player moves during charge',()=>{
 const w=new LaboratoryWorld({id:'P03',repeat:false});let line:any;
 for(let i=0;i<200;i++){w.update(C.step,emptyInput());line=w.director.hazardPool.items.find(h=>h.live&&h.style===30);if(line)break;}
 expect(line).toBeTruthy();const expected=Math.atan2(line.y2-line.y,line.x2-line.x),initialX=w.player.x;
 for(let i=0;i<130;i++){w.update(C.step,{...emptyInput(),move:1});const b=w.bullets.items.find(b=>b.active&&b.length===24);if(b){expect(b.angle).toBeCloseTo(expected,10);expect(w.player.x).toBeGreaterThan(initialX+150);return;}}
 throw Error('No spear released');
});
