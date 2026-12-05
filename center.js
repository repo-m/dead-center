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

  // Random top-left-free center position for a square of `size`, kept at least
  // `minDist` away from the target center and fully inside the viewport.
  function randomStart(width, height, size, rng, minDist) {
    var r = rng || Math.random;
    var half = size / 2;
    var min = minDist || 0;
    var cx = width / 2;
    var cy = height / 2;
    var x = cx;
    var y = cy;
    for (var i = 0; i < 50; i++) {
      x = half + r() * (width - size);
      y = half + r() * (height - size);
      if (distance(x, y, cx, cy) >= min) break;
    }
    return { x: x, y: y };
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
