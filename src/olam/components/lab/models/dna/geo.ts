import { BufferGeometry, CatmullRomCurve3, CylinderGeometry, Matrix4, Quaternion, SphereGeometry, TubeGeometry, Vector3 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Small helpers that bake many pieces into one geometry per part: one draw call, exact picking and labels. */

const UP = new Vector3(0, 1, 0);
const m = new Matrix4();
const q = new Quaternion();
const s = new Vector3();

export function merge(parts: BufferGeometry[]): BufferGeometry {
  const g = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  g.computeBoundingSphere();
  return g;
}

/** A rod from a to b. */
export function rod(a: Vector3, b: Vector3, r: number, seg = 10): BufferGeometry {
  const dir = b.clone().sub(a);
  const len = dir.length();
  const g = new CylinderGeometry(r, r, len, seg, 1);
  q.setFromUnitVectors(UP, dir.normalize());
  return g.applyMatrix4(m.compose(a.clone().add(b).multiplyScalar(0.5), q, s.set(1, 1, 1)));
}

/** A ball, optionally squashed (sx, sy, sz) and turned so its y axis points along `axis`. */
export function ball(at: Vector3, r: number, squash: [number, number, number] = [1, 1, 1], axis = UP, seg = 20): BufferGeometry {
  const g = new SphereGeometry(r, seg, Math.round(seg * 0.7));
  q.setFromUnitVectors(UP, axis.clone().normalize());
  return g.applyMatrix4(m.compose(at, q, s.set(...squash)));
}

/** A smooth tube through points. */
export function tube(points: Vector3[], r: number, segPerPoint = 6, radial = 12): BufferGeometry {
  return new TubeGeometry(new CatmullRomCurve3(points), Math.max(8, points.length * segPerPoint), r, radial, false);
}

/** A coil of `turns` around the path `axis(t)`, t in 0..1, with coil radius `coilR(t)`. */
export function coil(axis: (t: number) => Vector3, coilR: (t: number) => number, turns: number, steps: number, phase = 0): Vector3[] {
  const pts: Vector3[] = [];
  const eps = 1e-3;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = axis(t);
    const tangent = axis(Math.min(1, t + eps)).sub(axis(Math.max(0, t - eps))).normalize();
    const n1 = new Vector3(0, 0, 1).cross(tangent);
    if (n1.lengthSq() < 1e-4) n1.set(1, 0, 0);
    n1.normalize();
    const n2 = tangent.clone().cross(n1);
    const a = t * turns * Math.PI * 2 + phase;
    pts.push(p.addScaledVector(n1, Math.cos(a) * coilR(t)).addScaledVector(n2, Math.sin(a) * coilR(t)));
  }
  return pts;
}
