import { webkit } from 'playwright';
const b = await webkit.launch();
const p = await b.newPage({ viewport: { width: 800, height: 1200 } });
await p.goto('http://localhost:5180/?shot&debug', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.__debug !== undefined', { timeout: 15000 });
await new Promise(r => setTimeout(r, 2500));
// measure thrower bone motion per frame in-page: right hand world pos
const motion = await p.evaluate(() => new Promise((resolve) => {
  const chars = [];
  // find the thrower: the scaled object
  const samples = [];
  let frames = 0;
  const scene = window.__debug.scene;
  let thrower = null;
  scene.traverse(o => { if (o.scale && Math.abs(o.scale.x - 1.9) < 0.01 && !thrower) thrower = o; });
  if (!thrower) { resolve({ error: 'thrower not found by scale' }); return; }
  let hand = null;
  thrower.traverse(o => { if (/mixamorig:?RightHand$/i.test(o.name) && !hand) hand = o; });
  if (!hand) { resolve({ error: 'hand bone not found', bones: 'n/a' }); return; }
  const positions = [];
  const loop = () => {
    const wp = hand.getWorldPosition(new hand.position.constructor());
    positions.push([+wp.x.toFixed(2), +wp.y.toFixed(2), +wp.z.toFixed(2)]);
    frames++;
    if (frames < 240) requestAnimationFrame(loop);
    else resolve({ positions: positions.filter((_, i) => i % 30 === 0), note: 'every 30th frame of 240' });
  };
  loop();
}));
console.log(JSON.stringify(motion));
await b.close();
