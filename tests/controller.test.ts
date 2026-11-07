import test from 'node:test';
import assert from 'node:assert/strict';
import { PlayerController, MOVEMENT } from '../src/game/controller.ts';
import { hitBoxesOverlap } from '../src/game/combat.ts';
import type { PlayerInput } from '../src/game/controller.ts';
import type { Surface } from '../src/game/world.ts';
import { ShurikenSystem, THROW } from '../src/game/throwing.ts';

const dt = 1 / 120;
const floor: Surface = { x: 0, y: 304, width: 2000, depth: 100, kind: 'ground' };
const empty: PlayerInput = { axis: 0, run: false, jumpHeld: false, jumpPressed: false, jumpReleased: false, attackPressed: false, throwPressed: false };
const input = (changes: Partial<PlayerInput> = {}): PlayerInput => ({ ...empty, ...changes });
const create = () => new PlayerController([floor], 2000, { x: 190, y: 304 });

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
  const second = player.step(input({ jumpPressed: true, jumpHeld: true }), dt);
  assert.ok(second.some(event => event.type === 'jump' && event.airborne));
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
  assert.ok(player.step(input({ jumpPressed: true, jumpHeld: true }), dt).some(event => event.type === 'jump' && event.airborne));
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

test('throwing retrieves first, releases once from the hand, locks facing and completes recovery', () => {
  const player = create();
  player.step(input({ throwPressed: true }), dt);
  const releases = [];
  for (let tick = 0; tick < 100; tick++) {
    const events = player.step(input({ axis: -1, attackPressed: tick === 5 }), dt);
    const shots = events.filter(event => event.type === 'throwRelease');
    if (tick < 27) assert.equal(shots.length, 0);
    releases.push(...shots);
    if (tick < 50) assert.equal(player.state.facing, 1);
    if (tick === 5) assert.equal(player.state.attack, null);
  }
  assert.equal(releases.length, 1);
  assert.equal(releases[0].facing, 1);
  assert.equal(releases[0].x, 190 + THROW.handX);
  assert.equal(releases[0].y, 304 + THROW.handY);
  assert.equal(player.state.throwAction, null);
});

test('canceling the retrieval with a jump never spawns a delayed projectile', () => {
  const player = create();
  player.step(input({ throwPressed: true, axis: -1 }), dt);
  assert.equal(player.state.throwAction?.facing, -1);
  for (let tick = 0; tick < 20; tick++) player.step(input(), dt);
  player.step(input({ jumpPressed: true, jumpHeld: true }), dt);
  for (let tick = 0; tick < 120; tick++) {
    assert.ok(!player.step(input(), dt).some(event => event.type === 'throwRelease'));
  }
  assert.equal(player.state.throwAction, null);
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
