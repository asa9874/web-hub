import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CameraFraming, cameraView, FOLLOW_SHOT } from '../src/game/cameraFraming.ts';

test('camera can retarget from the current shot and return to live follow', () => {
  const framing = new CameraFraming(false);
  const follow = { x: 320, y: 180 };
  assert.deepEqual(framing.step(0, follow), { ...follow, zoom: 1 });
  framing.setShot({ zoom: 0.75, focus: { x: 420, y: 140 } }, 1);
  const midpoint = framing.step(0.5, follow);
  assert.deepEqual(midpoint, { x: 370, y: 160, zoom: 0.875 });
  framing.setShot({ zoom: 1.25 }, 1);
  assert.deepEqual(framing.step(0, follow), midpoint);
  assert.deepEqual(framing.step(1, { x: 340, y: 176 }), { x: 340, y: 176, zoom: 1.25 });
  framing.setShot(FOLLOW_SHOT, 0);
  assert.deepEqual(framing.step(0, follow), { ...follow, zoom: 1 });
});

test('reduced motion applies the target shot immediately and world bounds use the real zoom origin', () => {
  const framing = new CameraFraming(true);
  const follow = { x: 320, y: 180 };
  framing.step(0, follow);
  framing.setShot({ zoom: 0.8, focus: { x: 400, y: 160 } }, 1);
  assert.deepEqual(framing.step(0, follow), { x: 400, y: 160, zoom: 0.8 });
  assert.deepEqual(cameraView({ width: 2560, height: 1440, scrollX: 0.4, scrollY: -65, zoom: 3.2, roundPixels: true, originX: 0, originY: 0 }),
    { x: 0, y: -65, width: 800, height: 450 });
});
