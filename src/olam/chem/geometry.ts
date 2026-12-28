import { Quaternion, Vector3 } from "three";

const UP = new Vector3(0, 1, 0);

/** Position, rotation and length of a unit-height cylinder spanning a → b. */
export function span(a: Vector3, b: Vector3) {
  const dir = b.clone().sub(a);
  const length = dir.length();
  return {
    position: a.clone().add(b).multiplyScalar(0.5),
    quaternion: new Quaternion().setFromUnitVectors(UP, dir.divideScalar(length || 1)),
    length,
  };
}

/**
 * A unit vector perpendicular to a → b. With a third atom as hint, it lies in
 * the plane of the three atoms, so double bonds look right in rings and C=O.
 */
export function perpendicular(a: Vector3, b: Vector3, hint?: Vector3): Vector3 {
  const dir = b.clone().sub(a).normalize();
  if (hint) {
    const v = hint.clone().sub(a);
    v.sub(dir.clone().multiplyScalar(v.dot(dir)));
    if (v.lengthSq() > 1e-4) return v.normalize();
  }
  const axis = Math.abs(dir.z) < 0.9 ? new Vector3(0, 0, 1) : new Vector3(1, 0, 0);
  return new Vector3().crossVectors(dir, axis).normalize();
}

/** Offsets of the parallel sticks for a bond of the given order. */
export function stickOffsets(order: number): { offset: number; radius: number }[] {
  if (order === 2) return [{ offset: -0.075, radius: 0.055 }, { offset: 0.075, radius: 0.055 }];
  if (order === 3) return [-0.1, 0, 0.1].map((offset) => ({ offset, radius: 0.045 }));
  return [{ offset: 0, radius: 0.085 }];
}
