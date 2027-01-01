// node ads-test.js: ad breaks with Google's script replaced by a stand-in. No real ad is requested.
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = on => http.createServer((q, s) => {
  const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!f.startsWith(__dirname) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  let b = fs.readFileSync(f);
  if (on && f.endsWith('index.html')) b = Buffer.from(String(b).replace("adClient: ''", "adClient: 'ca-pub-1234567890123456'"));
  s.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); s.end(b);
});
const FAKE = mode => `(() => { const q = window.adsbygoogle; window.breaks = [];
  const run = o => { if (o.onReady) setTimeout(o.onReady, 20); if (o.type) { window.breaks.push(o.name); if ('${mode}' === 'hang') return; if ('${mode}' === 'none') return o.adBreakDone({ breakStatus: 'noAdPreloaded' }); o.beforeAd(); setTimeout(() => { o.afterAd(); o.adBreakDone({ breakStatus: 'viewed' }); }, 2500); } };
  q.forEach(run); window.adsbygoogle = { push: run }; })();`;
(async () => {
  const b = await chromium.launch();
  const save = JSON.stringify({ v: 1, s: { 1: 3, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2 }, k: {}, f: {}, c: {}, e: {}, r: 0 });
  const each = await Promise.all(['off', 'show', 'none', 'hang', 'blocked'].map(async mode => {
    const sv = server(mode !== 'off'); await new Promise(r => sv.listen(0, r));
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Europe/London' })).newPage(), out = [], errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.route(u => u.hostname !== 'localhost', r => { out.push(r.request().url()); return mode === 'blocked' ? r.abort() : r.fulfill({ contentType: 'text/javascript', body: FAKE(mode) }); });
    await p.addInitScript(s => { localStorage.setItem('andaaza:save', s); window.skew = 0; const now = Date.now; Date.now = () => now() + window.skew; }, save);
    await p.goto(`http://localhost:${sv.address().port}/`); await p.waitForTimeout(700);
    const due = ms => p.evaluate(ms => { window.skew += ms; }, ms);
    const call = () => p.evaluate(() => new Promise(r => { const t = performance.now(); let n = 0; window.Ads.pause('level', () => { n++; setTimeout(() => r([n, performance.now() - t - 3000]), 3000); }); }));
    const [n0, t0] = await call(); assert.strictEqual(n0, 1); assert.ok(t0 < 300, mode + ' first call waits ' + t0);
    assert.strictEqual(await p.evaluate(() => (window.breaks || []).length), 0, 'no ad in the first two minutes');
    await due(130000);
    const [n1, t1] = await call(); assert.strictEqual(n1, 1, mode + ' continues exactly once');
    assert.ok(mode === 'show' ? t1 > 2300 && t1 < 3500 : mode === 'hang' ? t1 > 1300 && t1 < 2300 : t1 < 300, mode + ' took ' + t1);
    if (mode === 'show') { await call(); assert.strictEqual(await p.evaluate(() => window.breaks.length), 1, 'not twice within two minutes'); }
    assert.strictEqual(out.length, mode === 'off' ? 0 : 1, mode + ' requests ' + out); assert.deepStrictEqual(errs, []);
    await p.goto(`http://localhost:${sv.address().port}/privacy.html`); assert.ok(await p.locator('h1').isVisible());
    await p.screenshot({ path: '/tmp/priv.png', fullPage: true });
    sv.close(); return mode;
  }));
  await b.close(); console.log('ADS TESTS PASSED', each.join(' '));
})().catch(e => { console.error(e); process.exit(1); });
