// Precise GPU frame-cost benchmark: total wall time for 200 render+sync
// cycles / 200 — amortizes measurement overhead, microsecond precision.
import { webkit } from 'playwright';
export async function bench(label) {
  const b = await webkit.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.goto('http://localhost:5180/?shot&debug', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.__debug !== undefined', { timeout: 15000 });
  await new Promise(r => setTimeout(r, 2000));
  const res = await p.evaluate(() => {
    const d = window.__debug;
    const r = d.renderer;
    const gl = r.getContext();
    const px = new Uint8Array(4);
    for (let i = 0; i < 15; i++) { r.render(d.scene, d.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
    const N = 200;
    const t0 = performance.now();
    for (let i = 0; i < N; i++) {
      r.render(d.scene, d.camera);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    }
    const total = performance.now() - t0;
    return { msPerFrame: +(total / N).toFixed(3), antialias: gl.getContextAttributes().antialias };
  });
  console.log(label, JSON.stringify(res));
  await b.close();
  return res;
}
await bench('current(msaa-off):');
