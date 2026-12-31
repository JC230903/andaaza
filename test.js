// node test.js  (Playwright + Chromium)
const path = require('path'), fs = require('fs'), assert = require('assert');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/node-tools/node_modules/playwright'); }
const FILE = 'file://' + path.join(__dirname, 'index.html');
const IN = 'Asia/Kolkata', OUT = 'Europe/London';
const SHOTS = path.join(__dirname, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });
const errors = [], requests = [];

async function open(browser, opts = {}, url = FILE, init) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, timezoneId: IN, ...opts });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) requests.push(r.url()); });
  await page.goto(url);
  return { ctx, page };
}
const shot = (page, n) => page.screenshot({ path: path.join(SHOTS, n + '.png') });
const params = (page, date) => page.evaluate(d => { const A = window.Andaaza; return A.puzzle(d || A.istDate()); }, date);
// shift the page's clock to another IST date
const onDate = date => `(() => { const real = Date.now, off = Date.parse('${date}T12:00:00+05:30') - real(); Date.now = () => real() + off; })()`;
const realToday = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
// hand-drawn test shapes on a 360 board
function shape(kind, R = 110, cx = 180, cy = 180) {
  const pts = [], N = 90;
  for (let i = 0; i <= N; i++) {
    const a = i / N * 2 * Math.PI;
    let r = R;
    if (kind === 'wobbly') r = R * (1 + .04 * Math.sin(2 * a + 1) + .03 * Math.sin(3 * a + 2) + .008 * Math.sin(17 * a));
    if (kind === 'square') r = R / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    if (kind === 'egg') r = R * (1 + .09 * Math.cos(2 * a));
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}
async function stroke(page, t, pts) {
  await t('touchStart', ...await toPage(page, ...pts[0]));
  for (const p of pts.slice(1)) await t('touchMove', ...await toPage(page, ...p));
  await t('touchEnd');
}
async function toPage(page, x, y) {
  const b = await page.$eval('#board', c => { const r = c.getBoundingClientRect(); return { x: r.x + c.clientLeft, y: r.y + c.clientTop, w: c.clientWidth }; });
  return [b.x + x * b.w / 360, b.y + y * b.w / 360];
}
// Real touch events through CDP, so hold and drag behave as on a phone.
async function touch(page) {
  const cdp = await page.context().newCDPSession(page);
  return (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
}
const center = async (page, sel) => { const b = await page.locator(sel).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
// waits for the count-up to land on the saved score
const pts = async page => {
  await page.waitForFunction(() => { const e = document.querySelector('#pts'); return e && e.textContent === '+' + e.dataset.s; });
  await page.waitForTimeout(1600);
  assert.ok((await page.textContent('#verdict')).length > 10);
  await noScroll(page);
  return +(await page.getAttribute('#pts', 'data-s'));
};
const nextRound = async page => { await page.waitForTimeout(450); await page.getByRole('button', { name: /Next round|See my score/ }).tap(); };
const noScroll = async page => assert.ok(await page.$eval('#app', a => a.scrollHeight - a.clientHeight <= 1 && a.scrollTop === 0), 'play screen should fit');

// plays one round accurately
const ROUND = {
  async chai(page, t, P) {
    const c = P.chai, vol = h => c.bottom * h + (c.top - c.bottom) * h * h / 2;
    const xy = await center(page, '#pour');
    await t('touchStart', ...xy); await page.waitForTimeout(vol(c.want) / vol(1) / c.rate * 1000); await t('touchEnd');
  },
  async barfi(page, t, P) {
    const b = P.barfi, x = 16 + (328 - b.width) * b.offset + b.width * b.want;
    await t('touchStart', ...await toPage(page, 40, 200));
    for (let i = 1; i <= 8; i++) await t('touchMove', ...await toPage(page, 40 + (x - 40) * i / 8, 200));
    await t('touchEnd');
    await page.locator('#cut').tap();
  },
  async laddoo(page, t, P, snap) {
    await page.locator('#ready').tap(); await page.waitForTimeout(300); await snap('flash');
    await page.locator('#guess').waitFor(); await snap('guess');
    await page.locator('#guess').fill(String(P.laddoo.want)); await page.locator('#lock').tap();
  },
  async cooker(page, t, P, snap) {
    let xy = await center(page, '#timer');
    const t0 = Date.now();
    await t('touchStart', ...xy); await t('touchEnd');
    await page.waitForTimeout(1200); await snap('running');
    await page.waitForTimeout(P.cooker.want * 1000 - (Date.now() - t0) - 30);
    xy = await center(page, '#timer');
    await t('touchStart', ...xy); await t('touchEnd');
  },
  async puri(page, t, P) { await t('touchStart', ...await toPage(page, P.puri.x, P.puri.y)); await t('touchEnd'); },
  async haldi(page, t, P, snap) {
    await page.locator('#ready').tap(); await page.waitForTimeout(300); await snap('flash');
    await page.locator('#mix0').waitFor();
    assert.ok(await page.locator('#lock').isDisabled());
    for (let i = 0; i < 3; i++) await page.locator('#mix' + i).fill(String(P.haldi.want[i]));
    await noScroll(page); await snap('mix');
    await page.locator('#lock').tap();
  },
  async rangoli(page, t, P) { await t('touchStart', ...await toPage(page, P.rangoli.mx, P.rangoli.my)); await t('touchEnd'); },
  async roti(page, t) { await stroke(page, t, shape('circle')); }
};
async function playRound(page, t, P, kind, snap = async () => {}) {
  await noScroll(page);
  await snap('');
  await ROUND[kind](page, t, P, snap);
  const s = await pts(page);
  await snap('reveal');
  return s;
}
async function play(page, date, prefix) {
  const P = await params(page, date), t = await touch(page), scores = [];
  for (const kind of P.set) {
    scores.push(await playRound(page, t, P, kind, async n => { if (prefix) await shot(page, prefix + kind + (n ? '-' + n : '')); }));
    await nextRound(page);
  }
  return scores;
}

const hashOf = u => u.slice(u.indexOf('#'));
const waText = async page => decodeURIComponent((await page.getAttribute('#wa', 'href')).split('?text=')[1]);
const linkIn = async page => (await waText(page)).match(/file:\S+/)[0];
const png = async page => {
  await page.waitForFunction(() => { const i = document.querySelector('#card'); return i && i.getAttribute('src') && i.complete && i.naturalWidth; });
  return Buffer.from((await page.getAttribute('#card', 'src')).split(',')[1], 'base64');
};
const saveCard = async (page, n) => fs.writeFileSync(path.join(SHOTS, n + '.png'), await png(page));
// draws on the opening screen and waits for the cooking to finish
async function drawOne(page, pts_, holdShot) {
  const t = await touch(page);
  if (holdShot) {
    await t('touchStart', ...await toPage(page, ...pts_[0]));
    for (const p of pts_.slice(1, 60)) await t('touchMove', ...await toPage(page, ...p));
    await shot(page, holdShot);
    for (const p of pts_.slice(60)) await t('touchMove', ...await toPage(page, ...p));
    await t('touchEnd');
  } else await stroke(page, t, pts_);
  await page.waitForFunction(() => { const e = document.querySelector('#pts'); return e && e.textContent === e.dataset.s; });
  const score = await page.getAttribute('#pts', 'data-s');
  assert.ok(/^\d{1,3}\.\d$/.test(score), 'one decimal: ' + score);
  await page.waitForTimeout(2500);
  return +score;
}
const bad = () => Array.from({ length: 91 }, (_, i) => { const a = i / 90 * 2 * Math.PI, r = 118 * (1 + .22 * Math.sin(2 * a + 1) + .14 * Math.sin(3 * a + 2) + .06 * Math.sin(5 * a)); return [180 + r * Math.cos(a), 180 + r * Math.sin(a)]; });
const fair = () => Array.from({ length: 91 }, (_, i) => { const a = i / 90 * 2 * Math.PI, r = 115 * (1 + .05 * Math.sin(2 * a + 1) + .03 * Math.sin(3 * a + 2)); return [180 + r * Math.cos(a), 180 + r * Math.sin(a)]; });
const great = () => Array.from({ length: 91 }, (_, i) => { const a = i / 90 * 2 * Math.PI, r = 125 * (1 + .012 * Math.sin(2 * a + 1) + .008 * Math.sin(3 * a)); return [180 + r * Math.cos(a), 180 + r * Math.sin(a)]; });
const inView = async (page, sel) => { const b = await page.locator(sel).boundingBox(), h = page.viewportSize().height; assert.ok(b && b.y >= 0 && b.y + b.height <= h, sel + ' visible without scrolling ' + JSON.stringify(b)); };

/* ---------- Kitchen Journey, book, Rush hour ---------- */
const SIM = require('./sim.js'), S = SIM.load();
// seed once per tab: on a reload, only what the game itself saved may be there
const saveState = o => `if (location.protocol === 'file:' && window.name !== 'seeded') { localStorage.setItem('andaaza:save', ${JSON.stringify(JSON.stringify(o))}); window.name = 'seeded'; }`;
const upTo = (n, stars = 2, more = {}) => ({ v: 1, s: Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, stars])), k: {}, f: {}, c: {}, e: {}, r: 0, ...more });
const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem('andaaza:save')));
const oneStrong = async page => assert.strictEqual(await page.locator('#app button.b:not(.plain):visible, #app a.btn:not(.plain):not(.hide):visible').count(), 1, 'one strong button');
const noOverflow = async (page, what) => { const o = await page.$eval('#app', a => a.scrollHeight - a.clientHeight); assert.ok(o <= 1, what + ' scrolls by ' + o); };
// a careful thumb's strokes for a level
// each point is a slow round trip on a busy machine: a thumb on the clock or a turning pan must still take about 2 s
const brisk = (pts, twist) => twist === 'time' || twist === 'turn' ? pts.filter((p, i) => i % 3 === 0 || i === pts.length - 1) : pts;
function strokesFor(L, skill = SIM.SKILL.careful) {
  const t = L.twist, make = (x, y, size) => brisk(SIM.human(L.shape, skill, x, y, size), t);
  if (t === 'twins') return [make(180, 180, 135), make(180, 180, 135)];
  if (t === 'ring') return [make(180, 182, 236)];
  if (t === 'avoid') return [make(180, L.shape === 'circle' ? 180 : 178, L.shape === 'circle' ? 215 : 255)];
  return [make(180, 180, t === 'size' ? S.WIDTH : 240)];
}
async function playLevel(page, L, strokes) {
  const t = await touch(page);
  await page.locator('#board').waitFor();
  if (L.twist === 'memory') await page.waitForFunction(() => document.querySelector('#msg').textContent === 'Now draw it.');
  for (const s of strokes) await stroke(page, t, s);
  await page.locator('#result').waitFor();
  return { score: +await page.getAttribute('#pts', 'data-s'), stars: +await page.getAttribute('#stars', 'data-stars') };
}

async function journey(browser) {
  // ----- simulator: pass is easy, three stars is hard, a neat circle is not a star -----
  const rows = SIM.run(80), sum = SIM.summary(rows);
  const [careful, average] = sum;
  console.log('simulator', JSON.stringify(sum.map(s => ({ skill: s.skill, firstTry: +s.firstTry.toFixed(2), withinTwo: +s.withinTwo.toFixed(2), stars: +s.stars.toFixed(2), three: +s.threeStar.toFixed(2) }))));
  assert.ok(careful.worstWithinTwo >= .97, 'careful passes every level first or second try');
  assert.ok(careful.stars > 1.8 && careful.stars < 2.5, 'careful averages about two stars');
  assert.ok(careful.threeStar > .1 && careful.threeStar < .45, 'three stars hard but reachable');
  assert.ok(average.withinTwo > .95 && average.stars < careful.stars);
  assert.ok(rows.every(r => r.circle === null || r.circle < 62), 'a circle is never a good answer to another shape');
  assert.strictEqual(S.LEVELS.length, 30);

  // ----- first visit: straight to the pancake, then Next level -----
  for (const [w, h] of [[390, 844], [360, 640]]) {
    const a = await open(browser, { viewport: { width: w, height: h }, timezoneId: OUT, reducedMotion: 'reduce' });
    assert.strictEqual(await a.page.locator('#nav').count(), 0, 'nothing but the pancake on a first visit');
    assert.strictEqual(await a.page.textContent('#task'), 'Draw a round pancake.');
    await drawOne(a.page, great());
    await oneStrong(a.page);
    assert.strictEqual(await a.page.textContent('#next'), 'Next level');
    assert.strictEqual(await a.page.textContent('#share'), 'Challenge a friend');
    assert.ok((await a.page.locator('#next').boundingBox()).y < (await a.page.locator('#share').boundingBox()).y);
    for (const sel of ['#next', '#share', '#pts', '#special']) await inView(a.page, sel);
    assert.strictEqual(await a.page.getAttribute('#stars', 'data-stars'), '3');
    await a.page.locator('#next').tap();
    assert.ok((await a.page.textContent('#where')).includes('Level 2 of 30'));
    await noOverflow(a.page, 'level');
    await shot(a.page, `j-${w}-level2`);
    await a.page.reload();
    assert.ok((await a.page.textContent('#where')).includes('Level 2 of 30'), 'returning player lands on the next level');
    await playLevel(a.page, S.LEVELS[1], strokesFor(S.LEVELS[1]));
    await oneStrong(a.page);
    await inView(a.page, '#next'); await inView(a.page, '#pts'); await inView(a.page, '#share');
    await noOverflow(a.page, 'result');
    await shot(a.page, `j-${w}-result2`);
    await a.ctx.close();
  }

  // ----- the whole journey with a careful thumb -----
  const j = await open(browser, { timezoneId: OUT, reducedMotion: 'reduce' }, FILE, saveState(upTo(1)));
  let retries = 0, news = 0;
  for (const L of S.LEVELS.slice(1)) {
    assert.ok((await j.page.textContent('#where')).includes(`Level ${L.n} of 30`), 'level ' + L.n);
    await noOverflow(j.page, 'level ' + L.n);
    if (L.n % 6 === 2 || L.twist) await shot(j.page, `j-l${L.n}`);
    let got = await playLevel(j.page, L, strokesFor(L));
    while (!got.stars && retries < 20) { retries++; await j.page.waitForTimeout(420); await j.page.locator('#retry').tap(); got = await playLevel(j.page, L, strokesFor(L)); }
    assert.ok(got.stars >= 1, `level ${L.n} ${got.score}`);
    await oneStrong(j.page);
    await inView(j.page, '#next');
    if (L.n % 6 === 0 || L.twist) await shot(j.page, `j-r${L.n}`);
    news += await j.page.locator('#news').count();
    await j.page.waitForTimeout(420);
    await j.page.locator('#next').tap();
  }
  const done = await saved(j.page);
  console.log('journey: stars', Object.values(done.s).reduce((a, v) => a + v, 0), 'of 90, retries', retries, ', unlock messages', news, ', cards', Object.keys(done.c).length);
  assert.strictEqual(Object.keys(done.s).length, 30);
  assert.ok(news > 3 && done.e.pan && done.e.topping);
  assert.strictEqual(await j.page.locator('.node').count(), 30);
  assert.strictEqual(await j.page.locator('.node:disabled').count(), 0);
  await oneStrong(j.page);
  await shot(j.page, 'j-map-done');
  await j.page.waitForTimeout(2500);   // let file:// storage settle
  await j.page.reload();
  assert.strictEqual(await j.page.locator('.node').count(), 30, 'all done: land on the map');
  await j.ctx.close();

  // ----- a new player's map: only level one, no rush yet -----
  const m = await open(browser, { timezoneId: OUT }, FILE, saveState(upTo(3)));
  await m.page.locator('#back').tap();
  assert.strictEqual(await m.page.locator('.node:not(:disabled)').count(), 4);
  assert.ok(await m.page.locator('#torush').isDisabled());
  await inView(m.page, '#go'); await shot(m.page, 'j-map');
  await m.page.locator('.node[data-n="1"]').tap();
  assert.strictEqual(await m.page.textContent('#task'), 'Draw a round pancake.');
  await m.ctx.close();

  // ----- fail: instant retry, skip after three, nothing lost -----
  const f = await open(browser, { timezoneId: OUT, reducedMotion: 'reduce' }, FILE, saveState(upTo(4)));
  for (let i = 1; i <= 3; i++) {
    const got = await playLevel(f.page, S.LEVELS[4], [shape('wobbly')]);
    assert.strictEqual(got.stars, 0, 'circle is not a pizza slice ' + got.score);
    await oneStrong(f.page);
    assert.strictEqual(await f.page.locator('#skip').count(), i === 3 ? 1 : 0, 'skip after 3');
    assert.strictEqual(await f.page.locator('#next').count(), 0);
    await shot(f.page, 'j-fail');
    await f.page.waitForTimeout(420);
    await f.page.locator(i < 3 ? '#retry' : '#skip').tap();
  }
  assert.ok((await f.page.textContent('#where')).includes('Level 6 of 30'));
  assert.strictEqual((await saved(f.page)).k[5], 1);
  // a dot and a straight line are not tries
  const ft = await touch(f.page);
  await stroke(f.page, ft, shape('circle', 30));
  assert.ok((await f.page.textContent('#msg')).includes('tiny'));
  await stroke(f.page, ft, Array.from({ length: 30 }, (_, i) => [50 + i * 9, 100 + i * 6]));
  assert.ok((await f.page.textContent('#msg')).includes('line'));
  assert.strictEqual(await f.page.locator('#result').count(), 0);
  await f.ctx.close();

  // ----- time limit ends the stroke by itself -----
  const tl = await open(browser, { timezoneId: OUT }, FILE, saveState(upTo(12)));
  const tt = await touch(tl.page), half = SIM.human('egg', SIM.SKILL.careful, 180, 180, 240).slice(0, 90);
  await tt('touchStart', ...await toPage(tl.page, ...half[0]));
  for (const p of half.slice(1)) await tt('touchMove', ...await toPage(tl.page, ...p));
  await tl.page.locator('#result').waitFor({ timeout: 9000 });
  assert.ok((await tl.page.textContent('#verdict')).includes('clock'));
  await tt('touchEnd');
  await tl.ctx.close();

  // ----- level links: both sides see the same number; hostile links are refused -----
  const me = await open(browser, { timezoneId: IN, reducedMotion: 'reduce' }, FILE, saveState(upTo(11)));
  const mine = await playLevel(me.page, S.LEVELS[11], strokesFor(S.LEVELS[11]));
  await me.page.evaluate(() => { window.shared = null; navigator.canShare = () => true; navigator.share = async d => { window.shared = [d.text, d.files[0].size]; }; });
  await me.page.locator('#share').tap();
  const [msg, bytes] = await me.page.evaluate(() => window.shared);
  assert.ok(bytes > 30000);
  const link = msg.match(/file:\S+/)[0], hash = hashOf(link);
  assert.ok(/^#l=d\.12\.\d+\.[A-Za-z0-9_-]{135}$/.test(hash), hash);
  fs.writeFileSync(path.join(SHOTS, 'j-card-level.png'), Buffer.from((await me.page.getAttribute('#card', 'src')).split(',')[1], 'base64'));
  await me.ctx.close();
  const pal = await open(browser, { timezoneId: OUT, viewport: { width: 360, height: 640 }, reducedMotion: 'reduce' }, FILE + hash.replace(/\.12\.\d+\./, '.12.1000.'));
  assert.ok((await pal.page.textContent('#beat')).includes(mine.score.toFixed(1)), 'score recomputed, not trusted');
  await noOverflow(pal.page, 'friend level'); await shot(pal.page, 'j-friend');
  await playLevel(pal.page, S.LEVELS[11], strokesFor(S.LEVELS[11], SIM.SKILL.shaky));
  assert.strictEqual(await pal.page.locator('#versus canvas').count(), 2);
  assert.strictEqual(await pal.page.locator('#versus b').first().textContent(), mine.score.toFixed(1));
  assert.ok((await pal.page.locator('#versus canvas').first().boundingBox()).width < 60);
  await inView(pal.page, '#versus'); await inView(pal.page, '#next');
  await shot(pal.page, 'j-versus');
  await pal.ctx.close();
  const code = hash.split('.')[3];
  for (const h of ['#l=', '#l=w.1.500.' + code, '#l=w.31.500.' + code, '#l=x.12.500.' + code, '#l=w.12.1001.' + code, '#l=w.12.500.' + code.slice(1), '#l=w.12.500.' + code + 'A',
    '#l=w.12.500.' + 'A'.repeat(135), '#l=w.12.500.' + '_'.repeat(135), '#l=w.22.500.' + code, '#l=w.12.500.' + code + code, '#l=w.12.500.<img src=x onerror=alert(1)>', '#rush=abc', '#rush=1000', '#rush=-1', '#rush=<b>']) {
    const b = await open(browser, { timezoneId: OUT }, FILE + h);
    assert.ok((await b.page.textContent('#broken')).includes('looks broken'), h);
    assert.strictEqual(await b.page.locator('#main img[src="x"], #main script').count(), 0);
    await b.ctx.close();
  }

  // ----- codes: a pure function of the drawing, and safe with rubbish -----
  const p = await open(browser, { timezoneId: OUT });
  assert.ok(await p.page.evaluate(() => {
    const Sh = window.Shapes, B = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    let seed = 3; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 400; i++) {
      const code = Array.from({ length: i % 2 ? 135 : 270 }, () => B[Math.floor(rnd() * 64)]).join('');
      const r = Sh.judge(1 + Math.floor(rnd() * 30), code);
      if (r && !(r.score >= 0 && r.score <= 100 && [0, 1, 2, 3].includes(r.stars))) return false;
    }
    // a scribble over everything scores nothing on any level
    const scribble = Array.from({ length: 300 }, () => [50 + rnd() * 260, 50 + rnd() * 260]);
    return Sh.LEVELS.every(L => Sh.judge(L, Sh.encode(L.twist === 'twins' ? [scribble, scribble] : [scribble])).score < 30);
  }), 'rubbish codes and scribbles');
  await p.ctx.close();

  // ----- the book and the unlocked kitchen -----
  const bk = await open(browser, { timezoneId: OUT, reducedMotion: 'reduce' }, FILE, saveState(upTo(7, 2)));
  await playLevel(bk.page, S.LEVELS[7], [bad()]);   // a bad drawing is still a discovery
  await bk.page.waitForTimeout(420);
  await bk.page.locator('#tobook').tap();
  assert.strictEqual(await bk.page.locator('.cardx').count(), 10 + 3 * 15);
  assert.strictEqual(await bk.page.locator('.cardx:not(.undiscovered)').count(), 1);
  assert.ok((await bk.page.textContent('[data-key="drop.2"]')).includes('Spilled syrup'));
  assert.ok((await bk.page.textContent('[data-key="heart.0"]')).includes('???'));
  await shot(bk.page, 'j-book');
  await bk.page.locator('#tab-gear').tap();
  assert.ok(await bk.page.locator('[data-gear="pan:copper"]').isEnabled());
  assert.ok(await bk.page.locator('[data-gear="pan:clay"]').isDisabled());
  await bk.page.locator('[data-gear="pan:enamel"]').tap();
  assert.strictEqual(await bk.page.getAttribute('[data-gear="pan:enamel"]', 'aria-pressed'), 'true');
  await shot(bk.page, 'j-gear');
  await bk.page.waitForTimeout(2500);   // headless file:// storage can lose a write on a quick reload
  await bk.page.reload();
  assert.strictEqual((await saved(bk.page)).e.pan, 'enamel');
  await bk.ctx.close();

  // ----- Rush hour -----
  const ru = await open(browser, { timezoneId: OUT }, FILE, saveState(upTo(6)));
  await ru.page.locator('#torush').tap();
  await oneStrong(ru.page);
  await ru.page.locator('#rushgo').tap();
  const ruT = await touch(ru.page);
  await noOverflow(ru.page, 'rush');
  await shot(ru.page, 'j-rush');
  await stroke(ru.page, ruT, SIM.human('circle', SIM.SKILL.careful, 180, 180, 230));
  await ru.page.waitForFunction(() => document.querySelector('#served').dataset.n === '1');
  await ru.page.locator('#total').waitFor({ timeout: 12000 });   // do nothing: the clock runs out
  assert.ok((await ru.page.textContent('#total')).startsWith('1'));
  assert.strictEqual((await saved(ru.page)).r, 1);
  await oneStrong(ru.page);
  await ru.page.waitForTimeout(600);
  await shot(ru.page, 'j-rushover');
  await ru.page.evaluate(() => { window.shared = null; navigator.canShare = () => true; navigator.share = async d => { window.shared = d.text; }; });
  await ru.page.locator('#share').tap();
  assert.ok((await ru.page.evaluate(() => window.shared)).includes('#rush=1'));
  // one miss ends it
  await ru.page.locator('#again').tap();
  await stroke(ru.page, ruT, shape('square'));
  await ru.page.locator('#total').waitFor({ timeout: 4000 });
  assert.ok((await ru.page.textContent('#total')).startsWith('0'));
  assert.strictEqual((await saved(ru.page)).r, 1, 'best kept');
  await ru.ctx.close();
  const rf = await open(browser, { timezoneId: OUT }, FILE + '#rush=12');
  // an order is served by a fair try at that shape, not by a lazy circle
  const orders = ['circle', 'egg', 'square', 'triangle', 'heart', 'star', 'drop', 'leaf', 'cloud', 'crescent', 'flower', 'mushroom', 'fish', 'cupcake', 'crown'];
  const served = await rf.page.evaluate(all => all.map(([shape, mine, lazy]) => {
    const Sh = window.Shapes, L = window.More.rushLevel(shape), pass = a => a.filter(s => Sh.judge(L, Sh.encode([s])).score >= Sh.PASS).length / a.length;
    return [shape, pass(mine), shape === 'circle' ? 0 : pass(lazy)];
  }), orders.map(o => [o, Array.from({ length: 200 }, () => SIM.human(o, SIM.SKILL.average, 180, 180, 240)), Array.from({ length: 20 }, () => SIM.human(o === 'circle' ? o : 'circle', SIM.SKILL.careful, 180, 180, 240))]));
  for (const [shape, mine, lazy] of served) assert.ok(mine >= .9 && lazy <= (shape === 'egg' ? .3 : .15), `rush ${shape} served ${mine}, circle ${lazy}`);
  assert.ok((await rf.page.textContent('#beat')).includes('served 12'));
  await rf.ctx.close();

  // ----- a friend's link to a locked level is playable but skips nothing -----
  const far = strokesFor(S.LEVELS[29]);
  const lk = await open(browser, { timezoneId: OUT, reducedMotion: 'reduce' }, FILE + '#l=w.30.900.' + S.encode(far), saveState(upTo(2)));
  assert.ok((await playLevel(lk.page, S.LEVELS[29], far)).stars);
  assert.strictEqual(await lk.page.locator('#versus').count(), 1);
  assert.deepStrictEqual(Object.keys((await saved(lk.page)).s), ['1', '2']);
  await lk.ctx.close();

  // ----- a second tab's progress is not overwritten by a stale one -----
  const tab = await open(browser, { timezoneId: OUT, reducedMotion: 'reduce' }, FILE, saveState(upTo(2)));
  await tab.page.locator('#board').waitFor();
  // what another tab does: write storage and fire the event (two real file:// tabs do not always share storage)
  await tab.page.evaluate(v => { localStorage.setItem('andaaza:save', v); dispatchEvent(new StorageEvent('storage', { key: 'andaaza:save' })); }, JSON.stringify(upTo(9)));
  await playLevel(tab.page, S.LEVELS[2], strokesFor(S.LEVELS[2]));
  assert.strictEqual(Object.keys((await saved(tab.page)).s).length, 9, 'stale tab kept the newer progress');
  await tab.ctx.close();

  // ----- the Rush clock stops while the page is hidden -----
  const hid = await open(browser, { timezoneId: OUT }, FILE, saveState(upTo(6)));
  await hid.page.locator('#torush').tap();
  await hid.page.locator('#rushgo').tap();
  const visible = v => hid.page.evaluate(v => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => !v }); document.dispatchEvent(new Event('visibilitychange')); }, v);
  await visible(false);
  await hid.page.waitForTimeout(9000);
  await visible(true);
  await hid.page.waitForTimeout(500);
  assert.strictEqual(await hid.page.locator('#order').count(), 1, 'shift still open');
  await hid.ctx.close();

  // ----- damaged saves, blocked storage, missing extras -----
  for (const junk of ['{', '5', '"x"', 'null', '{"v":2,"s":{"1":3}}', '{"v":1,"s":{"1":9,"x":1},"c":{"nope":1,"egg.0":7},"e":{"pan":5},"r":-4}']) {
    const d = await open(browser, { timezoneId: OUT }, FILE, `localStorage.setItem('andaaza:save', ${JSON.stringify(junk)})`);
    assert.strictEqual(await d.page.textContent('#task'), 'Draw a round pancake.', junk);
    await drawOne(d.page, great());
    await d.ctx.close();
  }
  const np = await open(browser, { timezoneId: OUT, reducedMotion: 'reduce' }, FILE, () => Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied'); } }));
  await drawOne(np.page, great());
  await np.page.waitForTimeout(420); await np.page.locator('#next').tap();
  await playLevel(np.page, S.LEVELS[1], strokesFor(S.LEVELS[1]));
  await np.page.waitForTimeout(420); await np.page.locator('#next').tap();
  assert.ok((await np.page.textContent('#where')).includes('Level 3 of 30'), 'progress held in memory');
  await np.ctx.close();
  const bare = fs.mkdtempSync(path.join(require('os').tmpdir(), 'andaaza-'));
  fs.cpSync(__dirname, bare, { recursive: true, filter: src => !/shots|promo|extras\.js$/.test(path.relative(__dirname, src)) });
  const before = errors.length;
  const nx = await open(browser, { timezoneId: OUT, reducedMotion: 'reduce' }, 'file://' + path.join(bare, 'index.html'), saveState(upTo(7, 3)));
  await playLevel(nx.page, S.LEVELS[7], strokesFor(S.LEVELS[7]));
  await nx.page.waitForTimeout(420); await nx.page.locator('#tobook').tap();
  await nx.page.locator('#tab-gear').tap();
  assert.strictEqual(await nx.page.locator('button.gear').count(), 3);
  await nx.page.locator('#back').tap();
  assert.strictEqual(await nx.page.locator('.node').count(), 30);
  await nx.ctx.close();
  fs.rmSync(bare, { recursive: true, force: true });
  assert.ok(errors.slice(before).every(e => /ERR_FILE_NOT_FOUND|extras/.test(e)), errors.slice(before).join());
  errors.length = before;
}

// ---------- Today's special: the order, the stamp calendar, friend links and phone Back ----------
async function daily(browser) {
  SIM.specials();
  const DAY0 = '2026-12-30', plain = { timezoneId: IN, reducedMotion: 'reduce' }, small = { viewport: { width: 360, height: 640 } };
  const orderOf = (page, d) => page.evaluate(d => { const o = window.Daily.orderFor(d); return { id: o.item.id, twist: o.twist, level: o.level, name: o.item.name, tricky: o.item.level === 'tricky' }; }, d);
  const drawFor = (o, skill = SIM.SKILL.careful) => brisk(SIM.human('sp:' + o.id, skill, 180, 180, o.twist === 'size' ? S.WIDTH : 240), o.twist);
  const codeFor = o => SIM.S.encode([drawFor(o)]);
  async function drawSpecial(page, pts_, twist) {
    const t = await touch(page);
    await page.locator('#specialresult, #play, #special #board, #special').first().waitFor();
    if (twist === 'memory') await page.waitForFunction(() => document.querySelector('#msg').textContent === 'Now draw it.');
    await stroke(page, t, pts_);
    await page.locator('#result').waitFor();
    await page.waitForTimeout(450);
    return +(await page.getAttribute('#pts', 'data-s'));
  }
  const days = n => Array.from({ length: n }, (_, i) => new Date(Date.UTC(2026, 11, 1) + i * 864e5).toISOString().slice(0, 10));
  const fits = async (page, what, sels) => { await noOverflow(page, what); for (const s of sels) await inView(page, s); };

  // ----- one order a date: no repeat inside 31 days, plain Mondays, gentle tricky shapes, the local date -----
  const p = await open(browser, { ...plain, timezoneId: OUT }, FILE, onDate(DAY0));
  assert.strictEqual(await p.page.evaluate(() => window.Daily.ITEMS.length), 31);
  const year = await p.page.evaluate(all => all.map(d => { const o = window.Daily.orderFor(d); return [o.item.id, o.twist, o.item.level, new Date(d + 'T00:00Z').getUTCDay()]; }), days(400));
  year.forEach(([id], i) => i >= 30 && assert.strictEqual(new Set(year.slice(i - 30, i + 1).map(x => x[0])).size, 31, 'no repeat in 31 days'));
  assert.ok(year.every(([, tw, level, day]) => (day !== 1 || !tw) && (level !== 'tricky' || tw === '' || tw === 'size')), 'Mondays plain, tricky shapes gentle');
  assert.ok(year.filter(x => x[3] === 0).every(x => x[1]), 'every Sunday has a twist');
  const same = await open(browser, plain, FILE, onDate(DAY0));
  for (const d of days(10)) assert.deepStrictEqual(await orderOf(same.page, d), await orderOf(p.page, d), 'same for everyone');
  await same.ctx.close(); await p.ctx.close();
  const east = await open(browser, { ...plain, timezoneId: 'Pacific/Pago_Pago' }, FILE, onDate(DAY0));
  assert.strictEqual(await east.page.evaluate(() => window.Daily.today()), '2026-12-29', 'the player\u2019s own date');
  await east.ctx.close();

  // ----- place: nothing on a first visit, a card after the first result and on every return -----
  for (const [ed, tz, size] of [['world', OUT, {}], ['desi', IN, small]]) {
    const a = await open(browser, { ...plain, ...size, timezoneId: tz }, FILE, onDate(DAY0));
    assert.strictEqual(await a.page.locator('#special').count(), 0, 'first visit is just the pancake');
    await drawOne(a.page, great());
    for (const s of ['#next', '#special']) await inView(a.page, s);
    assert.strictEqual(await a.page.locator('#special .newmark').count(), 1);
    await oneStrong(a.page);
    await shot(a.page, `d-${ed}-first`);
    await a.page.waitForTimeout(2500);   // as above: let file:// storage settle
    await a.page.reload();
    await fits(a.page, 'level with card ' + ed, ['#special', '#board', '#daily', '#tocal']);
    await shot(a.page, `d-${ed}-level`);
    for (const s of ['#special', '#daily', '#tocal', '#tomap']) assert.ok((await a.page.locator(s).boundingBox()).height >= 39.5, s + ' 40px');
    await a.page.locator('#tomap').tap();
    await inView(a.page, '#special');
    await shot(a.page, `d-${ed}-map`);

    // ----- the order, its stamp, and tomorrow -----
    const o = await orderOf(a.page, DAY0);
    await a.page.locator('#special').tap();
    await fits(a.page, 'order ' + ed, ['#board', '#task']);
    await shot(a.page, `d-${ed}-order`);
    const t0 = Date.now(), mine = await drawSpecial(a.page, drawFor(o), o.twist);
    assert.ok(Date.now() - t0 < 20000 && mine >= 50, `${o.id} ${mine}`);
    await fits(a.page, 'special result ' + ed, ['#result', '#tom', ed === 'world' ? '#share' : '#wa', '#retry', '#next']);
    await oneStrong(a.page);
    assert.strictEqual(await a.page.locator('#tom canvas').count(), 1);
    assert.ok(/\d\d:\d\d:\d\d/.test(await a.page.textContent('#countdown')));
    assert.ok((await a.page.textContent('#verdict')).includes(o.name[ed === 'world' ? 0 : 1]));
    await a.page.waitForTimeout(500);
    await shot(a.page, `d-${ed}-result`);
    const first = (await saved(a.page)).d[DAY0];
    assert.ok(first.s === mine && first.b === mine && !first.u && first.i === o.id);
    // practice may only raise the best
    for (const bad_ of [true, false]) {
      await a.page.locator('#retry').tap();
      await drawSpecial(a.page, bad_ ? shape('circle') : drawFor(o), o.twist);
      const now = (await saved(a.page)).d[DAY0];
      assert.strictEqual(now.c, first.c); assert.strictEqual(now.s, first.s); assert.ok(now.b >= first.b);
    }
    await a.page.locator('#next').tap();
    assert.ok((await a.page.textContent('#where')).includes('Level 2 of 30'));
    assert.strictEqual(await a.page.locator('#special .newmark').count(), 0, 'played');
    await a.page.locator('#special').tap();
    assert.strictEqual(+(await a.page.getAttribute('#pts', 'data-s')), mine, 'today again shows the stamp');
    await a.ctx.close();
  }

  // ----- the calendar: stamps, badges, gentle missed days, catch up -----
  const probe = await open(browser, plain, FILE, onDate(DAY0));
  const dates = ['01', '02', '03', '05', '08', '09', '12', '15', '19', '22', '26', '29'].map(d => '2026-12-' + d), stamps = {};
  for (const d of dates) { const o = await orderOf(probe.page, d), c = codeFor(o), s = SIM.S.judge(o.level, c).score; stamps[d] = { c, s, b: s, u: d === '2026-12-08' ? 1 : 0, i: o.id }; }
  await probe.ctx.close();
  const month = { ...upTo(3), d: { ...stamps, '2026-12-23': { c: 'x', s: 5, b: 5 }, 'junk': 7, '2026-12-24': { ...stamps[dates[0]], s: 1e9 } } };
  for (const [ed, tz, size] of [['world', OUT, {}], ['desi', IN, small]]) {
    const c = await open(browser, { ...plain, ...size, timezoneId: tz }, FILE, onDate(DAY0) + ';' + saveState(month));
    await c.page.locator('#tocal').tap();
    assert.strictEqual(await c.page.locator('.day.got').count(), 12, 'damaged stamps are dropped');
    assert.strictEqual(await c.page.locator('.day.late').count(), 1);
    assert.strictEqual(await c.page.getAttribute('#cal', 'data-rank'), '2');
    assert.strictEqual(await c.page.locator('.badge.on').count(), 2);
    assert.ok((await c.page.textContent('#count')).includes('12'));
    assert.ok(await c.page.locator('[data-d="2026-12-31"]').isDisabled());
    assert.ok((await c.page.locator('[data-d="2026-12-04"]').boundingBox()).height >= 40);
    assert.ok(!/streak|miss|lost/i.test(await c.page.textContent('#calendar')));
    await c.page.waitForTimeout(300);
    await fits(c.page, 'calendar ' + ed, ['#cal', '#badges', '#calplay', '#tomap']);
    await shot(c.page, `d-${ed}-calendar`);
    if (ed === 'desi') { await c.ctx.close(); continue; }
    await c.page.locator('#prev').tap();
    assert.ok((await c.page.textContent('#month')).includes('November') && await c.page.locator('.day.got').count() === 0);
    await c.page.locator('#nextmonth').tap();
    const o = await orderOf(c.page, '2026-12-04');
    await c.page.locator('[data-d="2026-12-04"]').tap();
    assert.ok((await c.page.textContent('#where')).includes('Catch up'));
    await drawSpecial(c.page, drawFor(o), o.twist);
    let sv = await saved(c.page);
    assert.strictEqual(sv.d['2026-12-04'].u, 1);
    assert.strictEqual(Object.keys(sv.d).length, 13);
    assert.deepStrictEqual(sv.s, month.s, 'journey progress untouched');
    // another tab stamped today while this one was open: its stamp stands
    await c.page.locator('#tocal').tap(); await c.page.locator('#calplay').tap();
    const today_ = await orderOf(c.page, DAY0);
    sv = await saved(c.page);
    sv.d[DAY0] = { ...stamps[dates[0]], i: today_.id, s: 61, b: 61 };
    await c.page.evaluate(v => { localStorage.setItem('andaaza:save', v); dispatchEvent(new StorageEvent('storage', { key: 'andaaza:save' })); }, JSON.stringify(sv));
    await drawSpecial(c.page, drawFor(today_), today_.twist);
    assert.strictEqual((await saved(c.page)).d[DAY0].s, 61);
    await c.ctx.close();
  }

  // ----- sharing: spoiler-free text, the score recomputed, today's stamp only -----
  const me = await open(browser, { ...plain, timezoneId: OUT }, FILE, onDate(DAY0) + ';' + saveState(upTo(3)));
  const o = await orderOf(me.page, DAY0);
  await me.page.locator('#special').tap();
  const mine = await drawSpecial(me.page, drawFor(o), o.twist);
  await me.page.evaluate(() => { navigator.share = async d => { window.shared = d; }; });
  await me.page.locator('#share').tap();
  const sent = await me.page.evaluate(() => window.shared);
  const link = sent.text.match(/file:\S+/)[0], hash = hashOf(link);
  assert.ok(/^#s=w\.2026-12-30\.\d+\.[A-Za-z0-9_-]{135}$/.test(hash), hash);
  assert.ok(sent.text.includes('Wednesday') && sent.text.includes(mine.toFixed(1)) && !sent.files);
  assert.ok(!new RegExp(o.name.join('|'), 'i').test(sent.text.replace(link, '')), 'no spoiler: ' + sent.text);
  await me.ctx.close();
  const forged = hash.replace(/\.30\.\d+\./, '.30.1000.');
  for (const [ed, tz, size] of [['world', OUT, {}], ['desi', IN, small]]) {
    const f = await open(browser, { ...plain, ...size, timezoneId: tz }, FILE + forged, onDate(DAY0));
    assert.ok((await f.page.textContent('#beat')).includes(mine.toFixed(1)), 'score recomputed');
    assert.strictEqual(await f.page.locator('#theirs').count(), 0, 'their plate is shown after yours');
    await drawSpecial(f.page, drawFor(o, SIM.SKILL.average), o.twist);
    assert.strictEqual(await f.page.locator('#versus canvas').count(), 2);
    assert.strictEqual(await f.page.locator('#versus .who').first().evaluate(e => e.firstChild.textContent), mine.toFixed(1));
    await f.page.waitForTimeout(400);
    await fits(f.page, 'comparison ' + ed, ['#versus', '#tom', '#retry']);
    await shot(f.page, `d-${ed}-versus`);
    assert.deepStrictEqual(Object.keys((await saved(f.page)).d), [DAY0], 'playing today\u2019s order stamps it');
    await f.ctx.close();
  }
  // an older day's link compares but stamps nothing, even after a retry
  const old = await open(browser, { ...plain, timezoneId: OUT }, FILE + hash, onDate('2027-01-02'));
  assert.ok((await old.page.textContent('#where')).includes('Special'));
  await drawSpecial(old.page, drawFor(o), o.twist);
  await old.page.locator('#retry').tap();
  await drawSpecial(old.page, drawFor(o), o.twist);
  assert.ok((await old.page.textContent('#stampline')).includes('Not stamped'));
  assert.deepStrictEqual((await saved(old.page))?.d || {}, {});
  await old.ctx.close();
  // a friend already on tomorrow: playing it, also again after Back, stamps no day that has not come
  const ahead = await open(browser, { ...plain, timezoneId: OUT }, FILE, onDate('2027-01-01'));
  const nextDay = await orderOf(ahead.page, '2027-01-01');
  await ahead.ctx.close();
  const early = await open(browser, { ...plain, timezoneId: OUT }, FILE + '#s=w.2027-01-01.500.' + codeFor(nextDay), onDate('2026-12-31'));
  await drawSpecial(early.page, drawFor(nextDay), nextDay.twist);
  await early.page.locator('#tocal').tap();
  assert.ok((await early.page.textContent('#month')).includes('December 2026'), 'never a month that has not come');
  await early.page.evaluate(() => history.back());
  await early.page.locator('#beat').waitFor();
  await drawSpecial(early.page, drawFor(nextDay), nextDay.twist);
  assert.deepStrictEqual((await saved(early.page))?.d || {}, {});
  await early.ctx.close();
  // a stamp whose drawing is damaged is replaced by the next one
  const hurt = await open(browser, { ...plain, timezoneId: OUT }, FILE, onDate(DAY0) + ';' + saveState({ ...upTo(3), d: { [DAY0]: { c: 'A'.repeat(135), s: 50, b: 50 } } }));
  await hurt.page.locator('#special').tap();
  const redone = await drawSpecial(hurt.page, drawFor(o), o.twist);
  assert.strictEqual((await saved(hurt.page)).d[DAY0].s, redone);
  await hurt.ctx.close();
  const code = hash.split('.')[3];
  for (const h of ['#s=', '#s=w.2026-12-30.500.' + code.slice(1), '#s=w.2026-02-31.500.' + code, '#s=w.2027-01-02.500.' + code, '#s=w.2025-12-30.500.' + code, '#s=x.2026-12-30.500.' + code,
    '#s=w.2026-12-30.1001.' + code, '#s=w.2026-12-30.500.' + 'A'.repeat(135), '#s=w.2026-12-30.500.<img src=x onerror=alert(1)>']) {
    const b = await open(browser, { ...plain, timezoneId: OUT }, FILE + h, onDate(DAY0));
    assert.ok((await b.page.textContent('#broken')).includes('looks broken'), h);
    assert.strictEqual(await b.page.locator('#main img[src="x"], #main script').count(), 0);
    await b.ctx.close();
  }

  // ----- without specials.js (or with a broken one) the game is as before -----
  const no = await open(browser, { ...plain, timezoneId: OUT }, FILE + hash, `Object.defineProperty(window, 'SPECIALS', { get: () => [{ id: 5 }], set() {} }); ${saveState(upTo(3))}`);
  assert.ok(await no.page.locator('#broken').count());
  assert.strictEqual(await no.page.locator('#special').count(), 0);
  await drawOne(no.page, great());
  await inView(no.page, '#today');
  await no.page.waitForTimeout(420); await no.page.locator('#next').tap();
  assert.strictEqual(await no.page.locator('#nav #daily').count(), 1);
  await no.ctx.close();

  // ----- phone Back: to the screen before, and out from the first one -----
  const BEFORE = 'file://' + path.join(__dirname, 'favicon.svg');
  for (const sandbox of [false, true]) {
    const b = await open(browser, { ...plain, timezoneId: OUT }, BEFORE, onDate(DAY0) + ';' + (sandbox ? `history.pushState = history.replaceState = () => { throw new Error('sandbox'); };` : '') + saveState(upTo(8)));
    await b.page.goto(FILE);
    const where = () => b.page.evaluate(() => { const id = document.querySelector('#main>div').id; return id === 'play' ? document.querySelector('#served') ? 'rush' : document.querySelector('#where').textContent.match(/Level \d+|special|Special/)[0] : id; });
    const back = async () => { await b.page.evaluate(() => history.back()); await b.page.waitForTimeout(350); };
    const tap = async s => { await b.page.locator(s).tap(); await b.page.waitForTimeout(150); };
    if (sandbox) {   // no history allowed: every screen still works
      await tap('#special'); await tap('#back'); await tap('#tocal'); await tap('#back'); await tap('#tobook'); await tap('#back');
      assert.strictEqual(await where(), 'map');
      await b.ctx.close(); continue;
    }
    assert.strictEqual(await where(), 'Level 9');
    await tap('#tomap'); await tap('.node[data-n="3"]');
    assert.strictEqual(await where(), 'Level 3');
    await back(); assert.strictEqual(await where(), 'map');
    await back(); assert.strictEqual(await where(), 'Level 9');
    await tap('#tomap'); await tap('#tobook'); await tap('#back');   // the in-game Map button, then Back
    await back(); assert.strictEqual(await where(), 'Level 9');
    await tap('#special'); await back(); assert.strictEqual(await where(), 'Level 9');
    await tap('#tocal'); await tap('[data-d="2026-12-04"]'); await back();
    assert.strictEqual(await where(), 'calendar');
    await back(); assert.strictEqual(await where(), 'Level 9');
    await tap('#special'); await drawSpecial(b.page, drawFor(o), o.twist); await tap('#tocal'); await tap('[data-d="2026-12-04"]');
    await back(); assert.strictEqual(await where(), 'calendar', 'from a day opened on the calendar');
    await back(); assert.strictEqual(await where(), 'specialresult');
    await back(); assert.strictEqual(await where(), 'Level 9');
    await tap('#torush'); await tap('#rushgo'); assert.strictEqual(await where(), 'rush');
    await back(); assert.strictEqual(await where(), 'Level 9');
    // a link opened in the same tab still works, and Back returns from it
    await tap('#tomap');
    await b.page.evaluate(h => location.hash = h, hash); await b.page.waitForTimeout(400);
    assert.strictEqual(await where(), 'specialresult');
    await back(); assert.strictEqual(await where(), 'map');
    await back(); assert.strictEqual(await where(), 'Level 9');
    // after a reload one Back leaves, and from the first screen Back leaves
    await tap('#tomap'); await b.page.reload(); await back();
    assert.ok(b.page.url().endsWith('favicon.svg'), 'left after reload: ' + b.page.url());
    await b.page.goto(FILE);
    await back(); assert.ok(b.page.url().endsWith('favicon.svg'), 'left from the first screen: ' + b.page.url());
    await b.ctx.close();
  }
}

(async () => {
  const browser = await pw.chromium.launch();
  const only = { journey, daily }[process.argv[2]];
  if (only) { await only(browser); await browser.close(); assert.deepStrictEqual(errors, []); assert.deepStrictEqual(requests, []); console.log(process.argv[2].toUpperCase() + ' TESTS PASSED'); return; }
  await journey(browser);
  await daily(browser);

  // ---------- the opening challenge, good and bad results, friend link: both editions, both phones ----------
  for (const [ed, tz] of [['world', OUT], ['desi', IN]]) for (const [w, h] of [[390, 844], [360, 640]]) {
    const n = `${ed}-${w}`, opts = { viewport: { width: w, height: h }, timezoneId: tz };
    const a = await open(browser, opts);
    assert.strictEqual(await a.page.evaluate(() => document.documentElement.dataset.edition), ed);
    assert.strictEqual(await a.page.textContent('#task'), ed === 'world' ? 'Draw a round pancake.' : 'Ek gol roti banao.');
    assert.strictEqual(await a.page.locator('input').count(), 0, 'no name field');
    assert.ok(!/Practice|Play today/.test(await a.page.textContent('#main')), 'no menu first');
    await a.page.waitForTimeout(1300);
    await inView(a.page, '#board');
    await noScroll(a.page);
    await shot(a.page, `${n}-1open`);
    const score = await drawOne(a.page, great(), `${n}-2draw`);
    assert.ok(score >= 90, 'great ' + score);
    await shot(a.page, `${n}-3good`);
    await inView(a.page, ed === 'world' ? '#share' : '#wa');
    await inView(a.page, '#pts');
    await inView(a.page, '#special');
    await a.page.locator('#ed-' + (ed === 'world' ? 'd' : 'w')).tap();
    assert.strictEqual(await a.page.getAttribute('#pts', 'data-s'), score.toFixed(1), 'switch keeps the result');
    await a.page.locator('#ed-' + ed[0]).tap();
    assert.strictEqual(await a.page.textContent('#pts'), score.toFixed(1));
    await saveCard(a.page, `${n}-6card`);
    assert.deepStrictEqual(await a.page.$eval('#card', i => [i.naturalWidth, i.naturalHeight]), [1080, 1350]);
    // today's special is offered, and Daily 5 is a small link under it
    assert.strictEqual(await a.page.locator('#special .newmark').count(), 1);
    assert.ok((await a.page.locator('#daily').boundingBox()).y > (await a.page.locator('#special').boundingBox()).y);
    // nothing in the other edition's words
    const words = (await a.page.textContent('#main')) + await waText(a.page);
    if (ed === 'world') assert.ok(!/roti|chai|barfi|laddoo|puri|gol\b|tava/i.test(words), words);
    else assert.ok(!/pancake|juice|cookie|pizza/i.test(words), words);
    const link = await linkIn(a.page), m = hashOf(link).match(/^#p=([wd])\.(\d+)\.([A-Za-z0-9_-]{49})$/);
    assert.ok(m && m[1] === ed[0] && +m[2] === Math.round(score * 10), 'link ' + link);
    assert.ok(link.length - link.indexOf('#') < 70, 'compact');
    // share with the picture, share without file support, then plain copy
    await a.page.evaluate(() => { window.shared = []; navigator.canShare = () => true; navigator.share = async d => window.shared.push([d.files && d.files[0].name, d.files && d.files[0].size, d.text]); });
    await a.page.locator('#share').tap();
    const [file, bytes, msg] = (await a.page.evaluate(() => window.shared))[0];
    assert.ok(file === 'andaaza.png' && bytes > 30000 && msg.includes(link));
    await a.page.evaluate(() => { navigator.canShare = () => false; });
    await a.page.locator('#share').tap();
    assert.ok(!(await a.page.evaluate(() => window.shared))[1][0]);
    const dl = a.page.waitForEvent('download'); await a.page.locator('#save').tap();
    assert.strictEqual((await dl).suggestedFilename(), 'andaaza.png');
    await a.page.getByRole('button', { name: ed === 'world' ? 'Draw again' : 'Ek aur banao' }).tap();
    assert.strictEqual(await a.page.locator('#pts').count(), 0);
    // bad result
    const low = await drawOne(a.page, bad());
    assert.ok(low < 30, 'bad ' + low);
    await shot(a.page, `${n}-4bad`);
    await saveCard(a.page, `${n}-7badcard`);
    await a.ctx.close();

    // friend opens the good link, from the other side of the world
    const f = await open(browser, { ...opts, timezoneId: tz === IN ? OUT : IN }, link);
    assert.strictEqual(await f.page.evaluate(() => document.documentElement.dataset.edition), ed, 'link carries the edition');
    assert.ok((await f.page.textContent('#beat')).includes(ed === 'world' ? 'Beat this pancake' : 'Yeh roti hara ke dikhao'));
    assert.ok((await f.page.textContent('#beat')).includes(score.toFixed(1) + '/100'));
    await f.page.waitForTimeout(400);
    await noScroll(f.page); await inView(f.page, '#board');
    await shot(f.page, `${n}-8friend`);
    await drawOne(f.page, fair());
    await f.page.locator('#versus').waitFor();
    await f.page.waitForTimeout(900);
    assert.strictEqual(await f.page.locator('#versus canvas').count(), 2);
    assert.ok((await f.page.textContent('#head')).includes(ed === 'world' ? 'Friend wins.' : 'Dost jeet gaya.'));
    assert.strictEqual(await f.page.locator('#versus .win').count(), 1);
    await inView(f.page, '#versus'); await inView(f.page, ed === 'world' ? '#share' : '#wa');
    assert.strictEqual(await f.page.locator('#versus img').count(), 1, 'one crown');
    await shot(f.page, `${n}-5versus`);
    const both = await f.page.locator('#versus .who').evaluateAll(a => a.map(e => e.firstChild.textContent));
    assert.strictEqual(both[0], score.toFixed(1), 'same score on both sides of the link');
    await f.page.locator('#ed-' + (ed === 'world' ? 'd' : 'w')).tap();
    assert.deepStrictEqual(await f.page.locator('#versus .who').evaluateAll(a => a.map(e => e.firstChild.textContent)), both, 'switch keeps the duel');
    await f.ctx.close();
  }

  // friend who wins; forged score in the link is ignored
  const maker = await open(browser, { timezoneId: OUT });
  await drawOne(maker.page, fair());
  const fairLink = await linkIn(maker.page), fairScore = await maker.page.getAttribute('#pts', 'data-s');
  await maker.ctx.close();
  const forged = fairLink.replace(/#p=w\.\d+\./, '#p=w.1000.');
  const fg = await open(browser, { timezoneId: OUT }, forged);
  assert.ok((await fg.page.textContent('#beat')).includes(fairScore + '/100'), 'score recomputed from the outline');
  await drawOne(fg.page, great());
  await fg.page.locator('#versus').waitFor();
  assert.ok((await fg.page.textContent('#head')).includes('You win!'));
  await fg.ctx.close();

  // ---------- editions: time zone, overrides, remembered toggle ----------
  for (const [tz, url, want] of [['Asia/Calcutta', FILE, 'desi'], ['America/New_York', FILE, 'world'], ['Asia/Dubai', FILE, 'world'],
    [OUT, FILE + '?desi', 'desi'], [IN, FILE + '?world', 'world'], [OUT, FILE + '?desi#roti', 'desi']]) {
    const e = await open(browser, { timezoneId: tz }, url);
    assert.strictEqual(await e.page.evaluate(() => document.documentElement.dataset.edition), want, tz + url);
    await e.ctx.close();
  }
  const tg = await open(browser, { timezoneId: OUT }, FILE + '?world');
  await tg.page.locator('#ed-d').tap();
  assert.strictEqual(await tg.page.textContent('#task'), 'Ek gol roti banao.');
  assert.ok(!tg.page.url().includes('world'));
  await tg.page.reload();
  assert.strictEqual(await tg.page.textContent('#task'), 'Ek gol roti banao.', 'remembered');
  await tg.page.locator('#ed-w').tap(); await tg.page.reload();
  assert.strictEqual(await tg.page.textContent('#task'), 'Draw a round pancake.');
  // mute is remembered
  await tg.page.locator('#mute').tap(); await tg.page.reload();
  assert.strictEqual(await tg.page.getAttribute('#mute', 'aria-pressed'), 'true');
  await tg.ctx.close();

  // ---------- play more: the daily puzzle ----------
  const { ctx, page } = await open(browser);
  await drawOne(page, great());
  await page.locator('#daily').tap();
  const P0 = await params(page);
  const scores = await play(page, realToday, 'r-');
  console.log('near-perfect touch play', P0.set.join(' '), ':', scores.join(' '));
  assert.ok(scores.every(s => s >= 80 && s <= 100), 'accurate play should score high');
  const total = +(await page.textContent('#total')).split('/')[0];
  assert.strictEqual(total, scores.reduce((a, s) => a + s, 0));
  await page.waitForTimeout(600);
  await shot(page, '15-result');
  await saveCard(page, '23-card');
  assert.deepStrictEqual(await page.$eval('#card', i => [i.naturalWidth, i.naturalHeight]), [1080, 1350]);
  await page.evaluate(() => { navigator.canShare = () => true; navigator.share = async d => { window.shared = [d.files[0].name, d.files[0].size, d.text]; }; });
  await page.locator('#share').tap();
  const shared = await page.evaluate(() => window.shared);
  assert.ok(shared[0] === 'andaaza.png' && shared[1] > 20000 && shared[2].includes('#c='));
  await page.$eval('#app', a => a.scrollTop = a.scrollHeight); await shot(page, '16-result-bottom');
  assert.strictEqual(await page.locator('#name').count(), 0);
  const msgd = await waText(page);
  assert.ok(hashOf(msgd.match(/file:\S+/)[0]) === `#c=${realToday}.${total}` && msgd.includes(total + '/500'));
  // reload lands on the next level; Daily returns to the saved result
  await page.reload();
  assert.ok((await page.textContent('#where')).includes('Level 2 of 30'));
  await page.locator('#daily').tap();
  assert.strictEqual(+(await page.textContent('#total')).split('/')[0], total);
  // practice does not overwrite
  await page.getByRole('button', { name: /Practice/ }).tap();
  assert.ok((await page.textContent('#main')).includes('practice'));
  await page.reload();
  assert.strictEqual(await page.evaluate(d => JSON.parse(localStorage.getItem('andaaza:d:' + d)).r.reduce((a, x) => a + x.s, 0), realToday), total);
  await ctx.close();

  // old challenge link (with a name), clipboard blocked
  const link = FILE + `#c=${realToday}.${total}.` + encodeURIComponent('Riya.K <b>').replace(/\./g, '%2E');
  const ch = await open(browser, {}, link, () => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('blocked')) } });
    document.execCommand = () => false;
  });
  assert.ok((await ch.page.textContent('#challenge')).includes(`Riya.K <b> scored ${total}/500`));
  await shot(ch.page, '17-challenge');
  await ch.page.getByRole('button', { name: 'Accept challenge' }).tap();
  await play(ch.page, realToday);
  assert.ok(/beat|wins|tie/.test(await ch.page.textContent('#versus')));
  await shot(ch.page, '18-versus');
  await ch.page.locator('#copy').tap();
  assert.ok((await ch.page.inputValue('#manual')).includes('#c='));
  await ch.ctx.close();

  // yesterday's challenge uses yesterday's puzzle
  const y = new Date(Date.now() + 19800000 - 86400000).toISOString().slice(0, 10);
  const old = await open(browser, {}, FILE + '#c=' + y + '.200');
  assert.ok((await old.page.textContent('#challenge')).includes('A friend scored 200/500'));
  assert.ok((await old.page.textContent('#challenge')).includes('fair fight'));
  await old.ctx.close();

  // several dates and both editions: every round type on a small phone
  const probe = await open(browser);
  const days = await probe.page.evaluate(() => {
    const A = window.Andaaza, out = [], seen = new Set();
    for (let i = 1; seen.size < 7 && i < 200; i++) {
      const d = new Date(Date.UTC(2026, 0, 1) + i * 86400000).toISOString().slice(0, 10), p = A.puzzle(d);
      if (p.set.length !== 5 || new Set(p.set).size !== 5 || p.set[4] !== 'roti') throw new Error('bad set ' + p.set);
      if (JSON.stringify(p) !== JSON.stringify(A.puzzle(d))) throw new Error('not deterministic');
      if (p.set.some(k => k !== 'roti' && !seen.has(k))) { p.set.forEach(k => k !== 'roti' && seen.add(k)); out.push(d); }
    }
    return out;
  });
  await probe.ctx.close();
  for (const [ed, tz] of [['world', OUT], ['desi', IN]]) for (const [n, d] of days.entries()) {
    const opts = { viewport: { width: 360, height: 640 }, timezoneId: tz };
    const day = await open(browser, opts, FILE + `#c=${d}.100`, onDate(d));
    // the intro lists only rounds really in that day's set
    const set = (await params(day.page, d)).set;
    const names = await day.page.evaluate(s => s.map(window.Andaaza.roundName).join(' \u00b7 '), set);
    assert.strictEqual(await day.page.textContent('#today'), names);
    if (n === 0) await shot(day.page, `${ed}-intro`);
    await day.page.getByRole('button', { name: 'Accept challenge' }).tap();
    const got = await play(day.page, d, `${ed}${n}-`);
    console.log(ed, d, set.join(' '), ':', got.join(' '));
    assert.ok(got.every(s => s >= 80));
    await inView(day.page, ed === 'world' ? '#share' : '#wa');
    await day.page.waitForTimeout(300);
    await shot(day.page, `${ed}${n}-result`);
    await saveCard(day.page, `${ed}${n}-card`);
    const words = await day.page.textContent('#main');
    if (ed === 'world') assert.ok(!/roti|chai|barfi|laddoo|puri|rangoli|haldi/i.test(words), words);
    await day.page.reload();
    assert.ok(await day.page.locator('#total').count());
    await day.ctx.close();
  }

  // results saved by the first version (with and without round kinds) still load
  // a returning player lands on a level and has a Daily button there
  const viaMore = async p => { if (!await p.locator('#nav #daily').count()) await drawOne(p, great()); await p.locator('#daily').tap(); };
  const legacy = await open(browser, {}, FILE, `localStorage.setItem('andaaza:d:${realToday}', JSON.stringify({ r: [{s:90,n:'a',a:.5},{s:80,n:'b',a:.4},{s:70,n:'c',a:20},{s:60,n:'d',a:5},{s:50,n:'e',a:[.1,.1]}] }))`);
  await viaMore(legacy.page);
  assert.strictEqual(await legacy.page.textContent('#total'), '350/500');
  assert.ok((await legacy.page.textContent('table')).includes('Puri centre'));
  await png(legacy.page);
  await legacy.ctx.close();
  const half = await open(browser, {}, FILE, `localStorage.setItem('andaaza:d:${realToday}', JSON.stringify({ r: [{s:90,n:'a',a:.5}] }))`);
  await viaMore(half.page);
  assert.ok((await half.page.textContent('#play')).includes('Barfi'));
  await half.ctx.close();
  const junk = await open(browser, {}, FILE, `localStorage.setItem('andaaza:d:${realToday}', JSON.stringify({ r: [{s:9,n:'a',k:'nope'}] }))`);
  await viaMore(junk.page);
  assert.ok((await junk.page.textContent('#play')).includes('Round 1/5'));
  await junk.ctx.close();

  // reload mid-pour or mid-timer cannot be used to retry; a seen colour or plate is not shown again
  for (const kind of ['chai', 'cooker', 'haldi', 'laddoo']) {
    const probe2 = await open(browser);
    const d = await probe2.page.evaluate(k => { for (let i = 1; ; i++) { const d = new Date(Date.UTC(2026, 0, 1) + i * 86400000).toISOString().slice(0, 10); if (window.Andaaza.puzzle(d).set[0] === k) return d; } }, kind);
    await probe2.ctx.close();
    const r = await open(browser, { viewport: { width: 360, height: 640 } }, FILE, onDate(d));
    await viaMore(r.page);
    const rt = await touch(r.page);
    if (kind === 'chai') { await rt('touchStart', ...await center(r.page, '#pour')); await r.page.waitForTimeout(500); }
    else if (kind === 'cooker') await r.page.locator('#timer').tap();
    else await r.page.locator('#ready').tap();
    await r.page.reload();
    await viaMore(r.page);
    if (kind === 'chai' || kind === 'cooker') assert.ok((await r.page.textContent('#play')).includes('Round 2/5'), kind);
    else assert.strictEqual(await r.page.locator('#ready').count(), 0, kind);
    await r.ctx.close();
  }

  // ---------- first-version roti links; rejected strokes; the daily score is untouched ----------
  const ro = await open(browser, {}, FILE + '#roti');
  const rt = await touch(ro.page);
  await noScroll(ro.page);
  assert.strictEqual(await ro.page.locator('#beat').count(), 0);
  await stroke(ro.page, rt, shape('circle', 55));
  assert.ok((await ro.page.textContent('#msg')).includes('bigger'));
  await stroke(ro.page, rt, [[60, 60], [150, 152], [300, 300], [200, 202], [280, 281], [300, 302], [310, 312], [320, 322]]);
  assert.ok((await ro.page.textContent('#msg')).includes('line'));
  await drawOne(ro.page, shape('egg', 110));
  assert.strictEqual(await ro.page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('andaaza:d:') || k === 'andaaza:streak').length), 0);
  await ro.ctx.close();
  for (const [hash, tz, word] of [['#roti=49', IN, 'roti'], ['#roti=84', OUT, 'pancake']]) {
    const o = await open(browser, { timezoneId: tz, viewport: { width: 360, height: 640 } }, FILE + hash);
    assert.ok((await o.page.textContent('#beat')).includes(`${word} scored ${hash.slice(6)}/100`), hash);
    await noScroll(o.page);
    await drawOne(o.page, great());
    await o.ctx.close();
  }

  // roti scoring on synthetic strokes
  const sc = await open(browser);
  const shapes = {};
  for (const k of ['circle', 'wobbly', 'egg', 'square']) shapes[k] = shape(k);
  shapes.tinyCircle = shape('circle', 55);
  shapes.openCircle = shape('circle').slice(0, 75);
  shapes.halfCircle = shape('circle').slice(0, 46);
  shapes.fastCircle = shape('circle').filter((p, i) => i % 9 === 0);
  shapes.triangle = [[180, 60], [290, 250], [70, 250], [180, 60]].flatMap((p, i, a) => i < 3 ? Array.from({ length: 20 }, (_, j) => [p[0] + (a[i + 1][0] - p[0]) * j / 20, p[1] + (a[i + 1][1] - p[1]) * j / 20]) : [p]);
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  shapes.scribble = Array.from({ length: 60 }, () => [60 + rnd() * 240, 60 + rnd() * 240]);
  shapes.spiral = Array.from({ length: 200 }, (_, i) => [180 + (30 + i * .5) * Math.cos(i / 10), 180 + (30 + i * .5) * Math.sin(i / 10)]);
  const res = await sc.page.evaluate(all => Object.fromEntries(Object.entries(all).map(([k, p]) => { const a = window.Andaaza.analyseRoti(p); return [k, a.ok ? [a.score, a.name] : [0, a.why]]; })), shapes);
  console.log('roti scores:', JSON.stringify(res));
  assert.ok(res.circle[0] >= 98 && res.fastCircle[0] >= 85);
  assert.ok(res.tinyCircle[0] === 0 && /bigger/.test(res.tinyCircle[1]), 'tiny circle rejected');
  assert.ok(res.wobbly[0] >= 60 && res.wobbly[0] <= 85, 'wobbly');
  assert.ok(res.square[0] < 45 && res.triangle[0] < 30 && res.scribble[0] <= 5 && res.spiral[0] <= 10 && res.halfCircle[0] <= 10);
  assert.ok(res.openCircle[0] < 80);
  assert.strictEqual(await sc.page.evaluate(p => window.Andaaza.analyseRoti(p).ok, shape('circle', 80)), false);
  assert.strictEqual(await sc.page.evaluate(p => window.Andaaza.analyseRoti(p).ok, shape('circle', 90)), true);
  // the code alone reproduces the score; hostile codes are refused
  const rt_ = await sc.page.evaluate(all => {
    const A = window.Andaaza;
    return Object.values(all).map(p => { const a = A.analyseRoti(p); if (!a.ok) return true; const s = A.readShape(a.code); return s.exact === a.exact && s.key === a.key && /^[A-Za-z0-9_-]{49}$/.test(a.code); });
  }, shapes);
  assert.ok(rt_.every(Boolean));
  assert.deepStrictEqual(await sc.page.evaluate(() => {
    const A = window.Andaaza;
    return [undefined, 5, '', 'A'.repeat(49), '_'.repeat(49), '_' + 'B'.repeat(48), 'f'.repeat(48), 'f'.repeat(50), '<' + 'f'.repeat(48), '_' + '_'.repeat(40) + 'ffffffff', { length: 49 }].map(c => A.readShape(c)).filter(Boolean).length;
  }), 0);
  for (const k of ['a', 'f', 'z', '9', '-']) assert.ok(await sc.page.evaluate(k => { const s = window.Andaaza.readShape(k.repeat(49)); return !s || (s.exact >= 0 && s.exact <= 100 && s.pts.every(p => p.every(Number.isFinite))); }, k));
  await sc.ctx.close();
  const good = 'f'.repeat(48);
  for (const h of ['#roti=101', '#roti=<b>', '#roti=007', '#p=', '#p=w.500', '#p=x.500._' + good, '#p=w.1001._' + good, '#p=w.500._' + good + 'f', '#p=w.500.' + '_'.repeat(49),
    '#p=w.500.<img src=x onerror=alert(1)>', '#p=w.-1._' + good, '#p=w.500._' + good.slice(1) + '%20', '#p=' + 'w'.repeat(5000), '#__proto__', '#c=<script>alert(1)</script>.1']) {
    const b = await open(browser, { timezoneId: OUT }, FILE + h);
    assert.strictEqual(await b.page.locator('#beat').count(), 0, h);
    assert.strictEqual(await b.page.locator('#main img[src="x"], #main script').count(), 0, h);
    if (h.startsWith('#p=')) assert.ok((await b.page.textContent('#broken')).includes('looks broken'), h);
    if (!h.startsWith('#c=')) assert.ok(await b.page.locator('#board').count(), h);
    await b.ctx.close();
  }
  // a link pasted into an open page is picked up
  const hc = await open(browser, { timezoneId: OUT });
  await hc.page.evaluate(h => location.hash = h, '#p=w.900._' + good);
  await hc.page.locator('#beat').waitFor();
  await hc.ctx.close();

  // shaky human strokes: a careful one lands around 80-93, 99+ is rare
  const hu = await open(browser);
  const spread = await hu.page.evaluate(() => {
    let s = 12345; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
    const out = Array.from({ length: 600 }, () => {   // lumpy by a few percent, ends that do not quite meet, finger tremor
      const h = [[2, gauss() * .022], [3, gauss() * .012], [4, gauss() * .006]].map(x => [...x, rnd() * 7]), drift = gauss() * .025, over = gauss() * .2 + .05, a0 = rnd() * 7;
      let jx = 0, jy = 0;
      return window.Andaaza.analyseRoti(Array.from({ length: 111 }, (_, i) => {
        const f = i / 110, a = a0 + f * (2 * Math.PI + over), r = 120 * h.reduce((v, [k, m, p]) => v + m * Math.sin(k * a + p), 1 + drift * (f - .5));
        jx = .6 * jx + .8 * gauss(); jy = .6 * jy + .8 * gauss();
        return [180 + r * Math.cos(a) + jx, 180 + r * Math.sin(a) + jy];
      })).exact;
    }).sort((a, b) => a - b);
    return { p10: out[60], p50: out[300], p90: out[540], top: out.filter(v => v >= 99).length / 600 };
  });
  console.log('careful human strokes:', JSON.stringify(spread));
  assert.ok(spread.p10 >= 72 && spread.p50 >= 82 && spread.p50 <= 91 && spread.p90 <= 95 && spread.top < .02, 'spread');
  await hu.ctx.close();
  // turning the phone mid-stroke cuts the stroke instead of scoring a jump
  const tn = await open(browser), tt = await touch(tn.page), arc = great();
  await tt('touchStart', ...await toPage(tn.page, ...arc[0]));
  for (const p of arc.slice(1, 40)) await tt('touchMove', ...await toPage(tn.page, ...p));
  await tn.page.setViewportSize({ width: 844, height: 390 });
  await tt('touchEnd');
  assert.strictEqual(await tn.page.locator('#pts').count(), 0);
  assert.ok((await tn.page.textContent('#msg')).includes('cut'));
  await tn.ctx.close();

  // ---------- festival dressing: Desi only, by the Asia/Kolkata date ----------
  const cases = [['2026-12-30', null], ['2026-12-31', 'newyear'], ['2027-01-01', 'newyear'], ['2027-01-02', null], ['2027-01-13', 'sankranti'], ['2027-01-15', 'sankranti'],
    ['2027-01-16', null], ['2027-01-25', 'republic'], ['2027-01-27', 'republic'], ['2027-01-28', null]];
  for (const [d, key] of cases) for (const [tz, want] of [[IN, key], [OUT, null]]) {
    const f = await open(browser, { timezoneId: tz }, FILE + `#c=${d}.100`, onDate(d));
    assert.strictEqual(await f.page.evaluate(() => document.documentElement.dataset.festival || null), want, d + tz);
    assert.strictEqual(await f.page.locator('#festive').count(), want ? 1 : 0, d);
    await f.ctx.close();
  }
  for (const [iso, key] of [['2026-12-30T18:29:00Z', null], ['2026-12-30T18:31:00Z', 'newyear']]) {
    const f = await open(browser, { timezoneId: 'America/New_York' }, FILE + '?desi', `Date.now = () => ${Date.parse(iso)}`);
    assert.strictEqual(await f.page.evaluate(() => document.documentElement.dataset.festival || null), key, iso);
    await f.ctx.close();
  }
  for (const [d, key] of [['2027-01-01', 'newyear'], ['2027-01-14', 'sankranti'], ['2027-01-26', 'republic']]) {
    const f = await open(browser, {}, FILE + `#c=${d}.100`, onDate(d));
    await shot(f.page, `f-${key}-intro`);
    await f.page.getByRole('button', { name: 'Accept challenge' }).tap();
    await play(f.page, d);
    const line = await f.page.evaluate(d => window.Andaaza.festivalFor(d).line, d);
    assert.strictEqual(await f.page.locator('#festline').count(), 1, d);
    assert.ok((await waText(f.page)).includes(line));
    await saveCard(f.page, `f-${key}-card`);
    await f.ctx.close();
  }
  const ed_ = await open(browser);
  assert.ok(await ed_.page.evaluate(() => window.Andaaza.EDITIONS.every(e => e.verdicts.length === 4 && e.verdicts.every(b => b.length === 2 && b.every(v => v.length > 10)))));
  // every word exists in both editions
  assert.ok(await ed_.page.evaluate(() => { const { w, d } = window.Andaaza.COPY, keys = o => Object.entries(o).map(([k, v]) => v && v.constructor === Object ? k + ':' + keys(v) : k).sort().join(); return keys(w) === keys(d); }));
  await ed_.ctx.close();

  // reduced motion: the score is final at once, no demo loop; every verdict list is complete
  const rm = await open(browser, { reducedMotion: 'reduce', timezoneId: OUT });
  await stroke(rm.page, await touch(rm.page), great());
  assert.strictEqual(await rm.page.textContent('#pts'), await rm.page.getAttribute('#pts', 'data-s'));
  await rm.page.waitForTimeout(400); await shot(rm.page, 'reduced-motion');
  assert.ok(await rm.page.evaluate(() => Object.values(window.Andaaza.VERDICTS).every(e => Object.keys(e).length === 8 && Object.values(e).every(v => v.length === 4 && v.every(b => b.length === 3)))));
  await rm.ctx.close();

  // old malicious challenge hashes
  const today = realToday;
  for (const h of [`#c=${today}.999.x`, `#c=${today}.10.%E0%A4%A`, '#c=2099-01-01.10.a', '#c=<script>alert(1)</script>', `#c=2026-02-31.5`]) {
    const b = await open(browser, {}, FILE + h);
    assert.strictEqual(await b.page.locator('#challenge').count(), 0, h);
    assert.ok((await b.page.textContent('#main')).includes('looks broken'), h);
    await b.ctx.close();
  }
  const x = await open(browser, {}, FILE + `#c=${today}.10.` + encodeURIComponent('<img src=x onerror=alert(1)>'));
  assert.strictEqual(await x.page.locator('#main img[src="x"]').count(), 0);
  assert.ok((await x.page.textContent('#challenge')).includes('<img src=x onerr scored'));
  await x.ctx.close();

  // storage blocked (private mode)
  const priv = await open(browser, {}, FILE, () => Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied'); } }));
  await viaMore(priv.page);
  await play(priv.page, realToday);
  assert.ok(await priv.page.locator('#total').count());

  // scoring simulation
  const sim = await priv.page.evaluate(() => {
    const A = window.Andaaza, S = A.SCORE;
    const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
    const run = kind => {
      const sum = [0, 0, 0, 0, 0, 0, 0], N = 20000;
      for (let i = 0; i < N; i++) {
        const P = A.puzzle('sim' + (i % 500)), c = P.chai, b = P.barfi, n = P.laddoo.want, s = P.cooker.want, R = P.puri.radius;
        let r;
        if (kind === 'random') r = [S.chai(Math.random(), c.want), S.barfi(Math.random(), b.want), S.laddoo(1 + Math.floor(Math.random() * 60), n),
          S.cooker(1 + Math.random() * 12, s), S.puri(Math.hypot(Math.random() * 360 - P.puri.x, Math.random() * 360 - P.puri.y), R)];
        else {
          // assumed typical human error (standard deviation): careful vs near-perfect
          const e = kind === 'careful' ? [.05, .03, .12, .45, .055] : [.008, .005, .01, .06, .012];
          r = [S.chai(c.want + gauss() * e[0], c.want), S.barfi(b.want + gauss() * e[1], b.want), S.laddoo(Math.round(n * (1 + gauss() * e[2])), n),
            S.cooker(s + gauss() * e[3], s), S.puri(Math.hypot(gauss(), gauss()) * R * e[4] / 1.25, R)];
        }
        const H = P.haldi.want, G = P.rangoli;
        if (kind === 'random') r.push(S.haldi([Math.random() * 360, Math.random() * 100, Math.random() * 100], H), S.rangoli(Math.hypot(Math.random() * 360 - G.mx, Math.random() * 360 - G.my)));
        else {
          const [dh, ds, dl, px] = kind === 'careful' ? [9, 10, 7, 11] : [1, 1, 1, 1.5];
          r.push(S.haldi([H[0] + gauss() * dh, H[1] + gauss() * ds, H[2] + gauss() * dl], H), S.rangoli(Math.hypot(gauss(), gauss()) * px));
        }
        r.forEach((v, j) => sum[j] += v);
      }
      return sum.map(v => Math.round(v / N));
    };
    return { random: run('random'), careful: run('careful'), perfect: run('perfect') };
  });
  console.log('simulated mean per round [chai barfi laddoo cooker puri haldi rangoli]:', JSON.stringify(sim));
  assert.ok(sim.random.every(v => v < 25), 'random low');
  assert.ok(sim.careful.every(v => v >= 58 && v <= 77), 'careful 60-75');
  assert.ok(sim.perfect.every(v => v >= 95), 'perfect 95+');
  await priv.ctx.close();
  await browser.close();
  assert.deepStrictEqual(errors, []);
  assert.deepStrictEqual(requests, []);
  console.log('ALL TESTS PASSED');
})().catch(e => { console.error(e.stack, errors); process.exit(1); });
