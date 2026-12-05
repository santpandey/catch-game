import { webkit } from 'playwright';
const b = await webkit.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:5180/?shot&debug', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.__debug !== undefined', { timeout: 15000 });

// 1. drop-settle: wait for a miss, then record the ball's resting y
const settle = await p.evaluate(async () => {
  const d = window.__debug;
  const sleep = ms => new Promise(res => setTimeout(res, ms));
  // never move hands — balls drop
  const t0 = Date.now();
  let rested = null;
  while (Date.now() - t0 < 40000) {
    await sleep(300);
    if (d.state.phase === 'flight' && d.ball.visible && d.ballBody.velocity.length() < 0.5 && d.ballBody.position.z < 5) {
      rested = { y: +d.ballBody.position.y.toFixed(3), z: +d.ballBody.position.z.toFixed(2), v: +d.ballBody.velocity.length().toFixed(2) };
      break;
    }
  }
  return { rested, lives: d.state.lives };
});
console.log('drop-settle:', JSON.stringify(settle), '(expect y ≈ -0.9 = ground -1 + radius 0.1)');

// 2. visual check: MSAA-off at dpr2 — full frame + edge-detail crop
await p.evaluate(async () => {
  const d = window.__debug;
  const sleep = ms => new Promise(res => setTimeout(res, ms));
  while (d.state.phase !== 'flight') await sleep(200);
});
await new Promise(r => setTimeout(r, 400));
await p.screenshot({ path: '/tmp/final-frame.png' });
console.log('frame captured');
console.log('pageErrors:', errs.filter(e => !e.includes('SERVER_FORWARD')).length ? errs : 'none');
await b.close();
