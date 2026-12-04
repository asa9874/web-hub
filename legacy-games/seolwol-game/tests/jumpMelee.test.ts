import test from 'node:test';
import assert from 'node:assert/strict';
import { jumpFrame, jumpMeleePose } from '../src/game/jumpMelee.ts';

const airborne = { grounded: false, landTimer: 0, airJumpsRemaining: 1, airTime: 0.15, vy: -180 };

test('jump attack follows rising, apex and falling states for every attack pose', () => {
  for (const [changes, expected] of [
    [{ airTime: 0.01 }, 0], [{ airTime: 0.04 }, 1], [{}, 2],
    [{ vy: -20 }, 3], [{ vy: 20 }, 3], [{ vy: 70 }, 4],
    [{ vy: 600, airTime: 2 }, 4], [{ airJumpsRemaining: 0, airTime: 0.01 }, 2],
  ] as const) {
    const state = { ...airborne, ...changes };
    assert.equal(jumpFrame(state), expected);
    for (let slash = 0; slash < 4; slash++) {
      const pose = jumpMeleePose(state, slash)!;
      assert.equal(pose.key, 'jumpSlash');
      assert.equal(pose.jumpFrame, expected);
      assert.equal(pose.frame, slash * 8 + expected);
      assert.ok(pose.frame >= 0 && pose.frame < 32);
      assert.ok(pose.jumpFrame < 5, 'no contact frame in midair');
    }
  }
});

test('jump attack landing pose requires ground contact and releases to grounded attacks after landing', () => {
  assert.equal(jumpMeleePose({ ...airborne, landTimer: 0.1, vy: 120 }, 2)?.jumpFrame, 4);
  const landed = { ...airborne, grounded: true, landTimer: 0.1, vy: 0 };
  assert.equal(jumpMeleePose(landed, 1)?.jumpFrame, 6);
  assert.equal(jumpMeleePose({ ...landed, landTimer: 0 }, 1), null);
});
