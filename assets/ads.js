/* Short Google ads at natural breaks (AdSense "H5 Games Ads"). Off until CONFIG.adClient holds an approved
   publisher id, so until then nothing is loaded and nothing leaves the page.
   Rules kept here: never in the first three levels, never on a retry, Today's special or a friend's challenge, at most one
   every two minutes, and the game always goes on if an ad is missing, slow or blocked. */
'use strict';
window.Ads = (() => {
const on = /^ca-pub-\d{10,20}$/.test(CONFIG.adClient || '') && /^https?:$/.test(location.protocol);
const GAP = 120000;
let ready = false, last = Date.now(), busy = false;
if (on) {
  window.adsbygoogle = window.adsbygoogle || [];
  const s = document.createElement('script');
  s.async = true; s.crossOrigin = 'anonymous';
  s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + CONFIG.adClient;
  s.dataset.adClient = CONFIG.adClient; s.dataset.adFrequencyHint = '120s';
  if (CONFIG.adTest) s.dataset.adbreakTest = 'on';
  document.head.append(s);
  window.adsbygoogle.push({ preloadAdBreaks: 'on', sound: muted ? 'off' : 'on', onReady: () => { ready = true; } });
}
// show an ad if one is due, then carry on; `then` runs exactly once whatever happens
function pause(name, then) {
  if (busy) return;
  if (!on || !ready || Date.now() - last < GAP) return then();
  busy = true;
  let over = false, showing = false;
  const go = () => { if (over) return; over = true; busy = false; then(); };
  const quiet = off => { try { if (off) fry(false); if (AC) off ? AC.suspend() : AC.resume(); } catch (e) {} };
  setTimeout(() => { if (!showing) go(); }, 1500);
  try {
    window.adsbygoogle.push({ type: 'next', name,
      beforeAd: () => { showing = true; last = Date.now(); quiet(true); },
      afterAd: () => quiet(false),
      adBreakDone: go });
  } catch (e) { go(); }
}
return { on, pause };
})();
