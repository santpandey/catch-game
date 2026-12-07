import { webkit } from 'playwright';
const b = await webkit.launch();
const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
await p.goto('http://localhost:4173/?shot&debug', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.__debug !== undefined', { timeout: 15000 });
await new Promise(r => setTimeout(r, 2500));
const rows = await p.evaluate(() =>
  performance.getEntriesByType('resource')
    .filter(r => r.name.includes('assets'))
    .map(r => ({
      url: r.name.split('/').pop().slice(0, 42),
      transferSize: r.transferSize,   // 0 = cache/memory hit, >0 = network bytes
      encodedBody: r.encodedBodySize,
      start: Math.round(r.startTime),
    }))
);
console.log('in-page resource truth (transferSize 0 = no network cost):');
rows.forEach(r => console.log(`  start ${String(r.start).padStart(5)}ms  wire ${String(r.transferSize).padStart(7)}B  body ${r.encodedBody}B  ${r.url}`));
const heavy = rows.filter(r => r.url.includes('stadium') || r.url.includes('xr-hand'));
const totalWire = heavy.reduce((s, r) => s + r.transferSize, 0);
console.log(`heavy-asset network total: ${(totalWire / 1024).toFixed(0)}KB for ${heavy.length} entries (once-only = ~556KB, doubled = ~1.1MB)`);
await b.close();
