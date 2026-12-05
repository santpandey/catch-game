// GPU frame-cost benchmark: forces pipeline sync via readPixels after each
// render — the readback blocks until the GPU finishes, so the measured time
// includes true GPU work. Comparative benchmark, run before/after changes.
import { webkit } from 'playwright';
export async function benchGPU(url) {
  const b = await webkit.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.__debug !== undefined', { timeout: 15000 });
  await new Promise(r => setTimeout(r, 2500));
  const res = await p.evaluate(() => {
    const d = window.__debug;
    const r = d.renderer;
    const gl = r.getContext();
    const px = new Uint8Array(4);
    // warmup
    for (let i = 0; i < 10; i++) { r.render(d.scene, d.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
    const N = 90;
    const times = [];
    for (let i = 0; i < N; i++) {
      const t0 = performance.now();
      r.render(d.scene, d.camera);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); // GPU sync
      times.push(performance.now() - t0);
    }
    times.sort((a, b) => a - b);
    const q = f => +times[Math.floor(times.length * f)].toFixed(3);
    return {
      gpuFrameMedianMs: q(0.5),
      gpuFrameP95Ms: q(0.95),
      dpr: r.getPixelRatio(),
      antialias: gl.getContextAttributes().antialias,
      canvasPixels: `${r.domElement.width}x${r.domElement.height}`,
    };
  });
  await b.close();
  return res;
}
const out = await benchGPU('http://localhost:5180/?shot&debug');
console.log('GPU baseline:', JSON.stringify(out, null, 1));
