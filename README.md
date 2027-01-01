# Andaaza (version 5)

A link opens straight onto one challenge: draw a round pancake (Desi edition: roti) in one stroke, watch it cook, send it to a friend.
The pancake is level 1 of a 30-level Kitchen Journey (5 kitchens of 6, same one stroke), with stars, a map,
a collection book, unlockable pans, toppings and faces, and an endless Rush hour after kitchen 1.
"Daily 5" is the five-round daily puzzle. Static files, no build, no requests to other sites.

**Today's special** (`assets/specials.js` for the 31 foods, `assets/daily.js` for the rest): one order a day, by the player's
local date (Daily 5 still uses the India date). Mondays are plain, Sundays have a twist. The first drawing is stamped on a
month calendar; "Try again" only raises the best. Missed days can be caught up, badges count stamps in a month (3, 7, 15, 25),
and there is no streak. If `specials.js` does not load, the game runs without the feature. Phone Back walks to the screen before.

## Host
Upload `index.html`, `assets/`, `favicon.svg`, `og.png` and `LICENSES.md` to any static host.
The `og:image` and `og:url` tags in `index.html` point at the GitHub Pages address; change them if the site moves.

## Editions
Desi when the phone's time zone is Asia/Kolkata or Asia/Calcutta, otherwise worldwide. The on-screen switch is remembered.
`?desi` and `?world` in the address override it. Same puzzles and scoring in both.

## Links
- `#p=<w|d>.<score x10>.<49 characters>`: a drawn shape. The score is recomputed from the shape.
- `#c=YYYY-MM-DD.total[.name]`: daily puzzle challenge.
- `#roti` and `#roti=49`: first-version links, still work.
- `#l=<w|d>.<level 2-30>.<score x10>.<135 or 270 characters>`: a level drawing; the score is recomputed.
- `#rush=<served>.<7-character order seed>`: a Rush hour score to beat (same orders on rematch, self-reported score). Older score-only links also work.
- `#s=<w|d>.YYYY-MM-DD.<score x10>.<135 characters>`: that day's special; the score is recomputed. It stamps the visitor's
  calendar only if the date is their today and they draw it themselves.

## Config (top of the script in index.html)
- `upiId`: if filled, shows a UPI support link in the footer. Empty = hidden.
- `analyticsUrl`: if filled, sends `visit`/`start`/`finish`/`roti` beacons. Empty = no tracking.

## Test
Ads: `assets/ads.js` is off while `CONFIG.adClient` in index.html is empty. Put the approved AdSense publisher id there
(`ca-pub-...`) to switch it on; `adTest: true` shows Google's fake test ads. `ads.txt` belongs in the root of the
`jc230903.github.io` site, not in this folder. Never click your own ads.

`node test.js` (needs Playwright with Chromium). `node test.js journey` runs only the levels, book and Rush part;
`node test.js daily` only the specials, calendar, their links and Back.
Screenshots go to `shots/`. `node sim.js` prints the difficulty table (simulated thumbs, three skill levels);
level forgiveness is the `K` list in `assets/shapes.js`. Progress is one `andaaza:save` object in localStorage.

## Limits
Links are not signed, so a determined friend can forge a shape or a daily score.

## Returning and sharing
The Daily 5 button shows partial progress or a check on completion. Finish a daily puzzle to see the next day's first order and your three-day ticket. The reset follows India time. Progress stays in this browser. Challenge links contain only game data. If native sharing is unavailable, a dialog offers the link, a download and WhatsApp. These actions are opt-in. No analytics or payment account is configured.
