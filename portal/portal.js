// Portal glue: wires the SDK adapter to the unchanged game (../../game.js) by observing #stage[data-state].
(function () {
  'use strict';
  var portal = document.documentElement.getAttribute('data-portal') || 'none';
  var local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  var stage = document.getElementById('stage');
  var again = document.getElementById('again');
  var ROUNDS_PER_BREAK = 2;   // ask for a break every 2nd finished round; the portals rate-limit on top
  var rounds = 0, sinceBreak = 0, passAgain = false;

  var sdk = PortalSDK.create({
    portal: portal,
    debug: local,
    onAdStart: function () { document.body.classList.add('adbreak'); },   // game has no audio; block input
    onAdEnd: function () { document.body.classList.remove('adbreak'); }
  });

  function log() { if (local && window.console) console.log.apply(console, ['[portal:' + portal + ']'].concat([].slice.call(arguments))); }

  // Events from the game's state machine: ready -> drag -> result
  var last = stage.getAttribute('data-state');
  new MutationObserver(function () {
    var s = stage.getAttribute('data-state');
    if (s === last) return;
    last = s;
    if (s === 'drag') { sdk.gameplayStart(); log('gameplayStart'); }
    if (s === 'result') { rounds++; sinceBreak++; sdk.gameplayStop(); log('gameplayStop, rounds', rounds); }
  }).observe(stage, { attributes: true, attributeFilter: ['data-state'] });

  // "Try again": natural break. Capture phase so we run before game.js's own handler.
  again.addEventListener('click', function (e) {
    if (passAgain) { passAgain = false; return; }
    if (sinceBreak < ROUNDS_PER_BREAK || !sdk.active) return;
    e.stopImmediatePropagation();
    sinceBreak = 0;
    again.disabled = true;
    log('commercialBreak requested');
    sdk.commercialBreak().then(function (shown) {
      log('commercialBreak done, shown =', shown);
      again.disabled = false;
      passAgain = true;
      again.click();
    });
  }, true);

  // Hosting page must not scroll/zoom from our input.
  window.addEventListener('keydown', function (e) {
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(e.key) !== -1) e.preventDefault();
  }, { passive: false });
  window.addEventListener('wheel', function (e) { e.preventDefault(); }, { passive: false });
  ['gesturestart', 'dblclick'].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }); });

  sdk.init().then(function (ok) {
    log('init', ok ? 'ok' : 'no SDK (fallback)');
    sdk.gameLoadingFinished();
  });
})();
