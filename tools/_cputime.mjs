import { webkit } from 'playwright';
const b = await webkit.launch();
// emulate retina — deviceScaleFactor 2 — the user's actual machine
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
await p.goto('http://localhost:5180/?shot&debug', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.__debug !== undefined', { timeout: 15000 });
await new Promise(r => setTimeout(r, 2500));
const res = await p.evaluate(() => new Promise(resolve => {
  const d = window.__debug;
  const r = d.renderer;
  // TRUE CPU cost: time spent inside render+update work per frame.
  // Monkey-patch renderer.render to time it precisely — the dominant CPU cost.
  const renderTimes = [];
  const origRender = r.render.bind(r);
  r.render = (...args) => {
    const t0 = performance.now();
    origRender(...args);
    renderTimes.push(performance.now() - t0);
  };
  setTimeout(() => {
    r.render = origRender;
    renderTimes.sort((a, b) => a - b);
    const q = (f) => +renderTimes[Math.floor(renderTimes.length * f)].toFixed(3);
    resolve({
      dpr: r.getPixelRatio(),
      renderCpuMedianMs: q(0.5),
      renderCpuP95Ms: q(0.95),
      samples: renderTimes.length,
      note: 'CPU submit cost only — GPU work is async and unmeasurable in WebGL directly',
    });
  }, 6000);
}));
console.log('CPU baseline:', JSON.stringify(res, null, 1));
// heap check — allocation pressure proxy: measure over time if performance.memory exists
const heap = await p.evaluate(() => performance.memory ? { used: (performance.memory.usedJSHeapSize / 1048576).toFixed(1) + 'MB' } : 'n/a in webkit');
console.log('heap:', JSON.stringify(heap));
await b.close();
