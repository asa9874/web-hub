import test from 'node:test';
import assert from 'node:assert/strict';
import { NpcRoam } from '../src/game/npcRoam.ts';

const create = () => new NpcRoam({homeX:405,minX:375,maxX:435,speed:48,idleMin:1.5,idleMax:3.2});

test('ambient roaming stays near home and alternates idle, walking and both directions',()=>{
  const npc=create(),actions=new Set(),facings=new Set();
  for(let i=0;i<60*600;i++){
    npc.step(1/60);
    const s=npc.state;actions.add(s.action);if(s.action==='walk')facings.add(s.facing);
    assert.ok(s.x>=375&&s.x<=435);
    assert.ok(Math.abs(s.vx)<=48);
    assert.ok(s.targetX>=375&&s.targetX<=435);
  }
  assert.deepEqual(actions,new Set(['idle','walk']));assert.equal(facings.size,2);
});

test('conversation stops an active walk and resumes with a pause after closing',()=>{
  const npc=create();
  while(npc.state.action!=='walk')npc.step(1/60);
  for(let i=0;i<15;i++)npc.step(1/60);
  const x=npc.state.x;
  for(let i=0;i<300;i++)npc.step(1/60,true,350);
  assert.equal(npc.state.x,x);assert.equal(npc.state.vx,0);
  assert.equal(npc.state.action,'idle');assert.equal(npc.state.facing,-1);
  npc.step(1/60,false);
  assert.equal(npc.state.x,x);assert.equal(npc.state.action,'idle');
  for(let i=0;i<300;i++)npc.step(1/60,false);
  assert.notEqual(npc.state.x,x);
});

test('walking frames follow distance through acceleration rather than sliding at full animation speed',()=>{
  const npc=create();
  while(npc.state.action!=='walk')npc.step(1/60);
  const x=npc.state.x;
  npc.step(1/60);
  assert.ok(Math.abs(npc.state.vx)>0&&Math.abs(npc.state.vx)<48);
  assert.ok(Math.abs(npc.state.animationTime-Math.abs(npc.state.x-x)/48)<1e-10);
});
