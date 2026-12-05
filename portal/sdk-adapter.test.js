'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { create } = require('./sdk-adapter.js');

test('no SDK: everything is a harmless no-op', async () => {
  const a = create({ portal: 'poki', global: {} });
  assert.equal(await a.init(), false);
  assert.equal(a.active, false);
  a.gameLoadingFinished(); a.gameplayStart(); a.gameplayStop();
  assert.equal(await a.commercialBreak(), false);
  const n = create({});
  assert.equal(await n.init(), false);
});

test('poki: events, no double start, break mutes/unmutes', async () => {
  const calls = [];
  const g = { PokiSDK: {
    init: () => Promise.resolve(), setDebug: (v) => calls.push('debug' + v),
    gameLoadingFinished: () => calls.push('loaded'),
    gameplayStart: () => calls.push('start'), gameplayStop: () => calls.push('stop'),
    commercialBreak: (cb) => { calls.push('break'); cb(); return Promise.resolve(); }
  } };
  const a = create({ portal: 'poki', global: g, debug: true,
    onAdStart: () => calls.push('mute'), onAdEnd: () => calls.push('unmute') });
  assert.equal(await a.init(), true);
  a.gameLoadingFinished(); a.gameplayStart(); a.gameplayStart(); a.gameplayStop(); a.gameplayStop();
  assert.equal(await a.commercialBreak(), true);
  assert.deepEqual(calls, ['debugtrue', 'loaded', 'start', 'stop', 'mute', 'break', 'unmute']);
});

test('poki: init rejection falls back to no-op', async () => {
  const a = create({ portal: 'poki', global: { PokiSDK: { init: () => Promise.reject(new Error('x')) } } });
  assert.equal(await a.init(), false);
  assert.equal(await a.commercialBreak(), false);
});

test('crazygames: ad error still resumes game', async () => {
  const calls = [];
  const g = { CrazyGames: { SDK: {
    init: () => Promise.resolve(),
    game: { loadingStop: () => calls.push('loaded'), gameplayStart: () => calls.push('start'), gameplayStop: () => calls.push('stop') },
    ad: { requestAd: (t, cb) => { calls.push(t); cb.adError({ code: 'adCooldown' }); } }
  } } };
  const a = create({ portal: 'crazygames', global: g, onAdStart: () => calls.push('mute'), onAdEnd: () => calls.push('unmute') });
  assert.equal(await a.init(), true);
  a.gameLoadingFinished(); a.gameplayStart();
  assert.equal(await a.commercialBreak(), false);
  assert.deepEqual(calls, ['loaded', 'start', 'mute', 'midgame', 'unmute']);
});

test('crazygames: started + finished counts as shown', async () => {
  const g = { CrazyGames: { SDK: { init: () => Promise.resolve(), game: {},
    ad: { requestAd: (t, cb) => { cb.adStarted(); setTimeout(cb.adFinished, 1); } } } } };
  const a = create({ portal: 'crazygames', global: g });
  await a.init();
  assert.equal(await a.commercialBreak(), true);
});
