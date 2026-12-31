/* Today's special, the stamp calendar and their links. The shapes come from specials.js; without it this is null
   and the game is as before. Days are the player's own local dates. */
'use strict';
window.Daily = (() => {
const S = window.Shapes, J = window.Journey;
if (!S || !J || !Array.isArray(window.SPECIALS)) return null;
const desi = () => ed() === 'd', e = () => desi() ? 1 : 0, say = (w, d) => desi() ? d : w;
const FIRST = '2026-01-01', BADGES = [3, 7, 15, 25], BADGE_NAMES = [['Taster', 'Regular', 'Favourite', 'Head table'], ['Chakhne wale', 'Pakke grahak', 'Khaas mehmaan', 'Shahi daawat']];

const pair = a => Array.isArray(a) && a.length === 2;
const valid = x => x && typeof x.id === 'string' && x.id.length <= 40 && pair(x.name) && pair(x.order) && pair(x.fact) && pair(x.names) && x.tone && typeof x.detail === 'function' &&
  Array.isArray(x.cmds) && x.cmds.length > 2 && x.cmds.every(c => Array.isArray(c) && [2, 4, 6].includes(c.length) && c.every(Number.isFinite));
const ITEMS = [];
for (const x of window.SPECIALS) try {
  if (!valid(x)) continue;
  S.define('sp:' + x.id, x);
  const T = S.target('sp:' + x.id), b = S.box(T.pts);
  S.TIME['sp:' + x.id] = Math.max(7, Math.min(10, Math.round(T.len)));
  ITEMS.push({ ...x, wide: b.w / Math.max(b.w, b.h), tall: b.h / Math.max(b.w, b.h) });
} catch (err) {}
if (!ITEMS.length) return null;

/* ---------- days and orders ---------- */
const two_ = n => String(n).padStart(2, '0');
const today = () => { const d = new Date(Date.now()); return `${d.getFullYear()}-${two_(d.getMonth() + 1)}-${two_(d.getDate())}`; };
const num = date => Math.round(Date.parse(date + 'T00:00:00Z') / DAY);
const dateOf = n => new Date(n * DAY).toISOString().slice(0, 10);
const utc = (date, o) => new Date(date + 'T00:00:00Z').toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' });
const weekday = date => utc(date, { weekday: 'long' });
// the same for everyone on a date. 12 and 31 share no factor, so no food comes back inside 31 days
function orderFor(date) {
  const n = ITEMS.length, step = n === 31 ? 12 : 1, item = ITEMS[(num(date) * step % n + n) % n];
  const rnd = seeded('special' + date), pick = a => a[Math.floor(rnd() * a.length)], day = weekday(date);
  // Mondays are plain, Sundays are tricky; the hard shapes never get worse than exact size
  let twist = day === 'Monday' ? '' : item.level === 'tricky' ? (day === 'Sunday' ? 'size' : pick(['', '', 'size']))
    : day === 'Sunday' ? pick(['turn', 'memory', 'fade']) : pick(item.level === 'easy' ? ['', 'size', 'time', 'fade', 'memory'] : ['', '', 'size', 'time', 'fade']);
  if (twist === 'size' && item.tall / item.wide > 1.35) twist = '';   // a tall shape would not fit at that width
  const k = (item.k > 0 ? item.k : .045) * ({ memory: 1.2, turn: 1.15, time: 1.1, fade: 1.1 }[twist] || 1);
  return { date, item, twist, level: { shape: 'sp:' + item.id, twist, k } };
}
const judge = (date, code) => S.judge(orderFor(date).level, code);

/* ---------- stamps, inside the one saved object ---------- */
const stamp = date => J.load().d[date];
const played = () => Object.keys(J.load().d).length > 0;
const inMonth = month => Object.keys(J.load().d).filter(k => k.startsWith(month)).length;
// the first serve is the stamp; later ones can only raise the best
function record(date, item, code, score, o) {
  const p = J.load(), kept = p.d[date], old = kept && judge(date, kept.c) ? kept : null;   // a damaged one is drawn again
  if (!o.mayStamp || date > today()) return 'none';
  if (!old) { p.d[date] = { c: code, s: score, b: score, u: date < o.opened ? 1 : 0, i: item.id }; J.persist(); return 'stamped'; }
  if (score > old.b) { old.b = score; J.persist(); return 'best'; }
  return 'kept';
}

/* ---------- pictures ---------- */
// the player's outline as that food; pts are around (0,0) with half the longer side 1
function plate(g, item, pts, cx, cy, s, score, cook = 1) {
  const burn = score < 50 ? Math.min(.6, .2 + (50 - score) / 90) * cook : 0;
  food(g, pts, cx, cy, s, { seed: item.id, cook, burn, puff: score >= 70 ? .2 * cook : 0, tones: item.tone });
  const b = S.box(pts), mirrored = item.mirror && S.match(pts.map(p => [p[0] * 100, p[1] * 100]), 'sp:' + item.id).m < 0;
  const squeeze = v => Math.max(.75, Math.min(1.3, v));
  g.save(); g.translate(cx, cy);
  g.clip(smooth(pts.map(p => [p[0] * s, p[1] * s])));
  g.globalAlpha = (1 - burn * .7) * cook;
  g.scale(s * squeeze(b.w / 2 / item.wide) * (mirrored ? -1 : 1), s * squeeze(b.h / 2 / item.tall));
  try { item.detail(g); } catch (err) {}
  g.restore();
}
function customer(date, size = 56) {
  const c = canvas(56, 56, 'who', 'Customer'); c.removeAttribute('id'); c.className = 'who';
  c.style.width = c.style.height = size + 'px';
  if (window.More) window.More.customer(c, num(date) % 1000, 1);
  return c;
}
function silhouette(date) {
  const c = canvas(56, 56, 'tomorrow', 'Tomorrow\u2019s order, as a shadow');
  rrect(c.g, 0, 0, 56, 56, 14, '#f3dcae');
  J.poly(c.g, J.outline('sp:' + orderFor(date).item.id, 28, 28, 44), '#2a1609', 1.5, '#2a1609');
  return c;
}
const starRow = n => el('div', { class: 'stars', id: 'stars', 'data-stars': String(n), role: 'img', 'aria-label': n + ' of 3 stars' },
  ...[0, 1, 2].map(i => el('i', { class: i < n ? 'on' : '', style: `--d:${.4 + i * .18}s`, 'aria-hidden': 'true' }, '\u2605')));

/* ---------- the card and its two small links ---------- */
function card(guard = f => f) {
  const date = today(), o = orderFor(date), x = stamp(date);
  const b = el('button', { type: 'button', class: 'spcard', id: 'special', onclick: guard(() => { leaveChallenge(); open(today()); }) },
    customer(date, 42),
    el('span', { class: 'txt' }, el('b', {}, say('Today\u2019s special', 'Aaj ka special')),
      el('span', {}, x ? say(`Served: ${x.s.toFixed(1)} \u00b7 see tomorrow\u2019s`, `Ban gaya: ${x.s.toFixed(1)} \u00b7 kal ka dekho`) : `\u201c${o.item.order[e()]}\u201d`)),
    x ? el('i', { class: 'done', 'aria-hidden': 'true' }, '\u2713') : el('i', { class: 'newmark' }, say('new', 'naya')));
  return b;
}
function links(guard = f => f) {
  const link = (label, id, fn) => el('button', { type: 'button', class: 'link', id, onclick: guard(fn) }, label);
  return [link(say('My stamps', 'Mere stamps'), 'tocal', () => { leaveChallenge(); calendar(); }), link(dailyLabel(), 'daily', playMore)];
}

/* ---------- one order: draw it ---------- */
// an order opened on top of the calendar is its own step, so Back returns to the calendar
const step = () => trail.list.some(p => p.key === 'stamps') ? 'day' : 'special';
function open(date, friend_) { stamp(date) ? result(date, { friend: friend_ }) : order(date, { friend: friend_ }); }
function order(date, o = {}) {
  const O = orderFor(date), item = O.item, opened = today(), friend_ = o.friend;
  place(step(), () => open(date, friend_));
  shownDate = null;
  const c = canvas(360, 360, 'board', 'Draw the order here'), box = stage(c, 'pan', friend_ ? 345 : 292);
  const msg = el('div', { id: 'msg', 'aria-live': 'polite' });
  const what = date === opened ? say('Today\u2019s special', 'Aaj ka special') : date < opened && !stamp(date) && !friend_ ? say('Catch up', 'Pichla order') : 'Special';
  screen('special',
    el('div', { class: 'lvtop' }, J.chip('\u2039 Back', () => goBack(() => { leaveChallenge(); J.map(); }), 'back'),
      el('div', { class: 'where', id: 'where' }, what, el('span', {}, `${weekday(date)} \u00b7 ${utc(date, { day: 'numeric', month: 'short' })}`)), muteButton()),
    friend_ ? el('div', { class: 'card', id: 'beat' }, el('h2', {}, say(`Beat your friend\u2019s ${friend_.score.toFixed(1)}`, `Dost ka ${friend_.score.toFixed(1)} hara ke dikhao`))) : null,
    el('div', { class: 'card ask spask' }, customer(date),
      el('div', {}, el('h2', { id: 'task' }, item.name[e()]), el('div', { class: 'soft', id: 'line' }, `\u201c${item.order[e()]}\u201d`),
        O.twist ? el('div', { class: 'twist', id: 'twist' }, S.TWIST[O.twist][e()]) : null),
      J.thumb('sp:' + item.id, 60, O.twist === 'memory')),
    box, msg);
  J.backdrop(num(date) % 5);
  redraw = () => order(date, o);
  J.engine(c, box, msg, { shape: O.level.shape, twist: O.twist, min: 110, done: (strokes, late) => {
    const code = S.encode(strokes), r = S.judge(O.level, code);
    if (!r) return order(date, o);
    // a friend's link stamps nothing but today's own order
    const status = record(date, item, code, r.score, { mayStamp: !friend_ || date === today(), opened });
    track('special');
    result(date, { code, friend: friend_, status, late, fresh: true });
  } });
}

/* ---------- the result ---------- */
function result(date, o = {}) {
  const O = orderFor(date), item = O.item, mine = stamp(date), friend_ = o.friend;
  const code = o.code || (mine && mine.c), r = code && S.judge(O.level, code);
  if (!r) return order(date, o);
  place(step(), () => open(date, friend_));
  shownDate = null;
  const score = r.score, stars = S.stars(2, score), tier = stars === 3 ? 0 : stars ? 1 : 2, now = today();
  const note = o.late && !stars ? say('The clock ran out!', 'Time khatam!') : r.note ? r.note.replace(/!$/, '') + '.' : '';
  // what is shared and kept is the stamp, so a practice round cannot pose as it
  const sent = mine ? { code: mine.c, score: (S.judge(O.level, mine.c) || { score: mine.s }).score } : { code, score };
  const url = baseUrl() + '#s=' + ed() + '.' + date + '.' + Math.round(sent.score * 10) + '.' + sent.code;
  const emoji = '\u2b50'.repeat(S.stars(2, sent.score)) || '\ud83e\udd62';
  const msg = say(`Andaaza ${weekday(date)} special: ${emoji} ${sent.score.toFixed(1)}/100. Same order, your turn:\n${url}`, `Andaaza ${weekday(date)} special: ${emoji} ${sent.score.toFixed(1)}/100. Same order, ab tum banao:\n${url}`);
  const s = sharing(msg, { src: '' }, () => {});
  const send = () => { if (navigator.share) navigator.share({ text: msg }).catch(x => { if (x.name !== 'AbortError') s.doCopy(); }); else s.doCopy(); };
  let primary;
  const practice = mine && mine.c !== code;
  if (desi()) { primary = s.wa; primary.textContent = practice ? 'Apna stamp WhatsApp karo' : 'WhatsApp pe challenge bhejo'; }
  else { primary = btn(practice ? 'Share my stamp' : 'Challenge a friend', send); primary.id = 'share'; s.wa.classList.add('hide'); s.wa.tabIndex = -1; s.wa.setAttribute('aria-hidden', 'true'); }

  const day = utc(date, { day: 'numeric', month: 'short' });
  const line = !mine ? say(`Not stamped: this ${date > now ? 'is' : 'was'} ${day}\u2019s order.`, `Stamp nahi: yeh ${day} ka order ${date > now ? 'hai' : 'tha'}.`)
    : o.status === 'stamped' ? say('Stamped on your calendar.', 'Calendar par stamp lag gaya.')
    : mine.c === code && mine.b <= mine.s ? say(mine.u ? 'Your catch-up stamp.' : 'Your stamp.', 'Tumhara stamp.')
    : say(`Stamp ${mine.s.toFixed(1)} \u00b7 best ${mine.b.toFixed(1)}`, `Stamp ${mine.s.toFixed(1)} \u00b7 best ${mine.b.toFixed(1)}`);

  // the drawing, cooked, with the order dashed over it
  const paint = (c, size, rr, rscore, cook = 1) => {
    const u = J.unit(rr.strokes[0].pts), b = S.box(u.pts), k = size * .76 / Math.max(b.w, b.h), g = c.g, mid = size / 2;
    c.clear(); skillet(g, size, size, size / 9);
    plate(g, item, u.pts, mid, mid, k, rscore, cook);
    const outline = rr.fits[0].outline.map(p => [mid + (p[0] - u.x) / u.s * k, mid + (p[1] - u.y) / u.s * k]);
    J.poly(g, outline, 'rgba(20,8,2,.5)', 4, null, [7, 6]); J.poly(g, outline, '#fff', 2, null, [7, 6]);
  };
  let picture, anim = null;
  const theirs = friend_ && S.judge(O.level, friend_.code);
  if (theirs) {
    const a = canvas(170, 170, 'theirs', 'Your friend\u2019s drawing'), b = canvas(170, 170, 'mine', 'Your drawing');
    const side = (cv, label, value, win) => el('div', { class: 'side' + (win ? ' win' : '') }, cv, el('div', { class: 'who' }, value.toFixed(1), el('span', {}, label)));
    const draw = () => { paint(a, 170, theirs, theirs.score); paint(b, 170, r, score); };
    draw(); artReady.then(draw);
    const diff = score - theirs.score;
    picture = el('div', { id: 'versus' }, el('h2', {}, tx(diff > 0 ? 'win' : diff < 0 ? 'lose' : 'tie')),
      el('div', { class: 'pair' }, side(a, tx('friend'), theirs.score, diff < 0), side(b, tx('you'), score, diff > 0)));
  } else {
    const c = canvas(360, 360, 'board', 'Your drawing, cooked'), box = stage(c, 'pan', innerHeight < 700 ? 452 : 490);
    box.classList.add('spboard');
    picture = box;
    const t0 = performance.now();
    anim = () => {
      const t = o.fresh && !still() ? clamp((performance.now() - t0) / 1100) : 1;
      paint(c, 360, r, score, t);
      if (t < 1) frame = requestAnimationFrame(anim);
    };
  }

  const count = el('span', { id: 'countdown' }), next = dateOf(num(now) + 1);
  const tom = el('div', { class: 'card tom', id: 'tom' }, silhouette(next), el('div', {}, el('b', {}, say('Tomorrow\u2019s order', 'Kal ka order')), count));
  const midnight = new Date(Date.now()); midnight.setHours(24, 0, 0, 0);
  const tick = () => {
    const left = Math.ceil((midnight - Date.now()) / 1000);
    count.textContent = left > 0 ? say('in ', '') + [left / 3600, left / 60 % 60, left % 60].map(n => two_(Math.floor(n))).join(':') + say('', ' mein') : say('is ready. Tap here', 'taiyaar hai. Yahan tap karo');
    if (left <= 0) tom.onclick = () => { leaveChallenge(); open(today()); };
  };
  const guard = (() => { const t = performance.now(); return fn => () => { if (!o.fresh || performance.now() - t > 400) fn(); }; })();
  const up = J.nextLevel();
  const nextB = J.chip(up === 1 ? say('Pancake', 'Roti') : up <= 30 ? say('Next level', 'Agla level') : 'Map', guard(() => { leaveChallenge(); J.next(); }), 'next');
  screen('specialresult', topBar(),
    el('div', { class: 'onwood', id: 'where' }, `${weekday(date)} special \u00b7 ${utc(date, { day: 'numeric', month: 'short' })}`),
    el('div', { class: 'sphead', id: 'result' }, starRow(stars), el('div', { class: 'scoreline' }, el('b', { id: 'pts', 'data-s': score.toFixed(1) }, score.toFixed(1)), el('small', {}, '/100'))),
    el('div', { class: 'tag', id: 'shape' }, item.names[e()][tier]),
    el('div', { class: 'joke', id: 'verdict' }, el('b', {}, item.name[e()] + '. '), (note ? note + ' ' : '') + item.fact[e()]),
    picture,
    el('div', { class: 'onwood', id: 'stampline' }, line),
    tom, primary,
    el('div', { class: 'chips' }, J.chip(say('Try again', 'Phir se'), guard(() => order(date, { friend: friend_ })), 'retry'), J.chip('Stamps', guard(() => { leaveChallenge(); calendar(date.slice(0, 7)); }), 'tocal'), nextB),
    s.status, desi() ? null : s.wa);
  J.backdrop(num(date) % 5);
  redraw = () => result(date, { ...o, fresh: false });
  tick(); ticker = setInterval(tick, 1000);
  if (anim) { anim(); artReady.then(() => { if (!o.fresh || still()) anim(); }); }
  if (o.fresh) {
    if (stars >= 2) sound('ding', 1, .6); else if (stars) sound('drop', 1.2, .5); else sound('womp');
    if (stars === 3) { sound('yay', 1, .55); confettiBurst(); }
  }
}

/* ---------- the stamp calendar ---------- */
const shift = (month, by) => dateOf(num(month + '-15') + by * 30).slice(0, 7);
function calendar(month) {
  const now = today(), thisMonth = now.slice(0, 7);
  if (!month || month > thisMonth) month = thisMonth;   // a friend's tomorrow can be next month
  place('stamps', () => calendar(month));
  shownDate = null;
  const got = inMonth(month), rank = BADGES.filter(n => got >= n).length;
  const first = new Date(month + '-01T00:00:00Z'), lead = (first.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const jobs = [], cells = Array.from({ length: lead }, () => el('span'));
  for (let d = 1; d <= days; d++) {
    const date = month + '-' + two_(d), x = stamp(date), future = date > now, old = date < FIRST;
    const cell = el('button', { type: 'button', class: 'day' + (x ? ' got' + (x.u ? ' late' : '') : '') + (date === now ? ' today' : '') + (future || old ? ' off' : ''), 'data-d': date,
      'aria-label': `${utc(date, { day: 'numeric', month: 'long' })}` + (x ? `, stamped, ${Math.round(x.s)}` + (x.u ? ', catch up' : '') : date === now ? ', today' : ''),
      onclick: () => { leaveChallenge(); open(date); } }, el('em', {}, String(d)));
    if (future || (old && !x)) cell.disabled = true;
    if (x) {
      const c = canvas(40, 40, 'stamp', ''); c.removeAttribute('id'); c.setAttribute('aria-hidden', 'true');
      const S_ = S.decode(x.c), item = ITEMS.find(i => i.id === x.i) || orderFor(date).item;
      if (S_) jobs.push(() => { const u = J.unit(S_[0].pts), b = S.box(u.pts); c.clear(); plate(c.g, item, u.pts, 20, 20, 33 / Math.max(b.w, b.h), x.s); });
      cell.append(c, el('b', {}, String(Math.round(x.s))));
    }
    cells.push(cell);
  }
  jobs.forEach(f => f());
  artReady.then(() => jobs.forEach(f => f()));
  const arrow = (label, to, id, aria, off) => { const b = J.chip(label, () => calendar(to), id); b.setAttribute('aria-label', aria); b.disabled = off; return b; };
  const next = BADGES[rank];
  screen('calendar', topBar(),
    el('div', { class: 'calbar' },
      arrow('\u2039', shift(month, -1), 'prev', 'Month before', month <= FIRST.slice(0, 7)),
      el('h2', { id: 'month' }, utc(month + '-01', { month: 'long', year: 'numeric' })),
      arrow('\u203a', shift(month, 1), 'nextmonth', 'Month after', month >= thisMonth)),
    el('div', { class: 'card cal rank' + rank, id: 'cal', 'data-rank': String(rank) },
      el('div', { class: 'week', 'aria-hidden': 'true' }, ...['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => el('span', {}, d))),
      el('div', { class: 'days' }, ...cells)),
    el('div', { class: 'onwood', id: 'count' }, say(`${got} stamp${got === 1 ? '' : 's'} this month`, `Is mahine ${got} stamp`) + (month === thisMonth && next ? say(` \u00b7 next badge at ${next}`, ` \u00b7 agla badge ${next} par`) : '')),
    el('div', { class: 'badges', id: 'badges' }, ...BADGES.map((n, i) => el('div', { class: 'badge b' + (i + 1) + (got >= n ? ' on' : '') }, el('i', {}, String(n)), el('span', {}, BADGE_NAMES[e()][i])))),
    el('div', { class: 'onwood soft2' }, say('Any earlier day can be caught up.', 'Purane din kabhi bhi bana lo.')),
    J.chip(stamp(now) ? say('See today\u2019s special', 'Aaj ka special dekho') : say('Play today\u2019s special', 'Aaj ka special banao'), () => { leaveChallenge(); open(today()); }, 'calplay', 'go'),
    el('div', { class: 'chips' }, J.chip('\u2039 Back', () => goBack(() => { leaveChallenge(); J.map(); }), 'back'), J.chip('Map', J.leave(J.map), 'tomap')));
  redraw = () => calendar(month);
}

/* ---------- friend links: #s=edition.date.score.code ---------- */
function openLink(hash) {
  const m = /^#s=([wd])\.(\d{4}-\d{2}-\d{2})\.(\d{1,4})\.([A-Za-z0-9_-]{135})$/.exec(hash);
  if (!m || +m[3] > 1000) return false;
  const date = m[2];
  // a friend east of here may already be on tomorrow
  if (!Date.parse(date + 'T00:00:00Z') || dateOf(num(date)) !== date || date < FIRST || num(date) > num(today()) + 1) return false;
  const r = judge(date, m[4]);   // the score in the address is never trusted
  if (!r) return false;
  linkEd = m[1];
  const friend_ = { code: m[4], score: r.score };
  stamp(date) ? result(date, { friend: friend_ }) : order(date, { friend: friend_ });
  return true;
}

return { ITEMS, today, orderFor, card, links, open, order, result, calendar, openLink, played, record, stamp, inMonth };
})();
