import assert from 'node:assert/strict';
import { RESTAURANTS as R, mapsUrl } from './js/restaurants.js';
import { findMatches, pick } from './js/picker.js';
import { buildCity } from './js/city.js';
assert.equal(new Set(R.map(r => r.id)).size, R.length);
assert.equal(new Set(R.map(r => r.placeId)).size, R.length);
const tags = ['local', 'street', 'grill', 'burger', 'italian', 'asian', 'seafood'];
let n = 0, relaxed = 0;
for (const budget of [3, 5, 10, 15, 25, 40, 60]) for (const people of [1, 2, 5, 12])
  for (const vibe of ['any', 'quick', 'casual', 'special']) for (const veg of [false, true]) for (const sitDown of [false, true])
    for (const cravings of [[], ...tags.map(t => [t])]) {
      const p = { people, budget, vibe, veg, sitDown, cravings }, got = pick(p);
      n++; assert.ok(got, JSON.stringify(p));
      if (got.relaxed.length) relaxed++;
      assert.ok(got.restaurant.perPerson <= budget);
      if (veg) assert.ok(got.order.hero.veg && got.order.sides.every(s => s.veg));
      if (sitDown) assert.ok(got.restaurant.seating);
      assert.ok(got.order.hero.qty * got.order.hero.serves >= people);
    }
const open = { people: 4, budget: 15, vibe: 'any', veg: false, sitDown: false, cravings: [] };
for (let i = 0; i < 200; i++) assert.notEqual(pick(open, { excludeId: 'hashem' }).restaurant.id, 'hashem');
for (const [width, height, left] of [[1440, 900, 440], [1920, 1080, 440], [1280, 720, 420], [1024, 768, 400], [768, 480, 24], [390, 380, 16], [360, 320, 16]])
  assert.equal(buildCity({ width, height, ids: R.map(r => r.id), safe: { left } }).match(/class="spot"/g).length, R.length);
R.forEach(r => new URL(mapsUrl(r)));
console.log(`ok: ${R.length} restaurants, ${n} preference combos always return a pick (${relaxed} relaxed)`);
