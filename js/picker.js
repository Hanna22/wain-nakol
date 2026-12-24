import { RESTAURANTS } from './restaurants.js';

// prefs: { people, budget, cravings: [], vibe: 'any'|'quick'|'casual'|'special', veg, sitDown }
const hard = (r, p) => r.perPerson <= p.budget && (!p.sitDown || r.seating) && (!p.veg || r.heroes.some(h => h.veg));
const vibeOk = (r, p) => p.vibe === 'any' || r.vibe.includes(p.vibe);
const craveOk = (r, p) => !p.cravings.length || p.cravings.some(c => r.tags.includes(c));

// Budget, seating and vegetarian are never relaxed. Vibe goes first, then cravings.
export function findMatches(p) {
  const base = RESTAURANTS.filter(r => hard(r, p));
  const steps = [
    [[], r => vibeOk(r, p) && craveOk(r, p)],
    [['vibe'], r => craveOk(r, p)],
    [['craving'], r => vibeOk(r, p)],
    [['vibe', 'craving'], () => true],
  ];
  for (const [relaxed, test] of steps) {
    const matches = base.filter(test);
    if (matches.length) return { matches, relaxed };
  }
  return { matches: [], relaxed: [] };
}

// A 40 JOD budget should usually lead somewhere nicer than a 3 JOD sandwich, but not always.
const weight = (r, p) => 0.35 + Math.min(1, r.perPerson / p.budget);

export function pick(p, { excludeId, rng = Math.random } = {}) {
  const { matches, relaxed } = findMatches(p);
  if (!matches.length) return null;
  const pool = matches.length > 1 ? matches.filter(r => r.id !== excludeId) : matches;
  let roll = rng() * pool.reduce((s, r) => s + weight(r, p), 0);
  const restaurant = pool.find(r => (roll -= weight(r, p)) <= 0) ?? pool.at(-1);
  return { restaurant, matches, relaxed, order: buildOrder(restaurant, p, rng) };
}

export function buildOrder(r, p, rng = Math.random) {
  const heroes = r.heroes.filter(h => !p.veg || h.veg);
  const hero = heroes[Math.floor(rng() * heroes.length)];
  const qty = dish => ({ ...dish, qty: Math.ceil(p.people / dish.serves) });
  return {
    hero: qty(hero),
    sides: r.sides.filter(s => !p.veg || s.veg).map(qty),
    perPerson: r.perPerson,
    total: r.perPerson * p.people,
  };
}
