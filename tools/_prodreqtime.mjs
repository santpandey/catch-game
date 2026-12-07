import { webkit } from 'playwright';
const b = await webkit.launch();
const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
const t0 = Date.now();
const rows = [];
p.on('request', r => {
  const u = r.url();
  if (u.includes('stadium') || u.includes('xr-hand') || u.includes('index-C') || u.endsWith('debug')) {
    rows.push({ t: Date.now() - t0, u: u.split('/').pop().slice(0, 34), type: u.includes('?') ? 'doc' : 'asset' });
  }
});
await p.goto('https://slip-catch.pages.dev/?shot&debug', { waitUntil: 'domcontentloaded' });
await new Promise(r2 => setTimeout(r2, 3000));
console.log('request-issue times (network-level truth):');
rows.forEach(r => console.log(`  ${String(r.t).padStart(5)}ms  ${r.u}`));
await b.close();
