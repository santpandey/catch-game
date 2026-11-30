import { webkit } from 'playwright';
// vertical 9:16 viewport — Shorts format — attract mode plays itself
const ctx = await webkit.launchPersistentContext('/tmp/pw-vidtest', {
  headless: true,
  viewport: { width: 405, height: 720 },
  recordVideo: { dir: 'store-assets/videos', size: { width: 405, height: 720 } },
});
const p = ctx.pages()[0] || await ctx.newPage();
await p.goto('http://localhost:5180/?shot=promo', { waitUntil: 'domcontentloaded' });
await new Promise(r => setTimeout(r, 20000));
await ctx.close();
console.log('recorded');
