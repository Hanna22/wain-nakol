// Procedural Amman hillside. Returns an SVG string; every restaurant gets one unobstructed window:
//   <g class="spot" data-id="..."> holding <circle class="glow"> and <rect class="pane">, plus data-cx / data-cy
// safe = pixel insets kept clear of restaurant windows (e.g. left: panel width on desktop).
export function buildCity({ width, height, ids, safe = {}, seed = 7 }) {
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const between = (a, b) => a + rnd() * (b - a);
  const S = { left: 24, right: 24, top: 0, bottom: 24, ...safe };
  const unit = Math.max(0.62, Math.min(1.15, Math.min(width / 1100, height / 760)));
  const layers = 7, top = height * 0.3, step = (height - top) / (layers - 0.6);
  const ridge = (x, i) => {
    const u = x / width;
    return top + i * step + Math.sin(u * 4.2 + i * 1.9) * step * 0.55 + Math.sin(u * 9 + i) * step * 0.18;
  };
  const boxes = [], windows = [];
  for (let i = 0; i < layers; i++) {
    for (let x = -30; x < width + 10;) {
      const w = between(44, 92) * unit, y = ridge(x + w / 2, i) + between(-20, 20) * unit;
      const box = { i, x, y, w: w + 1, h: height - y + 20, tone: rnd(), tank: rnd() < 0.45 };
      boxes.push(box);
      const cols = Math.max(2, Math.floor(w / (23 * unit))), gap = w / cols;
      for (let row = 0; row < 4; row++) for (let c = 0; c < cols; c++) {
        const ww = 9 * unit, wh = 13 * unit;
        windows.push({ i, x: x + gap * (c + 0.5) - ww / 2, y: y + (13 + row * 26) * unit, w: ww, h: wh, lit: rnd() < 0.12 });
      }
      x += w;
    }
  }
  const pad = 5 * unit;
  const clear = v => !boxes.some(b => b.i > v.i && b.x < v.x + v.w + pad && b.x + b.w > v.x - pad && b.y < v.y + v.h + pad);
  const visible = windows.filter(clear);
  const inSafe = v => v.x > S.left && v.x + v.w < width - S.right && v.y > S.top && v.y + v.h < height - S.bottom;
  const pool = visible.filter(inSafe);
  if (pool.length < ids.length) throw new Error(`city: only ${pool.length} windows for ${ids.length} restaurants`);
  // farthest-point sampling keeps the restaurant windows spread out
  const chosen = [pool[Math.floor(rnd() * pool.length)]];
  while (chosen.length < ids.length) {
    let best, bestD = -1;
    for (const v of pool) {
      const dist = Math.min(...chosen.map(c => (c.x - v.x) ** 2 + (c.y - v.y) ** 2));
      if (dist > bestD) { bestD = dist; best = v; }
    }
    chosen.push(best);
  }
  const f = n => n.toFixed(1), taken = new Set(chosen);
  const rect = (o, cls, extra = '') => `<rect class="${cls}" x="${f(o.x)}" y="${f(o.y)}" width="${f(o.w)}" height="${f(o.h)}" ${extra}/>`;
  let svg = `<svg class="city" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" aria-hidden="true">` +
    '<defs><radialGradient id="lamp"><stop offset="0" stop-color="#ffd27a" stop-opacity=".95"/><stop offset=".35" stop-color="#ffb84a" stop-opacity=".45"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient></defs>';
  // Temple of Hercules on the skyline
  const hx = S.left + (width - S.left) * 0.62, hy = ridge(hx, 0) - 14 * unit, c = 10 * unit, hh = 78 * unit;
  svg += `<g class="hercules">${[0, 30, 60].map((dx, k) => `<rect x="${f(hx + dx * unit)}" y="${f(hy - (k === 2 ? hh * 0.45 : hh))}" width="${f(c)}" height="${f(hh * 1.5)}"/>`).join('')}<rect x="${f(hx - 5 * unit)}" y="${f(hy - hh - 9 * unit)}" width="${f(50 * unit)}" height="${f(10 * unit)}"/></g>`;
  for (let i = 0; i < layers; i++) {
    svg += `<g class="layer" data-layer="${i}" style="--depth:${(i / (layers - 1)).toFixed(2)}">`;
    for (const b of boxes.filter(b => b.i === i)) {
      if (b.tank) svg += rect({ x: b.x + b.w * 0.6, y: b.y - 9 * unit, w: 13 * unit, h: 10 * unit }, 'tank');
      svg += rect(b, 'wall', `style="--tone:${b.tone.toFixed(2)}"`) + rect({ ...b, h: 3 * unit }, 'roof');
    }
    for (const v of visible) if (v.i === i && !taken.has(v)) svg += rect(v, v.lit ? 'win win-lit' : 'win');
    svg += '</g>';
  }
  svg += '<g class="spots">' + chosen.map((v, k) => {
    const cx = v.x + v.w / 2, cy = v.y + v.h / 2, big = { x: v.x - 2 * unit, y: v.y - 2 * unit, w: v.w + 4 * unit, h: v.h + 4 * unit };
    return `<g class="spot" data-id="${ids[k]}" data-cx="${f(cx)}" data-cy="${f(cy)}">` +
      `<circle class="glow" cx="${f(cx)}" cy="${f(cy)}" r="${f(38 * unit)}"/>` + rect(big, 'pane', `rx="${f(3 * unit)}"`) + '</g>';
  }).join('') + '</g></svg>';
  return svg;
}
