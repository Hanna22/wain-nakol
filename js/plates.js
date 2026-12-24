// Dishes seen from directly above, drawn as layered SVG shapes on a 400 x 400 table.
// Everything is scattered with a seeded random, so each dish looks natural but never changes.
let seed = 1;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const between = (a, b) => a + rnd() * (b - a);
const oneOf = list => list[Math.floor(rnd() * list.length)];
const f = n => +n.toFixed(1);
const times = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const TAU = Math.PI * 2, C = 200;

/* ---------- basic marks ---------- */
const circle = (x, y, r, fill, extra = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" ${extra}/>`;
const oval = (x, y, rx, ry, turn, fill, extra = '') =>
  `<ellipse rx="${f(rx)}" ry="${f(ry)}" transform="translate(${f(x)} ${f(y)}) rotate(${f(turn)})" fill="${fill}" ${extra}/>`;
const stroke = (d, color, width, extra = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${f(width)}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const at = (x, y, turn, inner) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(turn)})">${inner}</g>`;
const lift = inner => `<g filter="url(#lift)">${inner}</g>`;
const soft = inner => `<g filter="url(#soft)">${inner}</g>`;

// Smooth irregular outline. squash < 1 makes it wider than tall.
function outline(x, y, r, wobble = 0.1, points = 9, squash = 1) {
  const p = Array.from({ length: points }, (_, i) => {
    const a = i / points * TAU, d = r * (1 + between(-wobble, wobble));
    return [x + Math.cos(a) * d, y + Math.sin(a) * d * squash];
  });
  const mid = (a, b) => `${f((a[0] + b[0]) / 2)} ${f((a[1] + b[1]) / 2)}`;
  return `M${mid(p.at(-1), p[0])}` + p.map((q, i) => `Q${f(q[0])} ${f(q[1])} ${mid(q, p[(i + 1) % points])}`).join('') + 'Z';
}
const blob = (x, y, r, fill, wobble, points, squash, extra = '') => `<path d="${outline(x, y, r, wobble, points, squash)}" fill="${fill}" ${extra}/>`;
// Evenly spread points inside a circle (or a ring when from > 0).
const scatter = (n, r, draw, { x = C, y = C, from = 0 } = {}) => times(n, i => {
  const a = rnd() * TAU, d = Math.sqrt(between((from / r) ** 2, 1)) * r;
  return draw(x + Math.cos(a) * d, y + Math.sin(a) * d, rnd() * 360, i);
});
const ring = (n, r, draw, { x = C, y = C, start = 0 } = {}) => times(n, i => {
  const a = start + i / n * TAU;
  return draw(x + Math.cos(a) * r, y + Math.sin(a) * r, a * 360 / TAU, i);
});

/* ---------- garnishes ---------- */
const GREENS = ['#3f7a34', '#558f3c', '#2f6630', '#6ba348'];
const parsley = (x, y, s = 1) => at(x, y, between(0, 360), (() => {
  const g = oneOf(GREENS);
  return stroke(`M0 ${f(9 * s)}L0 0`, g, 1.3 * s) + circle(0, -4 * s, 3.6 * s, g) + circle(-4 * s, 0, 3.4 * s, g) + circle(4 * s, 0, 3.4 * s, g) + circle(0, -3 * s, 1.5 * s, '#8dbf62');
})());
const leaf = (x, y, s, turn, fill = '#4c8a3a') => at(x, y, turn,
  `<path d="M0 ${-s}C${f(s * 0.75)} ${f(-s * 0.4)} ${f(s * 0.6)} ${f(s * 0.6)} 0 ${s}C${f(-s * 0.6)} ${f(s * 0.6)} ${f(-s * 0.75)} ${f(-s * 0.4)} 0 ${-s}Z" fill="${fill}"/>` + stroke(`M0 ${f(-s * 0.75)}L0 ${f(s * 0.85)}`, '#a5cf84', 1, 'opacity=".7"'));
const sesame = (x, y, turn) => oval(x, y, 3.4, 2, turn, oneOf(['#fbeecb', '#f3dfae']));
const tomato = (x, y, r) => lift(circle(x, y, r, '#c4321f') + circle(x, y, r * 0.86, '#e4573a') +
  ring(5, r * 0.5, (a, b, t) => oval(a, b, r * 0.27, r * 0.19, t + 90, '#f08a5c') + oval(a, b, r * 0.08, r * 0.05, t, '#fbe0a4'), { x, y, start: rnd() }) + circle(x, y, r * 0.15, '#f3a283'));
const lemon = (x, y, r, turn = 0) => lift(at(x, y, turn, circle(0, 0, r, '#efbd2f') + circle(0, 0, r * 0.88, '#fff3c0') +
  ring(8, r * 0.47, (a, b, t) => `<path d="M0 0L${f(r * 0.76)} ${f(-r * 0.24)}Q${f(r * 0.88)} 0 ${f(r * 0.76)} ${f(r * 0.24)}Z" fill="#f9d649" transform="rotate(${f(t)})"/>`, { x: 0, y: 0 })));
const pickle = (x, y, len, turn, a = '#d8568a', b = '#f08db1') => at(x, y, turn,
  `<rect x="${-len / 2}" y="-5" width="${len}" height="10" rx="3" fill="${a}"/><rect x="${-len / 2 + 2}" y="-3.5" width="${len - 4}" height="3.5" rx="1.7" fill="${b}"/>`);
const onion = (x, y, r) => stroke(`M${f(x - r)} ${f(y)}A${r} ${r} 0 1 1 ${f(x + r * 0.7)} ${f(y + r * 0.7)}`, '#a44a7c', 4) + stroke(`M${f(x - r)} ${f(y)}A${r} ${r} 0 1 1 ${f(x + r * 0.7)} ${f(y + r * 0.7)}`, '#f3dbe8', 2);

/* ---------- plates ---------- */
const STONE = ['#f7efdf', '#e3d5bb', '#efe4cf', '#d3c2a4'], DARK = ['#5d5661', '#3b3642', '#4a444f', '#2d2934'];
function dishware([hi, rim, face, edge], r = 184) {
  return circle(C, C, r, edge) + circle(C, C - 1.5, r - 2, rim) + circle(C, C, r - 5, hi, 'opacity=".55"') + circle(C, C, r - 8, rim) +
    circle(C, C + 1.5, r - 32, edge) + circle(C, C, r - 34, face) +
    scatter(60, r - 6, (x, y) => circle(x, y, between(0.6, 1.5), edge, 'opacity=".5"')) +
    stroke(`M${C - r * 0.8} ${C - r * 0.45}A${r * 0.92} ${r * 0.92} 0 0 1 ${C - r * 0.2} ${C - r * 0.9}`, '#fff', 5, 'opacity=".4"');
}
function tray(r = 194) {
  return circle(C, C, r, '#6f6a70') + circle(C, C, r - 2, 'url(#metal)') + circle(C, C, r - 14, '#85808a') + circle(C, C + 1, r - 16, 'url(#metal)') +
    ring(64, r - 8, (x, y) => circle(x, y, 2.2, '#77727b', 'opacity=".75"') + circle(x - 0.6, y - 0.8, 1, '#fff', 'opacity=".8"'));
}
// Thin flatbread with toasted freckles.
const bread = (x, y, r, wobble = 0.05, squash = 1) => lift(blob(x, y, r, '#d9ae6d', wobble, 13, squash) + blob(x, y, r * 0.965, '#efd3a0', wobble, 13, squash)) +
  scatter(34, r * 0.9, (a, b, t) => oval(a, y + (b - y) * squash, between(3, 10), between(2, 5), t, '#b06f33', `opacity="${f(between(0.2, 0.55))}"`), { x, y });
const meatChunk = (x, y, r) => at(x, y, between(0, 360), lift(blob(0, 0, r, '#5f301b', 0.16, 8, 0.78) + blob(-1, -2, r * 0.9, '#8a4b2a', 0.16, 8, 0.76) + blob(-r * 0.15, -r * 0.2, r * 0.58, '#ab683c', 0.2, 7, 0.6)) +
  times(4, i => stroke(`M${f(-r * 0.6)} ${f(-r * 0.36 + i * r * 0.22)}q${f(r * 0.6)} ${f(between(-5, 5))} ${f(r * 1.15)} 0`, i % 2 ? '#c88a58' : '#5f301b', 1.6, 'opacity=".6"')));

/* ---------- the dishes ---------- */
const DISHES = {
  mansaf() {
    const rice = ['#fffaf0', '#fdf0cf', '#f8e3ae', '#ffffff'];
    return tray() +
      times(7, i => { const a = i / 7 * TAU + 0.2; return bread(C + Math.cos(a) * 68, C + Math.sin(a) * 68, 96, 0.07); }) +
      lift(blob(C, C, 134, '#dfc58d', 0.05, 15)) + blob(C, C - 2, 130, '#f3e0b0', 0.05, 15) + soft(blob(C - 8, C - 12, 88, '#fff4d6', 0.08, 11)) +
      scatter(620, 129, (x, y, t) => oval(x, y, 4.6, 1.7, t * 3, oneOf(rice), 'stroke="#c9a766" stroke-width=".5"')) +
      soft(blob(C, C, 68, '#fffdf6', 0.22, 9, 0.9, 'opacity=".75"')) +
      ring(6, 60, (x, y) => meatChunk(x + between(-7, 7), y + between(-7, 7), between(29, 36)), { start: 0.4 }) + meatChunk(C + 2, C - 2, 36) +
      at(C + 34, C - 44, -38, lift('<path d="M0 -7h38q5-8 11-3q4 4 0 10q4 6-1 10q-6 4-10-4h-38z" fill="#f2e6cd"/><path d="M3 -4h36" stroke="#fff" stroke-width="3"/>')) +
      scatter(36, 112, (x, y, t) => lift(`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(t * 2)})"><path d="M-9 0Q-3-6 9 0Q-3 6-9 0Z" fill="#c98635"/><path d="M-7-.5Q-2-4 6-.5Q-2 1.5-7-.5Z" fill="#efbf72"/></g>`)) +
      scatter(38, 118, (x, y) => parsley(x, y, between(0.6, 0.95)));
  },

  falafel() {
    const ball = (x, y, r) => lift(blob(x, y, r, '#5c3214', 0.05, 12) + blob(x - 1, y - 2, r * 0.94, '#8d5423', 0.05, 12)) + soft(circle(x - r * 0.25, y - r * 0.3, r * 0.5, '#bb7c39', 'opacity=".8"')) +
      scatter(46, r * 0.88, (a, b, t) => oval(a, b, between(1.2, 3.4), between(1, 2.2), t, oneOf(['#5c3214', '#b87634', '#d29a50', '#6d7a2c']), 'opacity=".8"'), { x, y }) +
      scatter(7, r * 0.7, sesame, { x, y });
    const split = (x, y, r, turn) => at(x, y, turn, lift(circle(0, 0, r, '#6b3c18') + circle(0, 0, r * 0.86, '#8a9a3e') + circle(-2, -2, r * 0.72, '#a9b858')) +
      scatter(60, r * 0.8, (a, b, t) => oval(a, b, between(1, 3), between(0.8, 2), t, oneOf(['#6f8430', '#c6cf7c', '#e4dfa0', '#58702a'])), { x: 0, y: 0 }));
    return dishware(STONE) + bread(190, 208, 128, 0.05) +
      times(7, i => leaf(C + Math.cos(i * 0.9 + 2) * 112, C + Math.sin(i * 0.9 + 2) * 112, 27, i * 52 + 200, oneOf(['#5d9a41', '#77ad50', '#4b8437']))) +
      tomato(96, 172, 25) + tomato(108, 132, 23) +
      ball(166, 126, 33) + ball(130, 210, 34) + ball(168, 270, 33) + ball(236, 282, 33) + ball(200, 198, 36) + split(270, 226, 34, 20) +
      lift(circle(262, 138, 50, '#c9b795') + circle(262, 137, 48, '#f5ecd9') + circle(262, 139, 40, '#cdb98f') + circle(262, 140, 38, '#f2e2bd')) +
      stroke('M240 140q6-20 24-18t18 20t-20 16t-10-16', '#fff6dd', 6) + stroke('M243 142q6-18 21-17t15 17', '#d2b67c', 1.5) + scatter(12, 24, (x, y) => circle(x, y, 1.4, '#a8482a'), { x: 262, y: 140 }) +
      [[92, 246, 70], [103, 262, 40], [118, 276, 55], [90, 228, 95]].map(p => lift(pickle(p[0], p[1], 42, p[2]))).join('') +
      parsley(264, 142, 1.1) + scatter(16, 118, (x, y) => parsley(x, y, 0.9), { from: 60 });
  },

  hummus() {
    const swirl = (from, to, turns, phase = 0) => {
      let d = '';
      for (let i = 0; i <= 90; i++) {
        const t = i / 90, a = phase + t * turns * TAU, r = from + (to - from) * t;
        d += `${i ? 'L' : 'M'}${f(C + Math.cos(a) * r)} ${f(C + Math.sin(a) * r)}`;
      }
      return d;
    };
    const chickpea = (x, y, r = 11) => at(x, y, between(0, 360), lift(circle(0, 0, r, '#c79443') + circle(-1, -1.5, r * 0.9, '#e9c078') + `<path d="M${r * 0.6} -3q5 3 0 6z" fill="#e9c078"/>`) + stroke(`M0 ${-r * 0.6}Q3 0 0 ${r * 0.6}`, '#c08d42', 1.2) + circle(-r * 0.35, -r * 0.4, r * 0.24, '#fbe6b8'));
    return dishware(['#dfe7e4', '#7f9c9b', '#5f7f80', '#4a6667'], 188) + ring(40, 171, (x, y, t) => oval(x, y, 7, 2.4, t + 45, '#e7efe9', 'opacity=".75"')) +
      lift(blob(C, C, 146, '#c9a468', 0.025, 18)) + blob(C, C - 2, 143, '#ecd3a0', 0.025, 18) +
      soft(stroke(swirl(24, 122, 2.6), '#c39c5e', 15, 'opacity=".5"')) + soft(stroke(swirl(32, 132, 2.6, -0.35), '#fdf0cf', 14)) +
      stroke(swirl(20, 116, 2.55), '#b88b25', 13, 'opacity=".85"') + stroke(swirl(20, 116, 2.55), '#ddb03a', 9) + stroke(swirl(22, 113, 2.5, -0.06), '#f8df82', 2.2, 'opacity=".9" stroke-dasharray="46 30 12 40"') +
      soft(circle(C, C, 40, '#cf9f35')) +
      scatter(150, 128, (x, y) => circle(x, y, between(0.7, 1.9), oneOf(['#a83a1c', '#c5552a', '#8f2d16']), 'opacity=".8"'), { from: 34 }) +
      ring(7, 25, (x, y) => chickpea(x + between(-3, 3), y + between(-3, 3)), { start: 0.3 }) + chickpea(C, C, 12) +
      scatter(7, 116, (x, y) => chickpea(x, y, 10), { from: 72 }) +
      scatter(15, 118, (x, y) => parsley(x, y, 0.95), { from: 38 }) + parsley(C + 3, C - 8, 1.1);
  },

  shawarma() {
    const shred = (x, y, t) => {
      const l = between(20, 40), b = between(-9, 9), d = `M${f(-l / 2)} 0Q0 ${f(b)} ${f(l / 2)} ${f(between(-3, 3))}`, w = between(7, 12);
      return at(x, y, t * 2, stroke(d, '#4a2412', w + 2.5) + stroke(d, oneOf(['#8b4a26', '#a05c30', '#77401f', '#b06d3b']), w) + `<g transform="translate(0 -2)">${stroke(d, oneOf(['#d09a62', '#c4854d', '#5a2d17']), w * 0.24, 'opacity=".85"')}</g>`);
    };
    let zig = 'M128 150';
    for (let i = 1; i < 10; i++) zig += `Q${128 + i * 15 - 14} ${i % 2 ? 262 : 146} ${128 + i * 15} ${i % 2 ? 246 + rnd() * 14 : 146 + rnd() * 16}`;
    return dishware(STONE) + bread(214, 186, 126, 0.05) + bread(180, 214, 122, 0.06) +
      ring(6, 98, (x, y, t) => leaf(x, y, 24, t + 90, oneOf(['#6da34b', '#86b85c'])), { start: 0.4 }) +
      lift(blob(C, C, 88, '#4a2412', 0.1, 12)) + scatter(95, 88, shred) + scatter(34, 54, shred) +
      lift(stroke(zig, '#d8c69c', 8.5)) + stroke(zig, '#fdf5df', 6.5) +
      tomato(112, 262, 25) + tomato(148, 292, 24) +
      [[282, 262, 20], [270, 280, 50], [294, 244, 80], [256, 294, 30]].map(p => lift(pickle(p[0], p[1], 46, p[2]))).join('') +
      [[104, 148], [122, 122], [94, 178]].map(([x, y]) => lift(oval(x, y, 17, 14, 30, '#5b7d2b') + oval(x, y, 14, 11, 30, '#a9bf5c')) + ring(6, 6, (a, b) => circle(a, b, 1.4, '#e8eab0'), { x, y })).join('') +
      onion(262, 118, 15) + onion(284, 136, 13) + onion(244, 104, 12) +
      scatter(22, 104, (x, y) => parsley(x, y, 0.85)) + scatter(45, 90, (x, y) => circle(x, y, 1.5, '#7d1f35', 'opacity=".8"'));
  },

  grill() {
    const skewer = inner => lift('<rect x="-158" y="-2.5" width="316" height="5" rx="2.5" fill="#8c8790"/><rect x="-158" y="-2" width="316" height="1.6" fill="#e6e2e8"/><circle cx="-156" r="7" fill="none" stroke="#8c8790" stroke-width="3.5"/>') + inner;
    const kebab = () => skewer(lift('<rect x="-116" y="-18" width="232" height="36" rx="17" fill="#4d2413"/><rect x="-114" y="-17" width="228" height="30" rx="15" fill="#8a4a28"/>') +
      times(11, i => oval(-100 + i * 20, -4, 9, 11, 8, '#a86138', 'opacity=".75"') + stroke(`M${-91 + i * 20} -14q5 14 0 27`, '#4d2413', 3, 'opacity=".7"')) + times(40, () => circle(between(-108, 108), between(-13, 12), between(0.8, 1.8), oneOf(['#3f7a34', '#d99c67', '#3a190c']))));
    const cube = (x, base, light) => at(x, 0, between(-9, 9), lift(`<rect x="-17" y="-19" width="34" height="38" rx="8" fill="${base}"/><rect x="-14" y="-17" width="28" height="30" rx="7" fill="${light}"/>`) + times(3, i => stroke(`M${-9 + i * 9} -14l-3 27`, '#3a190c', 3.4, 'opacity=".65"')));
    const veg = (x, a, b) => at(x, 0, between(-8, 8), lift(`<rect x="-7" y="-20" width="14" height="40" rx="5" fill="${a}"/><rect x="-5" y="-18" width="5" height="35" rx="2.5" fill="${b}"/>`));
    const shish = () => skewer([-98, -34, 30, 94].map(x => cube(x, '#9c5a1e', '#dc9a45')).join('') + veg(-66, '#4f8a34', '#8fc162') + veg(-2, '#b9301f', '#ef7a58') + veg(62, '#4f8a34', '#8fc162'));
    const lamb = () => skewer([-100, -62, 2, 40, 104].map(x => cube(x, '#542816', '#8f4c2b')).join('') + veg(-30, '#a44a7c', '#f0cfe0') + veg(72, '#b9301f', '#ef7a58'));
    return tray() + bread(C, C, 158, 0.04) +
      ring(5, 128, (x, y, t) => leaf(x, y, 23, t + 60, oneOf(['#5d9a41', '#77ad50'])), { start: 1.2 }) +
      at(C, 122, -7, kebab()) + at(C, 176, -7, shish()) + at(C, 230, -7, lamb()) + at(C, 284, -7, kebab()) +
      [[118, 326], [286, 78]].map(([x, y]) => tomato(x, y, 25) + stroke(`M${x - 13} ${y - 9}l24 10M${x - 12} ${y + 4}l20 9`, '#3a190c', 4, 'opacity=".6"')).join('') +
      lemon(258, 326, 23, 20) + onion(178, 336, 15) + onion(206, 328, 13) + onion(152, 78, 14) +
      scatter(24, 146, (x, y) => parsley(x, y, 0.85)) + scatter(40, 140, (x, y) => circle(x, y, 1.5, '#7d1f35', 'opacity=".75"'));
  },

  burger() {
    const fry = (x, y, t) => { const l = between(56, 84); return at(x, y, t, lift(`<rect x="${f(-l / 2)}" y="-6" width="${f(l)}" height="12" rx="2.5" fill="#c98a25"/><rect x="${f(-l / 2 + 1)}" y="-5" width="${f(l - 2)}" height="7" rx="2" fill="#f6ce66"/>`)); };
    return dishware(DARK) + times(24, () => fry(between(248, 312), between(128, 274), between(-70, 70))) +
      lift(blob(166, 204, 104, '#4c8a34', 0.09, 22)) + blob(166, 203, 100, '#86bf55', 0.1, 24) +
      lift(blob(166, 203, 93, '#44200f', 0.03, 16)) +
      lift('<rect x="92" y="130" width="148" height="148" rx="7" fill="#f2a52a" transform="rotate(24 166 204)"/>') +
      lift(circle(166, 202, 84, '#a9601f')) + circle(166, 201, 82, 'url(#bun)') + soft(oval(140, 168, 34, 20, -38, '#ffe0a0', 'opacity=".75"')) +
      scatter(72, 70, (x, y, t) => oval(x + 0.6, y + 1.2, 3.7, 2.2, t, '#8f4c17', 'opacity=".5"') + sesame(x, y, t), { x: 166, y: 200 }) +
      lift(circle(262, 104, 31, '#d9d2c6') + circle(262, 104, 28, '#f6f1e8') + circle(262, 105, 23, '#a51d17')) + stroke('M249 104q8-13 20-6t2 15', '#dd4a37', 5);
  },

  pizza() {
    const basil = (x, y, t) => lift(leaf(x, y, 15, t));
    const mushroom = (x, y, t) => at(x, y, t, lift('<path d="M-15 0Q-14-15 0-15T15 0Q10 4 5 2L4 13Q0 16-4 13L-5 2Q-10 4-15 0Z" fill="#8d6a4a"/><path d="M-12-1Q-10-12 0-12T12-1Q8 1 3-1L2 11H-2L-3-1Q-8 1-12-1Z" fill="#ecdcc1"/>'));
    return dishware(STONE, 192) + lift(blob(C, C, 164, '#9c5a20', 0.025, 18)) + blob(C, C - 1, 161, '#dfa456', 0.025, 18) + soft(stroke(`M${C - 148} ${C}A148 148 0 1 1 ${C - 148} ${C + 1}`, '#f6cf8b', 12)) +
      scatter(34, 158, (x, y, t) => oval(x, y, between(4, 10), between(3, 6), t + 90, '#5f2f12', `opacity="${f(between(0.35, 0.8))}"`), { from: 143 }) +
      blob(C, C, 136, '#b5341c', 0.03, 18) + blob(C, C, 129, '#e9a23f', 0.05, 18) +
      scatter(24, 108, (x, y) => blob(x, y, between(17, 29), oneOf(['#fbe7b4', '#fff3d3', '#f7d88f']), 0.18, 8)) + scatter(26, 118, (x, y, t) => oval(x, y, between(2, 6), between(2, 4), t, '#b4672a', 'opacity=".6"')) +
      ring(8, 82, (x, y, t) => mushroom(x + between(-10, 10), y + between(-10, 10), t + between(0, 90)), { start: 0.3 }) + mushroom(C + 20, C + 18, 40) + mushroom(C - 24, C - 14, 200) +
      ring(6, 58, (x, y, t) => basil(x, y, t + 50), { start: 1 }) + ring(4, 110, (x, y, t) => basil(x, y, t + 10), { start: 0.7 }) +
      times(4, i => at(C, C, i * 45 + 12, stroke('M-160 0H160', '#7d3a16', 2.6, 'opacity=".55"'))) + scatter(30, 120, (x, y) => circle(x, y, 1.3, '#3a2415', 'opacity=".7"'));
  },

  sushi() {
    const roll = (x, y, fillA, fillB) => lift(circle(x, y, 27, '#16211d') + circle(x, y, 24.5, '#f4efe2')) + scatter(34, 22, (a, b, t) => oval(a, b, 3.5, 1.7, t * 2, '#fff', 'stroke="#d5ccb7" stroke-width=".5"'), { x, y }) +
      circle(x, y, 12.5, '#dcd3bf') + `<path d="M${x - 11} ${y}A11 11 0 0 1 ${x + 11} ${y}Z" fill="${fillA}"/><path d="M${x - 11} ${y}A11 11 0 0 0 ${x + 11} ${y}Z" fill="${fillB}"/>`;
    const nigiri = (x, y, a, b) => at(x, y, -24, lift('<rect x="-37" y="-17" width="74" height="35" rx="15" fill="#fbf7ec"/>') + lift(`<rect x="-41" y="-17" width="82" height="31" rx="13" fill="${a}"/>`) + times(5, i => stroke(`M${-27 + i * 14} -14q-7 13 0 25`, b, 3, 'opacity=".85"')));
    return dishware(DARK, 190) + [0, 1, 2].map(i => roll(116 + i * 57, 126 - i * 12, '#f08150', '#83ad4b')).join('') + [0, 1, 2].map(i => roll(126 + i * 57, 184 - i * 12, '#f0b83a', '#ef7a62')).join('') +
      nigiri(140, 252, '#f0804e', '#ffc9a4') + nigiri(212, 236, '#d6455a', '#f29aa4') + nigiri(166, 304, '#f0804e', '#ffc9a4') + nigiri(238, 288, '#f7c9a8', '#ee8f6a') +
      lift(blob(302, 186, 17, '#8fb04a', 0.15, 8)) + soft(circle(298, 181, 7, '#bcd67c')) +
      times(5, i => lift(at(294 + i * 5, 226 + i * 8, i * 31, '<path d="M-19 0Q-8-16 10-10T19 6Q4 3-4 9T-19 0Z" fill="#f4b8ae"/><path d="M-14 0Q-4-10 12-5" fill="none" stroke="#fde2da" stroke-width="2.5"/>'))) +
      at(338, 268, -58, lift('<path d="M-118-9L118-6V-1L-118-1ZM-118 6L118 4V9L-118 14Z" fill="#8c2f1f"/><path d="M-118-7L118-5" stroke="#d57a55" stroke-width="1.5"/>')) + scatter(24, 90, (x, y, t) => sesame(x, y, t), { x: 180, y: 150 });
  },

  fish() {
    const scales = times(6, row => times(13, i => stroke(`M${-72 + i * 13 + (row % 2) * 6} ${-32 + row * 12}q7 5 0 11`, '#6d5a4c', 1.5, 'opacity=".45"')));
    const body = '<path d="M-142 2Q-112-44-40-48Q50-50 112-9L152-40Q146-2 156 36L112 10Q50 50-40 50Q-114 46-142 2Z"';
    return dishware(STONE, 192) +
      lift(blob(C, C + 6, 134, '#cf9a4a', 0.08, 15, 0.72)) + scatter(340, 130, (x, y, t) => oval(x, C + 6 + (y - C) * 0.7, 4.8, 1.7, t * 3, oneOf(['#f0c46c', '#e2ab4c', '#fbe0a0']), 'stroke="#a8742c" stroke-width=".4"')) +
      ring(5, 128, (x, y, t) => leaf(x, y, 24, t + 90, oneOf(['#5d9a41', '#3f7a34'])), { start: 0.7 }) +
      at(C, C, -16, lift(`${body} fill="#6d4428"/>` + '<path d="M-52-46Q-8-78 46-42ZM-20 48Q8 72 34 44Z" fill="#8a5a34"/>') + `<g transform="scale(.965)">${body} fill="url(#fish)"/></g>` + scales +
        [-46, -10, 26, 62].map(x => stroke(`M${x} -33q-15 30-4 63`, '#472312', 6.5) + stroke(`M${x + 3} -30q-13 28-4 57`, '#f3d6a8', 2)).join('') +
        stroke('M-84-34Q-68 2-86 36', '#6d4428', 3.5) + stroke('M118-8l28-20M120 2h28M118 10l28 16', '#6d4428', 2.2) + circle(-111, -8, 7.5, '#f8efdb') + circle(-111, -8, 4, '#1f1a1c') + stroke('M-140 5q12 5 20 2', '#472312', 2.5)) +
      lemon(142, 112, 27, 10) + lemon(180, 98, 25, 40) + lemon(276, 282, 28, 70) + tomato(106, 262, 21) + tomato(132, 286, 20) + scatter(26, 134, (x, y) => parsley(x, y, 0.95));
  },

  claypot(veg) {
    const potato = (x, y, r) => at(x, y, between(0, 360), lift(blob(0, 0, r, '#b97a26', 0.12, 7, 0.82) + blob(-1, -2, r * 0.88, '#efc163', 0.12, 7, 0.8)) + soft(oval(-r * 0.2, -r * 0.3, r * 0.4, r * 0.2, -20, '#fce7a6')));
    const carrot = (x, y, r) => lift(circle(x, y, r * 0.72, '#b9501a') + circle(x - 1, y - 1.5, r * 0.65, '#f08a35') + circle(x - 1, y - 1.5, r * 0.3, '#f9b563'));
    const aubergine = (x, y, r) => at(x, y, between(0, 360), lift(blob(0, 0, r, '#3d2140', 0.08, 9, 0.8) + blob(0, -1, r * 0.86, '#d9bd86', 0.08, 9, 0.78)) + ring(7, r * 0.42, (a, b) => circle(a, b * 0.8, 1.8, '#8d6a3c'), { x: 0, y: 0 }));
    const chunk = (x, y, r, i) => !veg ? meatChunk(x, y, r) : i % 2 ? carrot(x, y, r) : aubergine(x, y, r);
    return lift('<rect x="2" y="160" width="60" height="80" rx="26" fill="#8a3f22"/><rect x="338" y="160" width="60" height="80" rx="26" fill="#8a3f22"/><rect x="16" y="180" width="26" height="40" rx="13" fill="#4a2f45"/><rect x="358" y="180" width="26" height="40" rx="13" fill="#4a2f45"/>') +
      circle(C, C, 172, '#8a3f22') + circle(C, C - 2, 169, '#c56a3d') + circle(C, C - 1, 160, '#dd8a58', 'opacity=".7"') + circle(C, C, 154, '#b45a32') + ring(44, 163, (x, y, t) => oval(x, y, 5, 1.8, t, '#8a3f22', 'opacity=".6"')) +
      circle(C, C, 144, '#58240f') + circle(C, C + 4, 140, '#a33d17') + soft(blob(C - 12, C - 10, 100, '#cf5f22', 0.16, 10)) + scatter(44, 132, (x, y) => circle(x, y, between(2, 7), '#f0a03a', 'opacity=".55"')) +
      ring(7, 92, (x, y) => potato(x + between(-9, 9), y + between(-9, 9), between(24, 30)), { start: 0.2 }) + ring(5, 52, (x, y, t, i) => chunk(x + between(-6, 6), y + between(-6, 6), between(26, 32), i), { start: 0.8 }) + potato(C, C, 25) +
      [[126, 150], [262, 134], [280, 240], [144, 278], [212, 296]].map(([x, y]) => stroke(`M${x - 20} ${y}q20-24 40 0`, '#c98d4c', 8) + stroke(`M${x - 20} ${y - 1}q20-24 40 0`, '#fbe3b6', 4.5)).join('') +
      ring(5, 118, (x, y) => lift(circle(x, y, 10, '#b3261a') + circle(x - 2, y - 3, 4, '#f07a5a')), { start: 1 }) + scatter(30, 124, (x, y) => parsley(x, y, 0.95));
  },

  pasta() {
    const penne = (x, y, t) => at(x, y, t * 2, lift('<path d="M-25-8L19-8L27 8L-17 8Z" fill="#a98d2c"/><path d="M-23-7L18-7L22 2L-18 2Z" fill="#ecd379"/>') + stroke('M-17-4H15M-14 0H18M-12 4H19', '#b89c3a', 1.1) + '<ellipse cx="22" rx="3.5" ry="7.5" transform="rotate(-24 22 0)" fill="#6d6a1e"/>');
    const chicken = (x, y, t) => at(x, y, t, lift(blob(0, 0, 27, '#b7762f', 0.14, 8, 0.6) + blob(-1, -2, 24, '#f1d09a', 0.14, 8, 0.56)) + times(3, i => stroke(`M${-13 + i * 12} -11l-4 20`, '#6d3b17', 3.5, 'opacity=".75"')));
    return dishware(STONE) + lift(blob(C, C, 122, '#5e7d2a', 0.08, 14)) + scatter(75, 104, penne) + scatter(34, 66, penne) + scatter(95, 112, (x, y, t) => oval(x, y, between(2, 7), between(1.5, 4), t, oneOf(GREENS), 'opacity=".8"')) +
      ring(6, 66, (x, y) => chicken(x, y, between(0, 180)), { start: 0.5 }) + chicken(C, C, 20) + scatter(26, 100, (x, y, t) => oval(x, y, 7, 2.2, t * 2, '#fff8e2')) + scatter(12, 100, (x, y, t) => lift(oval(x, y, 6, 3.5, t, '#e9c788'))) +
      lift(leaf(C - 12, C - 12, 22, -40) + leaf(C + 12, C - 10, 21, 45) + leaf(C, C + 12, 19, 170));
  },

  noodles() {
    const strand = (x, y, t) => { const d = `M-52 ${f(between(-14, 14))}C-20 ${f(between(-46, 46))} 18 ${f(between(-46, 46))} 52 ${f(between(-14, 14))}`; return at(x, y, t * 2, stroke(d, '#94561c', 7.5) + stroke(d, oneOf(['#e4ab4e', '#f0c169', '#d89a3e']), 5.3) + stroke(d, '#fae1a0', 1.2, 'opacity=".7"')); };
    const glazed = (x, y) => lift(blob(x, y, 23, '#7d2a0e', 0.16, 9) + blob(x - 1, y - 2, 20, '#cf5a1c', 0.16, 9)) + blob(x - 5, y - 7, 9, '#f59a45', 0.25, 7) + oval(x - 7, y - 10, 5, 2.5, -30, '#fff0cc') + scatter(6, 15, sesame, { x, y });
    const shrimp = (x, y, t) => at(x, y, t, lift(stroke('M-17 13A20 20 0 1 1 17 13', '#c4502a', 17) + stroke('M-17 12A20 20 0 1 1 16 13', '#f79a70', 13) + '<path d="M14 12l17 4l-7 5l3 9l-15-9z" fill="#dc5530"/>') + times(5, i => { const a = Math.PI * (0.95 + i * 0.27); return stroke(`M${f(Math.cos(a) * 14)} ${f(Math.sin(a) * 14)}L${f(Math.cos(a) * 26)} ${f(Math.sin(a) * 26)}`, '#fdd6bd', 2.5); }));
    const strip = (x, y, t, a, b) => at(x, y, t, lift(stroke('M-24 5Q0-13 24 5', a, 9)) + stroke('M-22 3Q0-13 22 3', b, 2.5));
    return dishware(DARK, 188) + lift(blob(C, C, 126, '#7c4414', 0.05, 14)) + scatter(75, 88, strand) + scatter(8, 104, (x, y, t) => strip(x, y, t, '#b9281c', '#f0785c')) + scatter(8, 104, (x, y, t) => strip(x, y, t, '#467f2f', '#9bcb6c')) +
      ring(6, 82, (x, y) => glazed(x, y), { start: 0.3 }) + ring(4, 42, (x, y, t) => shrimp(x, y, t + 90), { start: 0.9 }) +
      scatter(28, 114, (x, y) => circle(x, y, 5.5, '#4a8a34') + circle(x, y, 2.8, '#d6ecb4')) + scatter(40, 112, sesame);
  },
};

const DEFS = `<defs>
<filter id="lift" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="1.5" dy="3" stdDeviation="2.2" flood-color="#2a1206" flood-opacity=".42"/></filter>
<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5"/></filter>
<radialGradient id="cast"><stop offset=".72" stop-color="#140a16" stop-opacity=".62"/><stop offset="1" stop-color="#140a16" stop-opacity="0"/></radialGradient>
<linearGradient id="metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eceaf0"/><stop offset=".35" stop-color="#aaa5af"/><stop offset=".6" stop-color="#d6d2da"/><stop offset="1" stop-color="#8e8993"/></linearGradient>
<radialGradient id="bun" cx=".4" cy=".34" r=".72"><stop offset="0" stop-color="#f3bb62"/><stop offset=".6" stop-color="#d98e37"/><stop offset="1" stop-color="#a65c1e"/></radialGradient>
<linearGradient id="fish" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d6a4e"/><stop offset=".45" stop-color="#e0b98a"/><stop offset="1" stop-color="#b07845"/></linearGradient>
</defs>`;

export const KINDS = Object.keys(DISHES);

// veg keeps meat out of the picture for vegetarian dishes.
export function plate(kind, { veg = false } = {}) {
  const draw = DISHES[kind] ?? DISHES.hummus;
  seed = 4177 + KINDS.indexOf(kind) * 613;
  return `<svg viewBox="0 0 400 400" aria-hidden="true">${DEFS}<g>${circle(C + 8, C + 16, 214, 'url(#cast)')}</g><g>${draw(veg)}</g></svg>`;
}
