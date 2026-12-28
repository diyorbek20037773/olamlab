import { BufferAttribute, BufferGeometry, Color, Float32BufferAttribute, Vector3 } from "three";

// Small, self-written 3D value noise. Enough to make shapes feel grown, not machined.
function hash(x: number, y: number, z: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const smooth = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Value noise in [-1, 1]. */
export function noise3(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = smooth(x - xi), v = smooth(y - yi), w = smooth(z - zi);
  const c = (dx: number, dy: number, dz: number) => hash(xi + dx, yi + dy, zi + dz);
  const x00 = lerp(c(0, 0, 0), c(1, 0, 0), u), x10 = lerp(c(0, 1, 0), c(1, 1, 0), u);
  const x01 = lerp(c(0, 0, 1), c(1, 0, 1), u), x11 = lerp(c(0, 1, 1), c(1, 1, 1), u);
  return lerp(lerp(x00, x10, v), lerp(x01, x11, v), w) * 2 - 1;
}

/** Fractal noise: several octaves summed, roughly in [-1, 1]. */
export function fbm(p: Vector3, octaves = 4) {
  let sum = 0, amp = 0.5, f = 1, norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise3(p.x * f, p.y * f, p.z * f);
    norm += amp;
    amp *= 0.5;
    f *= 2.03;
  }
  return sum / norm;
}

/** Radial scale for a direction: big soft lobes plus fine surface grain. */
export function organicField(seed: number, amp: number, freq: number, grain = 0.004) {
  const q = new Vector3();
  return (dir: Vector3) => {
    q.copy(dir).multiplyScalar(freq).addScalar(seed);
    const lobes = fbm(q, 3);
    q.copy(dir).multiplyScalar(freq * 9).addScalar(seed * 3.1);
    return 1 + amp * lobes + grain * noise3(q.x, q.y, q.z);
  };
}

/** Pushes every vertex along its direction from the origin by `field(dir)`. */
export function displaceRadial(g: BufferGeometry, field: (dir: Vector3) => number) {
  const pos = g.getAttribute("position") as BufferAttribute;
  const v = new Vector3();
  const d = new Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const len = v.length();
    if (len < 1e-6) continue;
    d.copy(v).divideScalar(len);
    v.multiplyScalar(field(d));
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/** Paints vertex colours: `pick` maps each vertex position to a mix between colours a and b. */
export function paint(g: BufferGeometry, a: string, b: string, pick: (p: Vector3) => number) {
  const pos = g.getAttribute("position") as BufferAttribute;
  const ca = new Color(a), cb = new Color(b), c = new Color();
  const out = new Float32Array(pos.count * 3);
  const v = new Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const t = Math.min(1, Math.max(0, pick(v)));
    c.copy(ca).lerp(cb, t);
    out.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new Float32BufferAttribute(out, 3));
  return g;
}

/** Noise-based tint picker: blotchy variation across a surface. */
export function blotches(seed: number, freq: number) {
  const q = new Vector3();
  return (p: Vector3) => 0.5 + 0.7 * fbm(q.copy(p).multiplyScalar(freq).addScalar(seed), 3);
}
