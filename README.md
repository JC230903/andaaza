# Andaaza

A one-minute daily "eye test" to challenge friends with. Static files, no build, no external requests.

## Host
Upload `index.html`, `favicon.svg` and `og.png` to any static host.

The `og:image` and `og:url` tags in `index.html` point at the GitHub Pages address; change them if the site moves.

## Config (top of the script in index.html)
- `upiId`: if filled, shows a UPI support link in the footer. Empty = hidden.
- `analyticsUrl`: if filled, sends `visit`/`start`/`finish` beacons and the footer text changes to say so. Empty = no tracking.

## Test
`node test.js` (needs Playwright with Chromium). Screenshots go to `shots/`.

## Limits
Scores live on the player's phone and the challenge link is not signed, so a determined friend can fake a score.
