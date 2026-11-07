import test from 'node:test';
import assert from 'node:assert/strict';
import { monsterAttackPhase, stepMonsterAttack } from '../src/game/monsterAttack.ts';
import { MONSTERS } from '../src/game/monsters.ts';

const strike = MONSTERS.chopDummy.attack;
const right = { x: 30, y: 252, width: 20, height: 52 };
const left = { ...right, x: -50 };
const high = { ...right, y: 190 };

test('the chop deals damage once, only during the strike, and returns to idle after recovery', () => {
  const initial = stepMonsterAttack(null, strike, 0.01, 0, 304, right);
  assert.equal(monsterAttackPhase(initial.state, strike), 'windup');
  assert.equal(initial.hit, false);
  const windup = stepMonsterAttack(initial.state, strike, 0.21, 0, 304, right);
  assert.equal(windup.hit, false);
  const impact = stepMonsterAttack(windup.state, strike, 0.02, 0, 304, right);
  assert.equal(monsterAttackPhase(impact.state, strike), 'strike');
  assert.equal(impact.hit, true);
  const later = stepMonsterAttack(impact.state, strike, 0.04, 0, 304, right);
  assert.equal(later.hit, false);
  const recover = stepMonsterAttack(later.state, strike, 0.04, 0, 304, right);
  assert.equal(monsterAttackPhase(recover.state, strike), 'recovery');
  assert.equal(recover.hit, false);
  assert.deepEqual(stepMonsterAttack(recover.state, strike, 0.35, 0, 304, right), { state: null, hit: false });
});

test('the raised arm locks direction, and the chop misses behind, above and outside its reach', () => {
  const initial = stepMonsterAttack(null, strike, 0.01, 0, 304, right);
  const behind = stepMonsterAttack(initial.state, strike, 0.23, 0, 304, left);
  assert.equal(behind.state?.facing, 1);
  assert.equal(behind.hit, false);
  const above = stepMonsterAttack(behind.state, strike, 0.02, 0, 304, high);
  assert.equal(above.hit, false);
  const distant = stepMonsterAttack(above.state, strike, 0.02, 0, 304, { ...right, x: 57 });
  assert.equal(distant.hit, false);
  assert.equal(stepMonsterAttack(null, strike, 0.01, 0, 304, high).state, null);
  assert.equal(stepMonsterAttack(null, strike, 0.01, 0, 304, left).state?.facing, -1);
});
