import { webkit } from 'playwright';
const b = await webkit.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:4173/?shot&debug', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.__debug !== undefined', { timeout: 15000 });
// fps over 8s of real play + dpr stability + hands presence (GLB blob path)
const r = await p.evaluate(async () => {
  const d = window.__debug;
  const sleep = ms => new Promise(res => setTimeout(res, ms));
  let frames = 0;
  const count = () => { frames++; requestAnimationFrame(count); };
  requestAnimationFrame(count);
  await sleep(8000);
  return {
    fps: Math.round(frames / 8),
    dpr: d.renderer.getPixelRatio(),
    handsVisible: !!(d.hands && d.hands.parent),
    ballWorks: d.ballBody !== undefined,
    loaderDone: document.getElementById('boot-loader')?.classList.contains('done'),
  };
});
console.log('final regression:', JSON.stringify(r));
console.log('pageErrors:', errs.filter(e => !e.includes('SERVER_FORWARD')).length ? errs : 'none');
await b.close();
