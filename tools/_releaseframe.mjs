import { webkit } from 'playwright';
const b = await webkit.launch();
const p = await b.newPage({ viewport: { width: 800, height: 1200 } });
await p.goto('http://localhost:5180/?shot&debug', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.__debug !== undefined', { timeout: 15000 });
await new Promise(r => setTimeout(r, 2500));
// wait for ball visibility flip, capture immediately + 100ms later
for (let i = 0; i < 2000; i++) {
  const v = await p.evaluate(() => window.__debug.ball.visible && window.__debug.state.phase === 'flight' && window.__debug.delivery?.leg === 'A' && window.__debug.delivery?.legT < 0.1);
  if (v) {
    await p.screenshot({ path: '/tmp/release-now.png', clip: { x: 270, y: 520, width: 260, height: 230 } });
    break;
  }
  await new Promise(r => setTimeout(r, 30));
}
await b.close();
