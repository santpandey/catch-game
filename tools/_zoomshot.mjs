import { webkit } from 'playwright';
const b = await webkit.launch();
const p = await b.newPage({ viewport: { width: 800, height: 1200 } });
await p.goto('http://localhost:5180/?shot&debug', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.__debug !== undefined', { timeout: 15000 });
await new Promise(r => setTimeout(r, 5000));
await p.screenshot({ path: '/tmp/batsman-zoom.png', clip: { x: 60, y: 540, width: 420, height: 420 } });
await b.close();
