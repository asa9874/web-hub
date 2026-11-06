import test from 'node:test';
import assert from 'node:assert/strict';
import { SakuraMotion } from '../src/game/sakuraMotion.ts';

const create = () => new SakuraMotion(4820, 304, [{ x: 4690, y: 75 }, { x: 4820, y: 32 }, { x: 4960, y: 110 }]);

test('individual petals curve, reverse sideways drift, flutter up and change fall speed', () => {
  const motion = create(), traces = new Map();
  let rising = false;
  for (let i = 0; i < 60 * 20; i++) {
    motion.step(1 / 60);
    for (const p of motion.petals) {
      const key = `${p.id}:${p.generation}`;
      let trace = traces.get(key);
      if (!trace) { trace = { minX: p.vx, maxX: p.vx, minY: p.vy, maxY: p.vy }; traces.set(key, trace); }
      trace.minX = Math.min(trace.minX, p.vx); trace.maxX = Math.max(trace.maxX, p.vx);
      trace.minY = Math.min(trace.minY, p.vy); trace.maxY = Math.max(trace.maxY, p.vy);
      rising ||= p.vy < -1;
      assert.ok(p.y < 304 && Math.abs(p.x - 4820) <= 330);
      assert.ok(Number.isFinite(p.angle));
    }
  }
  const curved = [...traces.values()].filter(t => t.minX < -4 && t.maxX > 4 && t.maxY - t.minY > 12);
  assert.ok(curved.length > 20, 'each curved trajectory must belong to one continuously falling petal');
  assert.equal(rising, true, 'some petals briefly lift before falling again');
  assert.equal(motion.petals.length, 42);
  assert.ok(motion.petals.some(p => p.generation > 0), 'fallen petals respawn at the blossoms');
});

test('petal motion is stable across frame rates and does not advance while paused', () => {
  const slow = create(), fast = create();
  for (let i = 0; i < 30 * 8; i++) slow.step(1 / 30);
  for (let i = 0; i < 120 * 8; i++) fast.step(1 / 120);
  assert.deepEqual(slow.petals, fast.petals);
  const previous = structuredClone(slow.petals), time = slow.time;
  for (let i = 0; i < 100; i++) slow.step(0);
  assert.deepEqual(slow.petals, previous); assert.equal(slow.time, time);
});
