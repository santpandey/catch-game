import { webkit } from 'playwright';
const b = await webkit.launch();
const p = await b.newPage({ viewport: { width: 800, height: 1200 } });
const errors = [];
p.on('pageerror', e => { const s = String(e); if (!s.includes('__SERVER_FORWARD')) errors.push(s.slice(0, 120)); });
await p.goto('http://localhost:5180/?shot&debug', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.__debug !== undefined', { timeout: 15000 });
await new Promise(r => setTimeout(r, 2000));
// per-frame catch recording
await p.evaluate(() => {
  window.__catchFrames = [];
  let lastC = 0;
  const loop = () => {
    const d = window.__debug;
    if (d && d.state.catches !== lastC) {
      const bb = d.ballBody;
      window.__catchFrames.push({
        z: +bb.position.z.toFixed(2),
        planar: +Math.hypot(bb.position.x - d.hands.position.x, bb.position.y - d.hands.position.y).toFixed(2),
      });
      lastC = d.state.catches;
    }
    requestAnimationFrame(loop);
  };
  loop();
});
let ok = false;
for (let i = 0; i < 900; i++) {
  const n = await p.evaluate(() => window.__catchFrames.length);
  if (n >= 3) { ok = true; break; }
  await new Promise(r => setTimeout(r, 100));
}
const frames = await p.evaluate(() => window.__catchFrames);
// fps probe
const fps = await p.evaluate(() => new Promise(res => {
  let count = 0;
  const t0 = performance.now();
  const loop = () => {
    count++;
    if (performance.now() - t0 < 2000) requestAnimationFrame(loop);
    else res(+(count / 2).toFixed(1));
  };
  loop();
}));
console.log('catches:', ok ? 'yes' : 'NO', JSON.stringify(frames), '| fps:', fps, '| js errors:', errors.length ? errors : 'none');
await b.close();
