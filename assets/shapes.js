/* Kitchen Journey, pure part: target shapes, stroke matching, the 30 levels, link codes. No DOM, so sim.js can load it. */
'use strict';
window.Shapes = (() => {
const TAU = Math.PI * 2;
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function resample(pts, n) {   // equal arc steps, so drawing speed does not matter
  const d = [0];
  for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = d[d.length - 1], out = [];
  for (let k = 0, i = 1; k < n; k++) {
    const t = len * k / (n - 1);
    while (i < pts.length - 1 && d[i] < t) i++;
    const f = (t - d[i - 1]) / (d[i] - d[i - 1] || 1);
    out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]);
  }
  return out;
}
const lengthOf = p => p.reduce((a, v, i) => i ? a + Math.hypot(v[0] - p[i - 1][0], v[1] - p[i - 1][1]) : 0, 0);

/* ---------- targets (y points down) ---------- */
// commands: [x,y] line, [cx,cy,x,y] curve, [ax,ay,bx,by,x,y] double curve; the first pair is the start
function trace(cmds) {
  const out = [cmds[0]];
  let [x, y] = cmds[0];
  for (const c of cmds.slice(1)) {
    for (let i = 1; i <= 24; i++) {
      const t = i / 24, u = 1 - t;
      if (c.length === 2) out.push([x + (c[0] - x) * t, y + (c[1] - y) * t]);
      else if (c.length === 4) out.push([u * u * x + 2 * u * t * c[0] + t * t * c[2], u * u * y + 2 * u * t * c[1] + t * t * c[3]]);
      else out.push([u * u * u * x + 3 * u * u * t * c[0] + 3 * u * t * t * c[2] + t * t * t * c[4], u * u * u * y + 3 * u * u * t * c[1] + 3 * u * t * t * c[3] + t * t * t * c[5]]);
    }
    [x, y] = c.slice(-2);
  }
  out.push(cmds[0]);
  return out;
}
const around = f => Array.from({ length: 241 }, (_, i) => f(i / 240 * TAU));
function crescent() {
  const out = [];
  for (let i = 0; i <= 60; i++) { const a = (58.2 + i / 60 * 243.6) * Math.PI / 180; out.push([Math.cos(a), Math.sin(a)]); }
  for (let i = 0; i <= 60; i++) { const a = (268.4 - i / 60 * 176.8) * Math.PI / 180; out.push([.55 + .85 * Math.cos(a), .85 * Math.sin(a)]); }
  out.push(out[0]);
  return out;
}
const star = () => { const p = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU - Math.PI / 2, r = i % 2 ? .46 : 1; return [r * Math.cos(a), r * Math.sin(a)]; }); return trace([...p, p[0]]); };
// tol: how far a tilted drawing is still accepted, in degrees. mirror: facing the other way is fine.
const DEF = {
  circle: { tol: 0, raw: around(t => [Math.cos(t), Math.sin(t)]) },
  egg: { tol: 20, raw: around(t => [.76 * Math.cos(t) * (1 + .14 * Math.sin(t)), Math.sin(t)]) },
  square: { tol: 20, raw: trace([[-1, -1], [1, -1], [1, 1], [-1, 1]]) },
  triangle: { tol: 15, raw: trace([[0, -1], [.95, .7], [-.95, .7]]) },
  heart: { tol: 10, raw: around(t => [16 * Math.sin(t) ** 3 / 16, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]) },
  star: { tol: 18, raw: star() },
  crescent: { tol: 45, mirror: true, raw: crescent() },
  fish: { tol: 20, mirror: true, raw: trace([[-1.3, 0], [-.6, -.85, .3, -.7, .7, -.18], [1.3, -.62], [1.1, 0], [1.3, .62], [.7, .18], [.3, .7, -.6, .85, -1.3, 0]]) },
  flower: { tol: 36, raw: around(t => { const r = .68 + .32 * Math.abs(Math.cos(2.5 * t + Math.PI / 4)); return [r * Math.cos(t), r * Math.sin(t)]; }) },
  person: { tol: 12, raw: trace([[-.25, -.55], [-.75, -.72, -.55, -1.42, 0, -1.42], [.55, -1.42, .75, -.72, .25, -.55], [.95, -.48], [1.32, -.3, .98, -.08], [.38, -.02], [.42, .35], [.86, 1.05], [.7, 1.42, .36, 1.18], [0, .62], [-.36, 1.18], [-.7, 1.42, -.86, 1.05], [-.42, .35], [-.38, -.02], [-.98, -.08], [-1.32, -.3, -.95, -.48]]) },
  drop: { tol: 20, raw: trace([[0, -1.35], [.2, -.85, .78, -.3, .78, .3], [.78, .76, .43, 1.08, 0, 1.08], [-.43, 1.08, -.78, .76, -.78, .3], [-.78, -.3, -.2, -.85, 0, -1.35]]) },
  leaf: { tol: 45, raw: trace([[0, -1.3], [1.25, -.3, 0, 1.3], [-1.25, -.3, 0, -1.3]]) },
  mushroom: { tol: 14, raw: trace([[-1.15, .05], [-1.15, -1.35, 1.15, -1.35, 1.15, .05], [.42, .05], [.48, .95], [0, 1.18, -.48, .95], [-.42, .05]]) },
  cloud: { tol: 12, raw: trace([[-.95, .55], [-1.6, .45, -1.2, -.15], [-1.15, -.75, -.5, -.5], [-.1, -1.3, .5, -.6], [1.2, -.85, 1.15, -.1], [1.7, .25, .95, .55]]) },
  cupcake: { tol: 12, raw: trace([[-.75, .05], [-1.35, -.05, -.85, -.55], [-.8, -1.25, 0, -1.2], [.8, -1.25, .85, -.55], [1.35, -.05, .75, .05], [.55, 1.05], [-.55, 1.05]]) },
  crown: { tol: 12, raw: trace([[-1.2, .7], [-1.2, -.65], [-.58, -.05], [0, -.95], [.58, -.05], [1.2, -.65], [1.2, .7]]) },
};
const TARGETS = {};
// a shape from elsewhere (the daily specials): commands as for trace above
function define(id, o) { DEF[id] = { tol: o.tol, mirror: !!o.mirror, raw: trace(o.cmds) }; delete TARGETS[id]; }
function normalise(p) {   // centre on the line's own middle, radius (root mean square) 1
  let mx = 0, my = 0, rr = 0;
  for (const v of p) { mx += v[0] / p.length; my += v[1] / p.length; }
  for (const v of p) rr += ((v[0] - mx) ** 2 + (v[1] - my) ** 2) / p.length;
  const s = Math.sqrt(rr) || 1;
  return { pts: p.map(v => [(v[0] - mx) / s, (v[1] - my) / s]), mx, my, s };
}
function target(id) {
  if (!TARGETS[id]) {
    const n = normalise(resample(DEF[id].raw, 180).slice(0, 179));
    TARGETS[id] = { ...DEF[id], id, pts: n.pts, len: lengthOf([...n.pts, n.pts[0]]) };
  }
  return TARGETS[id];
}

/* ---------- matching: size, place, start point and direction do not matter ---------- */
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], f = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p[0] - a[0] - dx * f, p[1] - a[1] - dy * f);
}
function nearest(p, list) {
  let best = 1e9, at = 0;
  for (let i = 0; i < list.length; i++) { const dx = p[0] - list[i][0], dy = p[1] - list[i][1], d = dx * dx + dy * dy; if (d < best) { best = d; at = i; } }
  return at;
}
const dirs = (p, k, closed) => p.map((_, i) => {
  const n = p.length, a = p[closed ? (i - k + n) % n : Math.max(0, i - k)], b = p[closed ? (i + k) % n : Math.min(n - 1, i + k)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
});
function match(stroke, id) {
  const T = target(id), N = 72, n = normalise(resample(stroke, N)), q = n.pts, qd = dirs(q, 2, false), qlen = lengthOf(q);
  let best = null;
  const tries = [];
  for (let a = -T.tol; a <= T.tol; a += 5) tries.push([a, 1]);
  if (T.mirror) for (let a = -T.tol; a <= T.tol; a += 5) tries.push([a, -1]);
  for (const [deg, m] of tries) {
    const c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180);
    const base = T.pts.map(p => [p[0] * m * c - p[1] * s, p[0] * m * s + p[1] * c]);
    let k = 1, tx = 0, ty = 0, placed = base;
    for (let it = 0; it < 4; it++) {   // slide and resize the target onto the drawing
      const pairs = [];
      for (let i = 0; i < N; i++) pairs.push([base[nearest(q[i], placed)], q[i]]);
      for (let j = 0; j < base.length; j += 2) pairs.push([base[j], q[nearest(placed[j], q)]]);
      let ax = 0, ay = 0, bx = 0, by = 0, num = 0, den = 0;
      for (const [a, b] of pairs) { ax += a[0] / pairs.length; ay += a[1] / pairs.length; bx += b[0] / pairs.length; by += b[1] / pairs.length; }
      for (const [a, b] of pairs) { num += (a[0] - ax) * (b[0] - bx) + (a[1] - ay) * (b[1] - by); den += (a[0] - ax) ** 2 + (a[1] - ay) ** 2; }
      k = Math.max(.5, Math.min(1.6, num / (den || 1))); tx = bx - k * ax; ty = by - k * ay;
      placed = base.map(p => [p[0] * k + tx, p[1] * k + ty]);
    }
    const M = placed.length, td = dirs(placed, 4, true);
    let d1 = 0, ang = 0, d2 = 0;
    for (let i = 0; i < N; i++) {
      const j = nearest(q[i], placed), d = Math.min(segDist(q[i], placed[j], placed[(j + 1) % M]), segDist(q[i], placed[j], placed[(j + M - 1) % M]));
      d1 += d * d / N;
      ang += Math.acos(Math.min(1, Math.abs(qd[i][0] * td[j][0] + qd[i][1] * td[j][1]))) / N;
    }
    for (let j = 0; j < M; j += 2) {   // every part of the target must be drawn
      const i = nearest(placed[j], q), d = Math.min(segDist(placed[j], q[i], q[Math.min(N - 1, i + 1)]), segDist(placed[j], q[i], q[Math.max(0, i - 1)]));
      d2 += d * d / Math.ceil(M / 2);
    }
    const over = Math.max(0, qlen / (T.len * k) - 1.14);
    const e = (Math.sqrt(d1) + Math.sqrt(d2)) / 2 / k + .16 * Math.max(0, ang - .12) + .2 * over + Math.abs(deg) * .0004;
    if (!best || e < best.e) best = { e, deg, m, k, tx, ty, placed };
  }
  // the target outline in the drawing's own coordinates, for the overlay
  best.outline = best.placed.map(p => [p[0] * n.s + n.mx, p[1] * n.s + n.my]);
  delete best.placed;
  return best;
}

/* ---------- levels ---------- */
// [shape, twist, World name, Desi name]
const LIST = [
  ['circle', '', 'a round pancake', 'a gol roti'],
  ['egg', '', 'a fried egg', 'an anda'],
  ['square', 'time', 'a slice of toast', 'a square barfi'],
  ['circle', 'ring', 'a cupcake top', 'a papad'],
  ['triangle', '', 'a pizza slice', 'a samosa'],
  ['heart', 'fade', 'a heart waffle', 'a dil paratha'],
  ['circle', 'size', 'a jam tart', 'a puri'],
  ['drop', '', 'a syrup drop', 'a ghee drop'],
  ['leaf', 'turn', 'a mint leaf', 'a paan leaf'],
  ['triangle', 'memory', 'a cheese wedge', 'a mathri'],
  ['crescent', '', 'a crescent moon bun', 'a chaand biscuit'],
  ['star', 'memory', 'a star cookie', 'a Diwali star'],
  ['egg', 'time', 'a quick egg', 'a jaldi anda'],
  ['flower', '', 'a daisy cookie', 'a rangoli flower'],
  ['mushroom', 'time', 'a mushroom', 'a khumb'],
  ['square', 'fade', 'a butter cube', 'a paneer cube'],
  ['cloud', 'ring', 'a cloud meringue', 'a malai cloud'],
  ['fish', '', 'a fish cracker', 'a machhli fry'],
  ['heart', 'memory', 'a jam heart', 'a dil biscuit'],
  ['circle', 'turn', 'a spinning crepe', 'a ghumta dosa'],
  ['cupcake', '', 'a cupcake', 'a chai-time cupcake'],
  ['circle', 'twins', 'two matching cookies', 'two matching vadas'],
  ['star', 'time', 'a rush-order star', 'a jhatpat star'],
  ['person', '', 'a gingerbread friend', 'a gingerbread chhotu'],
  ['flower', 'size', 'a flower tart', 'a phool mithai'],
  ['circle', 'avoid', 'a berry crepe', 'a meva roti'],
  ['crescent', 'fade', 'a croissant', 'a gujiya moon'],
  ['triangle', 'twins', 'two party sandwiches', 'two samosas'],
  ['heart', 'avoid', 'a royal berry tart', 'a shahi meva dil'],
  ['crown', '', 'the royal crown cake', 'the shahi taj'],
];
// each level's forgiveness: tuned with sim.js so a careful thumb gets three stars about one time in four
const K = [0, .031, .040, .033, .037, .042, .030, .034, .036, .048, .037, .068, .035, .043, .046, .041, .037, .044, .048, .028, .037, .052, .072, .077, .043, .029, .044, .068, .038, .054];
const LEVELS = LIST.map(([shape, twist, w, d], i) => ({ n: i + 1, shape, twist, w, d, k: K[i], boss: (i + 1) % 6 === 0 }));
const KITCHENS = [
  { id: 'breakfast', w: 'Breakfast counter', d: 'Nashta counter' },
  { id: 'indian', w: 'Spice kitchen', d: 'Ghar ki rasoi' },
  { id: 'seaside', w: 'Seaside cafe', d: 'Samundar cafe' },
  { id: 'street', w: 'Night market stall', d: 'Raat ka thela' },
  { id: 'palace', w: 'Royal kitchen', d: 'Shahi rasoi' },
];
const TWIST = {
  ring: ['Keep inside the ring. Fill it, do not touch.', 'Ring ke andar. Touch mat karna.'],
  size: ['Make it exactly as wide as the two lines.', 'Do lines jitna chauda, na zyada na kam.'],
  memory: ['Look for 2 seconds. Then draw it from memory.', '2 second dekho, phir yaad se banao.'],
  time: ['Beat the clock. It starts when you touch.', 'Ghadi touch karte hi chalu.'],
  fade: ['The line fades as you go. Trust your thumb.', 'Line gayab hoti jayegi. Bharosa rakho.'],
  turn: ['The pan is turning. Chase your own line.', 'Tawa ghoom raha hai. Line ka peecha karo.'],
  twins: ['Make two the same size. One stroke each.', 'Do ek jaise banao. Har ek ek stroke mein.'],
  avoid: ['Go around all the berries. Do not touch them.', 'Saare meve andar. Chhoona mat.'],
};
const TIME = { egg: 5, square: 6, mushroom: 7, star: 7 };
const RING = { x: 180, y: 182, r: 138 }, WIDTH = 210;
const BERRIES = { circle: [[128, 140], [224, 156], [160, 236]], heart: [[136, 158], [224, 158], [180, 214]] };

const PASS = 50, stars = (n, score) => n === 1 ? (score >= 90 ? 3 : score >= 70 ? 2 : 1) : score >= 87 ? 3 : score >= 70 ? 2 : score >= PASS ? 1 : 0;
const fall = (err, free, scale) => Math.exp(-Math.pow(Math.max(0, err - free) / scale, 1.2));
// x = error / level constant: 87 (three stars) at .78, 70 at 1.4, 50 (pass) at 3.1, so passing is easy
const CURVE = [[0, 100], [.3, 97], [.78, 87], [1.4, 70], [3.1, 50], [4.4, 25], [6.5, 0]];
function shapeScore(e, k) {
  const x = e / k;
  for (let i = 1; i < CURVE.length; i++) if (x <= CURVE[i][0]) { const [a, b] = CURVE[i - 1], [c, d] = CURVE[i]; return b + (d - b) * (x - a) / (c - a); }
  return 0;
}

/* ---------- the stroke code: 7 header characters and 64 points, URL safe ---------- */
const SAMPLES = 64, BLOCK = 7 + SAMPLES * 2;
const two = v => { v = Math.max(0, Math.min(4095, Math.round(v))); return B64[v >> 6] + B64[v & 63]; };
function encodeStroke(raw) {
  const q = resample(raw, SAMPLES), xs = q.map(p => p[0]), ys = q.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), size = Math.max(x1 - x0, y1 - y0, 1);
  // scribbling too fine for 64 points travels as one number
  const mess = Math.exp(-Math.max(0, lengthOf(raw) / (lengthOf(q) || 1) - 1.25) / .35);
  return two(x0 * 10) + two(y0 * 10) + two(size * 10) + B64[Math.round(63 * mess)] +
    q.map(p => B64[Math.round((p[0] - x0) / size * 63)] + B64[Math.round((p[1] - y0) / size * 63)]).join('');
}
const encode = strokes => strokes.map(encodeStroke).join('');
function decode(code) {   // untrusted input: null unless believable
  if (typeof code !== 'string' || (code.length !== BLOCK && code.length !== 2 * BLOCK) || !/^[A-Za-z0-9_-]+$/.test(code)) return null;
  const out = [];
  for (let at = 0; at < code.length; at += BLOCK) {
    const v = [...code.slice(at, at + BLOCK)].map(c => B64.indexOf(c));
    const x0 = (v[0] * 64 + v[1]) / 10, y0 = (v[2] * 64 + v[3]) / 10, size = (v[4] * 64 + v[5]) / 10;
    if (!(size >= 30 && size <= 400 && x0 <= 400 && y0 <= 400)) return null;
    const pts = [];
    for (let i = 7; i < BLOCK; i += 2) pts.push([x0 + v[i] / 63 * size, y0 + v[i + 1] / 63 * size]);
    if (lengthOf(pts) < size) return null;
    out.push({ pts, mess: v[6] / 63, size });
  }
  return out;
}
function inside(p, poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) hit = !hit;
  }
  return hit;
}
const box = p => { const xs = p.map(v => v[0]), ys = p.map(v => v[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); return { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0 }; };
// the score of a finished code on a level; a pure function, so both friends see the same number
function judge(level, code, kOverride) {
  const L = typeof level === 'number' ? LEVELS[level - 1] : level, S = L && decode(code);
  if (!S || S.length !== (L.twist === 'twins' ? 2 : 1)) return null;
  const k = kOverride || L.k, fits = S.map(s => match(s.pts, L.shape));
  const each = S.map((s, i) => shapeScore(fits[i].e, k) * s.mess);
  let score = each.reduce((a, v) => a + v / each.length, 0), note = '';
  const pts = S[0].pts, b = box(pts);
  if (L.twist === 'ring') {
    const rs = pts.map(p => Math.hypot(p[0] - RING.x, p[1] - RING.y)), out = rs.filter(r => r > RING.r - 3).length / rs.length;
    const fill = Math.max(b.w, b.h) / (2 * RING.r);
    score *= fall(out, .08, .45) * fall(.66 - fill, 0, .3);
    note = out > .08 ? 'Crossed the ring' : fill < .62 ? 'Too small for the ring' : '';
    if (L.shape === 'circle' && (out > .01 || fill < .86)) score = Math.min(score, 86.9);   // three stars: fill the ring, never touch it
  } else if (L.twist === 'size') {
    const off = b.w / WIDTH - 1;
    score *= fall(Math.abs(off), .08, .34);
    note = Math.abs(off) > .1 ? (off > 0 ? Math.round(off * 100) + '% too wide' : Math.round(-off * 100) + '% too narrow') : 'Right size';
  } else if (L.twist === 'avoid') {
    let missed = 0;
    for (const c of BERRIES[L.shape]) if (!inside(c, pts) || pts.some((p, i) => i && segDist(c, pts[i - 1], p) < 11)) missed++;
    score *= Math.pow(.62, missed);
    note = missed ? (missed === 1 ? 'One berry escaped' : missed + ' berries escaped') : 'All berries safe';
  } else if (L.twist === 'twins') {
    const [p, q] = S.map(s => box(s.pts)), ratio = Math.min(p.w + p.h, q.w + q.h) / Math.max(p.w + p.h, q.w + q.h);
    score *= fall(1 - ratio, .1, .45);
    note = ratio > .9 ? 'Twins!' : 'One is ' + Math.round((1 - ratio) * 100) + '% smaller';
    // two small shapes are forgiven more, but three stars stay as strict as ever
    if (ratio < .96 || (fits[0].e + fits[1].e) / 2 > (L.shape === 'circle' ? .028 : .033)) score = Math.min(score, 86.9);
  }
  // an egg that is really a circle is a pancake: fail it, and say so
  if (L.shape === 'egg' && stretch(pts) < 1.09) { score = Math.min(score, 45); note = 'round'; }
  score = Math.round(Math.max(0, Math.min(100, score)) * 10) / 10;
  return { score, stars: stars(L.n || 2, score), note, strokes: S, fits, e: fits.map(f => f.e) };
}
// long side over short side, whichever way it leans
function stretch(raw) {
  let uu = 0, vv = 0, uv = 0;
  for (const [u, v] of normalise(resample(raw, 64)).pts) { uu += u * u; vv += v * v; uv += u * v; }
  const root = Math.hypot(uu - vv, 2 * uv);
  return Math.sqrt((uu + vv + root) / Math.max(1e-9, uu + vv - root));
}
// too small or a straight line is not a try at all
function reject(raw, minSize) {
  if (!Array.isArray(raw) || raw.length < 8) return 'small';
  const b = box(raw);
  if (Math.max(b.w, b.h) < minSize) return 'small';
  return stretch(raw) > 5 ? 'flat' : '';
}

return { define, stretch, TAU, resample, lengthOf, target, match, LEVELS, KITCHENS, TWIST, TIME, RING, WIDTH, BERRIES, PASS, stars, shapeScore, encode, decode, judge, reject, inside, box, segDist, normalise, ids: Object.keys(DEF) };
})();
