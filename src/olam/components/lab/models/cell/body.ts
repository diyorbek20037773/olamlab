import { BufferGeometry, Float32BufferAttribute, SphereGeometry, Vector3 } from "three";
import { ball, merge } from "../dna/geo";
import { fbm, noise3, organicField } from "./organic";
import { cisterna, mottle, reshape, tint } from "./sculpt";

/**
 * The cell lies like an opened dish: its top half is sliced off at y ≈ 0 and the
 * cut face, full of cytoplasm, looks up at the viewer. Units: cell ≈ 3.4 wide.
 */
const SIZE = new Vector3(1.72, 1.12, 1.5);
const WALL = 0.085;
const field = organicField(4, 0.13, 1.5, 0.003);
const dir = new Vector3();

/** Outline of the cut face at angle a, shrunk inward by `inset`. */
export function outline(a: number, inset = 0) {
  dir.set(Math.cos(a), 0, Math.sin(a));
  const k = field(dir);
  return new Vector3(dir.x * (SIZE.x * k - inset), 0, dir.z * (SIZE.z * k - inset));
}

const q = new Vector3();
/** Height of the cytoplasm surface: a shallow dish with soft swells. Organelles are placed on it. */
export function floorY(x: number, z: number) {
  const r2 = Math.min(1, (x / SIZE.x) ** 2 + (z / SIZE.z) ** 2);
  return -0.02 - 0.13 * (1 - r2) + 0.045 * fbm(q.set(x * 2.4, 5.1, z * 2.4), 3) * (1 - r2 * r2);
}
export const onFloor = (x: number, z: number, lift = 0) => new Vector3(x, floorY(x, z) + lift, z);

export function membraneGeometry(): BufferGeometry {
  const shell = reshape(new SphereGeometry(1, 200, 72, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), (p) => {
    dir.copy(p).normalize();
    p.multiplyScalar(field(dir)).multiply(SIZE);
  });
  const ring = (inset: number, y: number) => Array.from({ length: 72 }, (_, i) => outline((i / 72) * Math.PI * 2, inset).setY(y));
  const band = cisterna(ring(WALL / 2, -0.012), WALL / 2, 0.03, { closed: true, steps: 5 }).geometry;
  // Phospholipid heads: two rows of beads, the outer and the inner layer of the membrane.
  const heads = [0.006, WALL - 0.004].flatMap((inset, row) => {
    const n = row ? 212 : 224;
    return Array.from({ length: n }, (_, i) => tint(ball(outline((i / n) * Math.PI * 2, inset).setY(0.012), 0.0235, [1, 1, 1], undefined, 10), "#e2557f"));
  });
  return merge([mottle(shell, "#ee8fab", "#f8bccb", 3, 2), tint(band, "#ffe3ea"), ...heads]);
}

/** Channel and receptor proteins set into the membrane. */
export function proteinGeometry(): BufferGeometry {
  return merge(
    [0.35, 1.15, 1.95, 2.7, 3.5, 4.2, 5.05, 5.75].flatMap((a, i) => {
      const at = outline(a, WALL / 2).setY(0.015);
      const across = outline(a).normalize();
      const color = i % 2 ? "#8b6be8" : "#3aa98f";
      return [-1, 1].map((s) => tint(ball(at.clone().add(new Vector3(-across.z, 0, across.x).multiplyScalar(s * 0.026)), 0.036, [1, 1.8, 1], across, 14), color));
    }),
  );
}

export function cytoplasmGeometry(): BufferGeometry {
  const rings = 60;
  const spokes = 200;
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= rings; i++) {
    for (let j = 0; j <= spokes; j++) {
      const p = outline((j / spokes) * Math.PI * 2, WALL * 0.9).multiplyScalar(i / rings);
      const grain = 0.006 * noise3(p.x * 14, 1, p.z * 14);
      position.push(p.x, floorY(p.x, p.z) + grain, p.z);
      uv.push(p.x, p.z);
      if (i < rings && j < spokes) {
        const k = i * (spokes + 1) + j;
        index.push(k, k + 1, k + spokes + 1, k + 1, k + spokes + 2, k + spokes + 1);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return mottle(reshape(g, () => {}), "#fbe3e0", "#f3c3cc", 2.6, 8);
}
