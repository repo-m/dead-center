// Dead Center logic. No DOM access: works in the browser (window.Center)
// and in node (module.exports).
(function (global) {
  'use strict';

  // Rating lines by distance in px; first tier whose max is above the distance wins.
  var TIERS = [
    { max: 0.1, line: 'Surgeon hands.' },
    { max: 0.5, line: 'Are you a robot?' },
    { max: 1, line: 'Scary good.' },
    { max: 3, line: 'Okay, that was impressive.' },
    { max: 10, line: 'Not bad at all.' },
    { max: 30, line: 'Close enough for a handshake.' },
    { max: 100, line: 'Eyes open next time?' },
    { max: Infinity, line: 'Were you even trying?' }
  ];

  var WIN_LINE = "You WON. Screenshot or it didn't happen.";

  // Euclidean distance between two points (CSS px, fractional).
  function distance(ax, ay, bx, by) {
    return Math.hypot(ax - bx, ay - by);
  }

  // Distance as a string with 4 decimals, e.g. "0.4213".
  function format(d) {
    return Number(d).toFixed(4);
  }

  // A win is exactly 0.0000 once rounded for display.
  function isWin(d) {
    return format(d) === '0.0000';
  }

  function rating(d) {
    if (isWin(d)) return WIN_LINE;
    for (var i = 0; i < TIERS.length; i++) {
      if (d < TIERS[i].max) return TIERS[i].line;
    }
    return TIERS[TIERS.length - 1].line;
  }

  // True if a square of `size` centered at (x, y) overlaps any rect
  // ({left, top, right, bottom}) once the square is grown by `pad` px.
  function hitsAny(x, y, size, rects, pad) {
    var h = size / 2 + (pad || 0);
    for (var i = 0; i < rects.length; i++) {
      var q = rects[i];
      if (x + h > q.left && x - h < q.right && y + h > q.top && y - h < q.bottom) return true;
    }
    return false;
  }

  // Random center position for a square of `size`, fully inside the viewport,
  // at least `minDist` from the target center and (if given) clear of the
  // `avoid` rects (plus `pad` px). Falls back to the first spot that only
  // satisfies minDist if no clear spot is found.
  function randomStart(width, height, size, rng, minDist, avoid, pad) {
    var r = rng || Math.random;
    var half = size / 2;
    var min = minDist || 0;
    var rects = avoid || [];
    var cx = width / 2;
    var cy = height / 2;
    var x = cx;
    var y = cy;
    var fb = null;
    for (var i = 0; i < 200; i++) {
      x = half + r() * (width - size);
      y = half + r() * (height - size);
      if (distance(x, y, cx, cy) < min) continue;
      if (!hitsAny(x, y, size, rects, pad)) return { x: x, y: y };
      if (!fb) fb = { x: x, y: y };
    }
    return fb || { x: x, y: y };
  }

  // Keep a center point so the square stays fully inside the viewport.
  function clampCenter(x, y, width, height, size) {
    var half = size / 2;
    return {
      x: Math.min(Math.max(x, half), width - half),
      y: Math.min(Math.max(y, half), height - half)
    };
  }

  // True if score is a new best (lower is better); best null/undefined = none yet.
  function isBetter(score, best) {
    return best === null || best === undefined || isNaN(best) || score < best;
  }

  function shareText(d, url) {
    return 'I was ' + format(d) + ' px off dead center. Nobody has ever won. Beat me: ' + url;
  }

  var api = {
    TIERS: TIERS,
    WIN_LINE: WIN_LINE,
    distance: distance,
    format: format,
    isWin: isWin,
    rating: rating,
    randomStart: randomStart,
    hitsAny: hitsAny,
    clampCenter: clampCenter,
    isBetter: isBetter,
    shareText: shareText
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (global && typeof global.document !== 'undefined') {
    global.Center = api;
  }
})(typeof window !== 'undefined' ? window : undefined);
