# Dead Center: portal submission (Poki + CrazyGames)

Live game files are untouched. Portal code: `portal/sdk-adapter.js` (common interface, no-SDK fallback,
tested in `portal/sdk-adapter.test.js`), `portal/portal.js` (glue, watches `#stage[data-state]`),
`portal/portal.css` (hides Share), `portal/<poki|crazygames>/index.html`.

Build upload folders + zips (python3, no deps; output git-ignored in `dist/`):
`python3 portal/build.py` (or `poki` / `crazygames`) -> `dist/portal-poki/`, `dist/portal-crazygames/` (~20 KB each).

## What is integrated (both)
- Load: SDK init (4 s timeout, then plain game), `gameLoadingFinished` (CG: `loadingStop`) after init.
- `gameplayStart` when the player grabs the square, `gameplayStop` when the result screen shows. Never fires twice in a row.
- Ad break: on "Try again", every 2nd finished round (`ROUNDS_PER_BREAK` in portal.js). Input blocked and screen dimmed
  during the break (game has no audio). Poki: `commercialBreak()` promise. CG: `ad.requestAd('midgame', {adStarted, adFinished, adError})`;
  errors (cooldown, adblock, unfilled) just resume the game.
- Share button hidden (no outgoing links / WhatsApp). No external links, no own ads, no splash.
- Page scroll/zoom blocked: arrow keys, space, wheel, gestures, dblclick; context menu already blocked; `user-select:none` already in style.css.
- localStorage in try/catch (already). Works with touch + mouse (pointer events), any iframe size (fills viewport, portrait + landscape).

## Poki
- Script `https://game-cdn.poki.com/scripts/v2/poki-sdk.js`; `PokiSDK.init()`; `setDebug(true)` is called on localhost.
- Test locally: `cd projects/dead-center && python3 -m http.server 8000`, open `http://localhost:8000/portal/poki/index.html`
  with DevTools console. Expect `[portal:poki] init ok`, then `gameplayStart` on drag, `gameplayStop, rounds N` on release,
  and on the 3rd round's "Try again": `commercialBreak requested` / `done`. In debug mode Poki shows a placeholder ad.
  Offline/blocked script: `init no SDK (fallback)` and the game still plays.
- Official test: upload zip to the Poki Inspector (developers.poki.com, needs m's account).
- Requirements found (developers.poki.com/guide/requirements-quality): desktop+mobile+tablet; full screen in portrait/landscape;
  localStorage in try/catch (done); no external requests (we have none besides the SDK); no outgoing links (use
  `PokiSDK.openExternalLink` if ever needed); mute audio during ads; prevent scroll keys/wheel (done); start/stop events not twice; remove debug code
  (only localhost-gated console logs remain); keep download small (done); static + animated thumbnail (animated: >=1080x1080, 1:1, 50 fps+, 4-6 s, mp4; static sizes: check Poki thumbnail guide, URL 404ed for me).
  A third-party source mentions 16:9 canvases 640x360/836x470/1031x580 should be covered fully: ours fills any size.

## CrazyGames
- Script `https://sdk.crazygames.com/crazygames-sdk-v3.js`; `await CrazyGames.SDK.init()`; environment is `local` on localhost automatically.
- Test locally: same server, open `http://localhost:8000/portal/crazygames/index.html`. Expect `init ok`, gameplay events
  and break logs. Locally the SDK simulates ads/may return `adError`; both paths resume the game. Official preview: CrazyGames Developer Portal
  (needs m's account). `?useLocalSdk` style flags exist in their docs: check them there.
- Requirements found (docs.crazygames.com): midgame interval ~3 min (SDK enforces, errors `adCooldown`); mute + pause on adStarted, resume on finish/error;
  initial download <= 50 MB (20 MB for mobile homepage; we are ~20 KB); Chrome/Edge must work, Safari ideally; mouse+keyboard, touch if mobile claimed;
  `user-select:none` on body (done); respect safe areas (done via env()); relative paths only (done); Basic Launch has no ads, Full Launch needs gameplay start/stop (done).
- Covers (all three required, same style, no borders, only title text, no "Play now"): 1920x1080 (16:9), 800x1200 (2:3), 800x800 (1:1).

## Submission checklist (m)
1. Poki: account at developers.poki.com; CrazyGames: account at developer portal. Fill developer name, contact e-mail, payout + tax info, Impressum/legal address if asked.
2. No exclusivity on either.
3. Upload `dist/dead-center-poki.zip` / `dist/dead-center-crazygames.zip`; run in the Inspector/preview first.
4. Assets are ready in `portal/assets/` (see Assets). Still missing: Poki animated mp4 thumbnail (no ffmpeg on the dev machine); check Poki's current static thumbnail sizes in their form and crop `poki-thumbnail-1080x1080.png` if needed.
5. Orientation setting: both. Input: mouse + touch. Languages: English (UI is English only; Poki likes more languages, German optional).
6. Category/tags: Skill, Casual, Puzzle; tags: precision, one-tap, minimalist, drag, impossible, mobile.

## Description drafts
Short EN: Drag the square to the exact center. Nobody has ever won.
Long EN: Dead Center is a tiny game with one rule: drag the square to the exact center of the screen and let go. You get your error in pixels, to four decimals. Get 0.0000 and you win. Nobody has. One drag, one score, instant retry. Beat your best.
Controls: Mouse or touch: press the square, drag, release. No keyboard needed.
Kurz DE: Zieh das Quadrat in die exakte Mitte. Noch nie hat es jemand geschafft.
Lang DE: Dead Center hat eine Regel: Zieh das Quadrat genau in die Bildschirmmitte und lass los. Dein Fehler wird auf vier Nachkommastellen in Pixeln angezeigt. Bei 0.0000 gewinnst du. Das hat noch niemand geschafft.

## Assets (portal/assets/, regenerate: `node portal/assets/make-assets.js` from projects/dead-center, needs Node 22 + Edge/Chrome)
- Covers (title only, no borders, same style): `crazygames-cover-1920x1080.png`, `crazygames-cover-800x1200.png`, `crazygames-cover-800x800.png`; `poki-thumbnail-1080x1080.png`; `icon-512x512.png`. Template: `cover.html`.
- Gameplay screenshots (real captures of the portal build): `screenshot-{1-start,2-drag,3-result,4-result}-landscape-1280x720.png` and `...-portrait-1080x1920.png`.

## Tested (headless Microsoft Edge, driven over the DevTools protocol; real mouse/touch input events)
Pages: live `index.html`, `portal/poki/`, `portal/crazygames/`, and the built `dist/portal-*` folders (flattened paths). Viewports 390x844 (touch, 2x) and 1280x720 (mouse).
SDK scripts were replaced by logging stubs (request interception), and also blocked entirely (offline).
- No console errors or exceptions anywhere (only a favicon 404 on the plain http.server and the blocked-CDN error in the offline runs).
- Drag works with touch and mouse (ready -> drag -> result), score and rating show, "Try again" starts a new round, no page scroll.
- Share button: visible on live, hidden on both portals.
- Poki log: setDebug, init, loadingFinished, then per round gameplayStart/gameplayStop (never twice in a row); ad break (`commercialBreak`) only on the 2nd "Try again", body gets `adbreak` (input blocked, dimmed) and clears after; 3rd round plays with no break.
- CrazyGames log: init, loadingStop, gameplayStart/Stop per round, `requestAd('midgame')` on the 2nd "Try again", game resumes after adFinished.
- Offline (SDK script blocked): game plays normally, no ad, no SDK calls, no exceptions (init falls back).
- Unit tests: center.test.js 9/9, sdk-adapter.test.js 5/5.
- Not covered: the real SDKs (stubs only; needs m's Inspector/preview), real phone/Safari.
- Fixed (2026-12-05): the random start square now avoids the intro title/text rects (`Center.randomStart` with measured rects, 16 px pad). Edge headless, 30 loads each at 390x844, 1280x720, 1920x1080 on live + poki + crazygames builds: 0 overlaps.

## Open quality risks
- Very thin game: portals may reject for low depth/retention (one mechanic, no progression, English only). Possible adds: daily seed, streak, more languages.
- Win is practically impossible by design; fine for portals but reviewers may ask.
- Poki wants `gameplayStart` on first input and breaks only when returning to gameplay: ours matches. CG Full Launch ad approval is manual.
- Credit line "Made by m · built with Claude" is shown: check portals' branding rules; remove if they object.
- SDK API facts verified from public docs where reachable (Poki guide, CG video-ads + technical + covers pages). Poki `setDebug` and CG gameplay signatures came from secondary sources.

## SDK verification (2026-12-05)
Checked `sdk-adapter.js` and the SDK script tags in the portal builds against the official docs. Result: no code changes needed.
- Poki: script `https://game-cdn.poki.com/scripts/v2/poki-sdk.js` in head, `PokiSDK.init()` promise (game must start on success and failure; adapter degrades to no-op), `gameLoadingFinished()`, `gameplayStart/Stop()`, `commercialBreak(cb).then(...)`: all match. Docs: https://developers.poki.com/guide/sdk-html5 (sdk.poki.com/html5 redirects/served HTTP 522 during the check; also saw https://developers.poki.com/guide/working-with-poki).
- CrazyGames v3: script `https://sdk.crazygames.com/crazygames-sdk-v3.js`, `await window.CrazyGames.SDK.init()`, `game.gameplayStart/gameplayStop/loadingStart/loadingStop/happytime`, `ad.requestAd('midgame'|'rewarded', {adStarted, adFinished, adError(error)})`: all match. Docs: https://docs.crazygames.com/sdk/intro/ , https://docs.crazygames.com/sdk/game/ , https://docs.crazygames.com/sdk/video-ads/ .
- Not verifiable: `PokiSDK.setDebug` (not on the fetched page; adapter guards it with an existence check, only used when debug is on). Not used by the adapter, so not checked: Poki `rewardedBreak` (docs: callback + `.then(success)`), `happyTime`, CG `hasAdblock` (docs text and example differ in casing).
- Tests: `node --test` for the kit and `node sdk-adapter.test.js` for the portal pass.
