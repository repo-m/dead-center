// Regenerates the store assets in this folder with a local headless Edge/Chrome (no npm deps, Node >= 22).
// Usage: node portal/assets/make-assets.js   (from projects/dead-center). Override browser with BROWSER=/path/to/chrome.
'use strict';
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = __dirname;
const CANDIDATES = [process.env.BROWSER,
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'microsoft-edge', 'google-chrome', 'chromium', 'chromium-browser'].filter(Boolean);
const sleep = ms => new Promise(r => setTimeout(r, ms));

function serve() {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
  const s = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); res.end(fs.readFileSync(p));
  });
  return new Promise(r => s.listen(0, '127.0.0.1', () => r(s)));
}
async function getJSON(url) { const r = await fetch(url); return r.json(); }
async function launch() {
  const port = 9300 + Math.floor(Math.random() * 600);
  const udd = fs.mkdtempSync(path.join(os.tmpdir(), 'dc-assets-'));
  for (const bin of CANDIDATES) {
    const p = spawn(bin, ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + udd, '--no-first-run', '--disable-gpu', 'about:blank'], { stdio: 'ignore' });
    let failed = false; p.on('error', () => { failed = true; });
    for (let i = 0; i < 40 && !failed; i++) { try { await getJSON(`http://127.0.0.1:${port}/json/version`); return { p, port }; } catch (e) { await sleep(250); } }
    p.kill();
  }
  throw new Error('no Chromium-based browser found; set BROWSER=');
}
async function page(port) {
  const t = (await getJSON(`http://127.0.0.1:${port}/json`)).find(x => x.type === 'page');
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const pend = new Map();
  ws.addEventListener('message', m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { const { res, rej } = pend.get(d.id); pend.delete(d.id); d.error ? rej(new Error(JSON.stringify(d.error))) : res(d.result); } });
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  return { send, ev: async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true })).result.value, close: () => ws.close() };
}
async function shot(pg, file) { fs.writeFileSync(path.join(OUT, file), Buffer.from((await pg.send('Page.captureScreenshot')).data, 'base64')); console.log('wrote', file); }
async function viewport(pg, w, h, dsf, mobile) {
  await pg.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dsf, mobile: !!mobile });
  await pg.send('Emulation.setTouchEmulationEnabled', { enabled: !!mobile });
}

(async () => {
  const srv = await serve(); const base = 'http://127.0.0.1:' + srv.address().port;
  const { p, port } = await launch();
  try {
    const pg = await page(port); await pg.send('Page.enable');
    // 1) covers: [file, w, h]
    for (const [f, w, h] of [['crazygames-cover-1920x1080.png', 1920, 1080], ['crazygames-cover-800x1200.png', 800, 1200],
      ['crazygames-cover-800x800.png', 800, 800], ['poki-thumbnail-1080x1080.png', 1080, 1080], ['icon-512x512.png', 512, 512]]) {
      await viewport(pg, w, h, 1, false);
      await pg.send('Page.navigate', { url: `${base}/portal/assets/cover.html?w=${w}&h=${h}` }); await sleep(500);
      await shot(pg, f);
    }
    // 2) gameplay screenshots from the real portal page; Math.random is pinned so the start position is nice.
    await pg.send('Page.addScriptToEvaluateOnNewDocument', { source: 'var __s=[.14,.8,.14,.8];Math.random=function(){return __s.length?__s.shift():.5}' });
    for (const [tag, w, h, dsf, mob] of [['landscape-1280x720', 1280, 720, 1, false], ['portrait-1080x1920', 540, 960, 2, true]]) {
      await viewport(pg, w, h, dsf, mob);
      await pg.ev("try{localStorage.clear()}catch(e){}");
      await pg.send('Page.navigate', { url: `${base}/portal/poki/index.html` }); await sleep(1200);
      const T = mob ? ['touchStart', 'touchMove', 'touchEnd'] : ['mousePressed', 'mouseMoved', 'mouseReleased'];
      const inp = (type, x, y) => mob ? pg.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
        : pg.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
      await shot(pg, `screenshot-1-start-${tag}.png`);
      const [x0, y0] = await pg.ev(`(()=>{const b=document.getElementById('square').getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()`);
      const tx = w / 2 + 9, ty = h / 2 - 6;
      await inp(T[0], x0, y0); await sleep(50);
      for (let i = 1; i <= 20; i++) { await inp(T[1], x0 + (tx - x0) * i / 20 * 0.88, y0 + (ty - y0) * i / 20 * 0.88); await sleep(16); }
      await sleep(250); await shot(pg, `screenshot-2-drag-${tag}.png`);
      for (let i = 1; i <= 10; i++) { await inp(T[1], x0 + (tx - x0) * (0.88 + 0.012 * i), y0 + (ty - y0) * (0.88 + 0.012 * i)); await sleep(16); }
      await inp(T[2], tx, ty); await sleep(2200); await shot(pg, `screenshot-3-result-${tag}.png`);
      // second round: a clumsy one
      await pg.ev(`document.getElementById('again').click()`); await sleep(500);
      const [x1, y1] = await pg.ev(`(()=>{const b=document.getElementById('square').getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()`);
      const ux = w / 2 - 70, uy = h / 2 + 95;
      await inp(T[0], x1, y1); for (let i = 1; i <= 15; i++) { await inp(T[1], x1 + (ux - x1) * i / 15, y1 + (uy - y1) * i / 15); await sleep(16); }
      await inp(T[2], ux, uy); await sleep(2400); await shot(pg, `screenshot-4-result-${tag}.png`);
    }
    pg.close();
  } finally { p.kill(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
