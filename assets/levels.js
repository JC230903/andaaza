/* Kitchen Journey: saved progress, the 30 levels, their twists, the map and level links.
   Uses the drawing kit in index.html; the scoring is in shapes.js. */
'use strict';
window.Journey = (() => {
const S = window.Shapes, L = S.LEVELS, KIT = S.KITCHENS, PI2 = Math.PI * 2;
const desi = () => ed() === 'd';
const breather = (name, then) => window.Ads ? window.Ads.pause(name, then) : then();   // an ad may play here (assets/ads.js)
const E = () => window.EXTRAS || {};
const list = k => Array.isArray(E()[k]) ? E()[k] : [];

/* ---------- names: every result is a card in the book; [World, Desi] x [great, decent, flop] ---------- */
const NAMES = {
  egg: [['Sunny-side legend', 'Honest egg', 'Scrambled egg'], ['Anda supreme', 'Seedha-saada anda', 'Anda bhurji']],
  square: [['Perfect slice', 'Toast, more or less', 'Squashed sandwich'], ['Barfi perfection', 'Chalegi barfi', 'Pichki barfi']],
  triangle: [['Chef-grade wedge', 'Decent wedge', 'Melted nacho'], ['Halwai samosa', 'Ghar ka samosa', 'Thaka samosa']],
  heart: [['True love', 'It means well', 'Broken-hearted waffle'], ['Pakka pyaar', 'Dil se bana', 'Toota dil']],
  drop: [['Golden drop', 'Honest drip', 'Spilled syrup'], ['Shuddh ghee boond', 'Thodi tapki', 'Ghee gir gaya']],
  leaf: [['Garnish master', 'A leaf, probably', 'Wilted salad'], ['Banarasi paan', 'Patta hi hai', 'Murjhaya dhaniya']],
  crescent: [['Midnight moon', 'Half-decent moon', 'Bitten banana'], ['Eid ka chaand', 'Adhoora chaand', 'Tedha kela']],
  star: [['Michelin star', 'Twinkle-ish', 'Splat of a star'], ['Diwali sitara', 'Tim-tim tara', 'Toota taara']],
  flower: [['Show-garden daisy', 'Backyard daisy', 'Sat-on daisy'], ['Rangoli rani', 'Genda phool', 'Murjhaya phool']],
  mushroom: [['Forest prize', 'Button mushroom', 'Suspicious fungus'], ['Shahi khumb', 'Chhota khumb', 'Khatarnak khumb']],
  cloud: [['Cloud nine', 'Partly cloudy', 'Storm warning'], ['Malai badal', 'Halke badal', 'Aandhi aayi']],
  fish: [['Prize catch', 'Small catch', 'Soggy fish stick'], ['Rohu raja', 'Chhoti machhli', 'Chappal machhli']],
  cupcake: [['Bakery window', 'Home-baked', 'Dropped cupcake'], ['Party cupcake', 'Ghar ka cake', 'Gira hua cake']],
  person: [['Gingerbread hero', 'Gingerbread buddy', 'Gingerbread mystery'], ['Chhotu champion', 'Seedha chhotu', 'Chhotu ka bhoot']],
  crown: [['Crown jewel', 'Paper crown', 'Crumbled crown'], ['Maharaja taj', 'Nakli taj', 'Toota taj']],
};
const PANKEYS = ['full', 'near', 'egg', 'potato', 'square', 'tri', 'long', 'half', 'map', 'noodle'];
const CARDS = PANKEYS.map(k => 'pancake.' + k).concat([...new Set(L.map(l => l.shape))].filter(s => s !== 'circle').flatMap(s => [0, 1, 2].map(t => s + '.' + t)));
function cardName(key, e = ed()) {
  const [s, t] = key.split('.'), d = e === 'd' ? 1 : 0;
  return s === 'pancake' ? COPY[e].shapes[t] : NAMES[s][d][+t];
}

/* ---------- one saved object ---------- */
let P = null;
function load() {
  if (P) return P;
  const d = store.get('save'), good = d && typeof d === 'object' && d.v === 1;
  const part = k => good && d[k] && typeof d[k] === 'object' ? d[k] : {};
  P = { v: 1, s: {}, k: {}, f: {}, c: {}, e: {}, r: 0, d: {} };
  const num = v => typeof v === 'number' && v >= 0 && v <= 100;
  for (const [date, x] of Object.entries(part('d')).slice(0, 2000))   // the daily specials' stamps
    if (/^\d{4}-\d{2}-\d{2}$/.test(date) && x && typeof x.c === 'string' && /^[A-Za-z0-9_-]{135}$/.test(x.c) && num(x.s) && num(x.b))
      P.d[date] = { c: x.c, s: x.s, b: x.b, u: x.u ? 1 : 0, i: typeof x.i === 'string' ? x.i.slice(0, 40) : '' };
  for (const l of L) {
    if ([1, 2, 3].includes(part('s')[l.n])) P.s[l.n] = part('s')[l.n];
    if (part('k')[l.n]) P.k[l.n] = 1;
    if (Number.isInteger(part('f')[l.n])) P.f[l.n] = Math.min(99, Math.max(0, part('f')[l.n]));
  }
  for (const k of CARDS) if (typeof part('c')[k] === 'string' && part('c')[k].length <= 300) P.c[k] = part('c')[k];
  for (const k of ['pan', 'topping', 'face']) if (typeof part('e')[k] === 'string') P.e[k] = part('e')[k].slice(0, 30);
  if (good && Number.isInteger(d.r) && d.r >= 0 && d.r <= 999) P.r = d.r;
  return P;
}
const persist = () => store.set('save', load());
addEventListener('storage', e => { if (e.key === null || e.key === 'andaaza:save') P = null; });   // another tab saved
const cleared = n => !!(load().s[n] || load().k[n]);
const nextLevel = () => (L.find(l => !cleared(l.n)) || { n: 31 }).n;
const returning = () => !!load().s[1];
const totalStars = () => Object.values(load().s).reduce((a, v) => a + v, 0);
const rushOpen = () => [1, 2, 3, 4, 5, 6].every(cleared);

/* ---------- unlocked pans, toppings and faces (assets/extras.js; the game runs without it) ---------- */
const item = kind => list(kind + 's').find(x => x.id === load().e[kind] && x.stars <= totalStars()) || null;
const safe = (g, fn) => { g.save(); try { fn(); return true; } catch (e) { return false; } finally { g.restore(); } };
function pan(g, w = 360, h = 360, r = 40) {
  const it = item('pan');
  skillet(g, w, h, r);
  if (it) safe(g, () => { rrect(g, 0, 0, w, h, r); g.clip(); it.draw(g, w, h); });
}
function gear() {
  const f = item('face'), t = item('topping');
  return {
    face: f && ((g, x, y, s, score, k = 1) => safe(g, () => { g.translate(x, y); g.scale(Math.max(0, k), Math.max(0, k)); f.draw(g, 0, 0, s, clamp(score / 100)); })),
    topping: t && ((g, x, y, s) => safe(g, () => t.draw(g, x, y, s))),
  };
}
// new stars may open something: pans and toppings go straight into use, faces wait to be picked
function unlocked(before) {
  const after = totalStars(), got = [];
  for (const kind of ['pan', 'topping', 'face']) for (const x of list(kind + 's')) if (x.stars > before && x.stars <= after) { if (kind !== 'face') load().e[kind] = x.id; got.push(x.name); }
  if (!got.length) return null;
  persist();
  return el('div', { class: 'news', id: 'news' }, `Unlocked: ${got.join(', ')}. See the Book.`);
}

/* ---------- drawing the other foods ---------- */
const TONES = {
  egg: { centre: '#fffdf5', mid: '#fffaf0', rim: '#fff1d0', side: '#d8b57a' },
  square: { centre: '#fbdc98', mid: '#f2c46a', rim: '#c9822c', side: '#96571a' },
  triangle: { centre: '#ffd861', mid: '#ffbe3a', rim: '#e28f30', side: '#a8611c' },
  heart: { centre: '#ffb4c6', mid: '#ff8aa6', rim: '#e8567a', side: '#a82e53' },
  drop: { centre: '#ffd06a', mid: '#ee9820', rim: '#c4680c', side: '#7a3a06' },
  leaf: { centre: '#b4e880', mid: '#72c44e', rim: '#43922f', side: '#265e1c' },
  crescent: { centre: '#ffdc94', mid: '#eea843', rim: '#c9771c', side: '#85480c' },
  star: { centre: '#ffe58f', mid: '#f8c24a', rim: '#de9528', side: '#9a5c16' },
  flower: { centre: '#ffdbe8', mid: '#ffa2c0', rim: '#e8638e', side: '#a83258' },
  mushroom: { centre: '#f4bc92', mid: '#da855a', rim: '#b35a34', side: '#74361a' },
  cloud: { centre: '#ffffff', mid: '#eef6ff', rim: '#cfe2f6', side: '#8ea9c8' },
  fish: { centre: '#ffd086', mid: '#f79c3c', rim: '#d8701a', side: '#91420a' },
  cupcake: { centre: '#ffe0ee', mid: '#ffb6d2', rim: '#f083ae', side: '#b04a76' },
  person: { centre: '#d8924a', mid: '#bd702c', rim: '#98521b', side: '#62320c' },
  crown: { centre: '#fff3a8', mid: '#ffd23f', rim: '#e8a414', side: '#96610a' },
};
const poles = new WeakMap();
function pole(pts) {   // the roomiest spot inside the outline, where a face fits
  let best = poles.get(pts);
  if (best) return best;
  const b = S.box(pts);
  best = { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, r: 0, score: -1 };
  for (let i = 1; i < 18; i++) for (let j = 1; j < 18; j++) {
    const p = [b.x0 + b.w * i / 18, b.y0 + b.h * j / 18];
    if (!S.inside(p, pts)) continue;
    let r = 9;
    for (let k = 0; k < pts.length; k++) r = Math.min(r, S.segDist(p, pts[k], pts[(k + 1) % pts.length]));
    const score = r - .06 * Math.hypot(p[0] - (b.x0 + b.x1) / 2, p[1] - (b.y0 + b.y1) / 2);
    if (score > best.score) best = { x: p[0], y: p[1], r, score };
  }
  poles.set(pts, best);
  return best;
}
function decor(g, shape, pts, at, s, burn) {
  const path = smooth(pts.map(p => [p[0] * s, p[1] * s])), q = seeded(shape), x = at.x * s, y = at.y * s, R = Math.max(.2, at.r) * s;
  const toward = (i, f) => { const p = pts[Math.floor(i) % pts.length]; return [x + (p[0] * s - x) * f, y + (p[1] * s - y) * f]; };
  g.save(); g.clip(path); g.globalAlpha = 1 - burn * .7; g.lineCap = g.lineJoin = 'round';
  if (shape === 'egg') ball(g, x, y, R * .72, '#ffe979', '#ffbb22', '#e07c00');
  if (shape === 'square' && desi()) { g.fillStyle = 'rgba(232,238,244,.75)'; g.fillRect(x - R * .8, y - R * .8, R * 1.5, R * .55); for (let i = 0; i < 9; i++) oval(g, x + (q() - .5) * R * 1.6, y + R * (.3 + q() * .5), R * .08, R * .045, '#6fa04a', null, 0, q() * 3); }
  if (shape === 'triangle' && !desi()) for (let i = 0; i < 3; i++) { const [a, b] = toward(i * pts.length / 3, .6); ball(g, a, b, R * .2, '#ff8a6a', '#d8412c', '#9c2417'); }
  if (shape === 'heart') { g.strokeStyle = 'rgba(150,30,60,.28)'; g.lineWidth = s * .05; for (let k = -4; k <= 4; k++) { line(g, k * s * .34, -s * 2, k * s * .34, s * 2, g.strokeStyle, s * .045); line(g, -s * 2, k * s * .34, s * 2, k * s * .34, g.strokeStyle, s * .045); } }
  if (shape === 'leaf') { line(g, x, y - s * 1.2, x, y + s * 1.2, 'rgba(230,255,200,.75)', s * .06); for (let k = -2; k <= 1; k++) for (const d of [-1, 1]) line(g, x, y + k * s * .36, x + d * s * .42, y + k * s * .36 - s * .26, 'rgba(230,255,200,.6)', s * .035); }
  if (['star', 'flower', 'cupcake'].includes(shape)) for (let i = 0; i < 24; i++) { const [a, b] = toward(q() * pts.length, .3 + q() * .55), t = q() * 6; line(g, a, b, a + Math.cos(t) * s * .07, b + Math.sin(t) * s * .07, ['#fff', '#ffd23f', '#3fc1c9', '#8d5cf6', '#2f9e58'][i % 5], s * .035); }
  if (shape === 'flower') ball(g, x, y, R * .55, '#fff0a0', '#ffc21f', '#c87a00');
  if (shape === 'mushroom') for (let i = 0; i < 9; i++) { const [a, b] = toward(i * pts.length / 9, .58); oval(g, a, b, s * .09, s * .07, 'rgba(255,250,240,.85)'); }
  if (shape === 'crescent') for (let i = 0; i < 9; i++) { const [a, b] = toward(i * pts.length / 9, .9); line(g, a - s * .14, b - s * .2, a + s * .1, b + s * .16, 'rgba(120,60,6,.35)', s * .05); }
  if (shape === 'fish') for (let i = 0; i < 10; i++) { const [a, b] = toward(i * pts.length / 10, .62); g.beginPath(); g.arc(a, b, s * .12, -1, 1); g.strokeStyle = 'rgba(120,50,6,.4)'; g.lineWidth = s * .035; g.stroke(); }
  if (shape === 'person') { g.strokeStyle = '#fffaf0'; g.lineWidth = s * .2; g.stroke(path); g.strokeStyle = '#a8601f'; g.lineWidth = s * .11; g.stroke(path); for (const k of [.55, .95]) ball(g, x, y + R * k, R * .13, '#ff8a90', '#d9102f', '#7d0016'); }
  if (shape === 'crown') for (let i = -1; i <= 1; i++) ball(g, x + i * s * .6, y + R * .62, s * .11, i ? '#9fe0ff' : '#ff8a90', i ? '#2b9be8' : '#e8214a', i ? '#155a96' : '#8e0a22');
  g.restore();
}
// any finished shape as food; pts are around (0,0) with half the longer side about 1
function snack(g, shape, pts, cx, cy, s, score, o = {}) {
  const cook = o.cook ?? 1, G = gear();
  if (shape === 'circle') return plated(g, pts, cx, cy, s, score, { seed: 'circle', gear: G, cook, face: o.face, topping: o.topping, crown: false, burn: score < 50 ? Math.min(1, .3 + (50 - score) / 45) * cook : 0 });
  const burn = score < 50 ? Math.min(.7, .2 + (50 - score) / 80) * cook : 0, at = pole(pts);
  food(g, pts, cx, cy, s, { seed: shape, cook, burn, puff: score >= 70 ? .2 * cook : 0, tones: TONES[shape] });
  g.save(); g.translate(cx, cy); decor(g, shape, pts, at, s, burn); g.restore();
  const fx = cx + at.x * s, fy = cy + at.y * s, fs = s * Math.max(.34, Math.min(.8, at.r * 1.5)), k = o.face ?? 1;
  if (k) { if (!(G.face && G.face(g, fx, fy + fs * .05, fs, score, k))) face(g, fx, fy + fs * .05, fs, score, { k }); }
  if (score >= 87 && o.topping !== 0) {
    const size = s * Math.max(.42, Math.min(.8, at.r * 1.3)), top = cy + S.box(pts).y0 * s, drop = (1 - (o.topping ?? 1)) * 150;
    if (!(G.topping && G.topping(g, fx, top + size * .68 - drop, size))) sprite(g, 'butter', fx, top + size * .2 - drop, size * .7, -.12);
  }
}
// a drawn stroke as centre, half size and unit outline
function unit(pts) {
  const b = S.box(pts), x = (b.x0 + b.x1) / 2, y = (b.y0 + b.y1) / 2, s = Math.max(b.w, b.h) / 2 || 1;
  return { x, y, s, pts: pts.map(p => [(p[0] - x) / s, (p[1] - y) / s]) };
}
// the target outline, centred in a box
function outline(shape, cx, cy, size) {
  const T = S.target(shape), b = S.box(T.pts), k = size / Math.max(b.w, b.h);
  return T.pts.map(p => [cx + (p[0] - (b.x0 + b.x1) / 2) * k, cy + (p[1] - (b.y0 + b.y1) / 2) * k]);
}
function poly(g, pts, stroke, width, fill, dash = []) {
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.setLineDash(dash); g.strokeStyle = stroke; g.lineWidth = width; g.lineJoin = g.lineCap = 'round'; g.stroke(); g.setLineDash([]); }
}
function thumb(shape, size = 60, hidden = false) {
  const c = canvas(size, size, 'thumb', hidden ? 'Hidden shape' : 'Shape to draw: ' + shape);
  c.removeAttribute('id'); c.className = 'thumb';
  rrect(c.g, 0, 0, size, size, 14, '#3a3442');
  if (hidden) text(c.g, '?', size / 2, size / 2 + 2, size * .56, '#ffe27a', 'center', null);
  else poly(c.g, outline(shape, size / 2, size / 2, size * .74), '#ffe39a', size * .065);
  return c;
}

/* ---------- kitchen backdrops ---------- */
const bdCache = {};
function backdrop(i) {
  const b = list('backdrops')[i];
  if (!b) return;
  const w = Math.min(innerWidth, 500), h = Math.max(innerHeight, 600), key = i + ':' + w + 'x' + h;
  try {
    if (!bdCache[key]) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const g = c.getContext('2d'); b.draw(g, w, h);
      bdCache[key] = c.toDataURL('image/jpeg', .85);
    }
    document.getElementById('app').style.background = `url(${bdCache[key]}) center top / cover no-repeat`;
  } catch (e) {}
}

/* ---------- small pieces ---------- */
const chip = (label, fn, id, cls = 'plain chip') => { const b = btn(label, fn, cls); if (id) b.id = id; return b; };
const starsEl = n => el('div', { class: 'stars', id: 'stars', 'data-stars': String(n), role: 'img', 'aria-label': n + ' of 3 stars' },
  ...[0, 1, 2].map(i => el('i', { class: i < n ? 'on' : '', style: `--d:${1 + i * .22}s`, 'aria-hidden': 'true' }, '\u2605')));
const guarded = () => { const t = performance.now(); return fn => () => { if (performance.now() - t > 400) fn(); }; };
const leave = fn => () => { leaveChallenge(); fn(); };
function nav(guard = f => f, daily = false) {
  const b = [chip('Map', guard(leave(map)), 'tomap'), chip('Book', guard(leave(() => window.More.book())), 'tobook')];
  if (daily) b.push(chip(dailyLabel(), guard(playMore), 'daily'));
  if (rushOpen()) b.push(chip('Rush', guard(leave(() => window.More.rush())), 'torush'));
  return el('div', { class: 'chips', id: 'nav' }, ...b);
}
// below a board: today's special first, then the small ways elsewhere. Without the specials, the chips as before
function menu(controls, guard = f => f) {
  const D = window.Daily;
  if (!D) return controls.append(nav(undefined, true));
  const row = nav(guard);
  row.append(...D.links(guard));
  controls.append(D.card(guard), row);
}
const navFor = controls => { if (returning() || window.Daily && window.Daily.played()) menu(controls); };
const goNext = () => { leaveChallenge(); const n = nextLevel(); n > 30 ? map() : play(n); };
const resume = () => { const n = nextLevel(); n > 30 ? map() : play(n); };

// the opening pancake is level 1
function pancake(a, again) {
  const got = S.stars(1, a.score), before = totalStars();
  let news = null;
  if (!again) {
    const p = load();
    p.s[1] = Math.max(p.s[1] || 0, got);
    p.c['pancake.' + a.key] = a.code;
    persist(); news = unlocked(before);
  }
  return { stars: starsEl(got), news };
}

/* ---------- drawing on a level ---------- */
const whatOf = l => desi() ? l.d.replace(/^(a|an) /, '') : l.w;
const titleOf = l => desi() ? whatOf(l)[0].toUpperCase() + whatOf(l).slice(1) + ' banao.' : `Draw ${l.w}.`;
function berries(g, shape) {
  S.BERRIES[shape].forEach(([x, y], i) => {
    ball(g, x, y, 11, ...(i === 1 ? ['#9db4ee', '#3a4ea8', '#141d52'] : ['#ff8a90', '#e8243c', '#98071f']));
    oval(g, x + 4, y - 11, 6, 3, '#5fae3e', null, 0, -.6);
  });
}
function guides(g, shape, twist, strong) {
  if (twist === 'ring') { g.setLineDash([11, 9]); oval(g, S.RING.x, S.RING.y, S.RING.r, S.RING.r, null, '#ffe27a', 5); g.setLineDash([]); }
  if (twist === 'size') for (const d of [-1, 1]) {
    const x = 180 + d * S.WIDTH / 2;
    line(g, x, 30, x, 330, strong ? '#ffe27a' : 'rgba(255,226,122,.6)', 3.5, [9, 8]);
    line(g, x, 34, x - d * 26, 34, '#ffe27a', 3.5);
  }
  if (twist === 'avoid') berries(g, shape);
}
// One-stroke input. o: { shape, twist, min, done(strokes) }. Returns { drawing(), force() }.
function engine(c, box, msg, o) {
  const g = c.g, tw = o.twist, need = tw === 'twins' ? 2 : 1;
  const spin = (still() ? 6 : 12) * Math.PI / 180, opened = performance.now();
  let strokes = [], pts = null, times = [], finger = null, late_ = false, id = null, width = 0, over = false, down = 0, clock = 0, looking = tw === 'memory' ? 2000 : 0, seen = opened;   // looking: time on screen still to go
  const rot = (p, a) => { const x = p[0] - 180, y = p[1] - 180, k = Math.cos(a), s = Math.sin(a); return [180 + x * k - y * s, 180 + x * s + y * k]; };
  const batter = (p, size, fill) => {
    const out = window.Freehand.getStroke(p, { size, thinning: .45, smoothing: .7, streamline: .35, simulatePressure: true, last: false });
    if (out.length > 2) { g.fillStyle = fill; g.fill(smooth(out)); }
  };
  const pour = (p, alpha = 1) => {
    g.save(); g.globalAlpha = alpha;
    g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 9; g.shadowOffsetY = 5; batter(p, 17, '#f4c65f'); g.shadowColor = 'transparent';
    batter(p, 12, '#ffe39a'); g.translate(-1, -2); batter(p, 4, '#fff5d0');
    g.restore();
  };
  const render = () => {
    const now = performance.now();
    c.clear(); pan(g);
    const turned = tw === 'turn' ? (now - opened) / 1000 * spin : 0;
    if (tw === 'turn') {
      oval(g, 180, 180, 172, 172, 'rgba(255,226,160,.07)', 'rgba(255,226,160,.45)', 4);
      for (let i = 0; i < 12; i++) { const a = turned + i / 12 * PI2; ball(g, 180 + Math.cos(a) * 162, 180 + Math.sin(a) * 162, i ? 5 : 10, '#fff0a0', i ? '#ffb62e' : '#d8336b', i ? '#b9600a' : '#8e1c42'); }
    }
    guides(g, o.shape, tw, true);
    if (looking) {
      poly(g, outline(o.shape, 180, 174, 230), '#ffe39a', 9, null);
      text(g, 'Look... ' + Math.max(1, Math.ceil(looking / 1000)), 180, 328, 22, '#fff6e4', 'center', null);
      return;
    }
    strokes.forEach(s => pour(s));
    if (pts) {
      const shown = tw === 'turn' ? pts.map(p => rot(p, (now - down) / 1000 * spin)) : pts;
      if (tw === 'fade') {
        const recent = a => shown.filter((p, i) => now - times[i] < a);
        const old = recent(1100), fresh = recent(600);
        if (old.length > 1) pour(old, .28);
        if (fresh.length > 1) pour(fresh, 1);
        const [x, y] = shown[0];
        oval(g, x, y, 13, 13, null, 'rgba(255,255,255,.6)', 3);
      } else {
        pour(shown);
        const [x, y] = shown[0], tip = shown[shown.length - 1];
        oval(g, x, y, 14, 14, null, shown.length > 25 && Math.hypot(tip[0] - x, tip[1] - y) < 34 ? '#7be08f' : 'rgba(255,255,255,.55)', 3);
      }
    } else if (!strokes.length && tw !== 'avoid' && tw !== 'size') text(g, tw === 'memory' ? 'now from memory' : 'one stroke, do not lift', 180, 180, 19, '#fff6e4', 'center', 'rgba(20,8,2,.75)');
    if (tw === 'time') {
      const limit = (S.TIME[o.shape] || 6) * 1000, left = down && pts ? clamp(1 - (now - down) / limit) : 1;
      rrect(g, 40, 14, 280, 14, 7, 'rgba(0,0,0,.45)');
      if (left > 0) rrect(g, 40, 14, 280 * left, 14, 7, left < .3 ? '#ff5a7a' : '#7be08f');
      if (!pts) text(g, (limit / 1000) + ' seconds', 180, 46, 18, '#fff6e4', 'center', null);
    }
  };
  const loops = tw === 'turn' || tw === 'fade' || tw === 'time' || tw === 'memory';
  const loop = () => {
    if (!c.isConnected || over) return;
    if (looking) {
      const now = performance.now();
      looking = Math.max(0, looking - Math.min(100, now - seen)); seen = now;
      if (!looking) msg.textContent = 'Now draw it.';
    }
    if (tw === 'turn' && pts && pts.length < 4000) add(finger);
    render();
    if (tw !== 'memory' || looking) frame = requestAnimationFrame(loop);
  };
  const fail = why => {
    pts = null; msg.textContent = why; fry(false); sound('tick', .5, .6);
    box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
    render();
  };
  const finish = late => {
    clearTimeout(clock); id = null; fry(false); late_ = late;
    if (!pts) return false;
    const why = S.reject(pts, o.min);
    if (why) { fail(late ? 'Out of time. Again!' : why === 'flat' ? tx('flat') : tx('tooSmall')); return false; }
    strokes.push(pts); pts = null;
    if (strokes.length < need) { msg.textContent = 'Now its twin, the same size.'; sound('drop', 1.2, .5); render(); return true; }
    over = true; cancelAnimationFrame(frame); render();
    o.done(strokes, late_);
    return true;
  };
  function add(at) {   // screen position to pan position
    const now = performance.now();
    pts.push(tw === 'turn' ? rot(at, -(now - down) / 1000 * spin) : at); times.push(now);
  }
  const point = e => { const t = c.at(e); return finger = [t.x, t.y]; };
  c.addEventListener('pointerdown', e => {
    e.preventDefault();
    if (over || id !== null || looking) return;
    id = e.pointerId; width = innerWidth; down = performance.now(); pts = []; times = []; late_ = false; add(point(e));
    try { c.setPointerCapture(e.pointerId); } catch (x) {}
    box.classList.remove('shake'); unlock(); sound('drop', .8, .4); fry(true); msg.textContent = tx('drawing');
    if (tw === 'time') clock = setTimeout(() => { if (c.isConnected && !over) finish(true); }, (S.TIME[o.shape] || 6) * 1000);
    if (!loops) render();
  });
  c.addEventListener('pointermove', e => {
    if (e.pointerId !== id || !pts || pts.length > 4000) return;
    add(point(e));
    if (!loops) render();
  });
  const end = e => {
    if (e.pointerId !== id) return;
    if (e.type === 'pointercancel' || innerWidth !== width) { clearTimeout(clock); id = null; fry(false); return fail(tx('cut')); }
    finish(false);
  };
  c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
  if (loops) loop(); else render();
  artReady.then(() => { if (c.isConnected && !over && !pts) render(); });
  return { drawing: () => !!pts, force: () => finish(true) };
}

/* ---------- a level: screen, result, link ---------- */
function levelScreen(n, friend_) {
  const l = L[n - 1], k = Math.ceil(n / 6) - 1, kit = KIT[k];
  const c = canvas(360, 360, 'board', `Draw ${l.w} here`), box = stage(c, 'pan', (friend_ ? 345 : 288) + (window.Daily ? 58 : 0));
  const hidden = l.twist === 'memory', small = thumb(l.shape, 60, hidden);
  const head = el('div', { id: 'head' }, el('div', { class: 'card ask' },
    el('div', {}, el('h2', { id: 'task' }, titleOf(l)), l.twist ? el('div', { class: 'twist', id: 'twist' }, S.TWIST[l.twist][desi() ? 1 : 0]) : el('div', { class: 'soft' }, l.boss ? 'The showpiece of this kitchen.' : 'One stroke. Any size.')), small));
  const msg = el('div', { id: 'msg', 'aria-live': 'polite' }), controls = el('div', { id: 'controls' });
  let banner = null;
  if (friend_) {
    const m = canvas(52, 52, 'ghost', 'Your friend\u2019s drawing'); paintMini(m, l, friend_.r);
    banner = el('div', { class: 'card duel', id: 'beat' }, m, el('h2', {}, desi() ? `Dost ka ${friend_.r.score.toFixed(1)} hara ke dikhao` : `Beat your friend\u2019s ${friend_.r.score.toFixed(1)}`));
  }
  screen('play',
    el('div', { class: 'lvtop' }, chip('\u2039 Map', leave(map), 'back'),
      el('div', { class: 'where', id: 'where' }, desi() ? kit.d : kit.w, el('span', {}, `Level ${n} of 30` + (l.boss ? ' \u00b7 Showpiece' : ''))), muteButton()),
    banner, head, box, msg, controls);
  backdrop(k);
  return { l, c, box, head, msg, controls, banner, small };
}
function play(n, friend_) {
  if (n === 1) { leaveChallenge(); return drawScreen(); }
  if (!friend_) leaveChallenge();
  place('level', () => play(n, friend_));
  shownDate = null;
  const ui = levelScreen(n, friend_);
  menu(ui.controls);
  redraw = () => play(n, friend_);
  engine(ui.c, ui.box, ui.msg, { shape: ui.l.shape, twist: ui.l.twist, min: ui.l.twist === 'twins' ? 55 : 110, done: (strokes, late) => finishLevel(n, strokes, ui, friend_, late) });
}
function paintMini(m, l, r) {
  const s = m.width / (Math.min(devicePixelRatio || 1, 3)), paint = () => {
    m.clear(); skillet(m.g, s, s, s / 4);
    const u = unit(r.strokes[0].pts);
    snack(m.g, l.shape, u.pts, s / 2, s / 2 + 1, s * .37, r.score, { topping: 0 });
  };
  paint(); artReady.then(paint);
}
function finishLevel(n, strokes, ui, friend_, late) {
  const code = S.encode(strokes), r = S.judge(n, code);
  if (!r) return play(n, friend_);
  const p = load(), l = ui.l, before = totalStars(), had = p.s[n], open = cleared(n) || n === nextLevel();
  if (!open) {}   // a friend's link to a locked level: play and compare, no progress
  else if (r.stars) { p.s[n] = Math.max(p.s[n] || 0, r.stars); delete p.k[n]; delete p.f[n]; }
  else p.f[n] = Math.min(99, (p.f[n] || 0) + 1);
  const tier = r.stars === 3 ? 0 : r.stars ? 1 : 2;
  let key = l.shape + '.' + tier, card = code.slice(0, code.length / r.strokes.length);
  if (l.shape === 'circle') {   // round things are pancakes, with the pancake's names
    const a = analyseRoti(r.strokes[0].pts, 0);
    key = a.ok ? 'pancake.' + (tier === 0 ? 'full' : a.key === 'full' ? 'near' : a.key) : null;
    card = a.ok ? a.code : null;
  }
  const fresh = !!key && !p.c[key];
  if (key) p.c[key] = card;
  persist();
  if (open && n === 6 && !had && r.stars) track('kitchen1');
  showResult(n, r, code, ui, { open, friend: friend_, news: unlocked(before), key, fresh, late, jump: false });
}
const LINES = [['The kitchen is confused. Again?', 'Some batter wants to be free.', 'Modern art. Very brave.'],
  ['Served! Nobody complained.', 'It tastes right. Mostly.', 'That will do nicely.'],
  ['Very tasty shape.', 'Steady hand!', 'The customers approve.'],
  ['Chef\u2019s kiss.', 'Suspiciously neat.', 'Frame it. Do not eat it.']];
// why a drawing failed, per shape: [World, Desi]
const TIPS = {
  circle: ['Rounder! That one would not roll.', 'Aur gol! Yeh ludhkega nahi.'],
  egg: ['An egg is not a pancake. Make it longer.', 'Anda gol nahi hota. Lamba banao.'],
  square: ['Toast needs four corners. Yours is negotiating.', 'Barfi ke chaar kone. Gin lo.'],
  triangle: ['Three sharp corners. Be pointy.', 'Teen tez kone. Nukila banao.'],
  heart: ['Dip on top, point at the bottom. Then it is love.', 'Upar gaddha, neeche nok. Tabhi dil.'],
  drop: ['Sharp tip on top, fat bottom below.', 'Upar nok, neeche mota.'],
  leaf: ['A leaf is pointed at both ends.', 'Patte ke dono sire nukile.'],
  crescent: ['A moon needs a big bite out of one side.', 'Chaand mein ek taraf bada bite.'],
  star: ['Five points: out, in, out. No blobs.', 'Paanch nok: bahar, andar, bahar.'],
  flower: ['Five round petals. That was a blooming potato.', 'Paanch pankhudi. Yeh toh aloo khila.'],
  mushroom: ['Wide cap on top, short stem below.', 'Upar badi topi, neeche chhoti dandi.'],
  cloud: ['Flat bottom, bumpy top. Be fluffy.', 'Neeche seedha, upar gubbare.'],
  fish: ['Where is the tail? Fish need one.', 'Machhli ki poonch kahan gayi?'],
  cupcake: ['Puffy top, narrow cup below.', 'Upar phoola, neeche patla cup.'],
  person: ['Head, two arms, two legs. No pressure.', 'Sir, do haath, do pair.'],
  crown: ['Three spikes, flat base. Royals are fussy.', 'Teen nok, seedha neeche. Raja picky hai.'],
};
// the one line under the score: what went wrong, or how close the next star is
function verdict(l, r, line) {
  const twist = r.note === 'round' ? '' : r.note, fine = ['Right size', 'Twins!', 'All berries safe'].includes(twist);
  if (!r.stars) return twist && !fine ? twist + '. So close to edible.' : TIPS[l.shape][desi() ? 1 : 0];
  if (r.stars === 3) return twist || line;
  const goal = r.stars === 2 ? 87 : 70, gap = goal - r.score, more = r.stars === 2 ? '\u2605\u2605\u2605' : '\u2605\u2605';
  // a score capped just under three stars was held back by precision
  const next = gap < .2 ? (l.twist === 'ring' ? 'Fill the ring for \u2605\u2605\u2605.' : 'Neater for \u2605\u2605\u2605.') : `${gap.toFixed(1)} more for ${more}.`;
  return `${twist ? twist.replace(/!$/, '') + '.' : line} ${next}`;
}
// the next pan, topping or face, when it is nearly in reach
function nextGift(within = 90) {
  const have = totalStars(), all = ['pan', 'topping', 'face'].flatMap(k => list(k + 's')).filter(x => x.stars > have).sort((a, b) => a.stars - b.stars);
  const x = all[0], n = x && x.stars - have;
  return x && n <= within ? el('div', { class: 'onwood gift' }, `${n} more \u2605 unlocks ${x.name}.`) : null;
}
function shareLevel(n, r, code) {
  const l = L[n - 1], url = baseUrl() + '#l=' + ed() + '.' + n + '.' + Math.round(r.score * 10) + '.' + code;
  const card = el('img', { id: 'card', class: 'hide', alt: 'Your drawing' });
  const ensure = () => { if (!card.getAttribute('src')) card.src = drawLevelCard(n, r).toDataURL('image/png'); };
  const stars = '\u2b50'.repeat(r.stars) || '\ud83e\udd62';
  const msg = desi() ? `Andaaza level ${n}: ${stars} ${r.score.toFixed(1)}/100. ${whatOf(l)} mujhse better banao:\n${url}` : `Andaaza level ${n}: ${stars} ${r.score.toFixed(1)}/100. Can you draw ${l.w} better than me?\n${url}`;
  const s = sharing(msg, card, ensure);
  s.wa.classList.add('hide'); s.wa.tabIndex = -1; s.wa.setAttribute('aria-hidden', 'true');
  return { ...s, el: el('div', {}, card, s.wa), ensure };
}
function drawLevelCard(n, r) {
  const l = L[n - 1], { c, g } = cardBase(1080, 1350);
  shout(g, titleOf(l), 540, 105, 80, 980);
  shout(g, `andaaza \u00b7 level ${n}`, 540, 188, 42, 700, '#ffe27a');
  bigPan(g, 90, 232, 900, 790);
  const u = unit(r.strokes[0].pts);
  snack(g, l.shape, u.pts, 540, 640, 290, r.score);
  shout(g, '\u2605'.repeat(r.stars) + '\u2606'.repeat(3 - r.stars), 540, 1092, 100, 600, '#ffd23f');
  shout(g, r.score.toFixed(1) + '/100', 540, 1196, 92, 700);
  shout(g, desi() ? 'Hara ke dikhao!' : 'Can you beat me?', 540, 1294, 50, 960, '#ffe27a');
  return c;
}
function showResult(n, r, code, ui, o) {
  const { l, c, box, head, msg, controls, banner } = ui, friend_ = o.friend;
  redraw = null;
  const again = () => { const fresh = levelScreen(n, friend_); showResult(n, r, code, fresh, { ...o, jump: true }); };
  const pass = r.stars > 0, guard = guarded();
  if (banner) banner.remove();
  msg.remove();
  if (ui.small.isConnected) ui.small.remove();
  const key = o.key, name = key ? cardName(key) : 'Mystery snack';
  const line = !pass ? LINES[0] : LINES[r.stars];
  const note = n === 30 && pass && o.open ? 'You cooked the whole Kitchen Journey!' : l.boss && pass && o.open ? 'Showpiece served. Kitchen complete!' : o.late && !pass ? 'The clock ran out!' : verdict(l, r, line[Math.floor(seeded(code)() * line.length)]);
  const pts = el('b', { id: 'pts', 'data-s': r.score.toFixed(1) }, r.score.toFixed(1));
  const parts = [starsEl(r.stars), el('div', { class: 'scoreline' }, pts, el('small', {}, '/100')),
    el('div', { class: 'tag', id: 'shape' }, name + (o.fresh ? ' \u00b7 new card' : '')), el('div', { class: 'joke', id: 'verdict' }, note)];
  if (friend_) {
    const diff = r.score - friend_.r.score, out = diff > 0 ? 'win' : diff < 0 ? 'lose' : 'tie';
    const a = canvas(52, 52, 'theirs', 'Friend'), b = canvas(52, 52, 'mine', 'You');
    paintMini(a, l, friend_.r); paintMini(b, l, r);
    parts.splice(2, 2, el('div', { class: 'card duel', id: 'versus' }, a, el('div', {}, el('b', {}, friend_.r.score.toFixed(1)), el('span', {}, tx('friend'))),
      el('h2', {}, tx(out)), el('div', {}, el('b', {}, r.score.toFixed(1)), el('span', {}, tx('you'))), b));
  }
  head.replaceChildren(el('div', { class: 'resulthead', id: 'result' }, ...parts));
  box.style.setProperty('--off', (innerHeight < 700 ? 380 : 330) + 'px');
  box.style.minWidth = '190px';

  const s = shareLevel(n, r, code), p = load();
  const retry = () => play(n, friend_);
  const upNext = nextLevel();
  const main = pass ? chip(n === 30 && upNext > 30 ? 'See your kitchen' : upNext === n + 1 ? 'Next level' : `Play level ${Math.min(30, upNext)}`, guard(n >= 3 && !friend_ ? () => breather('level', goNext) : goNext), 'next', '') : chip('Try again', guard(retry), 'retry', '');
  const row = [pass ? chip('Retry', guard(retry), 'retry') : null, chip(tx('challenge'), () => s.send(), 'share'), chip('Map', guard(leave(map)), 'tomap'), chip('Book', guard(leave(() => window.More.book())), 'tobook')].filter(Boolean);
  const skip = !pass && (p.f[n] || 0) >= 3 && !cleared(n) ? chip('Skip this one for now', guard(() => { load().k[n] = 1; persist(); goNext(); }), 'skip') : null;
  controls.replaceChildren(el('div', { class: 'acts' }, main, el('div', { class: 'chips' }, ...row), skip, s.status, o.news || nextGift(3), s.el));
  Promise.all([artReady, new Promise(res => later(res, still() ? 0 : 1500))]).then(() => { if (c.isConnected) s.ensure(); });
  redraw = again;

  // the cooking show, then the outline that was asked for
  const g = c.g, keep = ['ring', 'size', 'avoid', 'twins'].includes(l.twist);
  const parts_ = r.strokes.map((st, i) => ({ u: unit(st.pts), line: r.fits[i].outline }));
  let to = { k: 1, x: 0, y: 0 };
  if (!keep) {
    const u = parts_[0].u, b = S.box(u.pts), k = Math.min(3, 270 / (b.w * u.s), 262 / (b.h * u.s));
    to = { k, x: 180 - u.x * k, y: 184 - u.y * k };
  }
  const t0 = performance.now();
  let rang = o.jump;
  if (!o.jump) fry(true, 1.6);
  const step = () => {
    if (!c.isConnected) return;
    const t = still() || o.jump ? 9000 : performance.now() - t0;
    const m = ease(t / 450), k = 1 + (to.k - 1) * m, dx = to.x * m, dy = to.y * m, move = q => [q[0] * k + dx, q[1] * k + dy];
    c.clear(); pan(g); guides(g, l.shape, l.twist, false);
    for (const q of parts_) {
      const [x, y] = move([q.u.x, q.u.y]);
      snack(g, l.shape, q.u.pts, x, y, q.u.s * k, r.score, { cook: ease((t - 150) / 900), face: t < 1000 ? 0 : backOut((t - 1000) / 350), topping: t < 1300 ? 0 : Math.min(1, backOut((t - 1300) / 400)) });
    }
    if (l.twist === 'avoid') berries(g, l.shape);
    const a = clamp((t - 1100) / 400);
    if (a > 0) {
      g.globalAlpha = a;
      for (const q of parts_) { const o_ = q.line.map(move); poly(g, o_, 'rgba(20,8,2,.55)', 6, null, [9, 8]); poly(g, o_, '#fff', 3, null, [9, 8]); }
      g.globalAlpha = 1;
      text(g, 'dashed = the order', 180, 345, 14, '#fff6e4', 'center', 'rgba(20,8,2,.8)');
    }
    if (!rang && t > 1000) {
      rang = true;
      if (r.stars >= 2) sound('ding', 1, .6); else if (pass) sound('drop', 1.2, .5); else sound('womp');
      if (r.stars === 3 || l.boss && pass) { sound('yay', 1, .55); confettiBurst(); }
    }
    if (t < 1800) frame = requestAnimationFrame(step);
  };
  step(); artReady.then(() => { if (still() || o.jump) step(); });
}

/* ---------- friend links: #l=edition.level.score.code and #rush=served ---------- */
function openLink(hash) {
  const rush = /^#rush=([1-9]\d{0,2}|0)(?:\.([a-z0-9]{7}))?$/.exec(hash);
  if (rush) { window.More.rush(+rush[1], rush[2]); return true; }
  const m = /^#l=([wd])\.([2-9]|[12]\d|30)\.(\d{1,4})\.([A-Za-z0-9_-]{135}|[A-Za-z0-9_-]{270})$/.exec(hash);
  if (!m || +m[3] > 1000) return false;
  const r = S.judge(+m[2], m[4]);   // the score in the address is never trusted
  if (!r) return false;
  linkEd = m[1];
  play(+m[2], { r, code: m[4] });
  return true;
}

/* ---------- the map ---------- */
const SPOTS = [[18, 92], [50, 112], [82, 92], [82, 194], [50, 216], [18, 232]];
function map() {
  place('map', map);
  shownDate = null;
  const p = load(), up = nextLevel(), wrap = [];
  KIT.forEach((kit, k) => {
    const sec = el('section', { class: 'kitchen', id: 'kitchen' + k });
    const bg = el('canvas', { width: '440', height: '318', 'aria-hidden': 'true' });
    const b = list('backdrops')[k];
    if (b) safe(bg.getContext('2d'), () => b.draw(bg.getContext('2d'), 440, 318));
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 100 318'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `<polyline points="${SPOTS.map(s => s.join(',')).join(' ')}" fill="none" stroke="#fff6e4" stroke-opacity=".85" stroke-width="5" stroke-dasharray="3 10" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
    const got = L.slice(k * 6, k * 6 + 6).reduce((a, l) => a + (p.s[l.n] || 0), 0);
    sec.append(bg, svg, el('h2', {}, `${desi() ? kit.d : kit.w} \u00b7 ${got}/18 \u2605`));
    L.slice(k * 6, k * 6 + 6).forEach((l, i) => {
      const open = cleared(l.n) || l.n === up;
      const state = l.n === up ? ' now' : !open ? ' locked' : p.k[l.n] && !p.s[l.n] ? ' skipped' : '';
      const node = el('button', { type: 'button', class: 'node' + (l.boss ? ' boss' : '') + state, style: `left:${SPOTS[i][0]}%;top:${SPOTS[i][1]}px`,
        'aria-label': `Level ${l.n}, ${l.w}` + (open ? p.s[l.n] ? `, ${p.s[l.n]} stars` : '' : ', locked'), 'data-n': String(l.n), onclick: () => { if (open) play(l.n); } });
      if (!open) node.disabled = true;
      const icon = el('canvas', { width: '80', height: '80', 'aria-hidden': 'true' });
      poly(icon.getContext('2d'), outline(l.shape, 40, 40, 58), open ? '#4a2512' : '#f4e8d2', 7, open ? '#fff3c4' : null);
      node.append(icon, el('span', { class: 'n' }, String(l.n)));
      if (p.s[l.n]) { const st = starsEl(p.s[l.n]); st.removeAttribute('id'); node.append(st); }
      sec.append(node);
    });
    wrap.push(sec);
  });
  const rushB = chip(rushOpen() ? 'Rush hour' : 'Rush: clear kitchen 1', () => window.More.rush(), 'torush');
  if (!rushOpen()) rushB.disabled = true;
  const go = up <= 30 ? chip(`Play level ${up}`, () => play(up), 'go', 'mapplay') : chip('Play Rush hour', () => window.More.rush(), 'go', 'mapplay');
  screen('map', topBar(),
    el('div', { class: 'mapbar' }, el('div', { class: 'total-stars', id: 'totalstars' }, el('i', {}, '\u2605 '), `${totalStars()}/90`),
      el('div', { class: 'chips', style: 'flex:1' }, chip('Book', () => window.More.book(), 'tobook'), window.Daily ? null : chip(dailyLabel(), playMore, 'daily'), rushB)),
    ...wrap, go);
  const gift = nextGift(), D = window.Daily;
  if (gift) document.querySelector('.mapbar').after(gift);
  if (D) document.querySelector('.mapbar').after(D.card(), el('div', { class: 'links' }, ...D.links()));
  redraw = map;
  // today's special stays in sight until it is played; after that the map opens at your kitchen
  if (up > 1 && !(D && !D.stamp(D.today()))) { const sec = document.getElementById('kitchen' + Math.min(4, Math.ceil(Math.min(up, 30) / 6) - 1)); if (sec && up > 6) document.getElementById('app').scrollTop = sec.offsetTop - 60; }
}

return { load, persist, pancake, menu, navFor, nav, next: goNext, resume, returning, openLink, map, play, pan, gear, snack, unit, outline, poly, thumb, engine, chip, leave, backdrop,
  CARDS, NAMES, cardName, totalStars, rushOpen, nextLevel, list, safe };
})();
