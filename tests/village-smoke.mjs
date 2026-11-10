import { clickThrow } from './throw-input.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const server=await createServer({server:{host:'127.0.0.1',port:5179,strictPort:true},logLevel:'error'});
await server.listen();
let browser;
const errors=[];
await fs.mkdir('test-results',{recursive:true});
try {
  browser=await chromium.launch({channel:'chrome',headless:true});
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400)errors.push(`${response.status()} ${response.url()}`);});
  await page.goto('http://127.0.0.1:5179/',{waitUntil:'networkidle'});
  await page.waitForFunction(()=>window.__seolwol?.snapshot().ready);
  const snapshot=()=>page.evaluate(()=>window.__seolwol.snapshot());
  const start=await snapshot();
  assert.equal(start.mapId,'village');
  assert.equal(start.targets.length,0);
  assert.ok(start.lighting.sources>60);
  assert.ok(start.lighting.occluders>=35);
  assert.equal(start.lighting.dynamicShadows,true);
  assert.equal(start.lighting.cellSize,2);
  assert.ok(start.lighting.visibleSources>0&&start.lighting.visibleSources<start.lighting.sources);
  assert.ok(start.lighting.renderedShadows>=2);
  assert.equal(start.residentFeet.length,15);
  assert.equal(start.namedResidents.length,1);
  const child=start.namedResidents[0];
  assert.equal(child.id,'pink-rabbit-child');
  assert.equal(child.visibleHeight,62);
  assert.equal(child.scaleX,1);assert.equal(child.scaleY,1);
  assert.equal(child.feetY,304);assert.equal(child.shadowY,305);
  assert.ok(start.residentFeet.every(resident=>resident.feetY===resident.groundY&&resident.groundY===304),'all visible NPC soles meet the walkable ground');
  assert.ok(start.residentFeet.every(resident=>resident.shadowY===resident.groundY+1),'contact shadows stay directly beneath the feet');
  await page.waitForTimeout(500);
  await page.screenshot({path:'test-results/village-entrance.png'});
  await page.evaluate(()=>{
    window.__villageWalk={count:0,invalid:[]};
    function sample(){
      const state=window.__seolwol.snapshot();
      if(state.mapId!=='village')return;
      if(state.vx>100){window.__villageWalk.count++;if(!state.grounded||state.y!==304)window.__villageWalk.invalid.push({x:state.x,y:state.y});}
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
  const shots=[];
  for(const [name,x]of[['market-west',1030],['bridge-main',1510],['market-east',2220],['bridge-small',3290],['houses-east',4380]]){
    await page.keyboard.down('d');
    await page.waitForFunction(target=>window.__seolwol.snapshot().x>target,x,{timeout:15000});
    await page.keyboard.up('d');
    await page.waitForTimeout(350);
    const state=await snapshot();assert.equal(state.grounded,true);assert.equal(state.y,304);
    await page.screenshot({path:`test-results/village-${name}.png`});
    shots.push({name,x:state.x,zone:await page.locator('#location-label').textContent()});
  }
  const walk=await page.evaluate(()=>window.__villageWalk);
  assert.ok(walk.count>600);assert.deepEqual(walk.invalid,[],'both bridge decks join the streets without falling');
  await page.keyboard.down('w');await page.waitForTimeout(300);await page.keyboard.up('w');
  await page.waitForFunction(()=>window.__seolwol.snapshot().grounded);
  assert.equal((await snapshot()).y,304);
  await clickThrow(page);await page.waitForTimeout(300);
  assert.ok((await snapshot()).shurikens.emitted>0);
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'설정집 보기',exact:true}).click();
  assert.equal((await snapshot()).paused,true);
  await page.keyboard.press('Escape');
  await page.locator('#resume-button').click();
  await page.waitForFunction(()=>!window.__seolwol.snapshot().paused);
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:'test-results/village-mobile.png'});
  assert.equal(await page.getByLabel('맵 선택').isVisible(),false);
  await page.getByRole('button',{name:'일시정지',exact:true}).click();
  assert.ok(await page.getByLabel('맵 선택').isVisible());
  await page.setViewportSize({width:1280,height:720});
  await page.getByLabel('맵 선택').selectOption('training');
  await page.waitForURL('**/?map=training');
  await page.waitForFunction(()=>window.__seolwol?.snapshot().ready);
  assert.equal((await snapshot()).mapId,'training');assert.equal((await snapshot()).targets.length,3);
  await page.keyboard.press('Escape');
  await page.getByLabel('맵 선택').selectOption('village');
  await page.waitForURL('**/?map=village');
  await page.waitForFunction(()=>window.__seolwol?.snapshot().ready);
  assert.equal((await snapshot()).x,190);
  assert.deepEqual(errors,[]);
  const result={width:start.mapWidth,lighting:start.lighting,bridgeTraversal:true,walkingSamples:walk.count,shots,mapSelection:true,errors};
  await fs.writeFile('test-results/village.json',JSON.stringify(result,null,2));
  console.log(JSON.stringify(result,null,2));
}finally{await browser?.close();await server.close();}
