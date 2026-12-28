import { CylinderGeometry, SphereGeometry, Vector3, type BufferGeometry } from "three";
import { ball, merge, rod } from "../dna/geo";
import { fbm } from "../cell/organic";
import { mottle, reshape, tint } from "../cell/sculpt";
import { rng } from "../cell/shapes";

const LONG = 0.3;
const WIDE = 0.185;
const TALL = 0.15;
const q = new Vector3();

/** Lens-shaped body lying along x, its top taken off at `cap`. */
const lens = (k: number, cap: number, seed: number) =>
  reshape(new SphereGeometry(1, 64, 44), (p) => {
    const n = k * (1 + 0.05 * fbm(q.copy(p).multiplyScalar(2).addScalar(seed), 2));
    p.set(p.x * LONG * n, Math.min(p.y * TALL * n, cap), p.z * WIDE * n);
  });

/** A chloroplast. `open` shows the inside as in a textbook: two membranes, stacks of thylakoids (grana), a starch grain. */
export function chloroplastGeometry(seed: number, open: boolean): BufferGeometry {
  if (!open) return mottle(lens(1, 9, seed), "#3f9d47", "#69c25e", 7, seed);
  const top = 0.045;
  const parts = [
    mottle(lens(1, top, seed), "#3b9a45", "#5cb956", 6, seed),
    tint(lens(0.93, top + 0.003, seed), "#e9f4b8"), // the gap between the two membranes
    tint(lens(0.88, top + 0.006, seed), "#4aa84c"),
    tint(lens(0.82, top + 0.009, seed), "#a9dc7c"), // stroma
  ];
  const rand = rng(seed * 13 + 5);
  const stacks = [[-0.17, 0.015], [-0.085, -0.06], [-0.075, 0.07], [0.015, 0.0], [0.09, -0.065], [0.1, 0.06], [0.18, 0.0]];
  stacks.forEach(([x, z], i) => {
    if (i === 3 + (seed % 2)) {
      parts.push(tint(ball(new Vector3(x, top + 0.02, z), 0.036, [1.25, 0.8, 1]), "#fff3d6")); // starch
      return;
    }
    const discs = 4 + Math.floor(rand() * 3);
    for (let k = 0; k < discs; k++) {
      const g = new CylinderGeometry(0.033, 0.033, 0.0105, 22, 1).translate(x + (rand() - 0.5) * 0.005, top + 0.012 + k * 0.0145, z);
      parts.push(tint(g, k % 2 ? "#1f7a38" : "#2c9145"));
    }
    // Lamellae join neighbouring stacks.
    const next = stacks[i + 1];
    if (next) parts.push(tint(rod(new Vector3(x, top + 0.02, z), new Vector3(next[0], top + 0.02, next[1]), 0.006, 6), "#2f8f47"));
  });
  for (let i = 0; i < 3; i++) parts.push(tint(ball(new Vector3((rand() - 0.5) * 0.36, top + 0.016, (rand() - 0.5) * 0.16), 0.011), "#ffc93d")); // lipid drops
  return merge(parts);
}
