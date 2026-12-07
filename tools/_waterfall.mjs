import { webkit } from 'playwright';
const b = await webkit.launch();
const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
const reqs = [];
p.on('response', res => {
  const h = res.headers();
  reqs.push({
    url: res.url().replace('https://slip-catch.pages.dev', '').slice(0, 55),
    wire: +(h['content-length'] || 0),
    enc: h['content-encoding'] || '-',
  });
});
const t0 = Date.now();
p.on('request', r => reqs.push === null || console.log()); // noop
const starts = {};
p.on('request', r => { starts[r.url().replace('https://slip-catch.pages.dev', '').slice(0, 55)] = Date.now() - t0; });
await p.goto('https://slip-catch.pages.dev/?shot&debug', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.__debug !== undefined', { timeout: 20000 });
await new Promise(r => setTimeout(r, 2000));
console.log('request-start waterfall (ms) + wire bytes:');
const rows = Object.entries(starts).map(([u, t]) => ({ u, t, wire: (reqs.find(x => x.url === u)?.wire || 0) / 1024 }));
rows.sort((a, b) => a.t - b.t).forEach(r => console.log(`  ${String(r.t).padStart(5)}ms  ${r.wire.toFixed(1).padStart(8)}KB  ${r.u}`));
await b.close();
