import test from 'node:test';
import assert from 'node:assert/strict';
import { DASH, PlayerController, MOVEMENT } from '../src/game/controller.ts';
import { hitBoxesOverlap } from '../src/game/combat.ts';
import type { PlayerInput } from '../src/game/controller.ts';
import type { Surface } from '../src/game/world.ts';
import { WALL_JUMP_SHAFT } from '../src/game/wallPractice.ts';
import { ShurikenSystem, THROW } from '../src/game/throwing.ts';

const dt = 1 / 120;
const floor: Surface = { x: 0, y: 304, width: 2000, depth: 100, kind: 'ground' };
const empty: PlayerInput = { axis: 0, run: false, jumpHeld: false, jumpPressed: false, jumpReleased: false, attackPressed: false, throwPressed: false };
const input = (changes: Partial<PlayerInput> = {}): PlayerInput => ({ ...empty, ...changes });
const create = () => new PlayerController([floor], 2000, { x: 190, y: 304 });

function finishDash(player: PlayerController) {
  for (let tick = 0; tick < 30 && player.state.dash; tick++) {
    const end = player.step(empty, dt).find(event => event.type === 'dashEnd');
    if (end) return end;
  }
  assert.equal(player.state.dash, null);
}

test('a ground dash follows facing at rest and ignores direction changes during the burst', () => {
  const player = create();
  const start = player.step(input({ dashDirection: { x: 0, y: 0 } }), dt);
  assert.deepEqual(start[0], { type: 'dashStart', x: 190, y: 304, directionX: 1, directionY: 0, grounded: true });
  assert.equal(player.state.vx, DASH.speed);
  player.step(input({ dashDirection: { x: -1, y: -1 }, axis: -1 }), dt);
  assert.equal(finishDash(player)?.contact, null);
  assert.equal(player.state.x, 190 + DASH.distance);
  assert.equal(player.state.y, 304);
  assert.equal(player.state.vx, 0);
  player.step(empty, dt);
  assert.equal(player.state.x, 190 + DASH.distance);
});

test('all eight air dash directions travel the same distance without spending the air jump', () => {
  const directions = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  for (const [x, y] of directions) {
    const player = new PlayerController([floor], 2000, { x: 190, y: 140 });
    player.step(input({ dashDirection: { x, y } }), dt);
    assert.equal(finishDash(player)?.contact, null);
    const scale = DASH.distance / Math.hypot(x, y);
    assert.ok(Math.abs(player.state.x - (190 + x * scale)) < 0.001);
    assert.ok(Math.abs(player.state.y - (140 + y * scale)) < 0.001);
    assert.equal(player.state.airJumpsRemaining, 1);
  }
});

test('dash cooldown runs from launch and rejects early presses without buffering them', () => {
  const player = create();
  const dash = input({ dashDirection: { x: 1, y: 0 } });
  const startsDash = (controls: PlayerInput) => player.step(controls, dt).some(event => event.type === 'dashStart');

  assert.equal(startsDash(input({ dashDirection: { x: 0, y: 1 } })), false);
  assert.equal(player.state.dashCooldown, 0);
  assert.equal(startsDash(dash), true);
  assert.equal(player.state.dashCooldown, DASH.cooldown);
  const cooldownTicks = Math.round(DASH.cooldown / dt);
  for (let tick = 1; tick < cooldownTicks; tick++) assert.equal(startsDash(dash), false);
  assert.equal(startsDash(empty), false, 'the last early press does not fire when the cooldown expires');
  assert.equal(player.state.dashCooldown, 0);
  assert.equal(startsDash(dash), true);
  player.reset();
  assert.equal(startsDash(dash), true);
});

test('a fast dash stops at side walls, ceilings and the floor', () => {
  const slab: Surface = { x: 250, y: 100, width: 8, depth: 110, kind: 'solid' };
  const side = new PlayerController([floor, slab], 2000, { x: 190, y: 180 });
  side.step(input({ dashDirection: { x: 1, y: 0 } }), dt);
  assert.equal(finishDash(side)?.contact, 'wall');
  assert.equal(side.state.x, slab.x - MOVEMENT.bodyHalfWidth);
  assert.equal(side.state.wallSlide?.side, 1);
  assert.ok(side.state.dashCooldown > 0, 'wall contact does not end the cooldown');

  const below = new PlayerController([floor, slab], 2000, { x: 254, y: 304 });
  below.step(input({ dashDirection: { x: 0, y: -1 } }), dt);
  assert.equal(finishDash(below)?.contact, 'ceiling');
  assert.equal(below.state.y, slab.y + slab.depth + MOVEMENT.bodyHeight);

  const above = new PlayerController([floor], 2000, { x: 190, y: 230 });
  above.step(input({ dashDirection: { x: 0, y: 1 } }), dt);
  assert.equal(finishDash(above)?.contact, 'floor');
  assert.equal(above.state.y, floor.y);
  assert.equal(above.state.grounded, true);
});

const wall: Surface = { x: 200, y: 132, width: 50, depth: 89, kind: 'solid', material: 'stone' };

function approachWall(side: 1 | -1) {
  const player = new PlayerController([floor, wall], 2000, { x: side === 1 ? 182 : 268, y: 224 });
  for (let step = 0; step < 40 && !player.state.wallSlide; step++) player.step(input({ axis: side }), dt);
  return player;
}

test('solid sides grab from both directions and slide slowly without holding a movement key', () => {
  for (const side of [1, -1] as const) {
    const player = approachWall(side);
    assert.equal(player.state.wallSlide?.side, side);
    assert.equal(player.state.x, side === 1 ? 190 : 260);
    assert.equal(player.state.facing, side);
    const startY = player.state.y;
    for (let step = 0; step < 8; step++) player.step(empty, dt);
    assert.equal(player.state.y, startY, 'initial grip arrests the fall');
    for (let step = 0; step < 60; step++) player.step(empty, dt);
    assert.ok(player.state.wallSlide);
    assert.ok(player.state.y > startY && player.state.y - startY < 13);
    assert.equal(player.state.vy, MOVEMENT.wallSlideSpeed);
    assert.equal(player.state.airJumpsRemaining, 1);
    player.step(input({ axis: -side }), dt);
    assert.equal(player.state.wallSlide, null);
    assert.ok(player.state.vx * side < 0);
  }
});

test('a wall jump kicks away even while pressing into the wall and preserves the air jump', () => {
  for (const side of [1, -1] as const) {
    const player = approachWall(side);
    assert.equal(player.state.wallSlide?.side, side);
    const { x, y } = player.state;
    const events = player.step(input({ axis: side, jumpPressed: true, jumpHeld: true }), dt);
    assert.ok(events.some(event => event.type === 'jump' && event.kind === 'wall'));
    assert.equal(player.state.facing, -side);
    for (let step = 0; step < 10; step++) player.step(input({ axis: side, jumpHeld: true }), dt);
    assert.equal(player.state.wallSlide, null);
    assert.equal(player.state.airJumpsRemaining, 1);
    assert.ok(side * (x - player.state.x) > 15);
    assert.ok(player.state.y < y - 20);
  }
});

test('fresh jump presses alternate up the practice shaft after the air jump is spent', () => {
  const [leftWall, rightWall] = WALL_JUMP_SHAFT;
  const middle = (leftWall.x + leftWall.width + rightWall.x) / 2;
  const player = new PlayerController([floor, ...WALL_JUMP_SHAFT], 2000, { x: middle + 2, y: 304 });
  player.step(input({ axis: -1, jumpPressed: true, jumpHeld: true }), dt);
  for (let step = 0; step < 70 && !player.state.wallSlide; step++) player.step(input({ axis: -1, jumpHeld: true }), dt);
  assert.equal(player.state.wallSlide?.side, -1);
  player.state.airJumpsRemaining = 0;
  for (const side of [1, -1, 1]) {
    const previousY = player.state.y;
    player.step(input({ jumpPressed: true, jumpHeld: true }), dt);
    for (let step = 0; step < 70 && !player.state.wallSlide; step++) player.step(input({ jumpHeld: true }), dt);
    assert.equal(player.state.wallSlide?.side, side);
    assert.ok(player.state.y < previousY - 40);
    assert.equal(player.state.airJumpsRemaining, 0);
    player.step(input({ jumpReleased: true }), dt);
  }
  player.step(input({ jumpPressed: true, jumpHeld: true }), dt);
  for (let step = 0; step < 120 && !player.state.grounded; step++) player.step(input({ jumpHeld: true }), dt);
  assert.equal(player.state.grounded, true);
  assert.equal(player.state.y, WALL_JUMP_SHAFT[0].y);
  assert.equal(player.state.airJumpsRemaining, 1);
});

test('a jump beside a ground-level wall rises before grabbing the wall', () => {
  const tallWall: Surface = { ...wall, depth: 304 - wall.y };
  const player = new PlayerController([floor, tallWall], 2000, { x: 190, y: 304 });
  player.step(input({ axis: 1, jumpPressed: true, jumpHeld: true }), dt);
  assert.ok(player.state.y < 304);
  assert.equal(player.state.wallSlide, null);
  for (let step = 0; step < 18; step++) player.step(input({ axis: 1, jumpHeld: true }), dt);
  assert.equal(player.state.wallSlide?.side, 1);
  assert.ok(player.state.y < 284);
});

test('the solid slab stops the head, supports a landing and allows ground passage underneath', () => {
  const below = new PlayerController([floor, wall], 2000, { x: 220, y: 304 });
  below.step(input({ jumpPressed: true, jumpHeld: true }), dt);
  let peak = below.state.y;
  for (let step = 0; step < 80; step++) {
    below.step(input({ jumpHeld: true }), dt);
    peak = Math.min(peak, below.state.y);
  }
  assert.equal(peak, wall.y + wall.depth + MOVEMENT.bodyHeight);
  assert.equal(below.state.y, 304);
  assert.equal(below.state.wallSlide, null);
  for (let step = 0; step < 66; step++) below.step(input({ axis: 1 }), dt);
  assert.ok(below.state.x > wall.x + wall.width + MOVEMENT.bodyHalfWidth && below.state.grounded);

  const above = new PlayerController([floor, wall], 2000, { x: 220, y: 90 });
  for (let step = 0; step < 90; step++) above.step(empty, dt);
  assert.equal(above.state.y, wall.y);
  assert.equal(above.state.grounded, true);
  assert.equal(above.state.wallSlide, null);
});

test('player health changes within its bounds and refills on reset', () => {
  const player = create();
  assert.equal(player.state.hp, 100);
  player.changeHealth(-10);
  assert.equal(player.state.hp, 90);
  player.changeHealth(20);
  assert.equal(player.state.hp, 100);
  player.changeHealth(-110);
  assert.equal(player.state.hp, 0);
  player.changeHealth(10);
  assert.equal(player.state.hp, 10);
  player.reset();
  assert.equal(player.state.hp, 100);
});

test('contact requires body overlap and player damage has a timed cooldown', () => {
  const player = create();
  const monster = { x: 180, y: 244, width: 26, height: 60 };
  assert.equal(hitBoxesOverlap(player.bodyBounds(), monster), true);
  player.state.y = monster.y;
  assert.equal(hitBoxesOverlap(player.bodyBounds(), monster), false);
  player.reset();
  assert.equal(player.takeDamage(10), true);
  for (let step = 0; step < 23; step++) player.step(empty, 1 / 32);
  assert.equal(player.takeDamage(10), false);
  assert.equal(player.state.hp, 90);
  player.step(empty, 1 / 32);
  assert.equal(player.takeDamage(10), true);
  assert.equal(player.state.hp, 80);
  player.reset();
  assert.equal(player.takeDamage(110), true);
  assert.equal(player.state.hp, 0);
});

test('walking, running, braking, and turning use bounded acceleration', () => {
  const player = create();
  player.step(input({ axis: 1 }), dt);
  assert.ok(player.state.vx > 0 && player.state.vx < MOVEMENT.walkSpeed);
  for (let index = 0; index < 30; index++) player.step(input({ axis: 1 }), dt);
  assert.equal(player.state.vx, MOVEMENT.walkSpeed);
  for (let index = 0; index < 30; index++) player.step(input({ axis: 1, run: true }), dt);
  assert.equal(player.state.vx, MOVEMENT.runSpeed);
  player.step(input(), dt);
  assert.ok(player.state.vx > 0 && player.state.vx < MOVEMENT.runSpeed);
  for (let index = 0; index < 15; index++) player.step(input({ axis: -1 }), dt);
  assert.equal(player.state.facing, -1);
  assert.ok(player.state.vx < 0);
});

function jumpHeight(holdSteps: number): number {
  const player = create();
  let highest = 304;
  for (let index = 0; index < 180; index++) {
    player.step(input({ jumpPressed: index === 0, jumpHeld: index < holdSteps, jumpReleased: index === holdSteps }), dt);
    highest = Math.min(highest, player.state.y);
    if (index > 10 && player.state.grounded) break;
  }
  assert.ok(player.state.grounded);
  return 304 - highest;
}

test('holding jump produces a substantially higher jump than a quick tap', () => {
  const tap = jumpHeight(5);
  const hold = jumpHeight(30);
  assert.ok(tap > 15 && tap < 40, `tap height ${tap}`);
  assert.ok(hold > 60 && hold < 85, `held height ${hold}`);
  assert.ok(hold > tap * 2);
});

function leaveLedge(): PlayerController {
  const ledge = { ...floor, width: 150 };
  const player = new PlayerController([ledge], 1000, { x: 120, y: 304 });
  for (let index = 0; index < 120 && player.state.grounded; index++) player.step(input({ axis: 1, run: true }), dt);
  assert.equal(player.state.grounded, false);
  return player;
}

test('coyote jump preserves the air jump; after grace expires a ledge jump spends it', () => {
  const early = leaveLedge();
  for (let index = 0; index < 5; index++) early.step(input({ axis: 1 }), dt);
  early.step(input({ axis: 1, jumpPressed: true, jumpHeld: true }), dt);
  assert.ok(early.state.vy < -250);
  assert.equal(early.state.airJumpsRemaining, 1);
  const late = leaveLedge();
  for (let index = 0; index < 18; index++) late.step(input({ axis: 1 }), dt);
  late.step(input({ jumpPressed: true, jumpHeld: true }), dt);
  assert.ok(late.state.vy < -250);
  assert.equal(late.state.airJumpsRemaining, 0);
});

test('a jump pressed just before landing is buffered and fires only once', () => {
  const player = new PlayerController([floor], 2000, { x: 190, y: 260 });
  player.state.airJumpsRemaining = 0;
  player.state.vy = 160;
  let queued = false;
  let jumps = 0;
  for (let index = 0; index < 160; index++) {
    const pressed = !queued && player.state.y > 292;
    queued ||= pressed;
    const events = player.step(input({ jumpPressed: pressed, jumpHeld: queued }), dt);
    jumps += events.filter(event => event.type === 'jump').length;
  }
  assert.equal(jumps, 1);
  assert.equal(player.state.grounded, true);
  assert.equal(player.state.airJumpsRemaining, 1);
});

test('double jump needs a new press, cancels falling velocity, rejects a third jump, and resets on landing', () => {
  const player = create();
  player.step(input({ jumpPressed: true, jumpHeld: true }), dt);
  for (let index = 0; index < 50; index++) player.step(input({ jumpHeld: true }), dt);
  assert.equal(player.state.airJumpsRemaining, 1, 'holding does not auto-trigger');
  assert.ok(player.state.vy > 0);
  player.step(input({ jumpReleased: true }), dt);
  const { x, y } = player.state;
  const second = player.step(input({ jumpPressed: true, jumpHeld: true }), dt);
  assert.deepEqual(second.find(event => event.type === 'jump'), { type: 'jump', kind: 'air', x, y });
  assert.equal(player.state.airJumpsRemaining, 0);
  assert.ok(player.state.vy < -300);
  assert.ok(player.state.jumpHold < 0.02);
  assert.equal(player.state.landTimer, 0);
  player.step(input({ jumpReleased: true }), dt);
  const beforeThird = player.state.vy;
  assert.ok(!player.step(input({ jumpPressed: true, jumpHeld: true }), dt).some(event => event.type === 'jump'));
  assert.ok(player.state.vy > beforeThird, 'third press does not reset vertical speed');
  for (let index = 0; index < 200 && !player.state.grounded; index++) player.step(input(), dt);
  assert.ok(player.state.grounded);
  assert.equal(player.state.airJumpsRemaining, 1);
  player.step(input({ jumpPressed: true, jumpHeld: true }), dt);
  player.step(input({ jumpReleased: true }), dt);
  assert.ok(player.step(input({ jumpPressed: true, jumpHeld: true }), dt).some(event => event.type === 'jump' && event.kind === 'air'));
});

test('the second jump also supports variable height', () => {
  function secondHeight(hold: number) {
    const player = create();
    player.step(input({ jumpPressed: true, jumpHeld: true }), dt);
    for (let index = 0; index < 40; index++) player.step(input({ jumpHeld: index < 30, jumpReleased: index === 30 }), dt);
    const origin = player.state.y;
    let top = origin;
    for (let index = 0; index < 180; index++) {
      player.step(input({ jumpPressed: index === 0, jumpHeld: index < hold, jumpReleased: index === hold }), dt);
      top = Math.min(top, player.state.y);
      if (player.state.grounded) break;
    }
    return origin - top;
  }
  assert.ok(secondHeight(30) > secondHeight(5) * 2);
});

test('one-way platforms permit ascent and catch a swept high-speed fall', () => {
  const platform: Surface = { x: 120, y: 260, width: 200, depth: 16, kind: 'platform' };
  const player = new PlayerController([floor, platform], 2000, { x: 190, y: 304 });
  let passedAbove = false;
  for (let index = 0; index < 150; index++) {
    player.step(input({ jumpPressed: index === 0, jumpHeld: index < 30, jumpReleased: index === 30 }), dt);
    if (player.state.y < platform.y) passedAbove = true;
    if (index > 20 && player.state.grounded) break;
  }
  assert.ok(passedAbove);
  assert.equal(player.state.y, 260);
  player.state.y = 290;
  player.state.vy = 600;
  player.state.grounded = false;
  player.step(input(), 0.05);
  assert.equal(player.state.y, 304);
});

test('attacks face the input direction, retain facing, and end their active window', () => {
  const player = create();
  player.step(input({ axis: -1, attackPressed: true }), dt);
  assert.equal(player.state.attack?.facing, -1);
  assert.ok(player.attackBounds()!.x < player.state.x);
  for (let index = 0; index < 14; index++) player.step(input({ axis: 1 }), dt);
  assert.equal(player.state.attack?.facing, -1);
  assert.equal(player.attackBounds(), null);
  for (let index = 0; index < 50; index++) player.step(input(), dt);
  assert.equal(player.state.attack, null);
});

test('melee and queued combos leave the entire movement trajectory unchanged', () => {
  const baseline = create();
  const attacking = create();
  const stages = new Set<number>();
  for (let tick = 0; tick < 260; tick++) {
    // Accelerate, run, reverse, brake, then walk again during successive swings.
    const movement = { axis: tick < 120 ? 1 : tick < 185 ? -1 : tick < 220 ? 0 : 1, run: tick >= 55 && tick < 150 };
    baseline.step(input(movement), dt);
    attacking.step(input({ ...movement, attackPressed: [0, 4, 8, 130, 134, 138, 225].includes(tick) }), dt);
    if (attacking.state.attack) stages.add(attacking.state.attack.stage);
    assert.equal(attacking.state.x, baseline.state.x, `position at tick ${tick}`);
    assert.equal(attacking.state.vx, baseline.state.vx, `velocity at tick ${tick}`);
    assert.equal(attacking.state.facing, baseline.state.facing, `movement facing at tick ${tick}`);
  }
  assert.deepEqual([...stages], [1, 2, 3]);
});

test('a moving melee hitbox follows the player while each swing retains its direction', () => {
  const player = create();
  player.state.vx = MOVEMENT.runSpeed;
  player.step(input({ axis: 1, run: true, attackPressed: true }), dt);
  const first = player.attackBounds()!;
  player.step(input({ axis: -1, run: true }), dt);
  const next = player.attackBounds()!;
  assert.equal(player.state.facing, -1);
  assert.equal(player.state.attack?.facing, 1);
  assert.equal(next.x, player.state.x + 10);
  assert.ok(next.x > first.x);
  for (let tick = 0; tick < 30; tick++) player.step(input({ axis: -1, run: true, attackPressed: tick === 0 }), dt);
  assert.equal(player.state.attack?.stage, 2);
  assert.equal(player.state.attack?.facing, -1);
  assert.equal(player.state.vx, -MOVEMENT.runSpeed);
});

test('airborne attacks and combos preserve horizontal and vertical jump trajectories', () => {
  const baseline = create(), attacking = create();
  let airborneAttacks = 0;
  for (let tick = 0; tick < 230; tick++) {
    const movement = input({ axis: tick < 90 ? 1 : -1, run: tick < 150,
      jumpPressed: tick === 0 || tick === 50, jumpHeld: tick < 30 || (tick >= 50 && tick < 80),
      jumpReleased: tick === 30 || tick === 80 });
    baseline.step(movement, dt);
    const events = attacking.step({ ...movement, attackPressed: [10, 15, 20, 57, 62, 67, 95].includes(tick) }, dt);
    if (!attacking.state.grounded) airborneAttacks += events.filter(event => event.type === 'attack').length;
    for (const field of ['x', 'y', 'vx', 'vy', 'grounded', 'airJumpsRemaining'] as const) {
      assert.equal(attacking.state[field], baseline.state[field], `${field} at tick ${tick}`);
    }
  }
  assert.ok(airborneAttacks >= 4);
});

test('rapid presses buffer a complete three-hit combo, with distinct hits and a final recovery', () => {
  const player = create();
  const stages: number[] = [];
  const ids = new Set<number>();
  const activeStages = new Set<number>();
  for (let tick = 0; tick < 240; tick++) {
    const events = player.step(input({ attackPressed: [0, 4, 8, 10, 12].includes(tick) }), dt);
    if (events.some(event => event.type === 'attack')) {
      stages.push(player.state.attack!.stage);
      ids.add(player.state.attack!.id);
    }
    if (player.attackBounds()) activeStages.add(player.state.attack!.stage);
  }
  assert.deepEqual(stages, [1, 2, 3]);
  assert.equal(ids.size, 3);
  assert.deepEqual([...activeStages], [1, 2, 3]);
  assert.equal(player.state.attack, null);
  assert.equal(player.state.comboStep, 0);
});

test('combo continuation has a short grace period, then restarts at the first hit', () => {
  const player = create();
  player.step(input({ attackPressed: true }), dt);
  for (let tick = 0; tick < 58; tick++) player.step(input(), dt);
  assert.equal(player.state.attack, null);
  player.step(input({ attackPressed: true }), dt);
  assert.equal(player.state.attack?.stage, 2);
  for (let tick = 0; tick < 100; tick++) player.step(input(), dt);
  player.step(input({ attackPressed: true }), dt);
  assert.equal(player.state.attack?.stage, 1);
});

test('jumping cancels buffered follow-ups and clears the combo', () => {
  const player = create();
  player.step(input({ attackPressed: true }), dt);
  player.step(input({ attackPressed: true }), dt);
  assert.equal(player.state.attack?.queued, 1);
  player.step(input({ jumpPressed: true, jumpHeld: true }), dt);
  assert.equal(player.state.attack, null);
  assert.equal(player.state.comboStep, 0);
  for (let tick = 0; tick < 80; tick++) player.step(input(), dt);
  assert.equal(player.state.attack, null);
  player.step(input({ attackPressed: true }), dt);
  assert.equal(player.state.attack?.stage, 1);
});

test('the alternate stationary throw releases immediately and advances one pose per shot', () => {
  const player = new PlayerController([floor], 2000, { x: 190, y: 304 }, 3);
  const aim = { x: 80, y: 250 };
  const first = player.step(input({ throwPressed: true, throwAim: aim }), dt)
    .find(event => event.type === 'throwRelease');
  assert.equal(first?.releasePose, 0);
  assert.equal(first?.facing, -1);
  assert.equal(player.state.throwAction?.time, 0);

  const queuedAim = { x: 400, y: 260 };
  player.step(input({ throwPressed: true, throwAim: queuedAim }), dt);
  const shots = [];
  for (let tick = 0; tick < 72; tick++) {
    shots.push(...player.step(input({ throwHeldAim: aim }), dt).filter(event => event.type === 'throwRelease'));
  }
  assert.deepEqual(shots.map(shot => shot.releasePose), [1, 2, 0]);
  assert.deepEqual(shots[0].aim, queuedAim);
  assert.equal(shots[0].facing, 1);
  player.reset();
  assert.equal(player.nextThrowReleasePose, 0);
});

test('throwing retrieves first, releases once from the hand, locks facing and completes recovery', () => {
  const player = create();
  player.step(input({ throwPressed: true }), dt);
  const releases = [];
  let releasedAt = 0, recoveredAt = 0;
  for (let tick = 0; tick < 100; tick++) {
    const throwing = player.state.throwAction !== null;
    const events = player.step(input({ attackPressed: tick === 5 }), dt);
    const shots = events.filter(event => event.type === 'throwRelease');
    const elapsed = (tick + 1) * dt;
    if (elapsed < 0.08) assert.equal(shots.length, 0);
    if (shots.length) releasedAt = elapsed;
    if (throwing && !player.state.throwAction) recoveredAt = elapsed;
    releases.push(...shots);
    if (throwing) assert.equal(player.state.facing, 1);
    if (tick === 5) assert.equal(player.state.attack, null);
  }
  assert.equal(releases.length, 1);
  assert.ok(releasedAt >= 0.08 && releasedAt <= 0.08 + dt, `release at ${releasedAt}s`);
  assert.ok(recoveredAt >= 0.175 && recoveredAt <= 0.175 + dt, `recovery at ${recoveredAt}s`);
  assert.equal(releases[0].facing, 1);
  assert.equal(releases[0].x, 190 + THROW.handX);
  assert.equal(releases[0].y, 304 + THROW.handY);
  assert.equal(player.state.throwAction, null);
});

test('canceling the retrieval with a jump never spawns a delayed projectile', () => {
  const player = create();
  player.step(input({ throwPressed: true, axis: -1 }), dt);
  assert.equal(player.state.throwAction?.facing, -1);
  for (let tick = 0; tick < 5; tick++) assert.ok(!player.step(input(), dt).some(event => event.type === 'throwRelease'));
  player.step(input({ jumpPressed: true, jumpHeld: true }), dt);
  for (let tick = 0; tick < 120; tick++) {
    assert.ok(!player.step(input(), dt).some(event => event.type === 'throwRelease'));
  }
  assert.equal(player.state.throwAction, null);
});

test('buffered throws use the original hand position with one projectile per input and the next facing', () => {
  const player = create();
  const shots = [];
  let queued = false;
  for (let tick = 0; tick < 200; tick++) {
    const origin = { x: player.state.x, y: player.state.y };
    const events = player.step(input({ axis: tick === 0 ? 0 : -1, throwPressed: [0, 10, 34, 55, 78].includes(tick) }), dt);
    queued ||= Boolean(player.state.throwAction?.queued);
    shots.push(...events.filter(event => event.type === 'throwRelease'));
    for (const shot of events.filter(event => event.type === 'throwRelease')) {
      assert.equal(shot.x, origin.x + shot.facing * THROW.handX);
      assert.equal(shot.y, origin.y + THROW.handY);
    }
  }
  assert.ok(queued);
  assert.equal(shots.length, 5);
  assert.deepEqual(shots.map(shot => shot.facing), [1, -1, -1, -1, -1]);
  assert.equal(player.state.throwAction, null, 'buffer consumes one fresh press and does not autofire');
});

test('throwing and buffered throws leave walking, running, braking and jump trajectories unchanged', () => {
  for (const jumping of [false, true]) {
    const baseline = create(), throwing = create();
    let released = 0;
    for (let tick = 0; tick < 240; tick++) {
      const movement = input({ axis: tick < 100 ? 1 : tick < 165 ? -1 : tick < 195 ? 0 : 1,
        run: tick >= 35 && tick < 135, jumpPressed: jumping && [20, 75].includes(tick),
        jumpHeld: jumping && ((tick >= 20 && tick < 48) || (tick >= 75 && tick < 103)),
        jumpReleased: jumping && [48, 103].includes(tick) });
      baseline.step(movement, dt);
      const events = throwing.step({ ...movement, throwPressed: [0, 12, 40, 53, 80, 97, 123, 154, 180, 202, 222].includes(tick) }, dt);
      released += events.filter(event => event.type === 'throwRelease').length;
      for (const field of ['x', 'y', 'vx', 'vy', 'grounded', 'airJumpsRemaining'] as const) {
        assert.equal(throwing.state[field], baseline.state[field], `${field} tick ${tick}, jumping ${jumping}`);
      }
    }
    assert.ok(released >= 5);
  }
});

test('canceling before release clears the queued throw, and reset clears a pending throw', () => {
  const player = create();
  player.step(input({ throwPressed: true }), dt);
  player.step(input({ throwPressed: true }), dt);
  assert.ok(player.state.throwAction?.queued);
  player.step(input({ jumpPressed: true, jumpHeld: true }), dt);
  for (let tick = 0; tick < 130; tick++) assert.ok(!player.step(input(), dt).some(event => event.type === 'throwRelease'));
  player.step(input({ throwPressed: true }), dt);
  let shots = 0;
  for (let tick = 0; tick < 30; tick++) shots += player.step(input(), dt).filter(event => event.type === 'throwRelease').length;
  assert.equal(shots, 1);
  player.step(input({ throwPressed: true }), dt);
  assert.ok(player.state.throwAction);
  player.reset();
  assert.equal(player.state.throwAction, null);
  player.step(input({ throwPressed: true }), dt);
  assert.equal(player.state.throwAction?.queued, null);
});

test('each queued throw keeps the aim from its own click', () => {
  const player = create();
  const firstAim = { x: 50, y: 140 };
  const secondAim = { x: 400, y: 285 };
  player.step(input({ throwPressed: true, throwAim: firstAim }), dt);
  player.step(input({ throwPressed: true, throwAim: secondAim }), dt);
  const shots = [];
  for (let tick = 0; tick < 55; tick++) shots.push(...player.step(empty, dt).filter(event => event.type === 'throwRelease'));
  assert.deepEqual(shots.map(shot => [shot.aim, shot.facing]), [[firstAim, -1], [secondAim, 1]]);
});

test('thrown stars sweep through thin targets and stop at the nearest collision in either direction', () => {
  const stars = new ShurikenSystem();
  const targets = [{ id: 1, x: 30, y: 90, width: 2, height: 20 }, { id: 2, x: 60, y: 90, width: 2, height: 20 }];
  stars.spawn(0, 100, 1);
  const hits = stars.step(0.2, targets, []);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].targetId, 1);
  assert.equal(stars.projectiles.length, 0);
  stars.spawn(100, 100, -1);
  const leftHits = stars.step(0.2, targets, []);
  assert.equal(leftHits[0].targetId, 2);
});

test('a fast star cannot tunnel through a narrow target within one simulation tick', () => {
  const stars = new ShurikenSystem();
  stars.spawn(0, 100, 1);
  assert.ok(THROW.speed * dt > 10);
  const targets = [{ id: 2, x: 9, y: 90, width: 1, height: 20 }, { id: 1, x: 5, y: 90, width: 1, height: 20 }];
  const impacts = stars.step(dt, targets, []);
  assert.equal(impacts.length, 1);
  assert.equal(impacts[0].targetId, 1);
  assert.equal(stars.projectiles.length, 0);
});

test('aimed stars sweep diagonally and vertically, picking the first target or surface', () => {
  const stars = new ShurikenSystem();
  const target = { id: 1, x: 30, y: 30, width: 2, height: 2 };
  const wall: Surface = { x: 49, y: 49, width: 5, depth: 10, kind: 'solid' };
  stars.spawn(0, 0, 1, { x: 100, y: 100 });
  const [diagonal] = stars.step(0.1, [target], [wall]);
  assert.equal(diagonal.targetId, target.id);
  assert.ok(Math.abs(diagonal.x - 27) < 0.001 && Math.abs(diagonal.y - 27) < 0.001);
  stars.spawn(51, 100, 1, { x: 51, y: 0 });
  const [vertical] = stars.step(0.1, [], [wall]);
  assert.equal(vertical.targetId, null);
  assert.equal(vertical.surface, wall);
  assert.equal(vertical.x, 51);
  assert.equal(vertical.y, 62);
});

test('thrown stars fly level independently, collide with stone and expire after their range', () => {
  const stars = new ShurikenSystem();
  stars.spawn(0, 100, 1);
  stars.step(0.05, [], []);
  assert.equal(stars.projectiles[0].y, 100);
  assert.equal(stars.projectiles[0].x, THROW.speed * 0.05);
  for (let tick = 0; tick < 40; tick++) stars.step(0.05, [], []);
  assert.equal(stars.projectiles.length, 0);
  stars.spawn(0, 100, 1);
  const hits = stars.step(0.2, [{ id: 7, x: 70, y: 90, width: 10, height: 20 }], [{ x: 30, y: 90, width: 5, depth: 20, kind: 'platform' }]);
  assert.equal(hits[0].targetId, null);
  assert.equal(stars.projectiles.length, 0);
});
