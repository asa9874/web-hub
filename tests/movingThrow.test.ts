import test from 'node:test';
import assert from 'node:assert/strict';
import { movingThrowPose } from '../src/game/movingThrow.ts';
import { locomotionPose } from '../src/game/movingMelee.ts';

const state = { vx: 105, grounded: true, landTimer: 0, airJumpsRemaining: 1, airTime: 0.2, vy: 0,
  throwAction: { time: 0.08, facing: 1 as const, released: false, queued: false } };

test('moving throws keep every original gait phase independently of all six throw frames', () => {
  for (const vx of [105, 250, -105, -250]) for (let phase = 0; phase < 2; phase += 0.13) {
    const gait = locomotionPose(vx, phase);
    for (const facing of [-1, 1] as const) for (let frame = 0; frame < 6; frame++) {
      const pose = movingThrowPose({ ...state, vx, throwAction: { ...state.throwAction, facing } }, phase, frame)!;
      assert.equal(pose.key, gait.key === 'run' ? 'runThrow' : 'walkThrow');
      const expected = Math.sign(vx) === facing ? gait.frame : (8 - gait.frame) % 8;
      assert.equal(pose.motionFrame, expected);
      assert.equal(pose.frame, frame * 8 + expected);
      assert.ok(pose.frame >= 0 && pose.frame < 48);
    }
  }
  assert.equal(movingThrowPose({ ...state, vx: 0 }, 0, 3), null);
  assert.equal(movingThrowPose({ ...state, throwAction: null }, 0, 3), null);
});

test('jump throws follow rising, apex, falling and real landing instead of playing contact in midair', () => {
  for (const [vy, expected] of [[-180, 2], [0, 3], [180, 4]]) for (let frame = 0; frame < 6; frame++) {
    const pose = movingThrowPose({ ...state, grounded: false, vy }, 0.2, frame)!;
    assert.equal(pose.key, 'jumpThrow'); assert.equal(pose.motionFrame, expected);
    assert.equal(pose.frame, frame * 8 + expected);
  }
  assert.equal(movingThrowPose({ ...state, landTimer: 0.1 }, 0.5, 3)?.motionFrame, 6);
  assert.equal(movingThrowPose({ ...state, grounded: false, airJumpsRemaining: 0, airTime: 0.01 }, 0.5, 3)?.motionFrame, 2);
});
