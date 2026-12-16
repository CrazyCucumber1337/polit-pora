import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addPlant,
  updatePlant,
  removePlant,
  water,
  daysLeft,
  lastWatered,
  filterAndSort,
  migratePlant,
} from '../src/plants.js';

test('пустое название не принимается', () => {
  assert.ok(addPlant([], '   ', '3').error);
});

test('дубликат и неверный интервал не принимаются', () => {
  const { plants } = addPlant([], 'Фикус', '3');
  assert.ok(addPlant(plants, ' фикус ', '3').error);
  for (const bad of ['', '0', '1.5', '366', 'abc']) {
    assert.ok(addPlant([], 'Алоэ', bad).error);
  }
});

test('после полива срок отсчитывается заново, в том числе через конец года', () => {
  let { plants } = addPlant([], 'Фикус', '3');
  assert.equal(daysLeft(plants[0], '2026-12-30'), 0);
  plants = water(plants, plants[0].id, '2026-12-30');
  assert.equal(lastWatered(plants[0]), '2026-12-30');
  assert.equal(daysLeft(plants[0], '2026-12-30'), 3);
  assert.equal(daysLeft(plants[0], '2027-01-03'), -1);
  // повторный полив в тот же день не дублирует
  const again = water(plants, plants[0].id, '2026-12-30');
  assert.equal(again[0].history.length, 1);
});

test('редактирование и удаление', () => {
  let { plants } = addPlant([], 'Фикус', '3');
  const id = plants[0].id;
  const updated = updatePlant(plants, id, 'Монстера', '7');
  assert.ok(!updated.error);
  assert.equal(updated.plants[0].name, 'Монстера');
  assert.equal(updated.plants[0].every, 7);
  // дубликат имени при редактировании чужого
  const second = addPlant(updated.plants, 'Алоэ', '5');
  assert.ok(updatePlant(second.plants, id, 'алоэ', '7').error);
  // удаление
  const removed = removePlant(second.plants, id);
  assert.equal(removed.length, 1);
  assert.equal(removed[0].name, 'Алоэ');
});

test('фильтр «пора полить» и сортировка по срочности', () => {
  let plants = [];
  plants = addPlant(plants, 'A', '5').plants;
  plants = addPlant(plants, 'B', '3').plants;
  plants = water(plants, plants[0].id, '2026-12-01'); // A: every 5, last 01.12 → на 10.12 left = -4
  plants = water(plants, plants[1].id, '2026-12-08'); // B: every 3, last 08.12 → на 10.12 left = 1

  const now = '2026-12-10';
  const due = filterAndSort(plants, 'due', 'urgency', now);
  assert.equal(due.length, 1);
  assert.equal(due[0].name, 'A');

  const all = filterAndSort(plants, 'all', 'urgency', now);
  assert.equal(all[0].name, 'A'); // срочнее
  assert.equal(all[1].name, 'B');
});

test('миграция старого формата watered → history', () => {
  const old = { id: '1', name: 'Фикус', every: 3, watered: '2026-12-01' };
  const m = migratePlant(old);
  assert.deepEqual(m.history, ['2026-12-01']);
  assert.equal(lastWatered(m), '2026-12-01');
  const empty = migratePlant({ id: '2', name: 'X', every: 2, watered: null });
  assert.deepEqual(empty.history, []);
});