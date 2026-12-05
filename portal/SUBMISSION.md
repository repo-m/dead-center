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
4. Assets still needed (not generated, no image tooling without new deps): CG 3 covers (sizes above); Poki static thumbnail + animated mp4 thumbnail; 2-4 screenshots (landscape + portrait phone).
5. Orientation setting: both. Input: mouse + touch. Languages: English (UI is English only; Poki likes more languages, German optional).
6. Category/tags: Skill, Casual, Puzzle; tags: precision, one-tap, minimalist, drag, impossible, mobile.

## Description drafts
Short EN: Drag the square to the exact center. Nobody has ever won.
Long EN: Dead Center is a tiny game with one rule: drag the square to the exact center of the screen and let go. You get your error in pixels, to four decimals. Get 0.0000 and you win. Nobody has. One drag, one score, instant retry. Beat your best.
Controls: Mouse or touch: press the square, drag, release. No keyboard needed.
Kurz DE: Zieh das Quadrat in die exakte Mitte. Noch nie hat es jemand geschafft.
Lang DE: Dead Center hat eine Regel: Zieh das Quadrat genau in die Bildschirmmitte und lass los. Dein Fehler wird auf vier Nachkommastellen in Pixeln angezeigt. Bei 0.0000 gewinnst du. Das hat noch niemand geschafft.

## Open quality risks
- Not run in a real browser (none available on this machine): only unit tests, `node --check`, and HTTP 200 checks. Please click through once on both pages and one phone.
- Very thin game: portals may reject for low depth/retention (one mechanic, no progression, English only). Possible adds: daily seed, streak, more languages.
- Win is practically impossible by design; fine for portals but reviewers may ask.
- Poki wants `gameplayStart` on first input and breaks only when returning to gameplay: ours matches. CG Full Launch ad approval is manual.
- Credit line "Made by m · built with Claude" is shown: check portals' branding rules; remove if they object.
- SDK API facts verified from public docs where reachable (Poki guide, CG video-ads + technical + covers pages). Poki `setDebug` and CG gameplay signatures came from secondary sources.
