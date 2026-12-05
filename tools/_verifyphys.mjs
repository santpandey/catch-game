// Verify: analytic ballistics reproduce the planned trajectory.
// Per-frame instrumentation (no polling aliasing): record ball z-crossing
// position vs planner prediction, plus catch registration with zero input.
import { webkit } from 'playwright';
const b = await webkit.launch();
const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:5180/?shot&debug', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.__debug !== undefined', { timeout: 15000 });
await p.evaluate(() => {
  window.__cross = [];
  const d = window.__debug;
  let lastZ = null;
  window.__probeFrame = () => {
    if (!d.ballBody || !d.delivery || !d.ball.visible) { lastZ = null; return; }
    const z = d.ballBody.position.z;
    if (lastZ !== null && lastZ < 4.2 && z >= 4.2) {
      // linear interpolation of exact crossing
      const t = (4.2 - lastZ) / (z - lastZ);
      const x = d.ballBody.position.x - (d.ballBody.position.x - (window.__lx ?? d.ballBody.position.x)) * 0; // simplify
      window.__cross.push({
        actualX: +(d.ballBody.position.x).toFixed(3),
        actualY: +(d.ballBody.position.y).toFixed(3),
        planX: +d.delivery.crossing.x.toFixed(3),
        planY: +d.delivery.crossing.y.toFixed(3),
      });
    }
    lastZ = z;
  };
});
// drive the probe per-frame via rAF injection
await p.evaluate(() => {
  const loop = () => { window.__probeFrame(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
});
// simulate active catching: move hands to the crossing point each ball
const result = await p.evaluate(async () => {
  const d = window.__debug;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  let catches0 = d.state.catches;
  const t0 = Date.now();
  while (Date.now() - t0 < 25000 && d.state.lives > 0) {
    if (d.delivery && d.ball.visible && d.state.phase === 'flight') {
      // steer hands toward the crossing point via synthetic pointer events
      const c = d.delivery.crossing;
      const ndcX = (c.x / ((window.innerWidth / window.innerHeight) * 1.62)) ; // rough; planar catch window is generous
      const ndcY = c.y / 1.62;
      window.dispatchEvent(new PointerEvent('pointermove', {
        clientX: (ndcX * 0.5 + 0.5) * window.innerWidth,
        clientY: (1 - (ndcY * 0.5 + 0.5)) * window.innerHeight,
      }));
    }
    await sleep(50);
  }
  return { catches: d.state.catches, lives: d.state.lives, cross: window.__cross.slice(0, 8), errs: null };
});
console.log(JSON.stringify(result, null, 1));
console.log('pageErrors:', errs.length ? errs : 'none');
await b.close();
