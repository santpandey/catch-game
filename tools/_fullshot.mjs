import { webkit } from 'playwright';
const b = await webkit.launch();
const p = await b.newPage({ viewport: { width: 800, height: 1200 } });
await p.goto('http://localhost:5180/?shot&debug', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.__debug !== undefined', { timeout: 15000 });
await new Promise(r => setTimeout(r, 5000));
await p.screenshot({ path: '/tmp/full-1.png' });
// zoom thrower area (mid-pitch center)
await p.screenshot({ path: '/tmp/thrower-zoom.png', clip: { x: 250, y: 560, width: 300, height: 260 } });
await b.close();
