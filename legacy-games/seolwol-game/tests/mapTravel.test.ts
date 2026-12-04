import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS, PLAIN_MAP, TRAINING_MAP, VILLAGE_MAP } from '../src/game/maps.ts';
import { BoundaryWalk, crossedExit, nearbyExit } from '../src/game/mapTravel.ts';
import { PlayerController } from '../src/game/controller.ts';

test('only a connected edge entered in the outward direction changes map', () => {
  assert.equal(nearbyExit(VILLAGE_MAP, 190), undefined);
  assert.equal(nearbyExit(VILLAGE_MAP, 140)?.destination, 'plain');
  assert.equal(crossedExit(VILLAGE_MAP, 22, -1)?.destination, 'plain');
  assert.equal(crossedExit(VILLAGE_MAP, 22, 0), undefined);
  assert.equal(crossedExit(VILLAGE_MAP, 22, 1), undefined);
  assert.equal(crossedExit(VILLAGE_MAP, 30, -1), undefined);
  assert.equal(crossedExit(VILLAGE_MAP, VILLAGE_MAP.width - 10, 1), undefined);
  assert.equal(crossedExit(PLAIN_MAP, PLAIN_MAP.width - 22, 1)?.destination, 'village');
  assert.equal(crossedExit(PLAIN_MAP, PLAIN_MAP.width - 22, -1), undefined);
  assert.equal(crossedExit(PLAIN_MAP, 10, -1), undefined);
  assert.equal(crossedExit(TRAINING_MAP, 10, -1), undefined);
});

test('both arrivals are grounded, inside the destination and clear of the return trigger', () => {
  for (const source of [VILLAGE_MAP, PLAIN_MAP]) for (const exit of source.exits) {
    const map = MAPS[exit.destination];
    const player = new PlayerController(map.surfaces, map.width, exit.arrival);
    assert.equal(player.state.grounded, true);
    assert.ok(exit.arrival.x > 22 && exit.arrival.x < map.width - 22);
    assert.equal(crossedExit(map, exit.arrival.x, -exit.arrival.facing), undefined);
  }
});

test('the entire plain has a continuous, level collision surface', () => {
  const player = new PlayerController(PLAIN_MAP.surfaces, PLAIN_MAP.width, { x: 30, y: 304 });
  for (let i = 0; i < 120 * 9; i++) {
    player.step({ axis: 1, run: true, jumpHeld: false, jumpPressed: false, jumpReleased: false, attackPressed: false, throwPressed: false }, 1 / 120);
    assert.equal(player.state.y, 304);
    assert.equal(player.state.grounded, true);
  }
  assert.ok(player.state.x >= PLAIN_MAP.width - 10);
});

test('cinematic walks cross both world edges at walking speed without overshooting', () => {
  for (const [from, to] of [[22, -28], [1898, 1948], [-28, 72], [1948, 1848]]) {
    const walk = new BoundaryWalk(from, to);
    const facing = Math.sign(to - from);
    let distance = 0;
    for (let i = 0; i < 240 && !walk.done; i++) {
      const previous = walk.x;
      distance += walk.step(1 / 120);
      assert.ok((walk.x - previous) * facing >= 0);
      assert.ok(Math.abs(walk.x - previous) <= 105 / 120 + 1e-9);
    }
    assert.equal(walk.x, to);
    assert.ok(Math.abs(distance - Math.abs(to - from)) < 1e-8);
    assert.equal(walk.step(1), 0);
  }
});
