import assert from 'node:assert/strict';
import test from 'node:test';
import { createRainDrops, rainFrame, rainImpactAt } from '../src/game/rainMotion.ts';
import type { RainRoof } from '../src/game/rainMotion.ts';

test('a roof intercepts only its own layer, using the x position at the roof height', () => {
  const roofs: RainRoof[] = [
    { layer: 'play', x: 100, y: 180, width: 40 },
    { layer: 'play', x: 103, y: 160, width: 20 },
    { layer: 'background', x: 90, y: 110, width: 60 },
  ];
  assert.deepEqual(rainImpactAt(145, 300, .25, 'play', roofs), { x: 110, y: 160, roof: true });
  assert.deepEqual(rainImpactAt(125, 300, .25, 'play', roofs), { x: 125, y: 300, roof: false });
  assert.deepEqual(rainImpactAt(145, 300, .25, 'foreground', roofs), { x: 145, y: 300, roof: false });
  assert.deepEqual(rainImpactAt(145, 300, .25, 'background', roofs), { x: 97.5, y: 110, roof: true });
});

test('a falling drop stops at the impact and the splash is short-lived', () => {
  const [drop] = createRainDrops(20, [{ x: 0, y: 304, width: 20, depth: 12, kind: 'ground' }], [], 'play',
    { spacing: 20, speed: 400, length: 12, opacity: .4, floorOffset: 0, seed: 7, splashChance: 1 });
  const impactTime = drop.period + drop.flight - drop.phase;
  const before = rainFrame(drop, impactTime - .005);
  assert.ok(before?.kind === 'fall' && before.y < 304 && before.x < drop.impact.x);
  const after = rainFrame(drop, impactTime + .015);
  assert.ok(after?.kind === 'splash' && after.y === 304 && after.x === drop.impact.x && !after.roof);
  assert.equal(rainFrame(drop, impactTime + .16), null);
});
