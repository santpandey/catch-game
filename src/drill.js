import * as THREE from "three";

// Slip-drill staging: the triangular geometry of the real practice drill.
// A thrower (off-frame left in Phase 1 — no characters yet) throws flat at
// a kneeling batsman's angled bat; the ball deflects off the face toward
// the hands. The bat never physically collides with the ball — leg A is a
// scripted fixed-duration straight flight (pure theater, synchronised by
// construction), and at the contact frame the ball is re-launched with
// real physics planned from the bat position (see main.js + delivery.js).

// Thrower release point — middle of the pitch, just beyond its far end
// (the pitch runs z +5 to -25, centered x=0): the bowler's line. The throw
// angles slightly inward off the pitch line as it travels to the bat —
// the "little inclined" throw of the drill.
export const THROWER_POS = new THREE.Vector3(0, 1.6, -26.5);
// Bat-ball contact point — kneeling at the pitch's left border (edge x=-1.1),
// depth unchanged so the validated leg-B feel is preserved.
export const BAT_CONTACT = new THREE.Vector3(-1.1, 0.62, -0.7);
// Leg A duration (s): fixed so the theatre is deterministic — derived from
// the throw distance at a firm flat-throw pace (~22 m/s), so it reads as a
// real delivery down the pitch rather than a laser or a lob.
export const LEG_A_TIME = THROWER_POS.distanceTo(BAT_CONTACT) / 22;
// Slight downward arc sag on leg A so the throw reads as a arm ball,
// not a laser — peak drop (m) at mid-flight, parabolic in/out.
const LEG_A_SAG = 0.55;

const _a = new THREE.Vector3();

// Scripted leg A position at t in [0,1]: straight thrower→bat line with a
// shallow gravity sag. Deterministic — no physics, no drift.
export function legAPosition(t, out) {
  out.lerpVectors(THROWER_POS, BAT_CONTACT, t);
  out.y -= LEG_A_SAG * 4 * t * (1 - t);
  return out;
}

// The bat as a floating prop: flat blade angled like the drill ramp plus a
// round handle. The face points up-and-back toward the incoming throw so
// the deflection forward-right toward the hands reads as the mirror
// direction — close enough to the reflection law that the eye never
// questions it.
export function createBat(scene) {
  const group = new THREE.Group();

  const wood = new THREE.MeshStandardMaterial({
    color: 0xe8d0a0,
    roughness: 0.65,
    metalness: 0,
  });
  const woodDark = new THREE.MeshStandardMaterial({
    color: 0x9c7a4e,
    roughness: 0.7,
  });
  const rubber = new THREE.MeshStandardMaterial({
    color: 0x222222,
    roughness: 0.9,
  });

  // Blade: 0.55m tall, 0.108m wide (regulation width), thin flat face
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.55, 0.035), wood);
  blade.position.y = 0.275 + 0.28; // sits atop the handle length
  // V-edge: slight spine ridge down the back of the blade
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 0.02), woodDark);
  spine.position.set(0, blade.position.y, -0.028);
  // Handle: short cylinder above the blade
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.014, 0.28, 10),
    rubber,
  );
  handle.position.y = 0.14;
  // Toe guard detail: thin dark strip at the blade bottom
  const toe = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.03, 0.037), woodDark);
  toe.position.y = blade.position.y - 0.26;

  group.add(blade, spine, handle, toe);
  group.scale.setScalar(1.35);

  // Orient: standing nearly upright, leaning back ~55° so the face is a
  // ramp the incoming throw can "hit", and yawed open toward the
  // camera/hands side — the edge naturally flies toward the cordon.
  // Horizontal drill position: the kneeling batsman holds the bat parallel
  // to the ground, handle to the LEFT, blade extending right across the
  // pitch edge. Lay flat about Z, then tilt the face up slightly toward the
  // incoming throw so the edge deflection reads with a little rotation.
  group.rotation.order = "YXZ";
  group.rotation.z = -Math.PI / 2; // lay flat: handle left, blade right
  group.rotation.y = 0.35; // angle the blade slightly across the pitch line
  group.rotation.x = 0.3; // tilt the face up toward the incoming ball

  // Anchor the blade's contact-centre at BAT_CONTACT: the group origin is
  // the handle base; shift so the blade's mid-face sits on the contact point
  const midFaceLocal = new THREE.Vector3(0, blade.position.y, 0.02);
  group.position.copy(BAT_CONTACT).sub(
    midFaceLocal.clone().applyEuler(group.rotation),
  );
  // Edge-graze geometry: drop the whole bat so the contact line clips the
  // blade's UPPER edge instead of striking mid-face. The ball's lower
  // hemisphere overlaps the top edge at the contact frame — the way a real
  // edge glances off the shoulder of the blade rather than the full face.
  group.position.y -= 0.115;
  scene.add(group);

  // ---- Training-mount stand ----------------------------------------------
  // No characters in Phase 1: the bat hangs on a visible mechanical rig,
  // the way real slip-cradle and mounted-bat training aids work — a weighted
  // base, a post, a boom arm, and a swivel clamp around the handle. This
  // grounds the bat physically instead of leaving it floating in air. The
  // stand is STATIC (not in the twisting group): the handle rotates inside
  // the clamp ring on contact, exactly like a swivel mount.
  const steel = new THREE.MeshStandardMaterial({
    color: 0x2e3236,
    roughness: 0.45,
    metalness: 0.65,
  });
  const accent = new THREE.MeshStandardMaterial({
    color: 0xc0272d,
    roughness: 0.5,
    metalness: 0.3,
  });
  const stand = new THREE.Group();

  // rodBetween: cylinder spanning two world points
  const rod = (a, b, radius, mat) => {
    const dir = b.clone().sub(a);
    const len = dir.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 10), mat);
    m.position.copy(a).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return m;
  };

  // The handle butt in world AFTER the drop — the clamp target.
  const buttWorld = new THREE.Vector3(0, 0, 0)
    .applyEuler(group.rotation)
    .multiplyScalar(1.35)
    .add(group.position);
  // Base sits left-and-behind the handle so the rig reads as floor equipment
  // and never crosses the ball's incoming line.
  const baseCenter = buttWorld.clone().add(new THREE.Vector3(-0.22, 0, -0.3));
  baseCenter.y = 0;

  // Weighted base plate
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.045, 20), steel);
  base.position.copy(baseCenter).setY(0.0225);
  // Post up from the base
  const postTop = baseCenter.clone().setY(buttWorld.y - 0.1);
  const post = rod(baseCenter.clone().setY(0.045), postTop, 0.021, steel);
  // Boom arm from post top to just under the clamp
  const boomEnd = buttWorld.clone().add(new THREE.Vector3(-0.04, -0.035, -0.02));
  const boom = rod(postTop, boomEnd, 0.016, steel);
  // Short neck up to the handle
  const neck = rod(boomEnd, buttWorld.clone().add(new THREE.Vector3(0, -0.01, 0)), 0.013, steel);

  // Clamp rings around the handle: oriented along the bat's long axis
  const axis = new THREE.Vector3(0, 1, 0).applyEuler(group.rotation).normalize();
  const ringGeo = new THREE.TorusGeometry(0.035, 0.011, 8, 18);
  for (const along of [0.02, 0.1]) {
    const ring = new THREE.Mesh(ringGeo, along < 0.05 ? accent : steel);
    ring.position.copy(buttWorld).addScaledVector(axis, along * 1.35);
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis);
    stand.add(ring);
  }

  stand.add(base, post, boom, neck);
  scene.add(stand);

  // Contact recoil: small jolt backwards around the bat's own base at the
  // moment of impact, springing back over ~0.35 s. Driven from main loop.
  const baseQuat = group.quaternion.clone();
  const hitQuat = new THREE.Quaternion();
  // Twist about the bat's own long axis (local Y, blade direction) blended
  // with a backward kick — the way impact visibly twists the bat in the
  // holder's grip. Post-multiplied below, so the axis is in the bat's
  // local frame and survives the horizontal reorientation.
  const joltAxis = new THREE.Vector3(0.35, 1, 0).normalize();
  let recoilT = -1; // <0 idle

  return {
    group,
    // Trigger the contact jolt
    hit() {
      recoilT = 0;
    },
    update(dt) {
      if (recoilT < 0) return;
      recoilT += dt;
      // Twist in fast (~0.12s), HOLD the inclined position for a few
      // seconds the way a real edge leaves the bat turned in the grip,
      // then ease back before the next delivery.
      const TWIST_IN = 0.12;
      const HOLD_END = 2.6;
      const DONE = 3.2;
      if (recoilT >= DONE) {
        recoilT = -1;
        group.quaternion.copy(baseQuat);
        return;
      }
      let k;
      if (recoilT < TWIST_IN) {
        const t = recoilT / TWIST_IN;
        k = 1 - (1 - t) * (1 - t); // ease out into the twist
      } else if (recoilT < HOLD_END) {
        k = 1; // held inclined
      } else {
        const t = (recoilT - HOLD_END) / (DONE - HOLD_END);
        k = 1 - t * t * (3 - 2 * t); // smoothstep back to rest
      }
      hitQuat.setFromAxisAngle(joltAxis, (-k * 16 * Math.PI) / 180);
      group.quaternion.copy(baseQuat).multiply(hitQuat);
    },
  };
}
