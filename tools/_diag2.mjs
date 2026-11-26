import { webkit } from 'playwright';
const b = await webkit.launch();
const p = await b.newPage({ viewport: { width: 800, height: 1200 } });
await p.goto('http://localhost:5180/?shot&debug', { waitUntil: 'domcontentloaded' });
await p.waitForFunction('window.__debug !== undefined', { timeout: 15000 });
await new Promise(r => setTimeout(r, 4000));
const r = await p.evaluate(async () => {
  // load both files fresh and compare names
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const loader = new GLTFLoader();
  const sold = await loader.loadAsync('assets/char/Soldier.glb');
  const kneel = await loader.loadAsync('assets/char/Kneeling.glb');
  const boneNames = [];
  sold.scene.traverse(n => { if (n.isBone) boneNames.push(n.name); });
  const clip = kneel.animations[0];
  const trackBones = [...new Set(clip.tracks.map(t => t.name.split('.')[0]))];
  const missing = trackBones.filter(tb => !boneNames.includes(tb));
  const props = [...new Set(clip.tracks.map(t => t.name.split('.').pop()))];
  return {
    soldierBoneCount: boneNames.length,
    sampleBones: boneNames.slice(0, 5),
    trackCount: clip.tracks.length,
    sampleTrackBones: trackBones.slice(0, 5),
    trackProps: props,
    missingCount: missing.length,
    missingSample: missing.slice(0, 5),
    posTrackCount: clip.tracks.filter(t => t.name.endsWith('.position')).length,
  };
});
console.log(JSON.stringify(r, null, 1));
await b.close();
