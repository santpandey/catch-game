// Live-site network + boot audit: captures every request with sizes,
// encoding, cache headers, and timing — plus boot-phase timings.
import { webkit } from 'playwright';
const b = await webkit.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
const reqs = [];
p.on('response', async (res) => {
  const h = res.headers();
  let size = 0;
  try { size = (await res.body()).length; } catch {}
  reqs.push({
    url: res.url().replace('https://slip-catch.pages.dev', ''),
    status: res.status(),
    bytes: size,
    encoding: h['content-encoding'] || '-',
    cache: (h['cache-control'] || '-').slice(0, 40),
    type: h['content-type'] || '-',
    fromSW: h['x-sw'] || '-',
  });
});
const t0 = Date.now();
await p.goto('https://slip-catch.pages.dev/?shot&debug', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.__debug !== undefined', { timeout: 20000 });
const tBoot = Date.now() - t0;
await new Promise(r => setTimeout(r, 5000)); // settle: sw, lazy fetches
const boot = await p.evaluate(() => {
  const nav = performance.getEntriesByType('navigation')[0];
  const paint = performance.getEntriesByType('paint');
  return {
    domContentLoaded: Math.round(nav.domContentLoadedEventEnd - nav.startTime),
    loadEvent: Math.round(nav.loadEventEnd - nav.startTime),
    firstPaint: paint.find(x => x.name === 'first-contentful-paint')?.startTime ?? null,
    resources: performance.getEntriesByType('resource').length,
  };
});
console.log('=== BOOT (ms since goto):', tBoot);
console.log('=== page timings:', JSON.stringify(boot));
console.log('=== REQUESTS (' + reqs.length + '):');
let total = 0;
for (const r of reqs.sort((a, b) => b.bytes - a.bytes)) {
  total += r.bytes;
  console.log(`${(r.bytes / 1024).toFixed(1).padStart(8)}KB  ${r.encoding.padEnd(6)} ${r.cache.padEnd(42)} ${r.url.slice(0, 70)}`);
}
console.log(`\nTOTAL transferred: ${(total / 1024).toFixed(0)}KB across ${reqs.length} requests`);
await b.close();
