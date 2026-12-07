import { webkit } from 'playwright';
const b = await webkit.launch();
const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
const errs = [];
p.on('pageerror', e => errs.push(e.message));
await p.goto('https://slip-catch.pages.dev/?shot&debug', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.__debug !== undefined', { timeout: 20000 });
await new Promise(r => setTimeout(r, 2500));
const rows = await p.evaluate(() =>
  performance.getEntriesByType('resource')
    .filter(r => r.name.includes('stadium') || r.name.includes('xr-hand'))
    .map(r => ({ url: r.name.split('/').pop().slice(0, 30), wire: r.transferSize, start: Math.round(r.startTime) }))
);
console.log('production heavy-asset truth:');
rows.forEach(r => console.log(`  start ${r.start}ms  wire ${r.wire}B  ${r.url}`));
const total = rows.reduce((s, r) => s + r.wire, 0);
console.log(`total network for heavy assets: ${(total / 1024).toFixed(0)}KB (556-560KB = exactly-once ✓)`);
const state = await p.evaluate(() => ({ screen: window.__debug.state.screen, dpr: window.__debug.renderer.getPixelRatio() }));
console.log('live state:', JSON.stringify(state), '| errors:', errs.length ? errs : 'none');
await b.close();
