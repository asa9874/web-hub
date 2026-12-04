import test from 'node:test';
import assert from 'node:assert/strict';
import { locomotionPose, movingMeleePose, strideAdvance } from '../src/game/movingMelee.ts';

test('dedicated whole-body attack frames follow locomotion phase and reverse as a whole when backpedaling', () => {
  for (const vx of [105, 250, -105, -250]) for (let phase = 0; phase < 3; phase += 0.13) {
    const gait = locomotionPose(vx, phase);
    for (const facing of [-1, 1] as const) for (let slash = 0; slash < 4; slash++) {
      const pose = movingMeleePose(vx, true, phase, slash, facing)!;
      assert.equal(pose.gait, gait.key);
      assert.equal(pose.gaitFrame, Math.sign(vx) !== facing ? (8 - gait.frame) % 8 : gait.frame);
      assert.equal(pose.slashFrame, slash);
      assert.equal(pose.reversed, Math.sign(vx) !== facing);
      assert.ok(pose.frame >= 0 && pose.frame < 32);
    }
  }
  assert.equal(movingMeleePose(0, true, 0, 0, 1), null);
  assert.equal(movingMeleePose(250, false, 0, 0, 1), null);
});

test('switching walk and run changes cadence without resetting the step phase', () => {
  let phase = 0.61;
  const before = locomotionPose(105, phase).frame;
  assert.equal(locomotionPose(250, phase).frame, before);
  phase += strideAdvance(250, 104);
  assert.equal(locomotionPose(250, phase).frame, before);
  phase += strideAdvance(105, 64);
  assert.equal(locomotionPose(105, phase).frame, before);
});
