import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const server=await createServer({server:{host:'127.0.0.1',port:5186,strictPort:true},logLevel:'error'});
await server.listen();let browser;
const errors=[];
await fs.mkdir('test-results',{recursive:true});
try {
  browser=await chromium.launch({channel:'chrome',headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000}});
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400)errors.push(`${response.status()} ${response.url()}`);});
  await page.goto('http://127.0.0.1:5186/?map=village',{waitUntil:'networkidle'});
  await page.waitForFunction(()=>window.__seolwol?.snapshot().ready);
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'설정집 보기',exact:true}).click();
  assert.equal(await page.locator('.codex-character').count(),2);
  await page.waitForFunction(()=>[...document.querySelectorAll('.codex-character img')].every(img=>img.complete&&img.naturalWidth>0));
  await page.screenshot({path:'test-results/momo-codex-collection.png'});
  await page.getByRole('button',{name:'모모 상세 보기'}).click();
  assert.equal(await page.locator('[data-detail]').getAttribute('data-character'),'momo');
  const profile=await page.locator('#codex-profile').innerText();
  assert.match(profile,/모모/);assert.match(profile,/설월보다/);assert.match(profile,/덧니/);assert.match(profile,/설정 초안/);
  await page.screenshot({path:'test-results/momo-codex-profile.png'});
  assert.equal(await page.evaluate(()=>window.__seolwol.snapshot().paused),true);
  await page.getByRole('tab',{name:'설정화',exact:true}).click();
  assert.equal(await page.locator('[data-art]').count(),6);
  await page.waitForFunction(()=>{const img=document.querySelector('[data-art-image]');return img.complete&&img.naturalWidth>0;});
  await page.screenshot({path:'test-results/momo-codex-sheet.png'});
  await page.getByRole('button',{name:'크게 보기 ↗',exact:true}).click();
  assert.equal(await page.locator('.codex-lightbox').getAttribute('aria-label'),'모모 설정화 확대 보기');
  assert.match(await page.locator('.codex-lightbox img').getAttribute('src'),/momo-design-sheet-v1/);
  await page.keyboard.press('Escape');
  for(const label of ['전신 스탠딩','기본 초상화','웃음 초상화','인게임 도트','설월과 크기 비교']){
    await page.locator('[data-art]').filter({hasText:label}).click();
    await page.waitForFunction(()=>{const img=document.querySelector('[data-art-image]');return img.complete&&img.naturalWidth>0;});
    assert.equal(await page.locator('[data-art-name]').innerText(),label);
    if(label==='인게임 도트')assert.match(await page.locator('[data-art-image]').getAttribute('src'),/idle-right-v1-64x96/);
  }
  await page.getByRole('tab',{name:'동작 애니메이션'}).click();
  const canvas=page.locator('#codex-animation');
  await page.waitForFunction(()=>document.querySelector('#codex-animation').dataset.character==='momo'&&document.querySelector('#codex-animation').dataset.frame==='idle-0');
  assert.equal(await canvas.getAttribute('data-playing'),'true');
  for(const action of ['달리기','점프'])assert.equal(await page.getByRole('button',{name:`${action} · 준비 중`,exact:true}).isDisabled(),true);
  await page.getByRole('button',{name:'애니메이션 일시정지',exact:true}).click();
  const pausedFrame=await canvas.getAttribute('data-frame');
  await page.waitForTimeout(200);
  assert.equal(await canvas.getAttribute('data-frame'),pausedFrame);
  await page.getByRole('button',{name:'한 장씩',exact:true}).click();
  assert.notEqual(await canvas.getAttribute('data-frame'),pausedFrame);
  await page.getByLabel('애니메이션 재생 속도').selectOption('1.5');
  await page.getByRole('button',{name:'애니메이션 재생',exact:true}).click();
  const previewFrames=await page.evaluate(async()=>{
    const frames=new Set(),canvas=document.querySelector('#codex-animation');
    const end=performance.now()+2100;
    while(performance.now()<end){frames.add(canvas.dataset.frame);await new Promise(resolve=>requestAnimationFrame(resolve));}
    return [...frames];
  });
  assert.equal(previewFrames.length,6,'all six idle frames play in the codex');
  await page.getByRole('button',{name:'걷기',exact:true}).click();
  assert.equal(await canvas.getAttribute('data-clip'),'walk');
  assert.equal(await canvas.getAttribute('aria-label'),'모모 걷기 애니메이션 미리보기');
  const walkFrames=await page.evaluate(async()=>{
    const frames=new Set(),canvas=document.querySelector('#codex-animation');
    const end=performance.now()+1300;
    while(performance.now()<end){frames.add(canvas.dataset.frame);await new Promise(resolve=>requestAnimationFrame(resolve));}
    return [...frames];
  });
  assert.equal(walkFrames.length,8,'all eight walking frames play and loop');
  await page.getByRole('button',{name:'애니메이션 일시정지',exact:true}).click();
  await page.getByRole('button',{name:'걷기',exact:true}).click();
  for(let i=0;i<8;i++){
    assert.equal(await canvas.getAttribute('data-frame'),`walk-${i}`);
    await page.getByRole('button',{name:'한 장씩',exact:true}).click();
  }
  assert.equal(await canvas.getAttribute('data-frame'),'walk-0','frame stepping wraps without the idle pose');
  await page.screenshot({path:'test-results/momo-codex-walk-right.png'});
  await page.getByRole('button',{name:'방향 전환'}).click();
  assert.equal(await canvas.getAttribute('data-facing'),'-1');
  assert.equal(await canvas.getAttribute('data-clip'),'walk');
  await page.screenshot({path:'test-results/momo-codex-walk-left.png'});
  await page.getByRole('button',{name:'대기',exact:true}).click();
  assert.equal(await canvas.getAttribute('data-frame'),'idle-0');
  await page.screenshot({path:'test-results/momo-codex-motion.png'});
  await page.getByRole('button',{name:'← 인물 목록'}).click();
  await page.getByRole('button',{name:'설월 상세 보기'}).click();
  await page.getByRole('tab',{name:'동작 애니메이션'}).click();
  await page.getByRole('button',{name:'달리기',exact:true}).click();
  assert.equal(await canvas.getAttribute('data-character'),'seolwol');
  assert.equal(await canvas.getAttribute('data-clip'),'run');
  await page.getByRole('button',{name:'← 인물 목록'}).click();
  await page.getByRole('button',{name:'모모 상세 보기'}).click();
  await page.getByRole('tab',{name:'동작 애니메이션'}).click();
  assert.equal(await canvas.getAttribute('data-character'),'momo');
  assert.equal(await canvas.getAttribute('data-frame'),'idle-0');
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('button',{name:'걷기',exact:true}).click();
  assert.equal(await canvas.getAttribute('data-clip'),'walk');
  await page.screenshot({path:'test-results/momo-codex-mobile.png'});
  assert.equal(await page.locator('.codex-dialog').evaluate(element=>element.scrollWidth>element.clientWidth),false);
  await page.getByRole('tab',{name:'설정 텍스트'}).click();
  await page.screenshot({path:'test-results/momo-codex-mobile-profile.png'});
  await page.keyboard.press('Escape');
  await page.locator('#resume-button').click();
  await page.waitForFunction(()=>!window.__seolwol.snapshot().paused);
  await page.setViewportSize({width:1280,height:720});
  await page.keyboard.down('d');await page.waitForFunction(()=>window.__seolwol.snapshot().x>365);
  await page.keyboard.up('d');await page.waitForTimeout(200);
  assert.ok(await page.getByRole('button',{name:'모모와 대화'}).isVisible());
  await page.keyboard.press('e');
  await page.waitForFunction(()=>window.__dialogue.snapshot().active);
  assert.match(await page.locator('.dialogue-floating-portrait img').getAttribute('alt'),/모모/);
  await page.keyboard.press('Escape');
  assert.deepEqual(errors,[]);
  await fs.mkdir('recordings',{recursive:true});
  const recording=await page.evaluate(async()=>{
    const source=document.querySelector('#game canvas');
    const canvas=document.createElement('canvas');canvas.width=960;canvas.height=540;
    const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
    const recorder=new MediaRecorder(canvas.captureStream(60),{mimeType:'video/mp4;codecs=avc1.42001E',videoBitsPerSecond:4_000_000});
    const chunks=[],samples=[];
    recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data);};
    let running=true;
    function draw(){
      if(!running)return;
      const state=window.__seolwol.snapshot(),child=state.namedResidents[0];
      const left=Math.round(child.x-Math.floor(state.cameraX)-160);
      ctx.drawImage(source,left,150,320,180,0,0,960,540);
      ctx.fillStyle='#161423df';ctx.fillRect(18,16,410,52);
      ctx.fillStyle='#ecdde6';ctx.font='18px "Malgun Gothic",sans-serif';ctx.fillText('모모 · 자율 대기와 걷기',32,40);
      ctx.fillStyle='#bfb1c7';ctx.font='12px "Malgun Gothic",sans-serif';ctx.fillText('찻집 앞의 작은 활동 범위 · 대기와 걷기 전환',32,58);
      samples.push(child);requestAnimationFrame(draw);
    }
    recorder.start();draw();await new Promise(resolve=>setTimeout(resolve,5700));
    const blob=await new Promise(resolve=>{recorder.onstop=()=>resolve(new Blob(chunks,{type:'video/mp4'}));recorder.stop();});running=false;
    const data=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(blob);});
    return {data,samples};
  });
  assert.ok(recording.samples.some(sample=>sample.roam.action==='idle'));
  assert.ok(recording.samples.some(sample=>sample.roam.action==='walk'));
  for(const sample of recording.samples){
    assert.equal(sample.feetY,304);assert.equal(sample.groundY,304);
    assert.equal(sample.scaleX,1);assert.equal(sample.scaleY,1);assert.equal(sample.visibleHeight,62);
    assert.ok(sample.x>=375&&sample.x<=435);
  }
  await fs.writeFile('recordings/momo-roam-smoke.mp4',Buffer.from(recording.data.split(',')[1],'base64'));
  await page.screenshot({path:'test-results/momo-roam-smoke.png'});
  await page.keyboard.press('Escape');await page.waitForTimeout(80);
  const pausedResident=await page.evaluate(()=>window.__seolwol.snapshot().namedResidents[0]);
  await page.waitForTimeout(300);
  assert.deepEqual(await page.evaluate(()=>window.__seolwol.snapshot().namedResidents[0]),pausedResident,'world pause freezes the NPC frame');
  await page.keyboard.press('Escape');
  assert.deepEqual(errors,[]);
  const report={name:'모모',characters:2,artworks:6,idleFrames:6,walkFrames:8,previewFrames,walkPreviewFrames:walkFrames,pendingMotions:2,switchingCharacters:true,dialogueName:true,feetFixed:true,worldPause:true,mobileOverflow:false,errors};
  await fs.writeFile('test-results/momo-codex.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{await browser?.close();await server.close();}
