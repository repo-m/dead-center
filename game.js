// Browser glue for Dead Center: drag, scoring, count-up, share. Rules live in center.js.
(function () {
  'use strict';
  var CREDIT = 'Made by m · built with Claude';
  var URL_ = 'https://repo-m.github.io/dead-center/';
  var BEST_KEY = 'dead-center-best';
  var SIZE = 64;

  var stage = document.getElementById('stage');
  var square = document.getElementById('square');
  var landed = document.getElementById('landed');
  var numEl = document.getElementById('num');
  var ratingEl = document.getElementById('rating');
  var bestEl = document.getElementById('best');
  var againBtn = document.getElementById('again');
  var shareBtn = document.getElementById('share');
  document.getElementById('credit').textContent = CREDIT;

  var pos = { x: 0, y: 0 };      // square center, CSS px (fractional)
  var grab = { x: 0, y: 0 };     // pointer offset from square center at grab time
  var dragging = false;
  var pid = null;
  var lastScore = 0;
  var raf = 0;

  function vw() { return window.innerWidth; }
  function vh() { return window.innerHeight; }

  function setState(s) { stage.setAttribute('data-state', s); }

  function place(x, y) {
    pos.x = x; pos.y = y;
    square.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
  }

  function loadBest() {
    try {
      var v = parseFloat(window.localStorage.getItem(BEST_KEY));
      return isNaN(v) ? null : v;
    } catch (e) { return null; }
  }
  function saveBest(v) {
    try { window.localStorage.setItem(BEST_KEY, String(v)); } catch (e) { /* private mode */ }
  }
  function showBest() {
    var b = loadBest();
    bestEl.hidden = b === null;
    if (b !== null) bestEl.textContent = 'Best: ' + Center.format(b) + ' px';
  }

  // Title + intro text boxes, so the start square never covers them.
  function introRects() {
    var out = [];
    var els = document.querySelectorAll('#intro h1, #intro p');
    for (var i = 0; i < els.length; i++) {
      var q = els[i].getBoundingClientRect();
      if (q.width > 0 && q.height > 0) out.push({ left: q.left, top: q.top, right: q.right, bottom: q.bottom });
    }
    return out;
  }

  function start() {
    cancelAnimationFrame(raf);
    stage.removeAttribute('data-win');
    var p = Center.randomStart(vw(), vh(), SIZE, Math.random, Math.min(vw(), vh()) * 0.25, introRects(), 16);
    place(p.x, p.y);
    setState('ready');
    showBest();
  }

  function countUp(target) {
    var t0 = performance.now();
    var dur = Math.min(1400, 500 + target * 6);
    function frame(now) {
      var k = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - k, 4);
      numEl.textContent = Center.format(target * e);
      if (k < 1) raf = requestAnimationFrame(frame);
      else numEl.textContent = Center.format(target);
    }
    raf = requestAnimationFrame(frame);
  }

  function finish() {
    var d = Center.distance(pos.x, pos.y, vw() / 2, vh() / 2);
    lastScore = d;
    landed.style.transform = 'translate3d(' + pos.x + 'px,' + pos.y + 'px,0)';
    ratingEl.textContent = Center.rating(d);
    if (Center.isWin(d)) stage.setAttribute('data-win', '1');
    var best = loadBest();
    if (Center.isBetter(d, best)) saveBest(d);
    showBest();
    setState('result');
    countUp(d);
    try { if (navigator.vibrate) navigator.vibrate(Center.isWin(d) ? [80, 40, 80, 40, 200] : 40); } catch (e) { /* ignore */ }
  }

  square.addEventListener('pointerdown', function (e) {
    if (dragging) return;
    dragging = true; pid = e.pointerId;
    try { square.setPointerCapture(pid); } catch (err) { /* ignore */ }
    grab.x = e.clientX - pos.x; grab.y = e.clientY - pos.y;
    square.classList.add('drag');
    setState('drag');
    e.preventDefault();
  });

  square.addEventListener('pointermove', function (e) {
    if (!dragging || e.pointerId !== pid) return;
    var c = Center.clampCenter(e.clientX - grab.x, e.clientY - grab.y, vw(), vh(), SIZE);
    place(c.x, c.y);
    e.preventDefault();
  });

  function release(e) {
    if (!dragging || e.pointerId !== pid) return;
    dragging = false;
    square.classList.remove('drag');
    try { square.releasePointerCapture(pid); } catch (err) { /* ignore */ }
    finish();
  }
  square.addEventListener('pointerup', release);
  square.addEventListener('pointercancel', release);

  againBtn.addEventListener('click', start);

  shareBtn.addEventListener('click', function () {
    var text = Center.shareText(lastScore, URL_);
    if (navigator.share) {
      navigator.share({ title: 'Dead Center', text: text }).catch(function () { /* cancelled */ });
    } else {
      window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
    }
  });

  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('resize', function () {
    if (stage.getAttribute('data-state') === 'ready') start();
  });
  start();
})();
