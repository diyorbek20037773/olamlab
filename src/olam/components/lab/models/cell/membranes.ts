import { BufferGeometry, Vector3 } from "three";
import { ball, merge, tube } from "../dna/geo";
import { floorY, onFloor } from "./body";
import { NUCLEUS } from "./nucleus";
import { noise3, paint } from "./organic";
import { cisterna, tint } from "./sculpt";
import { rng } from "./shapes";

/** Lighter along the top edge, so every fold reads from across the room. */
const crest = (g: BufferGeometry, low: string, high: string, half: number, base: (p: Vector3) => number) =>
  paint(g, low, high, (p) => (p.y - base(p) + half * 0.2) / (half * 1.2));

const DEG = Math.PI / 180;
const ER_ROWS = [
  { r: 0.735, from: 112, to: 292 },
  { r: 0.835, from: 120, to: 284 },
  { r: 0.935, from: 126, to: 288 },
  { r: 1.03, from: 142, to: 270 },
];

/** Rough ER: one continuous membrane folded back and forth around the nucleus, studded with ribosomes. */
export function roughErGeometry(): BufferGeometry {
  const pts: Vector3[] = [];
  ER_ROWS.forEach((row, i) => {
    const n = 26;
    for (let k = 0; k <= n; k++) {
      const t = i % 2 ? 1 - k / n : k / n;
      const a = (row.from + (row.to - row.from) * t) * DEG;
      const r = row.r + 0.022 * noise3(a * 4, i * 0.35, 0.5) + 0.014 * Math.sin(a * 9);
      const p = onFloor(NUCLEUS.x + Math.cos(a) * r, NUCLEUS.z + Math.sin(a) * r);
      pts.push(p.setY(p.y + 0.075 + 0.03 * noise3(a * 3, i, 2)));
    }
  });
  const half = 0.13;
  const thick = 0.023;
  const { geometry, curve } = cisterna(pts, thick, half, { steps: 7 });
  const rand = rng(7);
  const dots: BufferGeometry[] = [];
  for (let i = 0; i < 620; i++) {
    const u = rand();
    const p = curve.getPointAt(u);
    const t = curve.getTangentAt(u);
    const a = (rand() * 0.9 + 0.05) * Math.PI; // upper half: the lower half is under the cytoplasm
    const n = new Vector3(t.z, 0, -t.x).normalize();
    p.addScaledVector(n, Math.cos(a) * (thick + 0.006)).setY(p.y + Math.sin(a) * (half + 0.004));
    dots.push(tint(ball(p, 0.0125, [1, 1, 1], undefined, 7), "#27356f"));
  }
  return merge([crest(geometry, "#5c8ff0", "#bcd6ff", half, (p) => floorY(p.x, p.z) + 0.09), ...dots]);
}

/** Smooth ER: a branching net of tubes, without ribosomes. */
export function smoothErGeometry(): BufferGeometry {
  const rand = rng(19);
  const nodes: Vector3[] = [];
  for (let i = -3; i <= 3; i++)
    for (let j = -2; j <= 2; j++) {
      const x = (i + (j % 2 ? 0.5 : 0)) * 0.135 + (rand() - 0.5) * 0.06;
      const z = j * 0.125 + (rand() - 0.5) * 0.06;
      if ((x / 0.42) ** 2 + (z / 0.27) ** 2 > 1) continue;
      nodes.push(onFloor(-0.88 + x * 0.8 + z * 0.5, 0.62 + z - x * 0.45, 0.05 + rand() * 0.06));
    }
  // Three-way junctions and bowed tubes, as in a living cell; more links would look like scaffolding.
  const links = nodes.map(() => 0);
  const pairs = nodes.flatMap((a, i) => nodes.slice(i + 1).map((b, k) => ({ i, j: i + 1 + k, d: a.distanceTo(b) }))).filter((p) => p.d < 0.21);
  const parts: BufferGeometry[] = nodes.map((p) => ball(p, 0.036, [1.15, 0.9, 1.15], undefined, 14));
  for (const { i, j } of pairs.sort((a, b) => a.d - b.d)) {
    if (links[i] >= 3 || links[j] >= 3 || rand() < 0.12) continue;
    links[i]++;
    links[j]++;
    const middle = nodes[i].clone().lerp(nodes[j], 0.5);
    middle.add(new Vector3(rand() - 0.5, rand() * 0.6, rand() - 0.5).multiplyScalar(0.075));
    parts.push(tube([nodes[i], middle, nodes[j]], 0.026, 6, 12));
  }
  return merge(parts.map((g) => tint(g, "#63cbe6")));
}

const GOLGI = { x: 0.84, z: -0.62, turn: -0.72 };

/** Golgi: a stack of curved, flattened sacs with swollen rims, budding vesicles toward the membrane. */
export function golgiGeometry(): BufferGeometry {
  const colors = ["#ffc33d", "#ffca4d", "#ffd15f", "#ffd974", "#ffe08c"];
  const toCell = (x: number, z: number, lift: number) => {
    const c = Math.cos(GOLGI.turn);
    const s = Math.sin(GOLGI.turn);
    return onFloor(GOLGI.x + x * c - z * s, GOLGI.z + x * s + z * c, lift);
  };
  const half = 0.115;
  const sacs = colors.map((color, i) => {
    const r = 0.42 + i * 0.074;
    const width = 0.92 - i * 0.09;
    const pts = Array.from({ length: 11 }, (_, k) => {
      const a = (k / 10 - 0.5) * 2 * width;
      return toCell(Math.sin(a) * r, 0.5 - Math.cos(a) * r - 0.05, 0.085 + 0.012 * noise3(a * 3, i, 0));
    });
    const { geometry } = cisterna(pts, 0.022, half, { bulge: 0.9, steps: 9 });
    return crest(geometry, "#f0a024", color, half, (p) => floorY(p.x, p.z) + 0.1);
  });
  const rand = rng(11);
  const buds = Array.from({ length: 17 }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    const far = i > 9;
    const x = far ? (rand() - 0.5) * 0.7 : side * (0.4 + rand() * 0.14);
    const z = far ? -0.36 - rand() * 0.14 : 0.18 - rand() * 0.38;
    return tint(ball(toCell(x, z, 0.03 + rand() * 0.04), 0.026 + rand() * 0.018, [1, 1, 1], undefined, 16), "#ffc94a");
  });
  return merge([...sacs, ...buds]);
}
