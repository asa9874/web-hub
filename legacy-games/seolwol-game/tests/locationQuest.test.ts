import test from 'node:test';
import assert from 'node:assert/strict';
import { LocationQuest } from '../src/game/locationQuest.ts';
import { QUEST_TEST_FLOOR } from '../src/game/questTestFloor.ts';

test('a location quest advances only at the expected grounded trigger', () => {
  const { triggers, deck } = QUEST_TEST_FLOOR;
  const [accept, objective, finish] = triggers.map(trigger => ({ ...trigger, grounded: true }));
  const quest = new LocationQuest(triggers);
  assert.equal(quest.stage, 'available');
  assert.equal(quest.step(objective), false);
  assert.equal(quest.step({ ...accept, y: 304 }), false);
  assert.equal(quest.step({ ...accept, grounded: false }), false);
  assert.equal(quest.step({ ...accept, x: accept.x + accept.width / 2 + 1 }), false);
  assert.equal(quest.step({ ...accept, x: accept.x + accept.width / 2 }), true);
  assert.equal(quest.stage, 'active');
  assert.equal(quest.step(accept), false);
  assert.equal(quest.step(finish), false);
  assert.equal(quest.step({ ...objective, y: deck.y - 1 }), false);
  assert.equal(quest.step(objective), true);
  assert.equal(quest.stage, 'ready');
  assert.equal(quest.step(objective), false);
  assert.equal(quest.step(finish), true);
  assert.equal(quest.stage, 'completed');
  assert.equal(quest.step(finish), false);
  quest.reset();
  assert.equal(quest.stage, 'available');
  assert.equal(quest.step(accept), true);
});
