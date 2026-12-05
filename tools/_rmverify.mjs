import { webkit } from 'playwright';
const b = await webkit.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:5180/?shot&debug', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.__debug !== undefined', { timeout: 15000 });
const r = await p.evaluate(async () => {
  const d = window.__debug;
  const sleep = ms => new Promise(res => setTimeout(res, ms));
  while (d.state.phase !== 'flight') await sleep(150);
  return {
    start: { x: +d.delivery.start.x.toFixed(2), y: +d.delivery.start.y.toFixed(2), z: +d.delivery.start.z.toFixed(2) },
    hasCricketerHook: 'cricketer' in d,
  };
});
console.log('delivery start:', JSON.stringify(r), '(classic default: x 0, z -6-ish, no cricketer hook)');
// visual: mid-flight frame, should show empty pitch
await p.evaluate(async () => {
  const d = window.__debug;
  const sleep = ms => new Promise(res => setTimeout(res, ms));
  while (d.ballBody.position.z < -2) await sleep(50);
});
await p.screenshot({ path: '/tmp/removed-frame.png' });
console.log('frame captured');
console.log('pageErrors:', errs.filter(e => !e.includes('SERVER_FORWARD')).length ? errs : 'none');
await b.close();
