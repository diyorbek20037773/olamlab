import { BufferGeometry, IcosahedronGeometry, Matrix4, RingGeometry, SphereGeometry, TorusGeometry, Vector3 } from "three";
import { merge, tube } from "../dna/geo";
import { displaceRadial, organicField, paint } from "./organic";
import { mottle, reshape, tint, weldNormals } from "./sculpt";
import { CUT, rng } from "./shapes";

export const NUCLEUS = new Vector3(-0.22, 0.1, -0.1);
export const NUCLEUS_R = 0.6;
const WALL = 0.05;

// Shapes are built with the open quarter at +x+z, then turned so it opens up and toward the class.
const TURN = new Matrix4().makeBasis(new Vector3(0, 0, 1), new Vector3(1, 0, 0), new Vector3(0, 1, 0));
const field = organicField(9, 0.05, 2.2, 0.002);
/** The two cut faces: a point (u, v) of the half disc, lifted off the face by h. */
const onFace = (face: number, u: number, v: number, h: number) => (face ? new Vector3(h, v, u) : new Vector3(u, v, h));
const FACES = [0, -Math.PI / 2];

/** Reverses the triangles, so the surface faces the other way. */
function flip(g: BufferGeometry) {
  const index = g.getIndex()!;
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i);
    index.setX(i, index.getX(i + 1));
    index.setX(i + 1, a);
  }
}

/** Double envelope with pores, and nucleoplasm filling the cut faces. */
export function envelopeGeometry(): BufferGeometry {
  const r2 = NUCLEUS_R - WALL;
  const outer = displaceRadial(mottle(new SphereGeometry(NUCLEUS_R, 140, 90, CUT.phiStart, CUT.phiLength), "#7d5ce6", "#a48bf6", 4, 3), field);
  const faces = FACES.flatMap((turn) => {
    const wall = new RingGeometry(r2, NUCLEUS_R, 120, 10, -Math.PI / 2, Math.PI).rotateY(turn);
    const fill = new RingGeometry(0.001, r2, 120, 30, -Math.PI / 2, Math.PI).rotateY(turn);
    const banded = (p: Vector3) => (Math.abs((p.length() - r2) / WALL - 0.5) < 0.2 ? 1 : 0);
    const deep = (p: Vector3) => Math.min(1, Math.max(0, (p.length() / r2 - 0.55) / 0.45)) ** 2;
    if (turn) for (const g of [wall, fill]) flip(g); // turned this way, the ring looks into the nucleus
    return [displaceRadial(paint(wall, "#5b39cf", "#efe9ff", banded), field), displaceRadial(paint(fill, "#d9ccff", "#ad95f4", deep), field)];
  });
  const rand = rng(3);
  const pores: BufferGeometry[] = [];
  const Z = new Vector3(0, 0, 1);
  while (pores.length < 64) {
    const n = new Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1);
    if (n.length() > 1 || (n.x > -0.05 && n.z > -0.05)) continue;
    n.normalize();
    const g = new TorusGeometry(0.026, 0.011, 8, 18);
    const m = new Matrix4().lookAt(n, new Vector3(), Math.abs(n.y) > 0.9 ? Z : new Vector3(0, 1, 0));
    g.applyMatrix4(m.setPosition(n.clone().multiplyScalar(NUCLEUS_R * field(n) + 0.002)));
    pores.push(tint(g, "#4d2fc0"));
  }
  return merge([outer, ...faces, ...pores]).applyMatrix4(TURN);
}

/** DNA threads wandering over both cut faces. */
export function chromatinGeometry(): BufferGeometry {
  const rand = rng(41);
  const threads: BufferGeometry[] = [];
  const colors = ["#5a39d0", "#7a5bea", "#4327ab"];
  for (let k = 0; k < 26; k++) {
    let u = 0.08 + rand() * 0.38;
    let v = (rand() * 2 - 1) * 0.42;
    let heading = rand() * Math.PI * 2;
    let bend = 0;
    const pts: Vector3[] = [];
    for (let i = 0; i < 26; i++) {
      pts.push(onFace(k % 2, u, v, 0.006 + 0.012 * Math.sin(i * 0.9 + k)));
      bend = bend * 0.7 + (rand() - 0.5) * 1.5;
      heading += bend;
      const r = Math.hypot(u, v);
      if (r > 0.46 || u < 0.05) heading = Math.atan2(-v, 0.25 - u) + (rand() - 0.5);
      u = Math.max(0.03, u + Math.cos(heading) * 0.034);
      v += Math.sin(heading) * 0.034;
    }
    threads.push(tint(tube(pts, 0.0125, 4, 8), colors[k % 3]));
  }
  return merge(threads).applyMatrix4(TURN);
}

export function nucleolusGeometry(): BufferGeometry {
  const g = weldNormals(displaceRadial(new IcosahedronGeometry(0.17, 24), organicField(2, 0.16, 9, 0.02)));
  return reshape(mottle(g, "#3b1fa6", "#5e3fd0", 14), () => {}).applyMatrix4(TURN);
}
