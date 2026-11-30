import * as THREE from "three";

// The thrower: a deliberately stylized cricketer built from capsules and
// rounded forms — not a mannequin, not photoreal, an intentional sports-game
// art direction. What carries the read is the cricket vernacular: flannel
// whites, the cap, athletic posture. Skin matches the player's own catching
// hands (same person warming you up). The hierarchy is a true joint
// skeleton so the throw is hand-animated procedural motion — no clips, no
// retargeting, nothing that can crumple.

const SKIN = 0xc68863; // continuity with the catching hands
const FLANNEL = 0xf2ede0; // cricket whites — cream, not sterile white
const FLANNEL_SHADE = 0xdcd3bd; // trousers slightly deeper than the shirt
const CAP_MAROON = 0x5c1a24;
const BOOT = 0xfaf8f2;
const BOOT_SOLE = 0x8a7a5c;

function mat(color, roughness = 0.85) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
}

// Tapered limb segment: origin at the joint, extends DOWN local -Y by len.
// Lathe-turned profile — wide at the joint, easing through a muscle bulge
// and narrowing toward the far joint, with rounded ends — the tapering that
// reads as flesh rather than tubing. A coverage sphere caps the pivot so
// the joint never pinches open when the limb bends.
function limb(len, rTop, rBottom, material, bulge = 1.12) {
  const g = new THREE.Group();
  const pts = [];
  const N = 10;
  for (let i = 0; i <= N; i++) {
    const t = i / N; // 0 at joint, 1 at far end
    // radius profile: joint cap round-over, muscle bulge in the upper
    // third, then a tapering run to the far joint's rounded cap
    const base = rTop + (rBottom - rTop) * t;
    const muscle = 1 + (bulge - 1) * Math.sin(Math.min(t * 1.6, 1) * Math.PI);
    const capIn = Math.min(t / 0.18, 1);
    const capOut = Math.min((1 - t) / 0.18, 1);
    const cap = Math.sin((Math.min(capIn, capOut) * Math.PI) / 2);
    pts.push(new THREE.Vector2(Math.max(base * muscle * cap, 0.001), -len * t));
  }
  const mesh = new THREE.Mesh(new THREE.LatheGeometry(pts, 12), material);
  g.add(mesh);
  const joint = new THREE.Mesh(new THREE.SphereGeometry(rTop * 0.98, 12, 10), material);
  g.add(joint);
  return g;
}

export function createCricketer(scene) {
  const skin = mat(SKIN, 0.7);
  const shirt = mat(FLANNEL);
  const trousers = mat(FLANNEL_SHADE);
  const capMat = mat(CAP_MAROON, 0.8);
  const bootMat = mat(BOOT, 0.75);
  const soleMat = mat(BOOT_SOLE, 0.9);

  const root = new THREE.Group();

  // ---- Torso -------------------------------------------------------------
  // Hips pivot: the whole upper body coils from here during the throw.
  const hips = new THREE.Group();
  hips.position.y = 0.94;
  root.add(hips);

  // Pelvis block (trousers)
  const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.1, 6, 12), trousers);
  pelvis.position.y = 0.01;
  pelvis.scale.set(1.15, 0.85, 0.9);
  hips.add(pelvis);
  // Waist seam: the shirt-over-trousers break that reads as clothing
  const seam = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.155, 0.022, 14), mat(0xc9bfa8, 0.85));
  seam.scale.set(1.12, 1, 0.88);
  hips.add(seam);

  // Chest: shirt — a rounded tapering form, slightly athletic V
  const chest = new THREE.Group();
  chest.position.y = 0.12;
  hips.add(chest);
  const chestMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.155, 0.28, 6, 14), shirt);
  chestMesh.position.y = 0.2;
  chestMesh.scale.set(1.12, 1, 0.82);
  chest.add(chestMesh);

  // ---- Head + cap --------------------------------------------------------
  const neck = new THREE.Group();
  neck.position.y = 0.42;
  chest.add(neck);
  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.07, 10), skin);
  neckMesh.position.y = 0.02;
  neck.add(neckMesh);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.098, 18, 14), skin);
  head.position.y = 0.14;
  head.scale.set(0.88, 1.05, 0.94);
  neck.add(head);
  // Eye band: a shallow dark arc across the upper face — reads as eyes in
  // cap shadow at distance, settles the facing direction instantly
  const eyeBand = new THREE.Mesh(
    new THREE.SphereGeometry(0.092, 18, 8, Math.PI / 2 - Math.PI * 0.32, Math.PI * 0.64, Math.PI * 0.32, Math.PI * 0.16),
    new THREE.MeshStandardMaterial({ color: 0x3a2418, roughness: 0.9 }),
  );
  eyeBand.position.y = 0.155;
  eyeBand.scale.set(0.88, 1.05, 0.98);
  neck.add(eyeBand);
  // Cricket cap: shallow dome + brim shading the eyes — identity prop
  const cap = new THREE.Group();
  cap.position.y = 0.2;
  neck.add(cap);
  const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), capMat);
  capDome.scale.set(0.92, 0.78, 0.98);
  cap.add(capDome);
  // Brim: a flattened angled disc protruding well forward of the dome —
  // the silhouette read that says which way he faces at any distance
  const brim = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), capMat);
  brim.position.set(0, 0.01, 0.06);
  brim.scale.set(0.95, 0.28, 1.35);
  brim.rotation.x = 0.28;
  cap.add(brim);

  // ---- Arms --------------------------------------------------------------
  // Capsule segments pivoting at shoulder/elbow joints. Right arm throws.
  function buildArm(side) {
    const s = side; // +1 left, -1 right (viewer's frame of reference)
    const shoulder = new THREE.Group();
    shoulder.position.set(0.17 * s, 0.36, 0);
    chest.add(shoulder);
    // Shirt sleeve upper arm
    const upper = limb(0.26, 0.06, 0.048, shirt);
    shoulder.add(upper);
    const elbow = new THREE.Group();
    elbow.position.y = -0.29;
    upper.add(elbow);
    elbow.add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), shirt));
    // Forearm: skin below the sleeve line
    const fore = limb(0.25, 0.048, 0.036, skin, 1.18);
    elbow.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), skin);
    hand.position.y = -0.28;
    hand.scale.set(0.8, 1.1, 0.9);
    fore.add(hand);
    return { shoulder, upper, elbow, fore, hand };
  }
  const armL = buildArm(1);
  const armR = buildArm(-1);

  // ---- Legs --------------------------------------------------------------
  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(0.088 * side, -0.02, 0);
    hips.add(hip);
    const thigh = limb(0.4, 0.075, 0.052, trousers, 1.15);
    hip.add(thigh);
    const knee = new THREE.Group();
    knee.position.y = -0.44;
    thigh.add(knee);
    knee.add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), trousers));
    const shin = limb(0.4, 0.055, 0.035, trousers, 1.22);
    knee.add(shin);
    // Boot: rounded toe-forward form + sole
    const boot = new THREE.Group();
    boot.position.y = -0.45;
    shin.add(boot);
    const bootMesh = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), bootMat);
    bootMesh.scale.set(0.85, 0.55, 1.55);
    bootMesh.position.set(0, -0.02, 0.045);
    boot.add(bootMesh);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.02, 0.2), soleMat);
    sole.position.set(0, -0.055, 0.05);
    boot.add(sole);
    return { hip, thigh, knee, shin, boot };
  }
  const legL = buildLeg(1);
  const legR = buildLeg(-1);

  // ---- Ball prop in the throwing hand ------------------------------------
  const ballProp = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0xc0272d, roughness: 0.55 }),
  );
  ballProp.scale.setScalar(0.75);
  ballProp.position.y = -0.3;
  armR.fore.add(ballProp);

  // ---- Placement ----------------------------------------------------------
  // On the pitch at the classic release line, a half-step behind it so the
  // forward-reaching throwing hand lands on z=-6 at the release frame.
  // Faces the camera (+z) — square-on like a practice throwdown.
  root.position.set(1.55, -1, -6.4);
  root.scale.setScalar(2.1); // theatrical presence — the eye can't measure
  // scale across 12m of empty pitch, but it CAN read a too-small figure
  scene.add(root);

  // ------------------------------------------------------------------------
  // Pose keyframes: joint euler targets per phase. Right-arm thrower.
  // Angles in radians. S = shoulder, E = elbow, H = hip, K = knee, C = chest.
  const POSE = {
    idle: {
      chestY: 0, chestX: 0,
      sRx: 0.12, sRz: -0.12, eRx: 0.35,
      sLx: 0.1, sLz: 0.12, eLx: 0.33,
      hLx: -0.03, hRx: 0.03, kL: 0.05, kR: 0.05,
      neckX: 0,
    },
    windup: {
      chestY: -0.35, chestX: -0.04,
      sRx: 1.85, sRz: -0.2, eRx: 1.15, // arm cocked high behind the shoulder
      sLx: -0.75, sLz: 0.55, eLx: 0.5, // left arm raised toward target
      hLx: -0.12, hRx: 0.1, kL: 0.14, kR: 0.1,
      neckX: -0.05,
    },
    release: {
      chestY: 0.3, chestX: 0.22,
      sRx: -2.75, sRz: -0.12, eRx: 0.06, // over-the-shoulder: arm brushing past the ear, near-vertical
      sLx: 0.3, sLz: 0.2, eLx: 0.7,
      hLx: -0.28, hRx: 0.2, kL: 0.3, kR: 0.16,
      neckX: 0.1,
    },
    follow: {
      chestY: 0.15, chestX: 0.3,
      sRx: -1.15, sRz: 0.5, eRx: 0.4, // bowling follow-through down across the body
      sLx: -0.1, sLz: 0.15, eLx: 0.35,
      hLx: -0.2, hRx: 0.14, kL: 0.22, kR: 0.12,
      neckX: 0.08,
    },
  };

  // Apply a pose as instant joint targets (eulers written directly)
  function applyPose(p, blend = 1, from = null) {
    const lerpA = (cur, tgt) => (blend >= 1 ? tgt : cur + (tgt - cur) * blend);
    armR.shoulder.rotation.x = lerpA(armR.shoulder.rotation.x, p.sRx);
    armR.shoulder.rotation.z = lerpA(armR.shoulder.rotation.z, p.sRz);
    armR.elbow.rotation.x = lerpA(armR.elbow.rotation.x, p.eRx);
    armL.shoulder.rotation.x = lerpA(armL.shoulder.rotation.x, p.sLx);
    armL.shoulder.rotation.z = lerpA(armL.shoulder.rotation.z, p.sLz);
    armL.elbow.rotation.x = lerpA(armL.elbow.rotation.x, p.eLx);
    legL.hip.rotation.x = lerpA(legL.hip.rotation.x, p.hLx);
    legR.hip.rotation.x = lerpA(legR.hip.rotation.x, p.hRx);
    legL.knee.rotation.x = lerpA(legL.knee.rotation.x, p.kL);
    legR.knee.rotation.x = lerpA(legR.knee.rotation.x, p.kR);
    chest.rotation.y = lerpA(chest.rotation.y, p.chestY);
    chest.rotation.x = lerpA(chest.rotation.x, p.chestX);
    neck.rotation.x = lerpA(neck.rotation.x, p.neckX);
  }

  // Throw state machine: idle -> windup (timescaled into the ready
  // intermission, sync by construction) -> release (ball prop hides, real
  // ball spawns) -> follow -> settle to idle.
  let phase = "idle";
  let t = 0;
  let windupDur = 0.9;
  const RELEASE_DUR = 0.22;
  const FOLLOW_DUR = 0.5;
  const SETTLE_DUR = 1.1;
  let idleT = 0;

  function blendPoses(a, b, k, out) {
    const r = {};
    for (const key of Object.keys(a)) r[key] = a[key] + (b[key] - a[key]) * k;
    return r;
  }
  const easeOut = (x) => 1 - (1 - x) * (1 - x);
  const easeInOut = (x) => x * x * (3 - 2 * x);

  applyPose(POSE.idle);

  // The ball must leave the hand: compute where the throwing hand is at the
  // exact release frame (release-end = prop-hide frame = ball-spawn frame)
  // by posing, measuring, and restoring. Deterministic — poses are fixed
  // keyframes — so this never drifts from what the animation actually does.
  applyPose(POSE.release);
  root.updateMatrixWorld(true);
  const releasePoint = new THREE.Vector3();
  armR.hand.getWorldPosition(releasePoint);
  applyPose(POSE.idle);

  return {
    group: root,
    releasePoint,
    get phase() { return phase; },
    // Called when the ready intermission begins: stretch the windup across
    // it so the release frame lands exactly when the ball spawns.
    startThrow(availableTime) {
      windupDur = Math.max(0.45, availableTime - RELEASE_DUR);
      phase = "windup";
      t = 0;
    },
    update(dt) {
      t += dt;
      idleT += dt;
      if (phase === "windup") {
        const k = Math.min(t / windupDur, 1);
        const pose = blendPoses(POSE.idle, POSE.windup, easeInOut(k));
        applyPose(pose);
        if (k >= 1) { phase = "release"; t = 0; }
      } else if (phase === "release") {
        const k = Math.min(t / RELEASE_DUR, 1);
        applyPose(blendPoses(POSE.windup, POSE.release, easeOut(k)));
        if (k >= 1) {
          phase = "follow";
          t = 0;
          ballProp.visible = false; // the real ball is in flight now
        }
      } else if (phase === "follow") {
        const k = Math.min(t / FOLLOW_DUR, 1);
        applyPose(blendPoses(POSE.release, POSE.follow, easeInOut(k)));
        if (k >= 1) { phase = "settle"; t = 0; }
      } else if (phase === "settle") {
        const k = Math.min(t / SETTLE_DUR, 1);
        applyPose(blendPoses(POSE.follow, POSE.idle, easeInOut(k)));
        if (k >= 1) {
          phase = "idle";
          t = 0;
          ballProp.visible = true; // next ball in hand
        }
      } else {
        // idle: subtle living motion — breathing chest, micro weight shift
        chest.rotation.x = POSE.idle.chestX + Math.sin(idleT * 1.7) * 0.012;
        hips.rotation.z = Math.sin(idleT * 0.6) * 0.02;
        hips.position.y = 0.94 + Math.sin(idleT * 1.7) * 0.004;
      }
    },
  };
}
