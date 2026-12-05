import { webkit } from 'playwright';
const b = await webkit.launch();
const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
await p.goto('http://localhost:5180/?shot&debug', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.__debug !== undefined', { timeout: 15000 });
const r = await p.evaluate(async () => {
  const d = window.__debug;
  const sleep = ms => new Promise(res => setTimeout(res, ms));
  // wait for flight phase then steer with exact projection
  while (!(d.delivery && d.state.phase === 'flight')) await sleep(200);
  const records = [];
  const t0 = Date.now();
  while (Date.now() - t0 < 4000 && d.state.phase === 'flight') {
    const c = d.delivery.crossing;
    // proper projection using camera matrices — reuse game's math objects if exposed; else manual
    const cam = d.camera;
    // simplest exact method: use three from the scene object — ball position project
    // fallback manual multiplication
    const e = cam.matrixWorldInverse.elements;
    const pe = cam.projectionMatrix.elements;
    const x = c.x * e[0] + c.y * e[4] + 4.2 * e[8] + e[12];
    const y = c.x * e[1] + c.y * e[5] + 4.2 * e[9] + e[13];
    const z = c.x * e[2] + c.y * e[6] + 4.2 * e[10] + e[14];
    const w = x * pe[3] + y * pe[7] + z * pe[11] + pe[15];
    const ndcX = (x * pe[0] + y * pe[4] + z * pe[8] + pe[12]) / w;
    const ndcY = (x * pe[1] + y * pe[5] + z * pe[9] + pe[13]) / w;
    window.dispatchEvent(new PointerEvent('pointermove', {
      clientX: (ndcX * 0.5 + 0.5) * window.innerWidth,
      clientY: (1 - (ndcY * 0.5 + 0.5)) * window.innerHeight,
    }));
    await sleep(16);
    records.push({
      ballZ: +d.ballBody.position.z.toFixed(2),
      ballX: +d.ballBody.position.x.toFixed(2),
      ballY: +d.ballBody.position.y.toFixed(2),
      handX: d.hands ? +d.hands.position?.x?.toFixed(2) : 'n/a',
      handY: d.hands ? +d.hands.position?.y?.toFixed(2) : 'n/a',
      planX: +c.x.toFixed(2),
      planY: +c.y.toFixed(2),
      caught: d.state.catches,
    });
  }
  return { records: records.slice(-12), catches: d.state.catches, lives: d.state.lives };
});
console.log(JSON.stringify(r, null, 1));
await b.close();
