import { RESTAURANTS, DESSERT, mapsUrl } from './restaurants.js';
import { findMatches, pick, buildOrder } from './picker.js';
import { buildCity } from './city.js';
import { plate } from './plates.js';

const $ = id => document.getElementById(id);
const app = $('app'), stage = $('stage'), panel = $('panel'), result = $('result'), flood = $('flood');
const wide = matchMedia('(min-width:900px), (orientation:landscape) and (max-height:500px)');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const IDS = RESTAURANTS.map(r => r.id);
const prefs = { people: 4, budget: 15, cravings: [], vibe: 'any', veg: false, sitDown: false };

let city, spots = new Map(), run = null, current = null, rebuildLater = false;

/* ---------- the city ---------- */
function build({ entrance = false } = {}) {
  const width = Math.round(stage.clientWidth), height = Math.round(stage.clientHeight);
  if (!width || !height) return;
  const left = wide.matches ? panel.offsetLeft + panel.offsetWidth + 40 : 16;
  // Unusual window shapes may not fit every restaurant on the first hillside, so try a few.
  let svg;
  for (const safe of [{ left }, { left, right: 8, bottom: 8 }, { left: 8, right: 8, bottom: 4 }]) {
    for (let seed = 7; seed < 27 && !svg; seed++) {
      try { svg = buildCity({ width, height, ids: IDS, safe, seed }); } catch { /* next hillside */ }
    }
  }
  if (!svg) return;
  // Walls that start below the bottom edge come out with a negative height: drop them.
  $('city').innerHTML = svg.replace(/<rect [^>]*height="-[^>]*>/g, '');
  city = $('city').firstElementChild;
  spots = new Map([...city.querySelectorAll('.spot')].map(g => [g.dataset.id, g]));
  if (entrance && !still.matches) {
    const shuffled = [...spots.values()].sort(() => Math.random() - 0.5);
    shuffled.forEach((g, i) => { g.classList.add('off'); g.style.setProperty('--d', `${Math.round(i / shuffled.length * 1200)}ms`); });
    city.getBoundingClientRect(); // commit the dark state so the lights fade in
    light({ keepDelay: true });
  } else light({ instant: true });
}

function light({ keepDelay = false, instant = false } = {}) {
  const lit = new Set(findMatches(prefs).matches.map(r => r.id));
  const width = stage.clientWidth;
  for (const [id, g] of spots) {
    if (!keepDelay) g.style.setProperty('--d', instant ? '0ms' : `${Math.round(g.dataset.cx / width * 250)}ms`);
    g.classList.toggle('off', !lit.has(id));
  }
}

function stars() {
  let html = '';
  for (let i = 0; i < 46; i++) {
    const s = Math.random() < 0.15 ? 2.6 : 1.5;
    html += `<i style="left:${(Math.random() * 100).toFixed(1)}%;top:${(Math.random() ** 1.5 * 100).toFixed(1)}%;width:${s}px;height:${s}px;opacity:${(0.25 + Math.random() * 0.6).toFixed(2)}"></i>`;
  }
  $('stars').innerHTML = html;
}

let resizeTimer;
new ResizeObserver(() => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (run) { rebuildLater = true; return; }
    const w = Math.round(stage.clientWidth), h = Math.round(stage.clientHeight);
    if (!city || +city.getAttribute('width') !== w || +city.getAttribute('height') !== h) build();
  }, 160);
}).observe(stage);

/* ---------- controls ---------- */
const WIDENED = {
  vibe: 'Nothing matches that mood, so we widened it.',
  craving: 'Nothing matches that craving, so we widened it.',
  both: 'Nothing matches that mood or craving, so we widened both.',
};
const widenedText = relaxed => relaxed.length ? WIDENED[relaxed.length > 1 ? 'both' : relaxed[0]] : '';

function paintControls() {
  $('people').textContent = prefs.people;
  $('fewer').disabled = prefs.people <= 1;
  $('more').disabled = prefs.people >= 12;
  $('budget').value = prefs.budget;
  $('budget').style.setProperty('--fill', `${(prefs.budget - 3) / 57 * 100}%`);
  $('budget').setAttribute('aria-valuetext', `${prefs.budget} JOD`);
  $('budget-out').textContent = `${prefs.budget} JOD`;
  $('veg').checked = prefs.veg;
  $('sit').checked = prefs.sitDown;
  for (const box of panel.elements.craving) box.checked = prefs.cravings.includes(box.value);
  panel.elements.vibe.value = prefs.vibe;
  const { matches, relaxed } = findMatches(prefs);
  $('count').textContent = matches.length;
  $('count-text').textContent = matches.length === 1 ? 'place still lit' : 'places still lit';
  $('note').textContent = widenedText(relaxed);
}
const changed = () => { paintControls(); light(); };

$('fewer').onclick = () => { prefs.people = Math.max(1, prefs.people - 1); changed(); };
$('more').onclick = () => { prefs.people = Math.min(12, prefs.people + 1); changed(); };
panel.addEventListener('input', () => {
  prefs.budget = +$('budget').value;
  prefs.cravings = [...panel.elements.craving].filter(b => b.checked).map(b => b.value);
  prefs.vibe = panel.elements.vibe.value;
  prefs.veg = $('veg').checked;
  prefs.sitDown = $('sit').checked;
  changed();
});
panel.addEventListener('submit', e => { e.preventDefault(); spin(); });

/* ---------- sound ---------- */
let audio = null, muted = false;
function wakeAudio() {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
  } catch { audio = null; }
}
function note(freq, { at = 0, volume = 0.16, length = 0.22, type = 'triangle' } = {}) {
  if (!audio || muted) return;
  const t = audio.currentTime + at, osc = audio.createOscillator(), tone = audio.createBiquadFilter(), gain = audio.createGain();
  osc.type = type; osc.frequency.value = freq;
  tone.type = 'lowpass';
  tone.frequency.setValueAtTime(freq * 7, t);
  tone.frequency.exponentialRampToValueAtTime(freq * 1.3, t + length);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(tone).connect(gain).connect(audio.destination);
  osc.start(t); osc.stop(t + length + 0.02);
}
// Hijaz scale on D: higher windows play higher notes.
const HIJAZ = [293.66, 311.13, 369.99, 392, 440, 466.16, 523.25, 587.33];
const tick = g => note(HIJAZ[Math.max(0, Math.min(7, Math.floor((1 - g.dataset.cy / stage.clientHeight) * 11)))]);
const chime = () => { note(587.33, { volume: 0.2, length: 0.9 }); note(880, { at: 0.16, volume: 0.2, length: 1.3 }); };
$('mute').onclick = () => { muted = !muted; $('mute').setAttribute('aria-pressed', muted); };

/* ---------- the spin ---------- */
function newRun() {
  const wakers = new Set();
  return {
    skipped: false,
    wait(ms) {
      if (this.skipped) return Promise.resolve();
      return new Promise(resolve => {
        const done = () => { clearTimeout(timer); wakers.delete(done); resolve(); };
        const timer = setTimeout(done, ms);
        wakers.add(done);
      });
    },
    skip() { this.skipped = true; [...wakers].forEach(done => done()); },
  };
}
const skipOnTap = e => { if (!e.target.closest?.('#mute')) run?.skip(); };
const skipOnKey = e => { if (!e.repeat && ['Enter', ' ', 'Escape'].includes(e.key) && e.target.id !== 'mute') run?.skip(); };

// Built backwards from the winner so the last hop always lands on it.
function hopPath(matches, winner, hops = 24) {
  const path = [winner];
  while (path.length < hops) {
    const options = matches.filter(r => r.id !== path[0].id);
    path.unshift(options[Math.floor(Math.random() * options.length)]);
  }
  return path;
}

async function spin(excludeId) {
  if (run) return;
  const chosen = pick(prefs, { excludeId });
  if (!chosen) return;
  const me = run = newRun();
  const winner = chosen.restaurant, target = spots.get(winner.id);
  const calm = still.matches;
  wakeAudio();
  panel.inert = true;
  app.classList.add('busy');
  $('yalla').textContent = 'Choosing…';
  document.addEventListener('pointerdown', skipOnTap);
  document.addEventListener('keydown', skipOnKey);
  const animations = [];
  try {
    light({ instant: true });
    const darkenOthers = () => {
      city.classList.add('landed');
      for (const [id, g] of spots) g.classList.toggle('off', id !== winner.id);
    };
    if (calm) {
      darkenOthers();
      await me.wait(300);
    } else {
      city.classList.add('spinning');
      if (chosen.matches.length === 1) {
        for (let i = 0; i < 3 && !me.skipped; i++) {
          target.classList.add('hop'); tick(target);
          await me.wait(300);
          if (i < 2) { target.classList.remove('hop'); await me.wait(260); }
        }
      } else {
        const path = hopPath(chosen.matches, winner);
        for (let i = 0; i < path.length && !me.skipped; i++) {
          const g = spots.get(path[i].id);
          g.classList.add('hop');
          if (i === path.length - 1) break;
          tick(g);
          await me.wait(60 + 360 * (i / (path.length - 2)) ** 3);
          g.classList.remove('hop');
        }
      }
      if (!me.skipped) {
        chime();
        darkenOthers();
        await me.wait(500);
      }
      if (!me.skipped) await flyIn(target, me, animations);
    }
    current = { restaurant: winner, order: chosen.order, relaxed: chosen.relaxed, sameAgain: winner.id === excludeId };
    showResult(me.skipped || calm || flood.hidden ? 'fade' : 'flood');
  } finally {
    document.removeEventListener('pointerdown', skipOnTap);
    document.removeEventListener('keydown', skipOnKey);
    animations.forEach(a => a.cancel());
    city.classList.remove('spinning', 'landed');
    spots.forEach(g => g.classList.remove('hop'));
    app.classList.remove('busy', 'zooming');
    panel.inert = false;
    $('yalla').textContent = 'Yalla, pick for us';
    run = null;
    if (rebuildLater) { rebuildLater = false; build(); } else light({ instant: true });
  }
}

async function flyIn(target, me, animations) {
  const SCALE = 14, box = city.getBoundingClientRect();
  const x = innerWidth / 2 - box.left - target.dataset.cx * SCALE;
  const y = innerHeight / 2 - box.top - target.dataset.cy * SCALE;
  app.classList.add('zooming');
  animations.push(city.animate(
    [{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${x}px,${y}px) scale(${SCALE})` }],
    { duration: 1300, easing: 'cubic-bezier(.7,0,.2,1)', fill: 'forwards' }));
  await me.wait(880);
  if (me.skipped) return;
  // The lamp colour spreads from exactly where the enlarged window sits.
  const pane = target.querySelector('.pane');
  const insetX = Math.max(0, innerWidth / 2 - pane.getAttribute('width') * SCALE / 2);
  const insetY = Math.max(0, innerHeight / 2 - pane.getAttribute('height') * SCALE / 2);
  flood.hidden = false;
  animations.push(flood.animate(
    [{ clipPath: `inset(${insetY}px ${insetX}px round 42px)`, opacity: 0 }, { opacity: 1, offset: 0.35 }, { clipPath: 'inset(0px 0px round 0px)', opacity: 1 }],
    { duration: 420, easing: 'cubic-bezier(.6,0,.6,1)', fill: 'forwards' }));
  await me.wait(420);
}

/* ---------- the result ---------- */
const make = (tag, text, attrs = {}) => {
  const n = document.createElement(tag);
  n.textContent = text;
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  return n;
};
function dishLine(dish, tag = 'div') {
  const n = make(tag, '', { class: 'item' });
  n.append(make('span', `${dish.qty} ×`, { class: 'qty' }), make('span', dish.en));
  if (dish.ar) n.append(make('span', dish.ar, { lang: 'ar', dir: 'rtl' }));
  return n;
}
const budgetText = o => prefs.people === 1
  ? `About ${o.perPerson} JOD for one`
  : `About ${o.perPerson} JOD each, ${o.total} JOD for ${prefs.people}`;

function showResult(how) {
  const { restaurant: r, order: o, relaxed = [], sameAgain } = current;
  $('r-note').textContent = sameAgain ? 'Only this place fits what you asked for, so here it is again.' : widenedText(relaxed);
  $('r-name').textContent = r.name;
  $('r-name').classList.toggle('long', r.name.length > 15);
  $('r-area').textContent = r.area;
  $('r-line').textContent = r.line;
  $('r-hero').replaceChildren(dishLine(o.hero));
  $('r-sides-row').hidden = !o.sides.length;
  $('r-sides').replaceChildren(...o.sides.map(s => dishLine(s, 'li')));
  $('r-budget').textContent = budgetText(o);
  $('r-maps').href = mapsUrl(r);
  $('dish').innerHTML = plate(o.hero.kind, { veg: o.hero.veg });
  result.hidden = false;
  result.scrollTop = 0;
  app.inert = true;
  $('r-name').focus({ preventScroll: true });
  $('live').textContent = `Your pick is ${r.name}, ${r.area}. Order ${o.hero.qty} ${o.hero.en}. ${budgetText(o)}, an estimate.`;
  if (how === 'flood') {
    flood.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 480, easing: 'ease-out' }).finished
      .catch(() => {}).then(() => { flood.hidden = true; });
  } else {
    flood.hidden = true;
    result.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
  }
}

function backToCity() {
  result.hidden = true;
  flood.hidden = true;
  app.inert = false;
  $('live').textContent = '';
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  paintControls();
  light();
}

$('again').onclick = async () => {
  const last = current.restaurant.id;
  wakeAudio();
  backToCity();
  await new Promise(resolve => setTimeout(resolve, still.matches ? 0 : 350));
  spin(last);
};
$('change').onclick = () => { backToCity(); $('yalla').focus({ preventScroll: true }); };

/* ---------- sharing ---------- */
function shareUrl() {
  const { restaurant: r, order: o } = current;
  const d = r.heroes.findIndex(h => h.en === o.hero.en);
  return `${location.origin}${location.pathname}#r=${r.id}&d=${d}&p=${prefs.people}&b=${prefs.budget}&v=${prefs.veg ? 1 : 0}`;
}
$('share').onclick = async () => {
  const url = shareUrl(), text = `Wain nakol? ${current.restaurant.name}, ${current.restaurant.area}.`;
  if (navigator.share) {
    try { await navigator.share({ title: 'Wain Nakol?', text, url }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, '_blank', 'noopener');
};

function openShared() {
  const q = new URLSearchParams(location.hash.slice(1));
  const r = RESTAURANTS.find(x => x.id === q.get('r'));
  if (!r || run) return false;
  const whole = (key, min, max, fallback) => {
    const raw = q.get(key) ?? '';
    return /^\d{1,2}$/.test(raw) && +raw >= min && +raw <= max ? +raw : fallback;
  };
  prefs.people = whole('p', 1, 12, prefs.people);
  prefs.budget = whole('b', 3, 60, prefs.budget);
  prefs.veg = q.get('v') === '1' && r.heroes.some(h => h.veg);
  const heroes = r.heroes.filter(h => !prefs.veg || h.veg);
  const at = Math.max(0, heroes.indexOf(r.heroes[whole('d', 0, r.heroes.length - 1, 0)]));
  current = { restaurant: r, order: buildOrder(r, prefs, () => (at + 0.5) / heroes.length) };
  paintControls();
  light({ instant: true });
  showResult('fade');
  return true;
}
addEventListener('hashchange', openShared);

/* ---------- start ---------- */
$('r-dessert').textContent = `${DESSERT.dish.toLowerCase()} at ${DESSERT.name}, ${DESSERT.area}`;
$('r-dessert').href = mapsUrl(DESSERT);
stars();
paintControls();
build({ entrance: true });
openShared();
