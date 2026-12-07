import { webkit } from 'playwright';
const b = await webkit.launch();
const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
// capture the loader before the bundle executes: screenshot right at commit
p.goto('http://localhost:4173/', { waitUntil: 'commit' }).catch(() => {});
await new Promise(r => setTimeout(r, 150));
await p.screenshot({ path: '/tmp/boot-loader.png' });
console.log('early shot taken');
await p.waitForLoadState('domcontentloaded').catch(() => {});
await new Promise(r => setTimeout(r, 2500));
// attract mode running — no errors?
const errs = [];
p.on('pageerror', e => errs.push(e.message));
await new Promise(r => setTimeout(r, 2000));
const state = await p.evaluate(() => window.__debug ? { ok: true, screen: window.__debug.state.screen } : { ok: false });
console.log('attract state:', JSON.stringify(state), 'errors:', errs.length ? errs : 'none');
await b.close();
