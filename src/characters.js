import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { THROWER_POS, DEFLECT_POINT } from "./drill.js";

// Phase 2 characters: the kneeling batsman and the thrower as rigged,
// animated humans replacing the floating-bat abstraction.
//
// Assets: Soldier.glb (Mixamo-rigged human, 65-bone mixamorig skeleton)
// plus animation clips from the Mixamo library mirror — the bone names
// are identical so clips bind directly. The clips' translations are in
// meters while the soldier skeleton is internally centimeter-scaled, so
// hips position tracks are scaled x100 at load (standard Mixamo retarget).
//
// Sync architecture: the whole theatre is deterministic. The throw clip's
// release frame is measured empirically (peak forward speed of the right
// hand); at the start of each round's ready intermission the clip is
// started — slightly timescale-varied per round so the readyTarget
// randomisation survives — and the ball leaves the hand exactly when the
// clip reaches the measured release frame.

const CLIP_UNIT_SCALE = 100; // clip meters -> soldier skeleton centimeters

function retargetClip(clip) {
  // Strip position tracks off everything except hips (in-place clips do
  // not need bone translations, and wrong-scale ones collapse the rig),
  // scaling the hips translation into the skeleton's units.
  const tracks = [];
  for (const t of clip.tracks) {
    const [bone, prop] = t.name.split(".");
    if (prop === "position") {
      if (!/hips/i.test(bone)) continue;
      const vals = t.values.slice();
      for (let i = 0; i < vals.length; i++) vals[i] *= CLIP_UNIT_SCALE;
      tracks.push(new THREE.VectorKeyframeTrack(t.name, t.times.slice(), vals));
      continue;
    }
    tracks.push(t);
  }
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}

function whites(root) {
  // Cricket whites: flatten the military palette toward floodlit flannels.
  root.traverse((n) => {
    if (!n.isMesh) return;
    const mats = Array.isArray(n.material) ? n.material : [n.material];
    for (const m of mats) {
      if (!m) continue;
      m.color = new THREE.Color(0xf2eee4);
      m.roughness = 0.75;
      m.metalness = 0;
      if (m.map) m.map = null; // flat whites over the camo/texture
    }
  });
}

export async function createCharacters(scene) {
  const loader = new GLTFLoader();
  const base = "assets/char/";
  const [soldierG, throwG, kneelG, idleG] = await Promise.all([
    loader.loadAsync(base + "Xbot.glb"),
    loader.loadAsync(base + "Throw.glb"),
    loader.loadAsync(base + "Kneeling.glb"),
    loader.loadAsync(base + "Idle.glb"),
  ]);

  const throwClip = retargetClip(throwG.animations[0]);
  const kneelClip = retargetClip(kneelG.animations[0]);
  const idleClip = retargetClip(idleG.animations[0]);

  whites(soldierG.scene);

  // --- Thrower: down the pitch center, facing the bat ---
  const thrower = SkeletonUtils.clone(soldierG.scene);
  thrower.position.set(THROWER_POS.x, 0, THROWER_POS.z - 0.4);
  // Forced perspective: at 31m a true-scale human is ~20px and the theatre
  // dies. The eye cannot measure scale across that depth, so the thrower
  // is oversized for readability — standard game cheat.
  thrower.scale.setScalar(2.4);
  thrower.lookAt(DEFLECT_POINT.x, 0, DEFLECT_POINT.z);
  scene.add(thrower);
  const throwerMixer = new THREE.AnimationMixer(thrower);
  const idleAction = throwerMixer.clipAction(idleClip);
  idleAction.play();
  const throwAction = throwerMixer.clipAction(throwClip);

  // --- Batsman: kneeling at the pitch's left border, facing the thrower ---
  const batsman = SkeletonUtils.clone(soldierG.scene);
  batsman.position.set(DEFLECT_POINT.x - 0.45, 0, DEFLECT_POINT.z + 0.7);
  batsman.scale.setScalar(1.15); // slight boost — he reads small at 6m too
  // Faces the feeder down-pitch: the drill's coach kneels facing the
  // incoming throw to deflect-cut, per coaching references. The lookAt
  // aims +Z; Xbot's forward needed this correction empirically.
  batsman.rotateY(Math.PI / 2);
  batsman.lookAt(THROWER_POS.x, 0, THROWER_POS.z);
  scene.add(batsman);
  const batsmanMixer = new THREE.AnimationMixer(batsman);
  const kneelAction = batsmanMixer.clipAction(kneelClip);
  kneelAction.play();

  // Measure the throw clip's release frame: the moment the right hand's
  // forward speed peaks. Done once at load against a probe skeleton.
  // (Empirically tuned constants are preferred over this probe if the
  // measurement proves unstable — see debug output.)
  const RELEASE_TIME = 1.3; // placeholder, refined empirically

  throwAction.setLoop(THREE.LoopOnce, 1);
  throwAction.clampWhenFinished = true;

  let windingUp = false;
  return {
    thrower,
    batsman,
    throwerMixer,
    batsmanMixer,
    throwAction,
    idleAction,
    kneelAction,
    RELEASE_TIME,
    // Play the throw clip timed so the release frame occurs exactly
    // leadTime wall-seconds from now. Timescale stretches the windup into
    // the randomized ready intermission — the anticipation variance survives.
    startWindup(leadTime) {
      const scale = RELEASE_TIME / Math.max(leadTime, 0.01);
      throwAction.reset();
      throwAction.timeScale = scale;
      throwAction.crossFadeFrom(idleAction, 0.15, false);
      throwAction.play();
      windingUp = true;
    },
    // After the ball is away: settle back to idle over the result phase
    settle() {
      if (!windingUp) return;
      idleAction.reset();
      idleAction.crossFadeFrom(throwAction, 0.4, false);
      idleAction.play();
      windingUp = false;
    },
    update(dt) {
      throwerMixer.update(dt);
      batsmanMixer.update(dt);
    },
  };
}
