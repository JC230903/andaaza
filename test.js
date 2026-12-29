// node test.js  (Playwright + Chromium)
const path = require('path'), fs = require('fs'), assert = require('assert');
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/opt/node-tools/node_modules/playwright'); }
const FILE = 'file://' + path.join(__dirname, 'index.html');
const SHOTS = path.join(__dirname, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });
const errors = [], requests = [];

async function open(browser, opts = {}, url = FILE, init) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, ...opts });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { if (!/^(file|data):/.test(r.url())) requests.push(r.url()); });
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

(async () => {
  const browser = await pw.chromium.launch();
  // full game
  const { ctx, page } = await open(browser);
  await shot(page, '01-home');
  await noScroll(page);
  await page.getByRole('button', { name: /Play today/ }).tap();
  const P0 = await params(page);
  const scores = await play(page, realToday, 'r-');
  console.log('near-perfect touch play', P0.set.join(' '), ':', scores.join(' '));
  assert.ok(scores.every(s => s >= 80 && s <= 100), 'accurate play should score high');
  const total = +(await page.textContent('#total')).split('/')[0];
  assert.strictEqual(total, scores.reduce((a, s) => a + s, 0));
  await shot(page, '15-result');
  // result card
  const size = await page.$eval('#card', async i => { await i.decode(); return [i.naturalWidth, i.naturalHeight]; });
  assert.deepStrictEqual(size, [1080, 1350]);
  const saveCard = async n => fs.writeFileSync(path.join(SHOTS, n), Buffer.from((await page.getAttribute('#card', 'src')).split(',')[1], 'base64'));
  await saveCard('23-card.png');
  await page.evaluate(() => { navigator.canShare = () => false; });
  const dl = page.waitForEvent('download'); await page.locator('#sharecard').tap();
  assert.strictEqual((await dl).suggestedFilename(), 'andaaza.png');
  await page.evaluate(() => { navigator.canShare = () => true; navigator.share = async d => { window.shared = [d.files[0].name, d.files[0].size, d.text]; }; });
  await page.locator('#sharecard').tap();
  const shared = await page.evaluate(() => window.shared);
  assert.ok(shared[0] === 'andaaza.png' && shared[1] > 20000 && shared[2].includes('#c='));
  await page.$eval('#app', a => a.scrollTop = a.scrollHeight); await shot(page, '16-result-bottom');
  await page.locator('#name').fill('Riya.K <b>');
  const wa = decodeURIComponent((await page.getAttribute('#wa', 'href')).split('?text=')[1]);
  const link = wa.match(/file:\S+/)[0];
  assert.ok(link.includes('#c=') && wa.includes(total + '/500'));
  // reload keeps result, no replay
  await page.reload();
  assert.strictEqual(+(await page.textContent('#total')).split('/')[0], total);
  // practice does not overwrite
  await page.getByRole('button', { name: /Practice/ }).tap();
  assert.ok((await page.textContent('#main')).includes('practice'));
  await page.reload();
  assert.strictEqual(+(await page.textContent('#total')).split('/')[0], total);
  await ctx.close();

  // challenge link, with clipboard blocked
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
  await ch.page.getByRole('button', { name: 'Copy' }).tap();
  assert.ok((await ch.page.inputValue('#manual')).includes('#c='));
  await ch.ctx.close();

  // yesterday's challenge uses yesterday's puzzle, then offers today's
  const y = new Date(Date.now() + 19800000 - 86400000).toISOString().slice(0, 10);
  const old = await open(browser, {}, FILE + '#c=' + y + '.200');
  assert.ok((await old.page.textContent('#challenge')).includes('A friend scored 200/500'));
  assert.ok((await old.page.textContent('#challenge')).includes('fair fight'));
  await old.ctx.close();

  // several dates: every round type, on a small phone, plus one full result card per date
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
  for (const [n, d] of days.entries()) {
    const day = await open(browser, { viewport: { width: 360, height: 640 } }, FILE, onDate(d));
    await day.page.getByRole('button', { name: /Play today/ }).tap();
    const got = await play(day.page, d, `s${n}-`);
    const set = (await params(day.page, d)).set;
    console.log(d, set.join(' '), ':', got.join(' '));
    assert.ok(got.every(s => s >= 80));
    const wb = await day.page.locator('#wa').boundingBox();
    assert.ok(wb.y + wb.height <= 640, 'share button visible without scrolling');
    await shot(day.page, `s${n}-result`);
    fs.writeFileSync(path.join(SHOTS, `s${n}-card.png`), Buffer.from((await day.page.getAttribute('#card', 'src')).split(',')[1], 'base64'));
    await day.page.reload();
    assert.ok(await day.page.locator('#total').count());
    // a friend opening the link gets the same set
    const link = decodeURIComponent((await day.page.getAttribute('#wa', 'href')).split('?text=')[1]).match(/file:\S+/)[0];
    const fr = await open(browser, {}, link, onDate(d));
    assert.strictEqual(await fr.page.textContent('#today'), await day.page.evaluate(s => s.map(k => window.Andaaza.NAMES[k]).join(' \u00b7 '), set));
    await fr.ctx.close(); await day.ctx.close();
  }

  // results saved before this version (no round kinds) still load
  const legacy = await open(browser, {}, FILE, `localStorage.setItem('andaaza:d:${realToday}', JSON.stringify({ r: [{s:90,n:'a',a:.5},{s:80,n:'b',a:.4},{s:70,n:'c',a:20},{s:60,n:'d',a:5},{s:50,n:'e',a:[.1,.1]}] }))`);
  assert.strictEqual(await legacy.page.textContent('#total'), '350/500');
  assert.ok((await legacy.page.textContent('table')).includes('Puri centre'));
  await legacy.page.$eval('#card', i => i.decode());
  await legacy.ctx.close();
  const half = await open(browser, {}, FILE, `localStorage.setItem('andaaza:d:${realToday}', JSON.stringify({ r: [{s:90,n:'a',a:.5}] }))`);
  await half.page.getByRole('button', { name: 'Continue: round 2 of 5' }).tap();
  assert.ok((await half.page.textContent('#play')).includes('Barfi'));
  await half.ctx.close();
  const junk = await open(browser, {}, FILE, `localStorage.setItem('andaaza:d:${realToday}', JSON.stringify({ r: [{s:9,n:'a',k:'nope'}] }))`);
  assert.ok(await junk.page.getByRole('button', { name: /Play today/ }).count());
  await junk.ctx.close();

  // reload mid-pour or mid-timer cannot be used to retry; a seen colour or plate is not shown again
  for (const kind of ['chai', 'cooker', 'haldi', 'laddoo']) {
    const probe2 = await open(browser);
    const d = await probe2.page.evaluate(k => { for (let i = 1; ; i++) { const d = new Date(Date.UTC(2026, 0, 1) + i * 86400000).toISOString().slice(0, 10); if (window.Andaaza.puzzle(d).set[0] === k) return d; } }, kind);
    await probe2.ctx.close();
    const r = await open(browser, { viewport: { width: 360, height: 640 } }, FILE, onDate(d));
    await r.page.getByRole('button', { name: /Play today/ }).tap();
    const rt = await touch(r.page);
    if (kind === 'chai') { await rt('touchStart', ...await center(r.page, '#pour')); await r.page.waitForTimeout(500); }
    else if (kind === 'cooker') await r.page.locator('#timer').tap();
    else await r.page.locator('#ready').tap();
    await r.page.reload();
    if (kind === 'chai' || kind === 'cooker') {
      await r.page.getByRole('button', { name: 'Continue: round 2 of 5' }).tap();
    } else {
      await r.page.getByRole('button', { name: /Play today/ }).tap();
      assert.strictEqual(await r.page.locator('#ready').count(), 0, kind);
    }
    await r.ctx.close();
  }

  // just the roti: tiny and straight strokes rejected, share, daily score untouched
  const ro = await open(browser, {}, FILE + '#roti');
  const rt = await touch(ro.page);
  await noScroll(ro.page);
  await stroke(ro.page, rt, shape('circle', 55));
  assert.ok((await ro.page.textContent('#msg')).includes('bigger'));
  await stroke(ro.page, rt, [[60, 60], [150, 152], [300, 300], [200, 202], [280, 281], [300, 302], [310, 312], [320, 322]]);
  assert.ok((await ro.page.textContent('#msg')).includes('line'));
  await shot(ro.page, 'roti-1-empty');
  await stroke(ro.page, rt, shape('egg', 110));
  const score = await pts(ro.page);
  await shot(ro.page, 'roti-2-reveal');
  await ro.page.getByRole('button', { name: 'Share my roti' }).tap();
  const msg = decodeURIComponent((await ro.page.getAttribute('#wa', 'href')).split('?text=')[1]);
  assert.ok(msg.startsWith(`My roti scored ${score}/100. Make a rounder one`) && msg.endsWith(`index.html#roti=${score}`));
  await shot(ro.page, 'roti-3-result');
  fs.writeFileSync(path.join(SHOTS, 'roti-4-card.png'), Buffer.from((await ro.page.getAttribute('#card', 'src')).split(',')[1], 'base64'));
  assert.strictEqual(await ro.page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('andaaza:d:') || k === 'andaaza:streak').length), 0);
  await ro.page.getByRole('button', { name: 'Play the daily puzzle' }).tap();
  await ro.page.getByRole('button', { name: 'Just the roti' }).tap();
  assert.ok(await ro.page.locator('#rotimode').count());
  await ro.page.getByRole('button', { name: 'Back to home' }).tap();
  assert.ok(await ro.page.getByRole('button', { name: /Play today/ }).count());
  await ro.ctx.close();
  const ro2 = await open(browser, { viewport: { width: 360, height: 640 } }, FILE + '#roti');
  await stroke(ro2.page, await touch(ro2.page), shape('square', 90));
  await pts(ro2.page); await noScroll(ro2.page); await shot(ro2.page, 'roti-5-small');
  await ro2.ctx.close();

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
  assert.ok(res.circle[0] >= 98 && res.fastCircle[0] >= 93);
  assert.ok(res.tinyCircle[0] === 0 && /bigger/.test(res.tinyCircle[1]), 'tiny circle rejected');
  assert.ok(res.wobbly[0] >= 60 && res.wobbly[0] <= 85, 'wobbly');
  assert.ok(res.square[0] < 45 && res.triangle[0] < 30 && res.scribble[0] <= 5 && res.spiral[0] <= 10 && res.halfCircle[0] <= 10);
  assert.ok(res.openCircle[0] < 80);
  assert.strictEqual(await sc.page.evaluate(p => window.Andaaza.analyseRoti(p).ok, shape('circle', 80)), false);
  assert.strictEqual(await sc.page.evaluate(p => window.Andaaza.analyseRoti(p).ok, shape('circle', 90)), true);
  await sc.page.goto(FILE + '#roti=84'); await sc.page.reload();
  assert.ok((await sc.page.textContent('#beat')).includes('84/100'));
  for (const bad of ['#roti=101', '#roti=<b>', '#roti=007']) { await sc.page.goto(FILE + bad); await sc.page.reload(); assert.strictEqual(await sc.page.locator('#rotimode').count(), 0, bad); }
  await sc.ctx.close();

  // festival editions follow the IST date; other days are plain
  const cases = [['2026-12-30', null], ['2026-12-31', 'newyear'], ['2027-01-01', 'newyear'], ['2027-01-02', null], ['2027-01-13', 'sankranti'], ['2027-01-15', 'sankranti'],
    ['2027-01-16', null], ['2027-01-25', 'republic'], ['2027-01-27', 'republic'], ['2027-01-28', null]];
  for (const [d, key] of cases) {
    const f = await open(browser, {}, FILE, onDate(d));
    assert.strictEqual(await f.page.evaluate(() => document.documentElement.dataset.edition || null), key, d);
    assert.strictEqual(await f.page.locator('#festive').count(), key ? 1 : 0, d);
    await noScroll(f.page);
    await f.ctx.close();
  }
  // IST midnight, not the phone's or UTC midnight
  for (const [iso, key] of [['2026-12-30T18:29:00Z', null], ['2026-12-30T18:31:00Z', 'newyear']]) {
    const f = await open(browser, { timezoneId: 'America/New_York' }, FILE, `Date.now = () => ${Date.parse(iso)}`);
    assert.strictEqual(await f.page.evaluate(() => document.documentElement.dataset.edition || null), key, iso);
    await f.ctx.close();
  }
  for (const [d, key] of [['2027-01-01', 'newyear'], ['2027-01-14', 'sankranti'], ['2027-01-26', 'republic'], ['2027-02-10', null]]) {
    const f = await open(browser, {}, FILE, onDate(d));
    await shot(f.page, `f-${key || 'normal'}-home`);
    await f.page.getByRole('button', { name: /Play today/ }).tap();
    await play(f.page, d);
    const line = await f.page.evaluate(d => (window.Andaaza.festivalFor(d) || {}).line || null, d);
    const msg = decodeURIComponent((await f.page.getAttribute('#wa', 'href')).split('?text=')[1]);
    assert.strictEqual(await f.page.locator('#festline').count(), line ? 1 : 0, d);
    assert.strictEqual(/Happy/.test(msg), !!line, d);
    if (line) assert.ok(msg.includes(line));
    await shot(f.page, `f-${key || 'normal'}-result`);
    fs.writeFileSync(path.join(SHOTS, `f-${key || 'normal'}-card.png`), Buffer.from((await f.page.getAttribute('#card', 'src')).split(',')[1], 'base64'));
    await f.ctx.close();
  }
  const ed = await open(browser);
  assert.ok(await ed.page.evaluate(() => window.Andaaza.EDITIONS.every(e => e.verdicts.length === 4 && e.verdicts.every(b => b.length === 2 && b.every(v => v.length > 10)))));
  await ed.ctx.close();

  // reduced motion: the score is final at once; every verdict list is complete
  const rm = await open(browser, { reducedMotion: 'reduce' }, FILE, onDate('2026-01-03'));
  await rm.page.getByRole('button', { name: /Play today/ }).tap();
  const m = await touch(rm.page);
  await m('touchStart', ...await center(rm.page, '#pour')); await rm.page.waitForTimeout(900); await m('touchEnd');
  assert.strictEqual(await rm.page.textContent('#pts'), '+' + await rm.page.getAttribute('#pts', 'data-s'));
  assert.ok(await rm.page.evaluate(() => Object.values(window.Andaaza.VERDICTS).every(v => v.length === 4 && v.every(b => b.length === 3))));
  await rm.ctx.close();

  // malicious hashes
  const today = new Date(Date.now() + 19800000).toISOString().slice(0, 10);
  for (const h of [`#c=${today}.999.x`, `#c=${today}.10.%E0%A4%A`, '#c=2099-01-01.10.a', '#c=<script>alert(1)</script>', `#c=2026-02-31.5`]) {
    const bad = await open(browser, {}, FILE + h);
    assert.strictEqual(await bad.page.locator('#challenge').count(), 0, h);
    assert.ok((await bad.page.textContent('#main')).includes('looks broken'), h);
    await bad.ctx.close();
  }
  const x = await open(browser, {}, FILE + `#c=${today}.10.` + encodeURIComponent('<img src=x onerror=alert(1)>'));
  assert.strictEqual(await x.page.locator('#main img').count(), 0);
  assert.ok((await x.page.textContent('#challenge')).includes('<img src=x onerr scored'));
  await x.ctx.close();

  // storage blocked (private mode)
  const priv = await open(browser, {}, FILE, () => Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied'); } }));
  await priv.page.getByRole('button', { name: /Play today/ }).tap();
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
})().catch(e => { console.error(e.message, errors); process.exit(1); });
