import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const server = await createServer({server:{host:'127.0.0.1',port:5192,strictPort:true},logLevel:'error'});
await server.listen();
let browser;
const errors=[];
await fs.mkdir('test-results/sakura',{recursive:true});
try {
  browser=await chromium.launch({channel:'chrome',headless:true});
  const context=await browser.newContext({viewport:{width:1280,height:720},recordVideo:{dir:'test-results/sakura',size:{width:1280,height:720}}});
  const videoStart=Date.now();
  const page=await context.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`);});
  await page.goto('http://127.0.0.1:5192/?map=village',{waitUntil:'networkidle'});
  await page.waitForFunction(()=>window.__seolwol?.snapshot().ready);
  const snapshot=()=>page.evaluate(()=>window.__seolwol.snapshot());
  assert.equal((await snapshot()).sakura.count,1);
  assert.equal((await snapshot()).lighting.sakuraSources,5);
  await page.evaluate(()=>{
    window.__sakuraWalk={samples:0,invalid:[]};
    const sample=()=>{
      const s=window.__seolwol.snapshot();
      if(Math.abs(s.vx)>100){window.__sakuraWalk.samples++;if(!s.grounded||s.y!==304)window.__sakuraWalk.invalid.push([s.x,s.y]);}
      requestAnimationFrame(sample);
    };requestAnimationFrame(sample);
  });
  await page.keyboard.down('ArrowRight');await page.keyboard.down('Shift');
  await page.waitForFunction(()=>window.__seolwol.snapshot().x>4610,null,{timeout:30000});
  await page.keyboard.up('ArrowRight');await page.keyboard.up('Shift');await page.waitForTimeout(800);
  await page.screenshot({path:'test-results/sakura/approach.png'});
  const demoStartSeconds=(Date.now()-videoStart)/1000;
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(()=>window.__seolwol.snapshot().x>4810);
  await page.keyboard.up('ArrowRight');await page.waitForTimeout(850);
  const tree=await snapshot();
  assert.equal(tree.y,304);assert.equal(tree.sakura.width,560);assert.equal(tree.sakura.height,340);
  assert.ok(tree.cameraY<-20);
  assert.equal(await page.locator('#location-label').textContent(),'수호 벚나무 광장');
  await page.screenshot({path:'test-results/sakura/hero.png'});
  const motionSamples = await page.evaluate(async () => {
    const samples = [], start = performance.now();
    while (performance.now() - start < 8000) {
      samples.push(window.__seolwol.snapshot().sakura);
      await new Promise(resolve => setTimeout(resolve, 80));
    }
    return samples;
  });
  assert.ok(motionSamples.every(s=>s.textureKey==='village-sacred-sakura-v1'&&s.frameCount===1&&s.frame==='__BASE'));
  assert.ok(motionSamples.every(s=>s.rootX===4820&&s.rootYRendered===324&&s.buriedDepth===20));
  assert.ok(motionSamples.every(s=>s.emissionAlpha===.65),'pink blossom lighting stays constant');
  const curved = motionSamples[0].petals.filter(p=>{
    const trace=motionSamples.flatMap(s=>s.petals.filter(q=>q.id===p.id&&q.generation===p.generation));
    return Math.min(...trace.map(q=>q.vx)) < -3 && Math.max(...trace.map(q=>q.vx)) > 3;
  });
  assert.ok(curved.length>3,'multiple petals change direction within one fall');
  assert.notEqual((await snapshot()).sakura.petalTime,tree.sakura.petalTime);
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(()=>window.__seolwol.snapshot().x>4970);
  await page.keyboard.up('ArrowRight');await page.waitForTimeout(600);
  const demoEndSeconds=(Date.now()-videoStart)/1000;
  await page.keyboard.press('Escape');
  const paused=await snapshot();await page.waitForTimeout(300);
  assert.equal((await snapshot()).sakura.petalTime,paused.sakura.petalTime);
  assert.equal((await snapshot()).sakura.emissionAlpha,paused.sakura.emissionAlpha);
  assert.equal((await snapshot()).sakura.frame,paused.sakura.frame);
  assert.deepEqual((await snapshot()).sakura.petals,paused.sakura.petals);
  // Element screenshots include overlapping DOM; hide the pause veil while comparing the frozen canvas.
  await page.locator('#pause-overlay').evaluate(node=>{node.style.visibility='hidden';});
  const on=await page.locator('#game canvas').screenshot({path:'test-results/sakura/light-on.png'});
  await page.evaluate(()=>window.__seolwol.setLighting(false));
  assert.equal((await snapshot()).sakura.emissionVisible,false);
  const off=await page.locator('#game canvas').screenshot({path:'test-results/sakura/light-off.png'});
  const changed=await page.evaluate(async ({on,off})=>{
    const read=async data=>{const im=new Image();im.src=`data:image/png;base64,${data}`;await im.decode();const c=document.createElement('canvas');c.width=640;c.height=360;const ctx=c.getContext('2d');ctx.drawImage(im,0,0,640,360);return ctx.getImageData(0,0,640,360).data;};
    const a=await read(on),b=await read(off);let count=0;
    for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>30)count++;
    return count;
  },{on:on.toString('base64'),off:off.toString('base64')});
  assert.ok(changed>10000);
  await page.evaluate(()=>window.__seolwol.setLighting(true));
  await page.locator('#pause-overlay').evaluate(node=>{node.style.visibility='';});
  await page.keyboard.press('Escape');
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(()=>window.__seolwol.snapshot().x<4820);
  await page.keyboard.up('ArrowLeft');await page.waitForTimeout(800);
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:'test-results/sakura/mobile.png'});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  const walk=await page.evaluate(()=>window.__sakuraWalk);
  assert.deepEqual(walk.invalid,[]);assert.ok(walk.samples>500);
  const reduced=await context.newPage();
  reduced.on('pageerror',e=>errors.push(e.message));
  await reduced.emulateMedia({reducedMotion:'reduce'});
  await reduced.goto('http://127.0.0.1:5192/?map=village',{waitUntil:'networkidle'});
  await reduced.waitForFunction(()=>window.__seolwol?.snapshot().ready);
  const still=await reduced.evaluate(()=>window.__seolwol.snapshot().sakura);
  await reduced.waitForTimeout(500);
  const stillAfter=await reduced.evaluate(()=>window.__seolwol.snapshot().sakura);
  assert.equal(still.reducedMotion,true);assert.equal(stillAfter.frameCount,1);
  assert.equal(stillAfter.petalTime,0);assert.deepEqual(stillAfter.petals,still.petals);
  assert.deepEqual(errors,[]);
  const result={tree:tree.sakura,lightSources:tree.lighting.sakuraSources,heroTint:tree.lighting.heroTint,
    changedPixels:changed,continuousGround:true,staticTree:true,constantBlossomLight:true,curvingPetals:curved.length,
    pause:true,mobile:true,reducedMotion:true,demoStartSeconds,demoEndSeconds,errors};
  await context.close();
  await fs.copyFile(await page.video().path(),'test-results/sakura/demo-full.webm');
  await fs.writeFile('test-results/sakura/result.json',JSON.stringify(result,null,2));
  const {petals,...compactTree}=result.tree;
  console.log(JSON.stringify({...result,tree:{...compactTree,petalCount:petals.length}},null,2));
}finally{await browser?.close();await server.close();}
