# Dead Center - itch.io page draft

**Title:** Dead Center
**Tagline:** Drag the square to the exact center. Nobody has ever won.
**Genre:** Puzzle (itch's genre list has no "skill"; Puzzle is the closest)
**Tags (10):** minimalist, precision, casual, one-button, short, mobile, touch, difficult, singleplayer, 2d
**Kind of project:** HTML
**Pricing:** Free (no payment), with "donations" enabled and suggested amount 2 EUR / min 1 EUR. Reasoning: a 10-second joke game will not sell, but the free page earns plays and followers and donations cost nothing to add. Note itch HTML games can only take donations, not sales.

## Description EN
Drag the square to the exact center of the screen. Get as close as you can: the game tells you how many pixels off you were, to four decimals. Then you try again, because the next one will be better. (It won't. Nobody has ever won.)

- One mechanic, one second, endless "one more try"
- Four-decimal score and a rating, from "Surgeon hands." to "Were you even trying?"
- Best score is saved in your browser
- Works with mouse and touch
- No ads, no tracking, no sign-up

Made by m, built with Claude.

## Beschreibung DE
Zieh das Quadrat exakt in die Mitte des Bildschirms. Das Spiel sagt dir auf vier Nachkommastellen, wie viele Pixel du daneben lagst. Dann nochmal, denn der nächste Versuch wird besser. (Wird er nicht. Bisher hat es niemand geschafft.)

- Eine Mechanik, eine Sekunde, endloses "noch ein Versuch"
- Ergebnis auf vier Nachkommastellen plus Kommentar
- Bestwert wird im Browser gespeichert
- Maus und Touch
- Keine Werbung, kein Tracking, keine Anmeldung

Von m, gebaut mit Claude. (Spieltexte im Spiel sind englisch.)

## Controls
Mouse: press and drag the square, release to lock in. Touch: drag with a finger. "Try again" to retry, "Share" copies the result text.

## Embed settings
- Embed in page; viewport 800 x 600 (game fills the window and adapts, so this is just the frame)
- Fullscreen button: on
- Mobile friendly: yes
- Orientation: default (portrait and landscape both work)
- Click to play: on; scrollbars: off

## itch.io HTML5 requirements (checked 2026-12-05)
Source: https://itch.io/docs/creators/html5 (the quality-guidelines and FAQ pages give no cover/upload numbers; the FAQ says individual file size is limited, raisable via support, and recommends max 10 files per page).
- Upload a ZIP (only .zip; no rar/7z/tar.gz) containing `index.html` as entry point. Ours: index.html at zip root, 4 files.
- Limits: max 1,000 files, 240 chars per path, 500 MB total extracted, 200 MB per file. Ours: 4 files, 12.3 KB unzipped / 5.1 KB zipped.
- File names are case sensitive; relative paths only (absolute `/x` fails); folder paths ending in `/` give 403; requests to other domains must be HTTPS (we make none).
- "Mobile Friendly" must be ticked, else viewers get a warning. On mobile itch always uses click-to-launch fullscreen.
- Embed modes: "Embed in page" (you set viewport size; optional auto fullscreen button, bottom right) or "Click to launch in fullscreen" (no size needed).
- Verified by `python3 projects/check_itch_zip.py` (index.html at root, counts, sizes, no http(s) refs, refs exist with exact case).
- Not from the docs, from experience: itch's recommended cover size is 630x500 (min 315x250); our cover.png is 630x500.
- Zip is built by `python3 projects/dead-center/itch/build.py` (deterministic, no portal SDK; og/twitter meta tags with github.io URLs stripped; the in-game Share button copies the text to the clipboard instead of opening wa.me and uses the itch page as link when available).

## Upload checklist for m (nothing has been uploaded)
1. Log in at itch.io (your account) > Dashboard > Create new project.
2. Title and tagline from above; "Kind of project": HTML.
3. Upload `projects/dead-center/itch/dead-center-itch.zip`; tick "This file will be played in the browser".
4. Embed options: viewport per above, fullscreen button on, mobile friendly on, orientation as above, click-to-play on.
5. Paste description (EN first, DE below), set genre, tags, pricing, "Free / donations" per above.
6. Cover: `cover.png` (630x500). Screenshots: everything in `screenshots/` (1280x720).
7. Set visibility to Draft, open the page, press play on desktop and phone, then Public.
