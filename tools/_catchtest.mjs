// Real-play catch regression: steer hands exactly onto the crossing point
// using the game's own camera projection. Catches MUST register if physics
// and detection are intact.
import { webkit } from 'playwright';
const b = await webkit.launch();
const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:5180/?shot&debug', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.__debug !== undefined', { timeout: 15000 });
await p.evaluate(() => {
  const d = window.__debug;
  // per-frame exact steering injected into the page's rAF loop
  window.__steer = () => {
    if (d.delivery && d.state.phase === 'flight' && d.state.screen === 'play') {
      const c = d.delivery.crossing;
      const v = { x: c.x, y: c.y, z: 4.2 };
      // project world→NDC using the game's camera (three.js math inline)
      const cam = d.camera;
      const e = cam.matrixWorldInverse.elements;
      const x = v.x * e[0] + v.y * e[4] + v.z * e[8] + e[12];
      const y = v.x * e[1] + v.y * e[5] + v.z * e[9] + e[13];
      const z = v.x * e[2] + v.y * e[6] + v.z * e[10] + e[14];
      const pe = cam.projectionMatrix.elements;
      const w = x * pe[3] + y * pe[7] + z * pe[11] + pe[15];
      const ndcX = (x * pe[0] + y * pe[4] + z * pe[8] + pe[12]) / w;
      const ndcY = (x * pe[1] + y * pe[5] + z * pe[9] + pe[13]) / w;
      window.dispatchEvent(new PointerEvent('pointermove', {
        clientX: (ndcX * 0.5 + 0.5) * window.innerWidth,
        clientY: (1 - (ndcY * 0.5 + 0.5)) * window.innerHeight,
      }));
    }
    requestAnimationFrame(window.__steer);
  };
  requestAnimationFrame(window.__steer);
});
const r = await p.evaluate(async () => {
  const d = window.__debug;
  const sleep = ms => new Promise(res => setTimeout(res, ms));
  const t0 = Date.now();
  while (Date.now() - t0 < 60000 && d.state.catches < 5 && d.state.lives > 0) {
    await sleep(500);
  }
  return { catches: d.state.catches, lives: d.state.lives, streak: d.state.streak, elapsedS: Math.round((Date.now() - t0) / 1000) };
});
console.log('catch test:', JSON.stringify(r));
console.log('pageErrors:', errs.filter(e => !e.includes('SERVER_FORWARD')).length ? errs : 'none');
await b.close();
