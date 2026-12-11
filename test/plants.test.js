import test from 'node:test';
import assert from 'node:assert/strict';
import { addPlant, water, daysLeft } from '../src/plants.js';

test('пустое название не принимается', () => {
  assert.ok(addPlant([], '   ', '3').error);
});
test('дубликат и неверный интервал не принимаются', () => {
  const { plants } = addPlant([], 'Фикус', '3');
  assert.ok(addPlant(plants, ' фикус ', '3').error);
  for (const bad of ['', '0', '1.5', '366', 'abc']) assert.ok(addPlant([], 'Алоэ', bad).error);
});
test('после полива срок отсчитывается заново, в том числе через конец года', () => {
  let { plants } = addPlant([], 'Фикус', '3');
  assert.equal(daysLeft(plants[0], '2026-12-30'), 0);
  plants = water(plants, plants[0].id, '2026-12-30');
  assert.equal(daysLeft(plants[0], '2026-12-30'), 3);
  assert.equal(daysLeft(plants[0], '2027-01-03'), -1);
});
