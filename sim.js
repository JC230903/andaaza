// node sim.js [plays]  -- shaky human strokes at three skill levels against every level. `node sim.js tune` prints K values.
// The skill numbers are assumptions about thumbs, not measurements.
const fs = require('fs'), path = require('path'), vm = require('vm');
const load = () => { const box = { window: {} }; vm.createContext(box); vm.runInContext(fs.readFileSync(path.join(__dirname, 'assets/shapes.js'), 'utf8'), box); return box.window.Shapes; };
const S = load(), TAU = Math.PI * 2;
// level 1 is the opening pancake: use the real scoring code from index.html
const L1 = (() => {
  const src = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
  const box = { tx: () => '', shapeName: k => k };
  vm.createContext(box);
  vm.runInContext(cut('const IST =', '// Full marks') + cut('/* ---------- the shape code', '// a stored outline') + '\nthis.analyse = analyseRoti;', box);
  return box.analyse;
})();

const SKILL = {
  //        aspect, tilt deg, wobble, corner rounding, drift, ends, tremor px, size / place error
  careful: { a: .04, r: 2.5, l: .026, w: .022, d: .045, o: .022, j: .8, z: .04, turn: .8 },
  average: { a: .075, r: 4.5, l: .045, w: .035, d: .085, o: .04, j: 1.2, z: .075, turn: .6 },
  shaky: { a: .12, r: 7.5, l: .075, w: .05, d: .14, o: .065, j: 1.8, z: .12, turn: .4 },
};
let seed = 1;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(TAU * rnd());

// one finger stroke of shape `id`, centred on (cx, cy), `size` px across
function human(id, K, cx, cy, size, extra = {}) {
  const T = S.target(id), b = S.box(T.pts), R = size / Math.max(b.w, b.h), mid = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
  let p = S.resample([...T.pts, T.pts[0]], 201).slice(0, 200);
  const n = p.length, win = Math.round(K.w * n);
  p = p.map((_, i) => { let x = 0, y = 0; for (let j = -win; j <= win; j++) { const v = p[(i + j + n) % n]; x += v[0] / (2 * win + 1); y += v[1] / (2 * win + 1); } return [x, y]; });
  const start = Math.floor(rnd() * n), dir = rnd() < .5 ? -1 : 1, len = Math.round(n * (1 + gauss() * K.o + .01));
  const sx = 1 + gauss() * K.a * .7, sy = 1 + gauss() * K.a * .7, rot = gauss() * K.r * Math.PI / 180, c = Math.cos(rot), s = Math.sin(rot);
  const waves = [0, 1].map(() => [2, 3, 4, 5, 7].map(h => [h, gauss() * K.l * 1.5 / Math.pow(h, .8), rnd() * TAU]));
  const drift = [gauss() * K.d, gauss() * K.d];
  let jx = 0, jy = 0;
  const out = [];
  for (let i = 0; i < len; i++) {
    const f = i / n, v = p[((start + dir * i) % n + n) % n];
    let x = (v[0] - mid[0]) * sx, y = (v[1] - mid[1]) * sy;
    [x, y] = [x * c - y * s, x * s + y * c];
    x += waves[0].reduce((a, [h, m, ph]) => a + m * Math.sin(TAU * h * f + ph), 0) + drift[0] * (f - .5);
    y += waves[1].reduce((a, [h, m, ph]) => a + m * Math.sin(TAU * h * f + ph), 0) + drift[1] * (f - .5);
    jx = .6 * jx + .8 * gauss(); jy = .6 * jy + .8 * gauss();
    let X = cx + x * R + jx * K.j, Y = cy + y * R + jy * K.j;
    if (extra.spin) { const a = -extra.spin * f, dx = X - 180, dy = Y - 180; X = 180 + dx * Math.cos(a) - dy * Math.sin(a); Y = 180 + dx * Math.sin(a) + dy * Math.cos(a); }
    out.push([X, Y]);
  }
  return out;
}
function play(L, skill) {
  const K = { ...SKILL[skill] }, tw = L.twist;
  if (tw === 'memory') { K.a *= 1.5; K.l *= 1.5; }
  if (tw === 'time') { K.l *= 1.3; K.d *= 1.3; }
  if (tw === 'fade') { K.l *= 1.2; K.d *= 1.7; K.o *= 1.7; }
  const at = () => 180 + gauss() * K.z * 90;
  if (L.n === 1) { const a = L1(human('circle', K, at(), at(), 240 * (1 + gauss() * K.z))); return { score: a.ok ? a.score : 0, stars: S.stars(1, a.ok ? a.score : 0) }; }
  let strokes;
  if (tw === 'ring') strokes = [human(L.shape, K, 180 + gauss() * K.z * 60, 182 + gauss() * K.z * 60, 2 * S.RING.r * (.86 + gauss() * K.z * .7))];
  else if (tw === 'size') strokes = [human(L.shape, K, at(), at(), S.WIDTH * (1 + gauss() * K.z))];
  else if (tw === 'avoid') strokes = [human(L.shape, K, 180 + gauss() * K.z * 70, (L.shape === 'circle' ? 180 : 178) + gauss() * K.z * 70, (L.shape === 'circle' ? 210 : 250) * (1 + gauss() * K.z * .7))];
  else if (tw === 'twins') { const w = 130 * (1 + gauss() * K.z); strokes = [human(L.shape, K, 180, 180, w), human(L.shape, K, 180, 180, w * (1 + gauss() * K.z))]; }
  else if (tw === 'turn') strokes = [human(L.shape, K, at(), at(), 230, { spin: 12 * Math.PI / 180 * 3.2 * (1 - K.turn) })];
  else strokes = [human(L.shape, K, at(), at(), 240 * (1 + gauss() * K.z))];
  return S.judge(L, S.encode(strokes)) || { score: 0, stars: 0, e: [9] };
}

function run(plays = 120) {
  seed = 4321;
  return S.LEVELS.map(L => {
    const row = { n: L.n, level: L.shape + (L.twist ? '+' + L.twist : '') };
    for (const skill of Object.keys(SKILL)) {
      const got = Array.from({ length: plays }, () => play(L, skill));
      const p = got.filter(g => g.stars).length / plays;
      row[skill] = { pass: p, two: 1 - (1 - p) ** 2, stars: got.reduce((a, g) => a + g.stars, 0) / plays, three: got.filter(g => g.stars === 3).length / plays };
    }
    // the lazy answer: a neat circle on a level that asks for something else
    seed += 7;
    row.circle = L.shape === 'circle' ? null : Array.from({ length: 12 }, () => S.judge(L, S.encode(Array.from({ length: L.twist === 'twins' ? 2 : 1 }, () => human('circle', SKILL.careful, 180, 180, L.twist === 'size' ? 210 : 225)))).score).sort((a, b) => a - b)[6];
    return row;
  });
}
function summary(rows) {
  return Object.keys(SKILL).map(skill => {
    const v = rows.map(r => r[skill]), avg = f => v.reduce((a, x) => a + f(x), 0) / v.length;
    return { skill, firstTry: avg(x => x.pass), withinTwo: avg(x => x.two), worstWithinTwo: Math.min(...v.map(x => x.two)), stars: avg(x => x.stars), threeStar: avg(x => x.three) };
  });
}
// median error of a careful thumb on each level, to set K
function tune() {
  seed = 99;
  return S.LEVELS.map(L => {
    if (L.n === 1) return 0;
    const K = SKILL.careful, es = [];
    for (let i = 0; i < 80; i++) es.push(...play({ ...L, twist: L.twist === 'memory' || L.twist === 'fade' || L.twist === 'time' || L.twist === 'turn' ? L.twist : L.twist }, 'careful').e);
    es.sort((a, b) => a - b);
    return +es[es.length >> 1].toFixed(3);
  });
}
module.exports = { run, summary, tune, play, human, load, SKILL };
if (require.main === module) {
  if (process.argv[2] === 'tune') { console.log(JSON.stringify(tune())); return; }
  const rows = run(+process.argv[2] || 200), pc = v => String(Math.round(v * 100)).padStart(3);
  console.log(' n level               | careful 1st/2  stars 3* | average 1st/2  stars 3* | shaky 1st/2  stars 3* | circle');
  for (const r of rows) console.log(String(r.n).padStart(2), r.level.padEnd(19), '|', ['careful', 'average', 'shaky'].map(k => `${pc(r[k].pass)} ${pc(r[k].two)}   ${r[k].stars.toFixed(2)} ${pc(r[k].three)}`).join(' | '), '|', r.circle === null ? '-' : Math.round(r.circle));
  for (const s of summary(rows)) console.log(`${s.skill.padEnd(8)} first try ${pc(s.firstTry)}%  within two ${pc(s.withinTwo)}% (worst level ${pc(s.worstWithinTwo)}%)  stars ${s.stars.toFixed(2)}  three-star ${pc(s.threeStar)}%`);
}

// Register the same daily shapes and time limits as the browser before simulating gestures.
module.exports.specials = function specials() {
  const box = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'assets/specials.js'), 'utf8'), box);
  const items = box.window.SPECIALS;
  if (items.length !== 31 || new Set(items.map(x => x.id)).size !== 31) throw Error('Expected 31 distinct daily shapes');
  for (const item of items) {
    const key = 'sp:' + item.id;
    S.define(key, item);
    S.TIME[key] = Math.max(7, Math.min(10, Math.round(S.target(key).len)));
  }
  return items;
};
module.exports.S = S;
