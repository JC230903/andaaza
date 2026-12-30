/* Unlockable pans, toppings, faces and backdrops. All original vector drawing: no third-party art,
   no requests, no Math.random. window.EXTRAS is the only global. */
(() => {
const TAU = Math.PI * 2;
const rnd = seed => { let a = 2166136261; for (const c of seed) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const clamp = v => Math.max(0, Math.min(1, v));
const lin = (g, x0, y0, x1, y1, ...c) => { const G = g.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => G.addColorStop(i / (c.length - 1), v)); return G; };
const rad = (g, x, y, r, ...c) => { const G = g.createRadialGradient(x, y, 0, x, y, Math.max(.1, r)); c.forEach((v, i) => G.addColorStop(i / (c.length - 1), v)); return G; };
function oval(g, x, y, rx, ry, fill, rot = 0) { g.beginPath(); g.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, TAU); g.fillStyle = fill; g.fill(); }
function ring(g, x, y, rx, ry, color, w, a0 = 0, a1 = TAU, rot = 0) { g.beginPath(); g.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, a0, a1); g.strokeStyle = color; g.lineWidth = w; g.stroke(); }
function box(g, x, y, w, h, r, fill) { r = Math.max(0, Math.min(r, w / 2, h / 2)); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fillStyle = fill; g.fill(); }
/* path from a compact list: [x,y] move, [x,y] line, [cx,cy,x,y] quad, [a,b,c,d,x,y] bezier */
function path(g, pts) { g.beginPath(); pts.forEach((p, i) => !i ? g.moveTo(...p) : p.length === 2 ? g.lineTo(...p) : p.length === 4 ? g.quadraticCurveTo(...p) : g.bezierCurveTo(...p)); }
function fill(g, pts, style) { path(g, pts); g.closePath(); g.fillStyle = style; g.fill(); }
function stroke(g, pts, style, w) { path(g, pts); g.strokeStyle = style; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(); }
const shade = (g, blur, dy, a = .4) => { const k = g.getTransform().a; g.shadowColor = `rgba(40,14,2,${a})`; g.shadowBlur = blur * k; g.shadowOffsetY = dy * k; };
const flat = g => { g.shadowColor = 'transparent'; };
function speck(g, q, n, w, h, colors, min, max) { for (let i = 0; i < n; i++) { const r = min + q() * q() * (max - min); oval(g, q() * w, q() * h, r, r * (.5 + q() * .6), colors[i % colors.length], q() * 3); } }

/* ---------- pans (designed on a 360 square, stretched to w x h) ---------- */
const pan = (id, name, stars, paint) => ({ id, name, stars, draw(g, w, h) {
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); g.scale(w / 360, h / 360); paint(g, rnd(id));
  // shared finish: inner wall shadow and a top-left gloss
  g.fillStyle = lin(g, 0, 0, 300, 300, 'rgba(255,255,255,.13)', 'rgba(255,255,255,0)', 'rgba(255,255,255,0)'); g.fillRect(0, 0, 360, 360);
  for (const [s, a] of [[26, .1], [17, .12], [9, .18]]) { g.strokeStyle = `rgba(10,4,2,${a})`; g.lineWidth = s; g.strokeRect(0, 0, 360, 360); }
  stroke(g, [[5, 354], [355, 354]], 'rgba(255,255,255,.22)', 2);
  g.restore();
} });
const base = (g, x, y, ...c) => { g.fillStyle = rad(g, x, y, 310, ...c); g.fillRect(0, 0, 360, 360); };
const pans = [
  pan('copper', 'Hammered copper', 0, (g, q) => {
    base(g, 140, 120, '#b4633a', '#8e4526', '#4e2011');
    for (let y = 0, r = 0; y < 385; y += 29, r++) for (let x = r % 2 * 17; x < 385; x += 34) {
      const X = x + q() * 8 - 4, Y = y + q() * 8 - 4, s = 16 + q() * 4;
      oval(g, X, Y, s, s * .92, rad(g, X - 5, Y - 6, s * 1.5, 'rgba(255,208,160,.27)', 'rgba(255,170,110,0)', 'rgba(50,12,0,.2)'));
    }
    ring(g, 180, 180, 150, 150, 'rgba(255,196,140,.16)', 3);
  }),
  pan('enamel', 'Blue enamel', 6, (g, q) => {
    base(g, 140, 120, '#2f6fb0', '#1d4d86', '#0d274c');
    speck(g, q, 420, 360, 360, ['rgba(235,245,255,.34)', 'rgba(5,16,40,.3)', 'rgba(255,255,255,.16)'], .6, 3);
    ring(g, 180, 180, 156, 156, 'rgba(190,222,255,.25)', 4);
    oval(g, 96, 72, 66, 15, 'rgba(255,255,255,.14)', -.55); oval(g, 56, 116, 12, 5, 'rgba(255,255,255,.28)', -.9);
  }),
  pan('tawa', 'Seasoned tawa', 12, (g, q) => {
    base(g, 165, 150, '#4a4542', '#2e2a29', '#151212');
    for (let r = 12; r < 260; r += 7) ring(g, 180, 180, r, r, `rgba(${r % 14 > 6 ? '255,240,220,.055' : '0,0,0,.18'})`, 2.2);
    for (let i = 0; i < 9; i++) { const x = q() * 360, y = q() * 360, r = 24 + q() * 46; oval(g, x, y, r, r * .7, rad(g, x, y, r, 'rgba(150,90,40,.16)', 'rgba(150,90,40,0)'), q() * 3); }
    speck(g, q, 160, 360, 360, ['rgba(255,235,200,.13)'], .5, 1.6);
  }),
  pan('clay', 'Terracotta clay', 20, (g, q) => {
    base(g, 150, 130, '#a9533a', '#863a27', '#4c1d13');
    speck(g, q, 900, 360, 360, ['rgba(60,16,6,.28)', 'rgba(255,190,140,.17)'], .5, 2.6);
    for (const r of [112, 146, 154]) ring(g, 180, 180, r, r, 'rgba(60,18,8,.3)', 3);
    for (const r of [115, 157]) ring(g, 180, 180, r, r, 'rgba(255,196,150,.17)', 2);
  }),
  pan('marble', 'Emerald marble', 30, (g, q) => {
    base(g, 130, 100, '#1f6253', '#12453c', '#08241f');
    for (let i = 0; i < 11; i++) { const x = q() * 360, y = q() * 360, r = 40 + q() * 70; oval(g, x, y, r, r * .45, rad(g, x, y, r, i % 2 ? 'rgba(90,180,150,.2)' : 'rgba(0,15,12,.34)', 'rgba(0,0,0,0)'), q() * 3); }
    for (let i = 0; i < 8; i++) {
      let x = -30, y = q() * 420 - 30; const p = [[x, y]];
      while (x < 390) { const nx = x + 40 + q() * 45, ny = y + q() * 70 - 27; p.push([x + q() * 40, y + q() * 60 - 30, nx, ny]); x = nx; y = ny; }
      stroke(g, p, 'rgba(190,235,215,.1)', 5 + q() * 5); stroke(g, p, i < 3 ? 'rgba(232,250,240,.42)' : 'rgba(200,238,220,.2)', .8 + q());
    }
  }),
  pan('lava', 'Lava stone', 42, (g, q) => {
    base(g, 170, 150, '#3b3237', '#2a2226', '#140f12');
    for (let i = 0; i < 330; i++) { const x = q() * 360, y = q() * 360, r = 1 + q() * q() * 7; oval(g, x, y + 1.2, r, r * .75, 'rgba(255,225,215,.12)'); oval(g, x, y, r, r * .75, 'rgba(0,0,0,.45)'); }
    for (const [x, y, dx, dy] of [[0, 62, 1, .5], [360, 250, -1, .25], [96, 360, .25, -1], [288, 0, -.15, 1], [0, 290, 1, -.35]]) {
      let X = x, Y = y; const p = [[X, Y]];
      for (let i = 0; i < 6; i++) { X += dx * 15 + q() * 18 - 9; Y += dy * 15 + q() * 18 - 9; p.push([X, Y]); }
      stroke(g, p, 'rgba(255,70,10,.13)', 16); stroke(g, p, 'rgba(255,90,20,.4)', 6); stroke(g, p, '#ff8a2a', 2);
    }
  }),
  pan('space', 'Deep space', 58, (g, q) => {
    base(g, 180, 180, '#2a1f5c', '#171241', '#070620');
    for (const [x, y, r, c] of [[80, 90, 150, '190,70,190'], [290, 260, 170, '40,130,210'], [270, 70, 100, '110,70,200'], [90, 300, 110, '30,150,170']]) oval(g, x, y, r, r * .7, rad(g, x, y, r, `rgba(${c},.34)`, `rgba(${c},0)`), -.5);
    speck(g, q, 260, 360, 360, ['rgba(255,255,255,.75)', 'rgba(170,200,255,.5)', 'rgba(255,255,255,.3)'], .4, 1.7);
    for (let i = 0; i < 9; i++) { const x = 20 + q() * 320, y = 20 + q() * 320, s = 4 + q() * 6; fill(g, [[x, y - s], [x, y, x + s, y], [x, y, x, y + s], [x, y, x - s, y], [x, y, x, y - s]], '#eaf2ff'); }
    oval(g, 304, 56, 17, 17, rad(g, 298, 50, 30, '#ffd9a8', '#c5678a', '#3b1d5c')); ring(g, 304, 56, 29, 7, 'rgba(255,214,170,.7)', 2.5, -.25, Math.PI + .25, -.35);
  }),
  pan('royal', 'Royal gold', 72, g => {
    base(g, 160, 140, '#8a1f3f', '#631230', '#300517');
    g.save(); g.translate(180, 180);
    for (let i = 0; i < 16; i++) { g.save(); g.rotate(i * TAU / 16); fill(g, [[0, -40], [34, -80, 0, -128], [-34, -80, 0, -40]], 'rgba(255,200,110,.07)'); stroke(g, [[0, -40], [34, -80, 0, -128], [-34, -80, 0, -40]], 'rgba(240,184,80,.2)', 1.5); oval(g, 0, -140, 3, 3, 'rgba(255,208,110,.4)'); g.restore(); }
    for (const r of [34, 40, 150]) ring(g, 0, 0, r, r, 'rgba(240,184,80,.25)', 1.5);
    g.restore();
    g.strokeStyle = lin(g, 0, 0, 360, 360, '#ffe9a0', '#b98320', '#ffe08a', '#96650f'); g.lineWidth = 22; g.strokeRect(0, 0, 360, 360);
    for (let i = 24; i < 360; i += 39) for (const [x, y] of [[i, 6], [i, 354], [6, i], [354, i]]) oval(g, x, y, 3.2, 3.2, rad(g, x - 1, y - 1, 5, '#fff6cc', '#a8751a'));
  }),
];

/* ---------- toppings (drawn in units of the food radius; kept to the upper part, clear of the face) ---------- */
const top = (id, name, stars, paint) => ({ id, name, stars, draw(g, cx, cy, s) { g.save(); g.translate(cx, cy); g.lineCap = g.lineJoin = 'round'; paint(g, s / 100, rnd(id)); g.restore(); } });
const T = (id, name, stars, paint) => top(id, name, stars, (g, k, q) => { g.scale(k, k); paint(g, q, k); });
const gloss = (g, x, y, rx, ry, a = .75, rot = -.5) => oval(g, x, y, rx, ry, `rgba(255,255,255,${a})`, rot);
function strawberry(g, x, y, r, rot) {
  g.save(); g.translate(x, y); g.rotate(rot); shade(g, r * .4, r * .25);
  fill(g, [[0, r * 1.15], [-r * .5, r, -r * 1.3, -r * .8, -r * .5, -r * .8], [0, -r * .95, r * .1, -r * .8], [r * 1.3, -r * .9, r * .6, r, 0, r * 1.15]], rad(g, -r * .3, -r * .3, r * 1.7, '#ff7a78', '#e8243c', '#98071f')); flat(g);
  for (const [a, b] of [[-.45, -.2], [.05, -.3], [.5, -.15], [-.25, .25], [.28, .3], [0, .7]]) oval(g, a * r, b * r, r * .06, r * .1, '#ffe08a');
  for (let i = -2; i <= 2; i++) fill(g, [[0, -r * .62], [i * r * .2, -r * 1.12, i * r * .44, -r * (.95 - Math.abs(i) * .13)], [i * r * .22, -r * .6, 0, -r * .62]], i % 2 ? '#3f9b37' : '#62bd45');
  gloss(g, -r * .42, -r * .34, r * .2, r * .12); g.restore();
}
function berry(g, x, y, r) { shade(g, r * .5, r * .3); oval(g, x, y, r, r * .95, rad(g, x - r * .3, y - r * .35, r * 1.6, '#93a9ee', '#3a4ea8', '#141d52')); flat(g); ring(g, x + r * .18, y - r * .2, r * .26, r * .2, '#151c48', r * .16); gloss(g, x - r * .4, y - r * .4, r * .2, r * .13); }
function leaf(g, x, y, l, rot) { g.save(); g.translate(x, y); g.rotate(rot); shade(g, 4, 3); fill(g, [[0, 0], [l * .3, -l * .55, l, 0], [l * .6, l * .5, 0, 0]], lin(g, 0, -l * .3, 0, l * .3, '#8ede55', '#2c8a2e')); flat(g); stroke(g, [[l * .08, 0], [l * .5, -l * .05, l * .86, 0]], 'rgba(220,255,200,.7)', 1.4); g.restore(); }
/* a glossy puddle that spills over the top and runs down in drips */
function pour(g, light, mid, dark) {
  const p = [[-62, -50], [-66, -78, -28, -83], [8, -90, 40, -80], [72, -72, 60, -52], [58, -42, 50, -42], [46, -40, 46, -26], [46, -13, 38, -13], [30, -13, 30, -27], [30, -48, 18, -48], [6, -48, 8, -36], [9, -28, 0, -28], [-9, -28, -8, -38], [-7, -52, -22, -50], [-31, -49, -30, -34], [-29, -2, -40, -2], [-51, -2, -49, -30], [-48, -46, -62, -50]];
  shade(g, 6, 5, .45); fill(g, p, lin(g, 0, -85, 0, 0, light, mid, dark)); flat(g);
  stroke(g, [[-52, -58], [-56, -73, -30, -76], [-6, -82, 14, -79]], 'rgba(255,255,255,.75)', 4.5); gloss(g, -42, -12, 2.6, 6, .7, 0); gloss(g, 37, -22, 2.2, 4.5, .7, 0); gloss(g, 34, -73, 7, 3, .6, .25);
}
const toppings = [
  T('butter', 'Butter pat', 0, g => {
    oval(g, 0, -48, 38, 18, rad(g, 0, -48, 38, 'rgba(255,214,80,.9)', 'rgba(255,190,50,.55)', 'rgba(255,190,50,0)'));
    g.translate(0, -58); g.rotate(-.12); shade(g, 7, 5);
    box(g, -24, -9, 48, 27, 8, '#e0a21c'); flat(g); box(g, -24, -17, 48, 27, 8, lin(g, -20, -17, 20, 14, '#fff8c4', '#ffdf5c', '#f9c332'));
    stroke(g, [[-16, -12], [-3, -14]], '#fffdf0', 4); gloss(g, 10, 2, 6, 2, .5, -.2);
  }),
  T('syrup', 'Maple syrup', 4, g => pour(g, '#e88a1e', '#b9560a', '#8a3704')),
  T('berries', 'Berry pile', 10, g => { strawberry(g, -27, -57, 19, -.35); strawberry(g, 17, -62, 22, .25); berry(g, -3, -46, 11); berry(g, 43, -50, 10); berry(g, -47, -43, 9); leaf(g, -5, -72, 22, -2.1); }),
  T('cream', 'Whipped cream', 16, g => {
    for (const [y, rx, ry, dx] of [[-48, 38, 17, 0], [-64, 29, 15, 3], [-79, 19, 13, -1]]) { shade(g, 6, 4, .3); oval(g, dx, y, rx, ry, lin(g, -rx, y - ry, rx * .5, y + ry, '#ffffff', '#fff6e8', '#ecd2b4')); flat(g); for (let i = -2; i <= 2; i++) stroke(g, [[dx + i * rx * .34 - 5, y - ry * .5], [dx + i * rx * .34 + 6, y, dx + i * rx * .34 + 2, y + ry * .62]], 'rgba(205,160,120,.34)', 2.4); }
    fill(g, [[-10, -84], [-6, -100, 12, -106], [4, -94, 12, -83]], '#fffaf0');
    shade(g, 4, 3); oval(g, -6, -93, 10, 10, rad(g, -9, -96, 17, '#ff8a90', '#d9102f', '#7d0016')); flat(g); stroke(g, [[-5, -101], [0, -115, 13, -117]], '#5c7a1e', 2.4); gloss(g, -10, -96, 3, 2);
  }),
  T('chutney', 'Mint chutney', 24, (g, q) => {
    shade(g, 6, 4); fill(g, [[-42, -50], [-48, -70, -20, -68], [-10, -84, 12, -72], [44, -80, 40, -58], [54, -40, 24, -42], [6, -30, -12, -40], [-40, -32, -42, -50]], rad(g, -10, -64, 62, '#b6da52', '#64992a', '#356b1a')); flat(g);
    for (let i = 0; i < 46; i++) { const a = q() * TAU, d = Math.sqrt(q()); oval(g, Math.cos(a) * d * 36, -55 + Math.sin(a) * d * 15, 1 + q() * 2.6, 1 + q() * 1.5, i % 3 ? '#2f641b' : '#dcf08a', q() * 3); }
    stroke(g, [[-26, -58], [-8, -72, 8, -58], [18, -50, 28, -60]], 'rgba(235,255,170,.6)', 5); gloss(g, -30, -61, 6, 3); leaf(g, 2, -62, 30, -2.3); leaf(g, 2, -62, 27, -.85);
  }),
  T('sprinkles', 'Sprinkles', 32, (g, q) => {
    fill(g, [[-58, -46], [-50, -82, 0, -84], [52, -82, 58, -46], [46, -34, 36, -46], [26, -30, 14, -48], [0, -36, -12, -50], [-24, -28, -34, -46], [-46, -34, -58, -46]], lin(g, 0, -84, 0, -30, '#ffc0d8', '#f4619c'));
    gloss(g, -30, -70, 13, 4, .55, -.4);
    const c = ['#fff', '#ffe04a', '#42c8ff', '#7be05a', '#b77bff', '#ff4d4d'];
    for (let i = 0; i < 38; i++) { const x = ((i * 37 % 38) / 38 - .5) * 96 + q() * 5, y = -76 + (i % 5) * 7 + q() * 5 + x * x / 190, a = q() * TAU; shade(g, 2, 1.5, .5); stroke(g, [[x, y], [x + Math.cos(a) * 7, y + Math.sin(a) * 7]], c[i % 6], 3.6); flat(g); }
  }),
  T('choco', 'Chocolate drizzle', 40, g => {
    pour(g, '#8a4a28', '#5a2a14', '#3a1608');
    const p = [[-60, -30], [-40, -84, -28, -52], [-18, -28, -4, -68], [8, -94, 18, -52], [28, -32, 40, -66], [48, -80, 62, -40]];
    shade(g, 3, 3); stroke(g, p, '#4a1f0e', 6); flat(g); stroke(g, p, 'rgba(255,200,160,.45)', 1.6);
  }),
  T('saffron', 'Saffron pistachio', 50, (g, q) => {
    for (let i = 0; i < 26; i++) { const x = q() * 96 - 48, y = -68 + q() * 30 + x * x / 200; g.save(); g.translate(x, y); g.rotate(q() * 6); shade(g, 2, 2); fill(g, [[-6, 0], [-2, -5, 6, -1], [1, 5, -6, 0]], i % 3 ? '#9bc63b' : '#d6e872'); flat(g); g.restore(); }
    for (let i = 0; i < 17; i++) { const x = q() * 90 - 45, y = -68 + q() * 30 + x * x / 200, a = q() * 6, p = [[x, y], [x + Math.cos(a) * 8, y + Math.sin(a + 1) * 8, x + Math.cos(a) * 15, y + Math.sin(a) * 9]]; stroke(g, p, '#b81410', 3); oval(g, p[1][2], p[1][3], 2.4, 2.4, '#ff7a14'); }
    for (const [x, y, a] of [[-22, -62, -.5], [24, -56, .8]]) { shade(g, 4, 3); oval(g, x, y, 14, 8, rad(g, x - 4, y - 3, 20, '#fff6dc', '#e8c88c', '#a9743c'), a); flat(g); stroke(g, [[x - 8 * Math.cos(a), y - 8 * Math.sin(a)], [x + 8 * Math.cos(a), y + 8 * Math.sin(a)]], 'rgba(140,90,40,.5)', 1.3); }
  }),
  T('goldleaf', 'Gold leaf', 66, (g, q) => {
    for (const [x, y, r] of [[-24, -62, 21], [20, -66, 18], [2, -46, 14], [42, -45, 9], [-49, -43, 8], [0, -80, 7]]) {
      const p = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, d = r * (.6 + q() * .55); p.push([x + Math.cos(a) * d, y + Math.sin(a) * d * .75]); }
      shade(g, 4, 2.5); fill(g, p, lin(g, x - r, y - r, x + r, y + r, '#fff7b8', '#f2bd2c', '#ffe680', '#c8890c', '#ffdf66')); flat(g);
      stroke(g, [p[0], [x, y], p[4]], 'rgba(140,90,0,.45)', 1); stroke(g, [p[2], [x, y], p[7]], 'rgba(255,255,230,.8)', 1.2);
    }
    for (const [x, y, s] of [[-40, -76, 9], [34, -76, 7], [12, -56, 5]]) fill(g, [[x, y - s], [x, y, x + s, y], [x, y, x, y + s], [x, y, x - s, y], [x, y, x, y - s]], '#fffdf0');
  }),
  T('crown', 'Jewel crown', 85, g => {
    g.translate(2, -88); g.rotate(.1); shade(g, 8, 6, .5);
    fill(g, [[-37, 17], [-44, -20], [-20, -2], [0, -31], [20, -2], [44, -20], [37, 17], [0, 25, -37, 17]], lin(g, -40, -30, 40, 25, '#fff3a6', '#ffc62e', '#c9810c', '#ffd850')); flat(g);
    stroke(g, [[-36, 9], [0, 17, 36, 9]], '#a86a08', 3);
    for (const [x, y] of [[-44, -22], [0, -33], [44, -22]]) { oval(g, x, y, 6, 6, rad(g, x - 2, y - 2, 9, '#fff8d0', '#e5a114')); }
    for (const [x, y, c] of [[0, 2, '#e8214a'], [-22, 8, '#2bb7e8'], [22, 8, '#3fc45c']]) { oval(g, x, y, 6.5, 7.5, c); gloss(g, x - 2, y - 3, 2.4, 1.6, .9); }
  }),
];

/* ---------- faces: eyes at x = ±25, mouth near y = 20, in units of s/100 ---------- */
const DARK = '#40190a', LIGHT = '#fbe9cb';
/* every ink stroke has a cream halo that strengthens as the food burns darker */
function ink(g, pts, w, m, color = DARK) { stroke(g, pts, `rgba(255,236,200,${1 - clamp((m - .2) / .5) * .92})`, w + 4); stroke(g, pts, color, w); }
/* mouth: corners and belly move smoothly with mood; above .55 it opens into a laugh */
function mouth(g, m, y = 20, w = 16, color = DARK) {
  const c = (m - .45) * 22, open = clamp((m - .55) / .45) * 17, yc = y - c * .4;
  const p = [[-w, yc], [0, yc + c * 1.3, w, yc]];
  if (open > 1) { const q = [...p, [w * .75, yc + c * .65 + open * 1.5, 0, yc + c * .65 + open], [-w * .75, yc + c * .65 + open * 1.5, -w, yc]]; fill(g, q, '#6d1f16'); g.save(); path(g, q); g.clip(); oval(g, 0, yc + c * .65 + open, w * .55, open * .45, '#ff7a7a'); g.restore(); ink(g, q, 4.2, m, color); }
  else ink(g, p, 4.8, m, color);
}
function eye(g, x, y, r, m, open = 1) {
  oval(g, x, y, r + 2, r * 1.25 * open + 2, `rgba(255,236,200,${1 - clamp((m - .2) / .5)})`);
  oval(g, x, y, r, r * 1.25 * open, '#371405'); if (open > .4) { gloss(g, x - r * .3, y - r * .45 * open, r * .36, r * .38 * open, 1, 0); gloss(g, x + r * .34, y + r * .45 * open, r * .16, r * .16, .9, 0); }
}
function cheeks(g, m, x = 43, y = 11) { const a = clamp((m - .4) * 1.7) * .5; for (const d of [-1, 1]) oval(g, d * x, y, 10, 6, `rgba(236,62,96,${a})`); }
function brows(g, m, y = -26, color = DARK) { if (m > .72) return; const t = (.55 - m) * 16; for (const d of [-1, 1]) ink(g, [[d * 15, y - t * .7], [d * 33, y + t * .5]], 4, m, color); }
function tear(g, m, x = 45, y = -12) { const a = clamp((.4 - m) * 3.5); if (!a) return; g.globalAlpha = a; fill(g, [[x, y - 9], [x + 11, y + 6, x, y + 9], [x - 11, y + 6, x, y - 9]], '#8fd4ff'); gloss(g, x - 2, y + 2, 2, 3); g.globalAlpha = 1; }
/* shared eyes: happy arcs, round eyes, or crosses as mood drops */
function eyes(g, m, y = -6) {
  for (const d of [-1, 1]) { const x = d * 25;
    if (m >= .82) ink(g, [[x - 10, y + 4], [x, y - 11, x + 10, y + 4]], 5, m);
    else if (m < .18) { ink(g, [[x - 7, y - 7], [x + 7, y + 7]], 4.6, m); ink(g, [[x + 7, y - 7], [x - 7, y + 7]], 4.6, m); }
    else eye(g, x, y, 7.4, m, .55 + clamp(m * 1.6) * .45);
  }
}
const F = (id, name, stars, paint) => ({ id, name, stars, draw(g, cx, cy, s, mood = 1) { g.save(); g.translate(cx, cy); g.scale(s / 100, s / 100); g.lineCap = g.lineJoin = 'round'; paint(g, clamp(mood)); g.restore(); } });
const faces = [
  F('classic', 'Sunny', 0, (g, m) => { cheeks(g, m); eyes(g, m); brows(g, m); mouth(g, m); tear(g, m); }),
  F('sleepy', 'Sleepyhead', 8, (g, m) => {
    cheeks(g, m);
    for (const d of [-1, 1]) { const x = d * 25; if (m > .7) ink(g, [[x - 10, -6], [x, 4, x + 10, -6]], 4.6, m); else { eye(g, x, -3, 7, m, .6); ink(g, [[x - 11, -6], [x + 11, -6]], 4.6, m); } ink(g, [[x - 10, -21 + (m < .5 ? -d * d * 2 : 0)], [x, -26, x + 10, -21]], 3, m); }
    mouth(g, m, 22, 11);
    oval(g, 17, 27 + m * 2, 6, 7.5, 'rgba(175,225,255,.75)'); gloss(g, 15, 24, 1.6, 2);
    for (const [x, y, z] of [[40, -30, 8], [53, -45, 11]]) { ink(g, [[x - z / 2, y - z / 2], [x + z / 2, y - z / 2], [x - z / 2, y + z / 2], [x + z / 2, y + z / 2]], 3, m); }
  }),
  F('shades', 'Too cool', 18, (g, m) => {
    cheeks(g, m, 46, 18); mouth(g, m, 24, 15); tear(g, m, 52, 8);
    const slip = (1 - m) * 9; g.save(); g.translate(0, slip); g.rotate((1 - m) * -.13);
    stroke(g, [[-10, -10], [0, -16, 10, -10]], '#14101a', 5); stroke(g, [[-46, -10], [-58, -16]], '#14101a', 5); stroke(g, [[46, -10], [58, -16]], '#14101a', 5);
    for (const d of [-1, 1]) { g.save(); g.scale(d, 1); shade(g, 5, 3); const p = [[6, -17], [48, -19], [50, 8, 30, 11], [8, 12, 6, -17]]; fill(g, p, lin(g, 6, -19, 46, 12, '#6b5b86', '#1c1530', '#0b0812')); flat(g); stroke(g, p, '#14101a', 3.5); stroke(g, [[14, -12], [26, -12]], 'rgba(255,255,255,.8)', 3.5); stroke(g, [[15, -5], [19, -5]], 'rgba(255,255,255,.6)', 3); g.restore(); }
    g.restore(); if (m < .6) brows(g, m, -29 + slip * .3);
  }),
  F('moustache', 'Grand moustache', 28, (g, m) => {
    cheeks(g, m, 46, 4); eyes(g, m, -13); brows(g, m, -31); mouth(g, m, 29, 12); tear(g, m, 48, -20);
    const lift = (m - .5) * 20;
    for (const d of [-1, 1]) { g.save(); g.scale(d, 1); const p = [[0, 7], [12, -1, 24, 10], [36, 20, 48, 9 - lift * .5], [58, 3 - lift, 53, -3 - lift], [70, 0 - lift, 60, 15 - lift * .6], [44, 34 - lift * .3, 22, 24], [8, 18, 0, 19]];
      shade(g, 4, 3); fill(g, p, lin(g, 0, 0, 0, 28, '#6b3a1c', '#2a1106')); flat(g); stroke(g, p, `rgba(255,236,200,${.9 - m * .7})`, 1.8); stroke(g, [[7, 10], [20, 8, 34, 19]], 'rgba(255,205,150,.4)', 2.4); g.restore(); }
  }),
  F('cat', 'Kitty', 36, (g, m) => {
    const droop = (1 - m) * 18;
    for (const d of [-1, 1]) { g.save(); g.scale(d, 1); const p = [[20, -42], [44 + droop * .7, -76 + droop], [52, -28]]; shade(g, 4, 2); fill(g, p, '#8a4a22'); flat(g); stroke(g, [...p, [20, -42]], 'rgba(255,236,200,.8)', 2.5); fill(g, [[28, -42], [43 + droop * .6, -66 + droop * .9], [46, -33]], '#ff9aaa');
      for (const [a, b] of [[10, -2], [20, 17], [30, 35]]) ink(g, [[35, a + 8], [50, a + 6, 66, b + (.5 - m) * 14]], 2.6, m); g.restore(); }
    cheeks(g, m, 36, 14); tear(g, m, 46, -8);
    for (const d of [-1, 1]) { const x = d * 25; if (m > .85) ink(g, [[x - 10, -3], [x, -16, x + 10, -3]], 5, m); else { oval(g, x, -7, 11, 11, rad(g, x, -9, 14, '#eaff7a', '#6fbf35')); ring(g, x, -7, 11, 11, DARK, 3); oval(g, x, -7, 2 + (1 - m) * 4.5, 8.5, '#1c0c04'); gloss(g, x - 4, -11, 2.8, 2.8); } }
    brows(g, m, -27);
    fill(g, [[-7, 8], [0, 4, 7, 8], [4, 15, 0, 16], [-4, 15, -7, 8]], '#e8607a'); gloss(g, -2.5, 9, 2.4, 1.6);
    const c = (m - .45) * 16; for (const d of [-1, 1]) ink(g, [[0, 16], [0, 21], [d * 6, 27 + c * .7, d * 17, 23 - c * .5]], 3.8, m);
    if (m > .7) { oval(g, 0, 29, 5.5, (m - .7) * 26, '#ff7a86'); }
  }),
  F('robot', 'Robo-chef', 46, (g, m) => {
    const led = m > .6 ? '#6dffc4' : m > .3 ? '#ffd24a' : '#ff6a5a';
    stroke(g, [[0, -34], [(1 - m) * 9, -54]], '#8d99ab', 5); oval(g, (1 - m) * 9, -57, 7, 7, led); gloss(g, (1 - m) * 9 - 2, -59, 2.4, 2);
    shade(g, 6, 4); box(g, -49, -36, 98, 77, 22, lin(g, -30, -36, 30, 41, '#eef4fa', '#aab8cc', '#6f7d96')); flat(g); box(g, -41, -29, 82, 63, 16, lin(g, 0, -29, 0, 34, '#111a30', '#253252'));
    for (const d of [-1, 1]) { const x = d * 19; oval(g, d * 50, 0, 7, 11, '#8d99ab'); g.shadowColor = led; g.shadowBlur = 8;
      if (m >= .82) stroke(g, [[x - 9, -5], [x, -17, x + 9, -5]], led, 6); else if (m < .18) { stroke(g, [[x - 7, -16], [x + 7, -2]], led, 5); stroke(g, [[x + 7, -16], [x - 7, -2]], led, 5); } else box(g, x - 8, -9 - (4 + m * 8) / 2 - 2, 16, 4 + m * 12, 5, led);
      flat(g); }
    g.shadowColor = led; g.shadowBlur = 8; const c = (m - .45) * 20;
    for (let i = -3; i <= 3; i++) box(g, i * 8 - 3, 16 + c * (.5 - i * i / 9) - 3, 6, 6, 2, led);
    flat(g); gloss(g, -27, -21, 9, 3.5, .25);
  }),
  F('chef', 'Grumpy chef', 60, (g, m) => {
    shade(g, 5, 3);
    for (const [x, y, r] of [[-22, -60, 18], [22, -60, 18], [0, -68, 23]]) oval(g, x, y, r, r, rad(g, x - 6, y - 8, r * 1.8, '#ffffff', '#f4ece2', '#c9bcae'));
    flat(g); box(g, -30, -54, 60, 24, 5, lin(g, -30, -54, 30, -30, '#ffffff', '#ded3c6')); for (const x of [-15, 0, 15]) stroke(g, [[x, -49], [x, -36]], 'rgba(150,125,100,.35)', 2.5);
    cheeks(g, m, 44, 14);
    for (const d of [-1, 1]) { const x = d * 24; if (m > .86) ink(g, [[x - 10, -3], [x, -15, x + 10, -3]], 5, m); else eye(g, x, -6, 6.8, m, .8); const t = (1 - m) * 11 - 2; ink(g, [[d * 9, -18 + t * .5], [d * 38, -20 - t * .5]], 8, m); }
    mouth(g, m * .92 + .04, 27, 15); tear(g, m, 47, -3);
    for (const d of [-1, 1]) fill(g, [[0, 13], [d * 8, 6, d * 22, 14 + (.5 - m) * 8], [d * 12, 22, 0, 16]], '#4a220e');
  }),
  F('royal', 'Starstruck royal', 76, (g, m) => {
    shade(g, 4, 3); fill(g, [[-26, -40], [-31, -66], [-13, -53], [0, -73], [13, -53], [31, -66], [26, -40]], lin(g, -30, -70, 30, -40, '#fff3a6', '#ffc22a', '#c67d08')); flat(g); oval(g, 0, -48, 5, 6, '#e8214a'); gloss(g, -1.5, -50, 1.6, 2);
    cheeks(g, m, 44, 13);
    for (const d of [-1, 1]) { const x = d * 25;
      if (m < .6) { eye(g, x, -6, 8, m, .6 + m * .6); ink(g, [[x - d * 10, -15 - (.6 - m) * 6], [x + d * 11, -14]], 4.2, m); }
      else { const r = 9 + (m - .6) * 17, p = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU - Math.PI / 2, v = i % 2 ? r * .48 : r; p.push([x + Math.cos(a) * v, -5 + Math.sin(a) * v]); } fill(g, p, '#ffd83a'); stroke(g, p, DARK, 3.4); gloss(g, x - 2.5, -8, 2.6, 2.6); } }
    mouth(g, m, 22, 17); tear(g, m);
  }),
];

/* ---------- backdrops (designed 390 wide; height follows the canvas) ---------- */
const B = (id, name, paint) => ({ id, name, draw(g, w, h) { g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip(); const k = w / 390; g.scale(k, k); paint(g, h / k, rnd(id));
  g.fillStyle = rad(g, 195, h / k * .45, h / k * .72, 'rgba(20,8,4,0)', 'rgba(20,8,4,0)', 'rgba(20,8,4,.45)'); g.fillRect(0, 0, 390, h / k); g.restore(); } });
const wash = (g, H, ...c) => { g.fillStyle = lin(g, 0, 0, 0, H, ...c); g.fillRect(0, 0, 390, H); };
const glow = (g, x, y, r, c, a) => oval(g, x, y, r, r, rad(g, x, y, r, `rgba(${c},${a})`, `rgba(${c},0)`));
function planks(g, q, y0, H, colors, w = 65) { for (let x = 0, i = 0; x < 390; x += w, i++) { g.fillStyle = colors[i % colors.length]; g.fillRect(x, y0, w, H - y0);
    for (let j = 0; j < 7; j++) { const gx = x + 6 + q() * (w - 12), a = y0 + q() * (H - y0); stroke(g, [[gx, a], [gx + q() * 10 - 5, a + 60, gx + q() * 6 - 3, a + 90 + q() * 150]], 'rgba(40,16,4,.2)', 1 + q() * 1.4); }
    g.fillStyle = 'rgba(30,10,0,.4)'; g.fillRect(x, y0, 2, H - y0); g.fillStyle = 'rgba(255,230,190,.1)'; g.fillRect(x + 2, y0, 1.5, H - y0); } }
function jar(g, x, y, w, h, body, lid) { oval(g, x, y + 2, w * .62, 5, 'rgba(0,0,0,.28)'); box(g, x - w / 2, y - h, w, h, w * .28, lin(g, x - w / 2, 0, x + w / 2, 0, body[0], body[1], body[0])); box(g, x - w * .36, y - h - 7, w * .72, 10, 3, lid); box(g, x - w * .32, y - h + 8, 4, h - 20, 2, 'rgba(255,255,255,.3)'); }
function shelf(g, y, x, w, c = '#5a3620') { g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x, y + 9, w, 7); box(g, x, y, w, 11, 3, c); g.fillStyle = 'rgba(255,230,200,.2)'; g.fillRect(x + 3, y + 1, w - 6, 2); }
function tiles(g, H, s, a, b) { for (let y = 0; y < H; y += s) for (let x = 0; x < 390; x += s) { box(g, x + 1, y + 1, s - 2, s - 2, 5, (x / s + y / s) % 2 ? a : b); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x + 6, y + 4, s - 12, 2.5); } }
const backdrops = [
  B('breakfast', 'Breakfast counter', (g, H, q) => {
    planks(g, q, 0, H, ['#96613a', '#8a5530', '#9c6840', '#855230']);
    glow(g, 70, 40, 300, '255,225,160', .28);
    // checked cloth along the foot
    const y = H - 90; g.fillStyle = '#d9c7ae'; g.fillRect(0, y, 390, 90); for (let x = 0; x < 390; x += 30) { g.fillStyle = 'rgba(160,60,55,.45)'; g.fillRect(x, y, 15, 90); } for (let j = 0; j < 90; j += 30) { g.fillStyle = 'rgba(160,60,55,.45)'; g.fillRect(0, y + j, 390, 15); }
    g.fillStyle = 'rgba(40,14,4,.3)'; g.fillRect(0, y - 7, 390, 7); g.fillStyle = 'rgba(40,16,8,.28)'; g.fillRect(0, y, 390, 90);
  }),
  B('indian', 'Indian home kitchen', (g, H, q) => {
    g.fillStyle = '#4f726a'; g.fillRect(0, 0, 390, H); tiles(g, H, 55, '#5b837a', '#527770'); glow(g, 200, 0, 340, '255,220,160', .2);
    const s = Math.max(96, H * .14); shelf(g, s, 14, 362);
    for (const [x, w, h, c] of [[46, 34, 46, '#c98a3a'], [90, 34, 46, '#a84832'], [134, 34, 46, '#b9a15a'], [312, 44, 34, '#8a6a48'], [354, 28, 52, '#5f7a3c']]) jar(g, x, s, w, h, ['rgba(215,235,230,.42)', c], '#8c5a34');
    for (const [x, r] of [[200, 24], [250, 18]]) { oval(g, x, s - r * .8, r, r * .82, rad(g, x - r * .4, s - r * 1.2, r * 1.8, '#f0c98a', '#a86a2e', '#5c3412')); box(g, x - r * .55, s - r * 1.75, r * 1.1, 7, 3, '#b4773a'); }
    const y = H - 92; g.fillStyle = lin(g, 0, y, 0, H, '#6e4a37', '#452b20'); g.fillRect(0, y, 390, 92); g.fillStyle = '#c9a98a'; g.fillRect(0, y, 390, 8); speck2(g, q, 130, y + 12, 78);
    for (const [x, c] of [[34, '#a92f1c'], [78, '#c78a18'], [356, '#5a7a2a']]) { oval(g, x, H - 40, 22, 10, '#b98a4a'); oval(g, x, H - 44, 19, 8, '#8a5a28'); oval(g, x, H - 47, 15, 8, c); }
  }),
  B('seaside', 'Seaside cafe', (g, H, q) => {
    const sea = H * .26; wash(g, H, '#3f6f9e', '#7d8fae', '#c99a86'); g.fillStyle = lin(g, 0, sea, 0, H * .5, '#3a7e8c', '#1f4c63'); g.fillRect(0, sea, 390, H - sea);
    glow(g, 290, sea, 130, '255,215,150', .55); g.fillStyle = '#eec08a'; g.beginPath(); g.arc(290, sea, 32, Math.PI, TAU); g.fill();
    for (let i = 0; i < 46; i++) { const y = sea + 5 + q() * H * .22, x = i % 3 ? q() * 390 : 260 + q() * 60; stroke(g, [[x, y], [x + 8 + q() * 22, y]], i % 3 ? 'rgba(200,235,240,.22)' : 'rgba(255,220,160,.55)', 2); }
    for (const [x, y] of [[80, sea * .55], [108, sea * .47]]) stroke(g, [[x - 9, y], [x - 4, y - 6, x, y], [x + 4, y - 6, x + 9, y]], 'rgba(255,255,255,.6)', 2);
    const t = H * .5; planks(g, q, t, H, ['#7d8f8c', '#72847f', '#879793'], 78); g.fillStyle = lin(g, 0, t, 0, t + 16, '#e8d9c0', '#8a7560'); g.fillRect(0, t, 390, 14);
    for (let x = 0; x < 390; x += 39) fill(g, [[x, 0], [x + 39, 0], [x + 39, 34], [x + 19.5, 56, x, 34]], x / 39 % 2 ? '#cfc0a8' : '#a9524a');
  }),
  B('street', 'Night street stall', (g, H, q) => {
    wash(g, H, '#141230', '#2b1d44', '#3a1f30');
    for (let i = 0; i < 60; i++) oval(g, q() * 390, q() * H * .4, .8, .8, 'rgba(255,255,255,.45)');
    for (let x = -10; x < 390; x += 56) { const bh = 70 + q() * 110, y = H * .62 - bh; g.fillStyle = '#1b1534'; g.fillRect(x, y, 52, H - y); for (let a = 8; a < 44; a += 13) for (let b = 12; b < bh - 10; b += 18) if (q() > .6) { g.fillStyle = 'rgba(255,200,110,.45)'; g.fillRect(x + a, y + b, 6, 8); } }
    for (let i = 0; i < 22; i++) glow(g, q() * 390, H * .38 + q() * H * .3, 9 + q() * 16, ['255,180,80', '255,90,120', '90,200,220'][i % 3], .38);
    const c = H - 110; glow(g, 195, c, 260, '255,150,60', .34); planks(g, q, c, H, ['#5a2e22', '#4e271d'], 49); box(g, -5, c - 8, 400, 16, 4, '#a8703c');
    for (const [y, sag] of [[78, 34], [118, 22]]) { stroke(g, [[-5, y - 30], [195, y + sag * 2 - 30, 395, y - 30]], '#0c0a18', 2); for (let i = 1; i < 10; i++) { const t = i / 10, x = -5 + 400 * t, yy = y - 30 + 4 * t * (1 - t) * sag + 6; glow(g, x, yy, 19, '255,205,110', .55); oval(g, x, yy, 4.5, 6, '#ffdf9a'); } }
    for (let x = 0; x < 390; x += 49) fill(g, [[x, 0], [x + 49, 0], [x + 49, 25], [x + 24.5, 45, x, 25]], x / 49 % 2 ? '#b08a3c' : '#8e2f3c');
  }),
  B('palace', 'Royal palace kitchen', (g, H) => {
    wash(g, H, '#4a1c38', '#5c2338', '#38132a');
    for (let y = 30, r = 0; y < H; y += 46, r++) for (let x = r % 2 * 32; x < 420; x += 64) { fill(g, [[x, y - 11], [x + 8, y], [x, y + 11], [x - 8, y]], 'rgba(240,190,100,.13)'); oval(g, x + 32, y, 2, 2, 'rgba(240,190,100,.2)'); }
    const base = H - 96;
    for (const x of [65, 195, 325]) { const a = [[x - 52, base], [x - 52, H * .3], [x - 56, H * .22, x - 26, H * .19], [x - 6, H * .18, x, H * .13], [x + 6, H * .18, x + 26, H * .19], [x + 56, H * .22, x + 52, H * .3], [x + 52, base]];
      fill(g, a, lin(g, 0, H * .13, 0, base, '#1e2a4e', '#4a2a48', '#7a3c34')); stroke(g, a, '#b8863a', 6); stroke(g, a, 'rgba(255,230,160,.5)', 1.6); }
    for (const x of [0, 130, 260, 390]) { box(g, x - 11, H * .29, 22, base - H * .29, 3, lin(g, x - 11, 0, x + 11, 0, '#8a6a58', '#d8bfa0', '#7a5a4c')); box(g, x - 17, H * .29, 34, 13, 3, '#c09448'); box(g, x - 17, base - 13, 34, 13, 3, '#c09448'); glow(g, x, H * .29 - 14, 34, '255,190,90', .55); oval(g, x, H * .29 - 14, 3.5, 8, '#ffe3a0'); }
    g.fillStyle = lin(g, 0, base, 0, H, '#8d6f66', '#4c3540'); g.fillRect(0, base, 390, 96); box(g, -5, base - 4, 400, 10, 3, '#c49a4c');
    for (let x = -20; x < 410; x += 52) { fill(g, [[x, base + 52], [x + 26, base + 30], [x + 52, base + 52], [x + 26, base + 74]], 'rgba(255,220,180,.13)'); }
  }),
];
function speck2(g, q, n, y, h) { for (let i = 0; i < n; i++) oval(g, q() * 390, y + q() * h, 1 + q(), 1, i % 2 ? 'rgba(255,225,190,.14)' : 'rgba(0,0,0,.2)'); }

window.EXTRAS = { pans, toppings, faces, backdrops, ready: Promise.resolve() };
})();
