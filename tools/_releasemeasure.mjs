import { webkit } from 'playwright';
const b = await webkit.launch();
const p = await b.newPage({ viewport: { width: 800, height: 1200 } });
await p.goto('http://localhost:5180/?shot&debug', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.__debug !== undefined', { timeout: 15000 });
await new Promise(r => setTimeout(r, 2500));
const r = await p.evaluate(() => new Promise((resolve) => {
  const scene = window.__debug.scene;
  let thrower = null;
  scene.traverse(o => { if (o.scale && Math.abs(o.scale.x - 1.9) < 0.01 && !thrower) thrower = o; });
  let hand = null;
  thrower.traverse(o => { if (/mixamorig:?RightHand$/i.test(o.name) && !hand) hand = o; });
  const rows = [];
  const V3 = hand.position.constructor;
  let ballOnT = null;
  let wasVisible = window.__debug.ball.visible;
  const t0 = performance.now();
  const loop = () => {
    const t = (performance.now() - t0) / 1000;
    const wp = hand.getWorldPosition(new V3());
    const bv = window.__debug.ball.visible;
    if (bv && !wasVisible && ballOnT === null) ballOnT = t;
    wasVisible = bv;
    rows.push([t, wp.x, wp.y, wp.z]);
    if (rows.length < 400) requestAnimationFrame(loop);
    else {
      // forward = +z toward bat; peak +z speed precedes release
      let peakV = -1e9, peakT = 0, peakZ = 0, peakPos = null;
      for (let i = 1; i < rows.length; i++) {
        const dt = rows[i][0] - rows[i-1][0];
        if (dt <= 0) continue;
        const vz = (rows[i][3] - rows[i-1][3]) / dt;
        if (vz > peakV) { peakV = vz; peakT = rows[i][0]; peakPos = [rows[i][1], rows[i][2], rows[i][3]]; }
      }
      resolve({ peakVz: +peakV.toFixed(2), peakT: +peakT.toFixed(3), ballOnT: ballOnT === null ? 'never' : +ballOnT.toFixed(3), handAtPeak: peakPos?.map(v => +v.toFixed(2)) });
    }
  };
  loop();
}));
console.log(JSON.stringify(r));
await b.close();
