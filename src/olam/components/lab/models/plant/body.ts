import { BufferGeometry, Float32BufferAttribute, SphereGeometry, Vector3 } from "three";
import { ball, merge } from "../dna/geo";
import { fbm, noise3 } from "../cell/organic";
import { cisterna, mottle, reshape, tint } from "../cell/sculpt";

/**
 * A plant cell cut open like a box with the lid off: a stiff wall, the thin membrane
 * pressed against it, and a central vacuole that pushes everything else to the sides.
 */
const HALF = { x: 1.78, z: 1.28 };
export const WALL = 0.13;
const DEPTH = 0.62;

/** Outline of the cut face: a rounded box, a little uneven because neighbours press on it. */
export function outline(a: number, inset = 0) {
  const c = Math.cos(a);
  const s = Math.sin(a);
  const r = 1 / (Math.abs(c / HALF.x) ** 4.6 + Math.abs(s / HALF.z) ** 4.6) ** (1 / 4.6);
  const k = 1 + 0.022 * Math.sin(a * 3 + 0.6) + 0.014 * Math.sin(a * 5 + 2);
  return new Vector3(c * (r * k - inset), 0, s * (r * k - inset));
}

const q = new Vector3();
export const floorY = (x: number, z: number) => -0.09 + 0.035 * fbm(q.set(x * 2.2, 3.3, z * 2.2), 3);
export const onFloor = (x: number, z: number, lift = 0) => new Vector3(x, floorY(x, z) + lift, z);

const ring = (inset: number, y: number, n = 96) => Array.from({ length: n }, (_, i) => outline((i / n) * Math.PI * 2, inset).setY(y));

/** A surface from rows of points, each row a closed loop. */
function skin(rows: Vector3[][]) {
  const n = rows[0].length;
  const position = rows.flatMap((row) => [...row, row[0]].flatMap((p) => [p.x, p.y, p.z]));
  const uv = rows.flatMap((_, i) => Array.from({ length: n + 1 }, (_, j) => [j / n, i / rows.length]).flat());
  const index: number[] = [];
  for (let i = 0; i < rows.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const k = i * (n + 1) + j;
      index.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1);
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return reshape(g, () => {});
}

/** The cellulose wall: a thick rim and the sides of the box below it. */
export function wallGeometry() {
  const rows = Array.from({ length: 15 }, (_, i) => {
    const t = i / 14;
    const inset = 0.34 * Math.max(0, (t - 0.6) / 0.4) ** 2.4;
    return ring(inset, -DEPTH * t, 220).map((p) => p.setY(p.y + 0.012 * noise3(p.x * 5, t * 4, p.z * 5)));
  });
  const rim = cisterna(ring(WALL / 2, -0.004), WALL / 2, 0.05, { closed: true, steps: 4 }).geometry;
  // Layers of cellulose show as fine lines along the cut.
  const lines = [0.035, 0.065, 0.095].map((d) => tint(cisterna(ring(d, 0.047), 0.0035, 0.008, { closed: true, steps: 3 }).geometry, "#7fae52"));
  return merge([mottle(skin(rows), "#8fbf5e", "#b4d884", 4, 5), mottle(rim, "#b9dc8a", "#d3ecaa", 5, 1), ...lines]);
}

export function membraneGeometry() {
  const n = 210;
  const beads = Array.from({ length: n }, (_, i) => tint(ball(outline((i / n) * Math.PI * 2, WALL + 0.035).setY(0.012), 0.021, [1, 1, 1], undefined, 9), "#e2557f"));
  return merge([tint(cisterna(ring(WALL + 0.035, -0.02), 0.026, 0.03, { closed: true, steps: 4 }).geometry, "#f7b3c6"), ...beads]);
}

export function cytoplasmGeometry() {
  const rings = 44;
  const rows = Array.from({ length: rings + 1 }, (_, i) =>
    ring(WALL, 0, 180).map((p) => {
      p.multiplyScalar(Math.max(0.0005, i / rings));
      return p.setY(floorY(p.x, p.z) + 0.006 * noise3(p.x * 14, 1, p.z * 14));
    }),
  );
  return mottle(skin(rows), "#eef7df", "#d6ebbd", 2.4, 3);
}

export const VACUOLE = { x: 0.34, z: 0.06 };
/** The vacuole: one soft, swollen bag of sap that follows the shape of the box. */
export function vacuoleGeometry() {
  return reshape(new SphereGeometry(1, 96, 56), (p) => {
    const n = 1 + 0.07 * fbm(q.copy(p).multiplyScalar(1.3).addScalar(4), 3);
    const box = 1 / (Math.abs(p.x) ** 3 + Math.abs(p.z) ** 3 + Math.abs(p.y) ** 3) ** (1 / 3);
    p.multiplyScalar(box * n);
    p.set(p.x * 0.86, p.y * 0.2, p.z * 0.62);
  });
}
