import { webkit } from 'playwright';
const b = await webkit.launch();
const p = await b.newPage({ viewport: { width: 800, height: 1200 } });
await p.goto('http://localhost:5180/?shot&debug', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.__debug !== undefined', { timeout: 15000 });
await new Promise(r => setTimeout(r, 2500));
// capture frames across a ready->flight boundary, zoomed on the thrower area
for (let k = 0; k < 10; k++) {
  await p.screenshot({ path: `/tmp/sync-${k}.png`, clip: { x: 280, y: 540, width: 240, height: 200 } });
  await new Promise(r => setTimeout(r, 350));
}
await b.close();
