#!/usr/bin/env python3
"""Build self-contained portal upload folders: python3 portal/build.py [poki|crazygames|all]
Output: projects/dead-center/dist/portal-<name>/ (+ .zip). No dependencies."""
import re, shutil, sys, zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
DIST = ROOT / "dist"
SHARED = ["style.css", "center.js", "game.js"]
PORTAL_FILES = ["sdk-adapter.js", "portal.js", "portal.css"]
PORTALS = ["poki", "crazygames"]


def build(name):
    out = DIST / f"portal-{name}"
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    for f in SHARED:
        shutil.copy2(ROOT / f, out / f)
    for f in PORTAL_FILES:
        shutil.copy2(HERE / f, out / f)
    html = (HERE / name / "index.html").read_text(encoding="utf-8")
    # flatten ../../x and ../x to x (only local src/href, not https URLs)
    html = re.sub(r'((?:src|href)=")(?:\.\./)+', r"\1", html)
    (out / "index.html").write_text(html, encoding="utf-8")
    zpath = DIST / f"dead-center-{name}.zip"
    with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED) as z:
        for p in sorted(out.rglob("*")):
            if p.is_file():
                z.write(p, p.relative_to(out).as_posix())
    size = sum(p.stat().st_size for p in out.rglob("*") if p.is_file())
    print(f"{name}: {out.relative_to(ROOT.parent.parent)} ({size/1024:.1f} KB) + {zpath.name}")


def main():
    arg = sys.argv[1] if len(sys.argv) > 1 else "all"
    names = PORTALS if arg == "all" else [arg]
    for n in names:
        if n not in PORTALS:
            sys.exit(f"unknown portal {n!r}; use {PORTALS} or all")
        build(n)


if __name__ == "__main__":
    main()
