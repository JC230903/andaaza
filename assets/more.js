/* The collection book, the unlocked kitchen gear and Rush hour. */
'use strict';
window.More = (() => {
const S = window.Shapes, J = window.Journey, PI2 = Math.PI * 2;
const desi = () => ed() === 'd';

/* ---------- collection book ---------- */
const PAN_HINT = { full: 'Score 92 on a pancake.', near: 'So close to round.', egg: 'Make it slightly oval.', potato: 'Lumpy. Gently lumpy.', square: 'A pancake with four corners?', tri: 'A pancake with three corners?', long: 'Surf on your breakfast.', half: 'Give up halfway round.', map: 'Draw a country that does not exist.', noodle: 'Scribble like you mean it.' };
const FLOP = { egg: 'Scramble it.', square: 'Sit on the sandwich.', triangle: 'Let the cheese melt.', heart: 'Break a heart.', drop: 'Spill it.', leaf: 'Neglect your salad.', crescent: 'Peel something odd.', star: 'Drop a star.', flower: 'Sit on a flower.', mushroom: 'Grow something worrying.', cloud: 'Call in a storm.', fish: 'Leave the fish out.', cupcake: 'Drop it, icing first.', person: 'Scare the baker.', crown: 'Dethrone someone.' };
const SHAPEWORD = { egg: 'egg', square: 'square', triangle: 'triangle', heart: 'heart', drop: 'drop', leaf: 'leaf', crescent: 'crescent', star: 'star', flower: 'flower', mushroom: 'mushroom', cloud: 'cloud', fish: 'fish', cupcake: 'cupcake', person: 'gingerbread friend', crown: 'crown' };
const hintFor = key => {
  const [s, t] = key.split('.');
  return s === 'pancake' ? PAN_HINT[t] : t === '0' ? `Three stars on the ${SHAPEWORD[s]}.` : t === '1' ? `Serve a decent ${SHAPEWORD[s]}.` : FLOP[s];
};
function cardArt(c, key, code) {
  const g = c.g, [s] = key.split('.');
  rrect(g, 0, 0, 100, 100, 12, '#3a3442');
  if (s === 'pancake') {
    const sh = code && readShape(code);
    if (sh) { const f = fit(sh.pts, 76, 72, 50, 53); plated(g, sh.pts, f.x, f.y, f.s, sh.exact, { seed: code, crown: false, gear: J.gear() }); return true; }
  } else if (code) {
    const d = S.decode(code);
    if (d) { const u = J.unit(d[0].pts), b = S.box(u.pts), k = 39; J.snack(g, s, u.pts, 50 - (b.x0 + b.x1) / 2 * k, 52, k, +key.split('.')[1] === 2 ? 30 : +key.split('.')[1] ? 72 : 93, { topping: 0 }); return true; }
  }
  rrect(g, 0, 0, 100, 100, 12, '#b8a485');
  J.poly(g, J.outline(s === 'pancake' ? 'circle' : s, 50, 50, 68), null, 0, 'rgba(74,37,18,.55)');
  text(g, '?', 50, 53, 34, '#fff6e4', 'center', null);
  return false;
}
function book(tab = 'cards') {
  place('book', () => book(tab));
  shownDate = null;
  const p = J.load(), stars = J.totalStars();
  const found = J.CARDS.filter(k => p.c[k]).length;
  const tabs = el('div', { class: 'tabs' }, ...[['cards', `Cards ${found}/${J.CARDS.length}`], ['gear', 'Pans and faces']].map(([id, label]) => {
    const b = J.chip(label, () => book(id), 'tab-' + id); b.setAttribute('aria-pressed', String(tab === id)); return b;
  }));
  const body = [];
  if (tab === 'cards') {
    const jobs = [];
    body.push(el('div', { class: 'grid', id: 'cards' }, ...J.CARDS.map(key => {
      const c = canvas(100, 100, 'card', 'Card'); c.removeAttribute('id');
      const has = !!p.c[key];
      jobs.push(() => cardArt(c, key, p.c[key]));
      return el('div', { class: 'cardx' + (has ? '' : ' undiscovered'), 'data-key': key }, c, has ? J.cardName(key) : '???', el('span', {}, has ? J.cardName(key, desi() ? 'w' : 'd') : hintFor(key)));
    })));
    jobs.forEach(f => f());
    artReady.then(() => jobs.forEach(f => f()));
  } else {
    const jobs = [];
    for (const [kind, title] of [['pan', 'Pans'], ['topping', 'Toppings'], ['face', 'Faces']]) {
      const all = [null, ...J.list(kind + 's')];
      body.push(el('div', { class: 'shelfname' }, title), el('div', { class: 'grid' }, ...all.map(it => {
        const c = canvas(100, 100, 'gear', it ? it.name : 'House'); c.removeAttribute('id');
        const open = !it || it.stars <= stars, on = it ? p.e[kind] === it.id && open : !all.some(x => x && x.id === p.e[kind] && x.stars <= stars);
        const paint = () => {
          const g = c.g; c.clear();
          g.save(); rrect(g, 0, 0, 100, 100, 12); g.clip();
          skillet(g, 100, 100, 12);
          if (kind === 'pan') { if (it) J.safe(g, () => it.draw(g, 100, 100)); }
          else {
            const pts = Array.from({ length: 40 }, (_, i) => [Math.cos(i / 40 * PI2), Math.sin(i / 40 * PI2)]);
            const r = kind === 'face' ? 38 : 33, y = kind === 'face' ? 52 : 60;
            food(g, pts, 50, y, r, { seed: 'gear' });
            if (kind === 'face') { if (it) J.safe(g, () => it.draw(g, 50, y + 3, r, .9)); else face(g, 50, y + 3, r, 90); }
            else if (it) J.safe(g, () => it.draw(g, 50, y, r)); else sprite(g, 'butter', 50, y - 20, r * .5, -.12);
          }
          g.restore();
        };
        jobs.push(paint);
        const b = el('button', { type: 'button', class: 'cardx gear', 'data-gear': kind + ':' + (it ? it.id : ''), 'aria-pressed': String(on), onclick: () => {
          const e = J.load().e;
          if (it) e[kind] = it.id; else delete e[kind];
          J.persist();
          const at = document.getElementById('app').scrollTop; book('gear'); document.getElementById('app').scrollTop = at;
        } }, c, it ? it.name : 'House', el('span', {}, open ? on ? 'In use' : 'Tap to use' : `\u2605 ${it.stars} to unlock`));
        if (!open) b.disabled = true;
        return b;
      })));
    }
    jobs.forEach(f => f());
    artReady.then(() => jobs.forEach(f => f()));
    body.unshift(el('div', { class: 'onwood' }, `You have ${stars} \u2605. Stars open new things.`));
  }
  const up = J.nextLevel();
  screen('book', topBar(),
    el('div', { class: 'chips' }, J.chip('\u2039 Map', J.leave(J.map), 'back'), up <= 30 ? J.chip(`Level ${up}`, () => J.play(up), 'go') : null),
    tabs, ...body);
  redraw = () => book(tab);
}

/* ---------- Rush hour: customers order shapes, the clock shrinks, one miss ends it ---------- */
const ORDERS = [['circle', 'egg', 'square', 'triangle'], ['heart', 'star', 'drop', 'leaf'], ['cloud', 'crescent', 'flower', 'mushroom', 'fish', 'cupcake', 'crown']];
const WORD = { circle: ['pancake', 'roti'], egg: ['egg', 'anda'], square: ['toast', 'barfi'], triangle: ['pizza slice', 'samosa'], heart: ['heart', 'dil'], star: ['star', 'sitara'], drop: ['drop', 'boond'], leaf: ['leaf', 'paan'], cloud: ['cloud', 'badal'], crescent: ['crescent', 'chaand'], flower: ['flower', 'phool'], mushroom: ['mushroom', 'khumb'], fish: ['fish', 'machhli'], cupcake: ['cupcake', 'cupcake'], crown: ['crown', 'taj'] };
// how far off an order may be and still be served: under what a different shape would measure (50 sits at 3.1 x K)
const RUSH_OFF = { circle: .1, egg: .12, drop: .085, star: .15 };
const rushLevel = shape => ({ n: 2, shape, twist: '', k: (RUSH_OFF[shape] || .12) / 3.1 });
const limitFor = n => Math.max(3.8, 8 * Math.pow(.94, n));
function customer(c, i, mood) {
  const g = c.g, skin = ['#f2c29a', '#c98a5c', '#8d5a3a', '#e8a97c', '#a8704a'][i % 5], hair = ['#3a1f12', '#111', '#7a3f1d', '#d8d8d8', '#b0472a'][(i * 3 + 1) % 5];
  c.clear();
  oval(g, 28, 30, 24, 25, hair); oval(g, 28, 34, 21, 21, skin);
  oval(g, 28, 15, 20, 9, hair);
  face(g, 28, 36, 30, Math.round(30 + 65 * mood));
}
function rush(theirs, shift) {
  place('rush', () => rush(theirs, shift));
  shownDate = null;
  const best = J.load().r;
  const go = J.chip('Open the stall', () => start(theirs, shift), 'rushgo', '');
  screen('rush', topBar(),
    el('h1', {}, 'Rush hour'),
    theirs !== undefined ? el('div', { class: 'card', id: 'beat' }, el('h2', {}, `Your friend served ${theirs} customer${theirs === 1 ? '' : 's'}.${shift ? ' Same orders. Beat that!' : ' Beat that!'}`)) : null,
    el('div', { class: 'card' }, el('h2', {}, desi() ? 'Customers aa rahe hain!' : 'Customers are queueing!'), el('div', { class: 'soft' }, 'Draw each order in one stroke. The clock gets shorter. One miss ends the shift.')),
    best ? el('div', { class: 'onwood', id: 'best' }, `Your best: ${best} served`) : null,
    go, el('div', { class: 'chips' }, J.chip('\u2039 Map', J.leave(J.map), 'back')));
  J.backdrop(3);
  redraw = () => rush(theirs, shift);
}
function start(theirs, shift = Math.floor(Math.random()*36**7).toString(36).padStart(7,'0')) {
  const rnd = seeded('rush:' + shift);
  let served = 0, last = '';
  const next = () => {
    const pool = ORDERS.slice(0, served < 3 ? 1 : served < 8 ? 2 : 3).flat().filter(s => s !== last);
    const shape = served ? pool[Math.floor(rnd() * pool.length)] : 'circle';
    last = shape;
    const word = WORD[shape][desi() ? 1 : 0], limit = limitFor(served) * 1000;
    const c = canvas(360, 360, 'board', 'Draw the order here'), box = stage(c, 'pan', 262);
    const who = canvas(56, 56, 'who', 'Customer'); customer(who, served, 1);
    const bar = el('i'), msg = el('div', { id: 'msg', 'aria-live': 'polite' }, `${served} served`);
    screen('play',
      el('div', { class: 'lvtop' }, J.chip('\u2039 Stop', () => rush(theirs,shift), 'back'), el('div', { class: 'where' }, 'Rush hour', el('span', { id: 'served', 'data-n': String(served) }, `${served} served \u00b7 best ${J.load().r}`)), muteButton()),
      el('div', { class: 'card order', id: 'order', 'data-shape': shape }, who, el('h2', { id: 'task' }, desi() ? `Ek ${word} dena!` : `One ${word}, please!`), J.thumb(shape)),
      el('div', { class: 'timebar', 'aria-hidden': 'true' }, bar), box, msg);
    J.backdrop(3);
    let t0 = performance.now(), away = 0;   // away: when the page was hidden
    let done = false;
    const miss = (strokes, r) => { done = true; over(served, shape, strokes, r, theirs, shift); };
    const eng = J.engine(c, box, msg, { shape, twist: '', min: 90, done: strokes => {
      if (done) return;
      done = true;
      const code = S.encode(strokes), r = S.judge(rushLevel(shape), code);
      if (!r || r.score < S.PASS) { sound('womp'); return later(() => over(served, shape, strokes, r, theirs, shift), 450); }
      served++;
      sound('ding', 1 + Math.min(.6, served * .03), .55);
      const u = J.unit(r.strokes[0].pts);
      c.clear(); J.pan(c.g); J.snack(c.g, shape, u.pts, u.x, u.y, u.s, r.score, { topping: 0 });
      text(c.g, Math.round(r.score) + '!', 180, 34, 34, '#ffe27a', 'center', '#4a2512');
      msg.textContent = `${served} served`;
      later(next, 650);
    } });
    let shown = 1;
    const tick = () => {
      if (!c.isConnected || done) return;
      if (away || document.hidden) return void requestAnimationFrame(tick);
      const left = clamp(1 - (performance.now() - t0) / limit);
      bar.style.transform = `scaleX(${left})`;
      if (left < .3) bar.className = 'low';
      if (Math.abs(shown - left) > .08) customer(who, served, shown = left);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    const expire = () => {   // a stroke in progress is judged as it stands
      if (done || away) return;
      const left = limit - (performance.now() - t0);
      if (left > 30) return void later(expire, left);
      if (eng.drawing() && eng.force()) return;
      miss(null, null);
    };
    later(expire, limit);
    const hide = () => {   // the clock stops while the page is away, so a phone call does not end the shift
      if (!c.isConnected || done) return document.removeEventListener('visibilitychange', hide);
      if (document.hidden) away = away || performance.now();
      else if (away) { t0 += performance.now() - away; away = 0; later(expire, limit - (performance.now() - t0)); }
    };
    document.addEventListener('visibilitychange', hide);
  };
  next();
}
function over(served, shape, strokes, r, theirs, shift) {
  const p = J.load(), record = served > p.r;
  if (record) { p.r = Math.min(999, served); J.persist(); }
  const c = canvas(200, 200, 'missed', 'The order that was missed'), g = c.g;
  const paint = () => {
    c.clear(); skillet(g, 200, 200, 30);
    if (r) {
      const u = J.unit(r.strokes[0].pts), k = 150 / (u.s * 2);
      J.snack(g, shape, u.pts, 100, 100, u.s * k, Math.min(r.score, 40), { topping: 0 });
    }
    J.poly(g, J.outline(shape, 100, 100, 150), '#fff', 3, null, [8, 7]);
  };
  paint(); artReady.then(paint);
  const url = baseUrl() + '#rush=' + served + '.' + shift;
  const card = el('img', { id: 'card', class: 'hide', alt: 'Rush hour result' });
  const ensure = () => {
    if (card.getAttribute('src')) return;
    const { c: k, g: x } = cardBase(1080, 1350);
    shout(x, 'Rush hour', 540, 150, 120); shout(x, String(served), 540, 520, 420);
    shout(x, served === 1 ? 'customer served' : 'customers served', 540, 800, 80, 940, '#ffe27a');
    shout(x, desi() ? 'Tum kitne sambhaloge?' : 'How many can you serve?', 540, 1180, 62, 960);
    shout(x, 'andaaza', 540, 1285, 46, 400, '#ffe27a');
    card.src = k.toDataURL('image/png');
  };
  const s = sharing(`Andaaza Rush hour: I served ${served}. Same orders. Can you beat me?\n${url}`, card, ensure);
  s.wa.classList.add('hide'); s.wa.tabIndex = -1;
  const guard = performance.now();
  const soon = fn => () => { if (performance.now() - guard > 500) fn(); };
  screen('rushover', topBar(),
    el('div', { class: 'total', id: 'total' }, String(served), el('small', {}, ' served')),
    el('div', { class: 'tag' }, theirs !== undefined ? (served > theirs ? 'You win!' : served === theirs ? 'Tie! One more?' : 'To win: ' + (theirs+1)) : record && served ? 'New best!' : `Best: ${p.r}`),
    el('div', { class: 'joke', id: 'verdict' }, r ? `That was not quite a ${WORD[shape][desi() ? 1 : 0]}.` : `The ${WORD[shape][desi() ? 1 : 0]} took too long.`),
    el('div', { style: 'width:min(200px,50vw);margin:0 auto' }, c),
    J.chip(theirs === undefined ? 'Play again' : 'Rematch', soon(() => theirs === undefined ? (window.Ads ? window.Ads.pause('rush', () => start()) : start()) : start(theirs,shift)), 'again', ''),
    el('div', { class: 'chips' }, J.chip(tx('challenge'), () => s.send(), 'share'), J.chip('Map', soon(J.leave(J.map)), 'tomap'), J.chip('Book', soon(() => book()), 'tobook')),
    s.status, el('div', {}, card, s.wa));
  c.style.width = '100%';
  J.backdrop(3);
}

return { book, rush, limitFor, rushLevel, customer };
})();
