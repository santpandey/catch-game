// Attract-mode regression: the autopilot catches by design (with deliberate
// imperfection). Count catches over 90s — physics + detection consistency.
import { webkit } from 'playwright';
const b = await webkit.launch();
const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:5180/?shot=title&debug', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.__debug !== undefined', { timeout: 15000 });
await new Promise(r => setTimeout(r, 3000)); // attract mode running
const r = await p.evaluate(async () => {
  const d = window.__debug;
  const sleep = ms => new Promise(res => setTimeout(res, ms));
  const t0 = Date.now();
  const samples = [];
  while (Date.now() - t0 < 75000) {
    samples.push({ c: d.state.catches, l: d.state.lives, ph: d.state.phase, screen: d.state.screen });
    await sleep(2000);
  }
  const finalCatches = d.state.catches;
  const resets = samples.filter((s, i) => i > 0 && s.c < samples[i - 1].c).length;
  return { finalCatches, lives: d.state.lives, screen: d.state.screen, resets, phase: d.state.phase };
});
console.log('attract 75s:', JSON.stringify(r));
console.log('pageErrors:', errs.filter(e => !e.includes('SERVER_FORWARD')).length || 'none');
await b.close();
