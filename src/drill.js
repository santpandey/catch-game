import * as THREE from "three";

// Slip-drill staging: the triangular geometry of the practice drill.
// A thrower (off-frame — no characters) throws flat down the pitch; at the
// bounce point the ball pitches and deviates up toward the cordon — seam
// movement off the surface, exactly as cricket balls behave. Leg A is a scripted fixed-duration straight
// flight (pure theater, synchronised by construction), and at the bounce
// frame the ball is re-launched with real physics planned toward the hands
// (see main.js + delivery.js). The trajectory is choreography — unchanged
// through every staging experiment, including the removed bat.

// Thrower release point — middle of the pitch, just beyond its far end
// (the pitch runs z +5 to -25, centered x=0): the bowler's line. The throw
// angles slightly inward off the pitch line as it travels to the bat —
// the "little inclined" throw of the drill.
export const THROWER_POS = new THREE.Vector3(0, 1.6, -26.5);
// Bounce point ON the pitch surface — just inside the left-edge crack line.
// The pitch strip is 2.2m wide (x in [-1.1, +1.1]) with its surface at
// y=-0.99; ball-center height = surface + visual radius (0.1 x 0.75).
// The throw pitches here and deviates up toward the cordon: seam movement
// off the surface, the most natural deviation in cricket — no props needed.
// Depth (z) unchanged so the validated leg-B feel is preserved.
export const BOUNCE_POINT = new THREE.Vector3(-0.95, -0.915, -0.7);
// Leg A duration (s): fixed so the theatre is deterministic — derived from
// the throw distance at a firm flat-throw pace (~22 m/s), so it reads as a
// real delivery down the pitch rather than a laser or a lob.
export const LEG_A_TIME = THROWER_POS.distanceTo(BOUNCE_POINT) / 22;
// Slight downward arc sag on leg A so the throw reads as a arm ball,
// not a laser — peak drop (m) at mid-flight, parabolic in/out.
const LEG_A_SAG = 0.55;

const _a = new THREE.Vector3();

// Scripted leg A position at t in [0,1]: straight thrower→bat line with a
// shallow gravity sag. Deterministic — no physics, no drift.
export function legAPosition(t, out) {
  out.lerpVectors(THROWER_POS, BOUNCE_POINT, t);
  out.y -= LEG_A_SAG * 4 * t * (1 - t);
  return out;
}
