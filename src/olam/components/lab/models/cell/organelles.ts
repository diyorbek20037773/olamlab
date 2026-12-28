import { BufferGeometry, CapsuleGeometry, SphereGeometry, Vector3 } from "three";
import { ball, merge, rod, tube } from "../dna/geo";
import { floorY, onFloor, outline } from "./body";
import { NUCLEUS, NUCLEUS_R } from "./nucleus";
import { fbm, noise3, organicField, displaceRadial } from "./organic";
import { cisterna, mottle, reshape, tint } from "./sculpt";
import { rng } from "./shapes";

/** Bean-shaped mitochondrion lying along x. `open` slices the top off to show the folded inner membrane. */
export function mitochondrionGeometry(seed: number, open: boolean): BufferGeometry {
  const R = 0.165;
  const HALF = 0.17; // straight part, each side
  const bend = 0.35 * (seed % 2 ? 1 : -1);
  const top = 0.075;
  const q = new Vector3();
  const body = (k: number, cap: number, ripple: number) =>
    reshape(new CapsuleGeometry(R, HALF * 2, 24, 72, 48).rotateZ(Math.PI / 2), (p) => {
      const n = 1 + 0.08 * fbm(q.copy(p).multiplyScalar(5).addScalar(seed), 2) + ripple * Math.sin(p.x * 70 + 4 * p.z);
      p.set(p.x * (k + (1 - k) * 0.4), p.y * k * n, p.z * k * n);
      p.z += bend * p.x * p.x;
      p.y = Math.min(p.y, cap);
    });
  if (!open) return mottle(body(1, 9, 0.022), "#e2603a", "#f28a5c", 6, seed);

  // The inner membrane: one line folding from wall to wall (cristae).
  const folds: Vector3[] = [];
  const end = HALF + R * 0.62;
  const n = 15;
  for (let i = 0; i <= n; i++) {
    const x = -end + (2 * end * i) / n;
    const over = Math.max(0, Math.abs(x) - HALF);
    const w = Math.sqrt(Math.max(0, (R * 0.72) ** 2 - over ** 2)) * (0.86 + 0.14 * noise3(i, seed, 0));
    const z = (i % 2 ? 1 : -1) * w;
    for (const s of [0.55, 1]) folds.push(new Vector3(x + (s - 1) * 0.012, top + 0.006, z * s + bend * x * x));
  }
  return merge([
    mottle(body(1, top, 0), "#dd5a36", "#ee8054", 6, seed),
    tint(body(0.86, top + 0.004, 0), "#ffd0a6"),
    tint(cisterna(folds, 0.0125, 0.03, { steps: 6 }).geometry, "#cf4423"),
  ]);
}

/** Lysosome: a membrane bubble; its dense enzyme grains show through the skin. */
export function lysosomeGeometries(seed: number) {
  const shell = displaceRadial(new SphereGeometry(0.1, 40, 28), organicField(seed, 0.09, 7, 0));
  const rand = rng(seed + 50);
  const grains: BufferGeometry[] = [];
  while (grains.length < 22) {
    const v = new Vector3(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1);
    if (v.length() <= 1) grains.push(ball(v.multiplyScalar(0.066), 0.011 + rand() * 0.014, [1, 1, 1], undefined, 10));
  }
  return { shell, grains: merge(grains) };
}

/** A pair of centrioles at right angles: each is nine triplets of microtubules set like a pinwheel. */
export function centriolesGeometry(at: Vector3): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const barrel = (centre: Vector3, axis: Vector3, u: Vector3, v: Vector3) => {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      for (let k = 0; k < 3; k++) {
        const r = 0.056 + k * 0.0165;
        const b = a + k * 0.24;
        const p = centre.clone().addScaledVector(u, Math.cos(b) * r).addScaledVector(v, Math.sin(b) * r);
        parts.push(tint(rod(p.clone().addScaledVector(axis, -0.12), p.clone().addScaledVector(axis, 0.12), 0.0095, 10), ["#1f8f7c", "#35b39c", "#6bd3bf"][k]));
      }
    }
  };
  const X = new Vector3(1, 0, 0);
  const Y = new Vector3(0, 1, 0);
  const Z = new Vector3(0, 0, 1);
  barrel(at.clone().add(new Vector3(-0.02, 0.1, 0)), Y, Z, X);
  barrel(at.clone().add(new Vector3(0.2, 0.06, 0.03)), X, Y, Z);
  return merge(parts);
}

/** Free ribosomes: a large and a small subunit each, some strung in chains (polysomes). */
export function ribosomesGeometry(blocked: (x: number, z: number) => boolean): BufferGeometry {
  const rand = rng(21);
  const parts: BufferGeometry[] = [];
  let made = 0;
  while (made < 230) {
    let a = rand() * Math.PI * 2;
    const p = outline(a, 0.16).multiplyScalar(Math.sqrt(rand()));
    const chain = rand() < 0.3 ? 5 : 1;
    for (let i = 0; i < chain; i++, made++) {
      if (!blocked(p.x, p.z)) {
        const at = onFloor(p.x, p.z, 0.008);
        parts.push(tint(ball(at, 0.0165, [1, 0.85, 1], undefined, 10), "#3a4687"));
        parts.push(tint(ball(at.clone().add(new Vector3(0.004, 0.014, 0.004)), 0.0115, [1, 0.8, 1], undefined, 8), "#6f7dc4"));
      }
      a += (rand() - 0.5) * 1.2;
      p.x += Math.cos(a) * 0.042;
      p.z += Math.sin(a) * 0.042;
      if ((p.x / 1.5) ** 2 + (p.z / 1.28) ** 2 > 1) break;
    }
  }
  return merge(parts);
}

/** Microtubules: thin fibres running from the centrosome to the membrane, around the nucleus. */
export function cytoskeletonGeometry(from: Vector3): BufferGeometry {
  const fibres: BufferGeometry[] = [];
  for (let i = 0; i < 26; i++) {
    const end = outline((i / 26) * Math.PI * 2 + 0.1 * noise3(i, 0, 0), 0.1);
    const pts: Vector3[] = [];
    let clear = true;
    for (let k = 0; k <= 12; k++) {
      const t = k / 12;
      const bow = Math.sin(t * Math.PI) * 0.14 * noise3(i * 1.7, 0.5, 3);
      const x = from.x + (end.x - from.x) * t - (end.z - from.z) * bow;
      const z = from.z + (end.z - from.z) * t + (end.x - from.x) * bow;
      if (Math.hypot(x - NUCLEUS.x, z - NUCLEUS.z) < NUCLEUS_R + 0.06) clear = false;
      pts.push(new Vector3(x, floorY(x, z) + 0.012 + 0.02 * Math.sin(t * Math.PI), z));
    }
    if (clear) fibres.push(tint(tube(pts, 0.0075, 5, 7), i % 3 ? "#8fa3d6" : "#b48fd0"));
  }
  return merge(fibres);
}
