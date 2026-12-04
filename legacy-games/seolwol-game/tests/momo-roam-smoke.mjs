import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
import {createServer} from 'vite';

const server=await createServer({server:{host:'127.0.0.1',port:5188,strictPort:true},logLevel:'error'});
await server.listen();let browser;const errors=[];
try{
  browser=await chromium.launch({channel:'chrome',headless:true});
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{if(response.status()>=400)errors.push(`${response.status()} ${response.url()}`);});
  await page.goto('http://127.0.0.1:5188/?map=village&dialogue=floating',{waitUntil:'networkidle'});
  await page.waitForFunction(()=>window.__seolwol?.snapshot().ready&&window.__dialogue);
  const state=()=>page.evaluate(()=>window.__seolwol.snapshot());
  const move=async x=>{
    const before=await state(),direction=before.x<x?1:-1,key=direction>0?'d':'a';
    await page.keyboard.down(key);
    await page.waitForFunction(({x,direction})=>direction*(window.__seolwol.snapshot().x-x)>0,{x,direction});
    await page.keyboard.up(key);await page.waitForTimeout(220);
  };
  await page.evaluate(()=>{
    const source=document.querySelector('#game canvas'),canvas=document.createElement('canvas');
    canvas.width=1280;canvas.height=720;const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
    const recorder=new MediaRecorder(canvas.captureStream(60),{mimeType:'video/mp4;codecs=avc1.42001E',videoBitsPerSecond:6_000_000});
    const recording={samples:[],chunks:[],done:false,start:performance.now(),close:false,recorder};
    window.__roamRecording=recording;
    recorder.ondataavailable=event=>{if(event.data.size)recording.chunks.push(event.data);};
    recorder.onstop=async()=>{
      const blob=new Blob(recording.chunks,{type:'video/mp4'});
      recording.data=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.readAsDataURL(blob);});
      recording.done=true;
    };
    function draw(){
      if(recording.done)return;
      const state=window.__seolwol.snapshot(),npc=state.namedResidents[0];
      if(recording.close){
        const left=Math.round(npc.roam.homeX-Math.floor(state.cameraX)-160),top=150-Math.floor(state.cameraY);
        ctx.drawImage(source,left,top,320,180,0,0,1280,720);
      }else ctx.drawImage(source,0,0,640,360,0,0,1280,720);
      ctx.fillStyle='#161423e8';ctx.fillRect(22,20,445,70);
      ctx.fillStyle='#eddee8';ctx.font='20px "Malgun Gothic",sans-serif';ctx.fillText('모모 · 찻집 앞의 작은 산책',38,47);
      ctx.fillStyle='#c6b7cc';ctx.font='14px "Malgun Gothic",sans-serif';
      ctx.fillText(`${recording.close?'가까이 보기':'마을 전체 보기'} · ${npc.roam.action==='walk'?'걷기':'잠시 쉬는 중'}`,38,72);
      recording.samples.push(npc);requestAnimationFrame(draw);
    }
    recorder.start();draw();setTimeout(()=>recorder.stop(),19000);
  });
  await page.waitForTimeout(4200);
  await move(270);
  await page.evaluate(()=>{window.__roamRecording.close=true;});
  await page.waitForFunction(()=>window.__roamRecording.done,null,{timeout:25000});
  const recording=await page.evaluate(()=>({data:window.__roamRecording.data,samples:window.__roamRecording.samples}));
  await fs.mkdir('recordings',{recursive:true});await fs.mkdir('test-results',{recursive:true});
  await fs.writeFile('recordings/momo-village-roam-v1.mp4',Buffer.from(recording.data.split(',')[1],'base64'));
  const positions=recording.samples.map(s=>s.x);
  assert.ok(Math.min(...positions)>=375&&Math.max(...positions)<=435);
  assert.ok(Math.max(...positions)-Math.min(...positions)>40,'the NPC actually moves through the home area');
  assert.equal(new Set(recording.samples.map(s=>s.roam.action)).size,2);
  assert.equal(new Set(recording.samples.filter(s=>s.roam.action==='walk').map(s=>s.facing)).size,2);
  assert.equal(new Set(recording.samples.filter(s=>s.roam.action==='walk').map(s=>s.frame)).size,8);
  for(const npc of recording.samples){
    assert.equal(npc.feetY,304);assert.equal(npc.groundY,304);assert.equal(npc.shadowY,305);
    assert.equal(npc.scaleX,1);assert.equal(npc.scaleY,1);
    assert.ok(Math.abs(npc.roam.vx)<=48);
  }
  await page.screenshot({path:'test-results/momo-roam-village.png'});
  await move(380);
  await page.waitForFunction(()=>window.__seolwol.snapshot().namedResidents[0].roam.action==='walk',null,{timeout:7000});
  await page.keyboard.press('e');
  await page.waitForFunction(()=>window.__seolwol.snapshot().namedResidents[0].roam.talking);
  const floating=await state(),talkingX=floating.namedResidents[0].x;
  assert.equal(floating.dialogueActive,false,'floating dialogue does not lock the player');
  await page.keyboard.down('a');await page.waitForTimeout(180);await page.keyboard.up('a');
  await page.waitForTimeout(300);
  assert.equal((await state()).namedResidents[0].x,talkingX);
  assert.ok((await state()).x<floating.x);
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>!window.__seolwol.snapshot().namedResidents[0].roam.talking);
  await page.waitForFunction(()=>window.__seolwol.snapshot().namedResidents[0].roam.action==='walk',null,{timeout:7000});
  await move(380);await page.keyboard.press('e');
  await page.waitForFunction(()=>window.__dialogue.snapshot().active);
  await page.keyboard.press('Digit1');
  await page.waitForFunction(()=>window.__seolwol.snapshot().dialogueActive&&window.__seolwol.snapshot().namedResidents[0].roam.talking);
  const bottom=await state();await page.waitForTimeout(400);
  assert.equal((await state()).namedResidents[0].x,bottom.namedResidents[0].x);
  assert.equal((await state()).namedResidents[0].roam.action,'idle');
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>window.__seolwol.snapshot().namedResidents[0].roam.action==='walk',null,{timeout:7000});
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'설정집 보기',exact:true}).click();
  const paused=await state();await page.waitForTimeout(300);
  assert.deepEqual((await state()).namedResidents,paused.namedResidents);
  await page.keyboard.press('Escape');
  const validation=await page.evaluate(async data=>{
    const video=document.createElement('video');video.muted=true;video.src=data;
    await new Promise((resolve,reject)=>{video.onloadedmetadata=resolve;video.onerror=reject;});
    const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=720;const ctx=canvas.getContext('2d');
    for(const [i,time] of [1,6,10,16].entries()){
      const seek=new Promise(resolve=>{video.onseeked=resolve;});video.currentTime=time;await seek;
      ctx.drawImage(video,i%2*640,Math.floor(i/2)*360,640,360);
    }
    return {duration:video.duration,width:video.videoWidth,height:video.videoHeight,contact:canvas.toDataURL('image/png').split(',')[1]};
  },recording.data);
  assert.ok(validation.duration>18&&validation.duration<21);
  assert.equal(validation.width,1280);assert.equal(validation.height,720);
  await fs.writeFile('recordings/momo-village-roam-contact.png',Buffer.from(validation.contact,'base64'));
  assert.deepEqual(errors,[]);
  const report={file:'recordings/momo-village-roam-v1.mp4',duration:validation.duration,range:[Math.min(...positions),Math.max(...positions)],idleAndWalk:true,bothDirections:true,walkFrames:8,grounded:true,dialogueStopsNpc:true,floatingPlayerFree:true,pauseFreezesNpc:true,errors};
  await fs.writeFile('test-results/momo-roam.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{await browser?.close();await server.close();}
