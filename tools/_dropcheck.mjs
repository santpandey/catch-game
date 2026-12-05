import { webkit } from 'playwright';
const b = await webkit.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
await p.goto('http://localhost:5180/?shot&debug', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.__debug !== undefined', { timeout: 15000 });

// per-frame instrumentation of the first drop: does the ball bounce cleanly?
await p.evaluate(() => {
  window.__dropTrace = [];
  const d = window.__debug;
  const loop = () => {
    if (d.ball.visible && d.ballBody && !d.ballBody.asleep) {
      const y = d.ballBody.position.y;
      const z = d.ballBody.position.z;
      if (z > 4.5) window.__dropTrace.push({ y: +y.toFixed(3), z: +z.toFixed(2), vy: +d.ballBody.velocity.y.toFixed(2) });
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
});
// don't touch anything — first ball drops; wait then read trace
await new Promise(r => setTimeout(r, 15000));
const trace = await p.evaluate(() => window.__dropTrace.slice(0, 200));
// analyze: min y, bounce count (vy sign flips negative→positive), violations below floor
const analysis = { frames: trace.length, minY: Math.min(...trace.map(t => t.y)), belowFloor: trace.filter(t => t.y < -0.905).length, sample: trace.filter((_, i) => i % 15 === 0).slice(0, 10) };
console.log('drop analysis:', JSON.stringify(analysis, null, 1));
await p.close();

// fresh page for the visual capture — mid-flight frame
const p2 = await ctx.newPage();
await p2.goto('http://localhost:5180/?shot&debug', { waitUntil: 'domcontentloaded' });
await p2.waitForFunction('window.__debug !== undefined', { timeout: 15000 });
await p2.evaluate(async () => {
  const d = window.__debug;
  const sleep = ms => new Promise(res => setTimeout(res, ms));
  while (d.state.phase !== 'flight') await sleep(150);
  // mid-flight
  while (d.ballBody.position.z < 0) await sleep(50);
});
await p2.screenshot({ path: '/tmp/final-frame.png' });
console.log('frame captured');
await b.close();
