// DPR-3 comparison: rasterization dominates at 3840x2160 (2.25x pixels),
// so the MSAA bandwidth delta becomes measurable above fixed sync overhead.
import { webkit } from 'playwright';
async function bench(scale) {
  const b = await webkit.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: scale });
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
    return { msPerFrame: +((performance.now() - t0) / N).toFixed(3), aa: gl.getContextAttributes().antialias, px: `${r.domElement.width}x${r.domElement.height}` };
  });
  console.log(`dpr${scale}:`, JSON.stringify(res));
  await b.close();
}
await bench(3);
