import { BufferAttribute, BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, Vector3 } from "three";
import { fbm, paint } from "./organic";

/** Averages normals of vertices that share a position, so closed shapes show no seam line. */
export function weldNormals(g: BufferGeometry) {
  g.computeVertexNormals();
  const pos = g.getAttribute("position") as BufferAttribute;
  const nor = g.getAttribute("normal") as BufferAttribute;
  const sums = new Map<string, Vector3>();
  const key = (i: number) => `${Math.round(pos.getX(i) * 2e4)},${Math.round(pos.getY(i) * 2e4)},${Math.round(pos.getZ(i) * 2e4)}`;
  const n = new Vector3();
  for (let i = 0; i < pos.count; i++) {
    const k = key(i);
    n.fromBufferAttribute(nor, i);
    const s = sums.get(k);
    if (s) s.add(n);
    else sums.set(k, n.clone());
  }
  for (let i = 0; i < pos.count; i++) {
    n.copy(sums.get(key(i))!).normalize();
    nor.setXYZ(i, n.x, n.y, n.z);
  }
  return g;
}

/** Moves every vertex through `f`, then rebuilds the normals. */
export function reshape(g: BufferGeometry, f: (p: Vector3) => void) {
  const pos = g.getAttribute("position") as BufferAttribute;
  const v = new Vector3();
  for (let i = 0; i < pos.count; i++) {
    f(v.fromBufferAttribute(pos, i));
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  return weldNormals(g);
}

/** One flat colour, stored per vertex so pieces of different colours can be merged. */
export const tint = (g: BufferGeometry, color: string) => paint(g, color, color, () => 0);

/** Soft colour variation between two tones, like stained tissue. */
export function mottle(g: BufferGeometry, a: string, b: string, freq: number, seed = 0) {
  const q = new Vector3();
  return paint(g, a, b, (p) => 0.5 + 0.8 * fbm(q.copy(p).multiplyScalar(freq).addScalar(seed), 3));
}

/**
 * A flattened membrane sac (cisterna) standing on edge along a path: rounded
 * top, rounded ends. `bulge` swells the ends, as in the Golgi stack.
 */
export function cisterna(points: Vector3[], halfThick: number, halfHeight: number, { bulge = 0, closed = false, steps = 14 } = {}) {
  const curve = new CatmullRomCurve3(points, closed);
  const rows = points.length * steps;
  const cols = 18;
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const p = new Vector3();
  const t = new Vector3();
  const length = curve.getLength();
  for (let i = 0; i <= rows; i++) {
    const u = i / rows;
    curve.getPointAt(u, p);
    curve.getTangentAt(u, t);
    const flat = Math.hypot(t.x, t.z) || 1;
    const nx = t.z / flat;
    const nz = -t.x / flat;
    const toEnd = Math.min(u, 1 - u) * length;
    const cap = closed ? 1 : Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - toEnd / (halfThick * 1.6)) ** 2));
    const swell = 1 + bulge * Math.exp(-((toEnd / (halfHeight * 0.9)) ** 2));
    for (let j = 0; j <= cols; j++) {
      const a = (j / cols) * Math.PI * 2;
      const side = Math.cos(a) * halfThick * cap * swell;
      position.push(p.x + nx * side, p.y + Math.sin(a) * halfHeight * cap, p.z + nz * side);
      uv.push(u, j / cols);
      if (i < rows && j < cols) {
        const k = i * (cols + 1) + j;
        index.push(k, k + 1, k + cols + 1, k + 1, k + cols + 2, k + cols + 1);
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  weldNormals(g);
  return { geometry: g, curve };
}
