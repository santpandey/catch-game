import { webkit } from 'playwright';
const b = await webkit.launch();
const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
const starts = {};
const counts = {};
const t0 = Date.now();
p.on('request', r => {
  const u = r.url().replace(/https?:\/\/localhost:\d+/, '').slice(0, 60);
  if (!(u in starts)) starts[u] = Date.now() - t0;
  counts[u] = (counts[u] || 0) + 1;
});
await p.goto('http://localhost:4173/?shot&debug', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.__debug !== undefined', { timeout: 15000 });
await new Promise(r => setTimeout(r, 2500));
console.log('asset start waterfall (production build):');
Object.entries(starts).sort((a, b) => a[1] - b[1]).forEach(([u, t]) =>
  console.log(`  ${String(t).padStart(5)}ms  x${counts[u]}  ${u}`)
);
const dupes = Object.entries(counts).filter(([u, n]) => n > 1 && u.includes('assets'));
console.log('double-fetches:', dupes.length ? dupes : 'NONE');
// loading screen proof: was it in the initial HTML and is it now gone?
const loaderGone = await p.evaluate(() => {
  const el = document.getElementById('boot-loader');
  return el ? el.classList.contains('done') : 'removed';
});
console.log('boot-loader state after boot:', loaderGone);
// adaptive resolution probe: ladder machinery live?
const dprInfo = await p.evaluate(() => ({
  renderDpr: window.__debug.renderer.getPixelRatio(),
  deviceDpr: window.devicePixelRatio,
}));
console.log('dpr state:', JSON.stringify(dprInfo));
await b.close();
