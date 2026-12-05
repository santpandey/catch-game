import * as THREE from "three";
import { BALL_MASS, GRAVITY, PHYSICS_DT } from "./delivery.js";

// Analytic ball physics — replaces cannon-es, which existed here only to
// integrate gravity + a lateral swing force + ground contact for ONE sphere.
// The integration is semi-implicit Euler at the same fixed step the delivery
// planner uses, so the runtime trajectory now matches the planner exactly
// (previously cannon's integrator approximated it). Ground contact is a
// visual-only approximation of cannon's default material — it happens after
// a drop, outside gameplay, so fidelity requirements are visual not exact.

const BALL_RADIUS = 0.1;
const GROUND_Y = -1;
const RESTITUTION = 0.35; // visible bounce, close to cannon default feel
const GROUND_FRICTION = 0.82; // tangential damping per bounce/roll step
const SETTLE_V = 0.35; // below this vertical speed on contact, the ball rolls

export function createBallBody() {
  const position = new THREE.Vector3();
  const velocity = new THREE.Vector3();
  const angularVelocity = new THREE.Vector3(); // kept for interface compat; unused
  let asleep = true;
  let accumulator = 0;

  // swing state is supplied per-step from the delivery plan
  let swing = null;

  function substep(dt) {
    if (swing && swing.swingType !== "none" && position.z > swing.swingStartZ) {
      const dir =
        swing.swingType === "reverse" && position.z >= swing.reverseFlipZ ? -1 : 1;
      velocity.x += ((swing.swingForceX * dir) / BALL_MASS) * dt;
    }
    velocity.y += GRAVITY * dt;
    position.x += velocity.x * dt;
    position.y += velocity.y * dt;
    position.z += velocity.z * dt;

    // Ground contact: bounce with restitution, bleed tangential speed,
    // settle into a roll when vertical energy is spent.
    const floor = GROUND_Y + BALL_RADIUS;
    if (position.y < floor) {
      position.y = floor;
      if (velocity.y < 0) {
        if (-velocity.y > SETTLE_V) {
          velocity.y = -velocity.y * RESTITUTION;
        } else {
          velocity.y = 0;
        }
        velocity.x *= GROUND_FRICTION;
        velocity.z *= GROUND_FRICTION;
      }
    }
  }

  return {
    position,
    velocity,
    angularVelocity,
    get asleep() {
      return asleep;
    },
    sleep() {
      asleep = true;
      velocity.set(0, 0, 0);
    },
    wakeUp() {
      asleep = false;
    },
    setSwing(plan) {
      swing = plan;
    },
    // Mirrors cannon's step(fixedDt, frameDt, maxSub) accumulation pattern
    step(frameDt) {
      if (asleep) return;
      accumulator += frameDt;
      let n = 0;
      while (accumulator >= PHYSICS_DT && n < 3) {
        substep(PHYSICS_DT);
        accumulator -= PHYSICS_DT;
        n++;
      }
      if (n === 3) accumulator = 0; // spiral-of-death guard, same as cannon
    },
  };
}
