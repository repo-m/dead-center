// Portal SDK adapter: one interface over Poki SDK v2, CrazyGames SDK v3, or nothing.
// Interface: init() gameLoadingFinished() gameplayStart() gameplayStop() commercialBreak() -> Promise
// Never throws, never hangs: every SDK failure degrades to a no-op.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PortalSDK = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function noop() {}
  function safe(fn) { try { return fn(); } catch (e) { return undefined; } }
  function withTimeout(p, ms) {
    return new Promise(function (resolve) {
      var t = setTimeout(resolve, ms);
      Promise.resolve(p).then(function (v) { clearTimeout(t); resolve(v); }, function () { clearTimeout(t); resolve(); });
    });
  }

  // opts: { portal: 'poki'|'crazygames'|'none', global: object holding PokiSDK/CrazyGames (default window),
  //         onAdStart, onAdEnd, debug: bool, timeout: ms }
  function create(opts) {
    opts = opts || {};
    var g = opts.global || (typeof window !== 'undefined' ? window : {});
    var onAdStart = opts.onAdStart || noop;
    var onAdEnd = opts.onAdEnd || noop;
    var timeout = opts.timeout || 4000;
    var portal = opts.portal || 'none';
    var inGameplay = false;
    var inAd = false;
    var ready = false;

    var api = {
      portal: portal,
      get active() { return ready; },
      init: function () { return Promise.resolve(false); },
      gameLoadingFinished: noop,
      gameplayStart: noop,
      gameplayStop: noop,
      commercialBreak: function () { return Promise.resolve(false); }
    };

    function adWrap(run) {
      // run(done): must call done() exactly when the break is over
      if (inAd) return Promise.resolve(false);
      inAd = true;
      return new Promise(function (resolve) {
        var shown = false, finished = false, guard;
        function end() {
          if (finished) return;
          finished = true; inAd = false; clearTimeout(guard);
          safe(onAdEnd);
          resolve(shown);
        }
        safe(function () { onAdStart(); });
        // safety net: never leave the game muted/paused forever
        guard = setTimeout(end, 120000);
        try { run(function (wasShown) { shown = !!wasShown; end(); }); } catch (e) { end(); }
      });
    }

    // Wrap start/stop so events never fire twice in a row (both portals require this).
    function wrapGameplay(start, stop) {
      api.gameplayStart = function () {
        if (!ready || inGameplay || inAd) return;
        inGameplay = true; safe(start);
      };
      api.gameplayStop = function () {
        if (!ready || !inGameplay) return;
        inGameplay = false; safe(stop);
      };
    }

    if (portal === 'poki') {
      api.init = function () {
        var P = g.PokiSDK;
        if (!P) return Promise.resolve(false);
        if (opts.debug && P.setDebug) safe(function () { P.setDebug(true); });
        return withTimeout(P.init().then(function () { return true; }), timeout).then(function (ok) {
          ready = !!ok; return ready;
        }, function () { return false; }).then(function (r) {
          if (!r) { ready = false; return false; }
          return true;
        });
      };
      api.gameLoadingFinished = function () { if (ready) safe(function () { g.PokiSDK.gameLoadingFinished(); }); };
      wrapGameplay(function () { g.PokiSDK.gameplayStart(); }, function () { g.PokiSDK.gameplayStop(); });
      api.commercialBreak = function () {
        if (!ready) return Promise.resolve(false);
        return adWrap(function (done) {
          g.PokiSDK.commercialBreak(function () { /* ad actually started */ }).then(function () { done(true); }, function () { done(false); });
        });
      };
    } else if (portal === 'crazygames') {
      api.init = function () {
        var S = g.CrazyGames && g.CrazyGames.SDK;
        if (!S) return Promise.resolve(false);
        return withTimeout(Promise.resolve(S.init()).then(function () { return true; }), timeout).then(function (ok) {
          ready = !!ok; return ready;
        }, function () { return false; });
      };
      var cg = function () { return g.CrazyGames.SDK; };
      api.gameLoadingFinished = function () { if (ready) safe(function () { cg().game.loadingStop(); }); };
      api.loadingStart = function () { if (ready) safe(function () { cg().game.loadingStart(); }); };
      wrapGameplay(function () { cg().game.gameplayStart(); }, function () { cg().game.gameplayStop(); });
      api.commercialBreak = function () {
        if (!ready) return Promise.resolve(false);
        return adWrap(function (done) {
          var started = false;
          cg().ad.requestAd('midgame', {
            adStarted: function () { started = true; },
            adFinished: function () { done(true); },
            adError: function () { done(started); }
          });
        });
      };
    }
    return api;
  }

  // Pick portal from a <meta name="portal"> / explicit name; helper kept trivial.
  return { create: create };
});
