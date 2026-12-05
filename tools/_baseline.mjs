import { webkit } from 'playwright';
const b = await webkit.launch();
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.goto('http://localhost:5180/?shot&debug', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.__debug !== undefined', { timeout: 15000 });
await new Promise(r => setTimeout(r, 2500));
const res = await p.evaluate(() => new Promise(resolve => {
  const d = window.__debug;
  const r = d.renderer;
  // frame CPU time: measure time inside rAF callbacks over 6s
  const times = [];
  let last = performance.now();
  const tick = () => {
    const now = performance.now();
    times.push(now - last);
    last = now;
    if (times.length < 360) requestAnimationFrame(tick);
    else finish();
  };
  const finish = () => {
    times.sort((a, b) => a - b);
    const info = r.info;
    resolve({
      medianFrameMs: +times[Math.floor(times.length / 2)].toFixed(2),
      p95FrameMs: +times[Math.floor(times.length * 0.95)].toFixed(2),
      drawCalls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      programs: info.programs?.length,
      dpr: r.getPixelRatio(),
    });
  };
  requestAnimationFrame(tick);
}));
console.log('BASELINE:', JSON.stringify(res, null, 1));
await b.close();
