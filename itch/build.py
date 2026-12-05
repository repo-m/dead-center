#!/usr/bin/env python3
"""Build the itch.io HTML5 upload zip: python3 projects/dead-center/itch/build.py
Output: projects/dead-center/itch/dead-center-itch.zip (index.html at zip root, no portal SDK, no external URLs).
Deterministic (fixed timestamps, sorted entries). Python stdlib only."""
import re, zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
FILES = ['index.html', 'style.css', 'center.js', 'game.js']
ZIP = HERE / "dead-center-itch.zip"


def strip_meta_urls(html):
    # og:/twitter: tags point at github.io; itch does not use them
    html = re.sub(r'[ \t]*<meta (?:property="og:|name="twitter:)[^>]*>\n', "", html)
    assert "http" not in html, "external URL left in index.html"
    return html


def patch_js(name, js):
    old_url = "var URL_ = 'https://repo-m.github.io/dead-center/';"
    assert old_url in js
    js = js.replace(old_url, "var URL_ = document.referrer || '';")
    old = "window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');"
    assert old in js
    new = ("if (navigator.clipboard) { navigator.clipboard.writeText(text).then(function () { "
           "shareBtn.textContent = 'Copied!'; }, function () {}); }")
    return js.replace(old, new)
    return js


def build():
    entries = {}
    for f in FILES:
        text = (ROOT / f).read_text(encoding="utf-8")
        if f == "index.html":
            text = strip_meta_urls(text)
        elif f == "game.js":
            text = patch_js(f, text)
        assert not re.search(r"https?://", text), f"external URL in {f}"
        entries[f] = text.encode("utf-8")
    with zipfile.ZipFile(ZIP, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for f in sorted(entries):
            zi = zipfile.ZipInfo(f, (1980, 1, 1, 0, 0, 0))
            zi.compress_type = zipfile.ZIP_DEFLATED
            zi.external_attr = 0o644 << 16
            z.writestr(zi, entries[f])
    print(f"{ZIP.name}: {ZIP.stat().st_size} bytes, {len(entries)} files")


if __name__ == "__main__":
    build()
