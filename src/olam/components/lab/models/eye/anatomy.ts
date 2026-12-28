import { BufferGeometry, CatmullRomCurve3, Color, Vector2, Vector3 } from "three";
import { ball, merge, rod, tube } from "../dna/geo";
import { fbm, noise3, paint } from "../cell/organic";
import { mottle, tint } from "../cell/sculpt";
import { rng } from "../cell/shapes";
import { arc, at, cutSheet, halfSolid, sweep } from "./solids";

const v2 = (x: number, y: number) => new Vector2(x, y);
/** The optic nerve leaves a little below the axis; the sharpest spot (macula) lies on it. */
const DISC = 163;

const CORNEA = { centre: 0.59, outer: 0.88, inner: 0.81, half: 47.6 };

export const cornea = () =>
  halfSolid([...arc(CORNEA.outer, 0, CORNEA.half, 30, CORNEA.centre), ...arc(CORNEA.inner, CORNEA.half, 0, 30, CORNEA.centre)], "#ffffff", "#ffffff");

/** White coat: thin skin of tiny vessels near the front. */
export function sclera() {
  const g = halfSolid([...arc(1.35, 28.8, 180, 70), ...arc(1.24, 180, 30, 70)], "#f4eee6", "#fff9f0", 120);
  const q = new Vector3();
  return paint(g, "#fbf6ee", "#e9b9ac", (p) => {
    if (p.z > -0.001) return 0;
    const front = Math.max(0, Math.min(1, (-p.x - 0.35) / 0.8));
    return front * Math.max(0, 0.9 - 7 * Math.abs(fbm(q.copy(p).multiplyScalar(4.5), 3))) + 0.12;
  });
}

export const choroid = () => halfSolid([...arc(1.238, 42, 180, 60), ...arc(1.187, 180, 42, 60)], "#7d2a26", "#a63a33");

export function retina() {
  const g = halfSolid([...arc(1.185, 60, 180, 60), ...arc(1.135, 180, 60, 60)], "#e5794a", "#ffb98a");
  const q = new Vector3();
  const base = paint(g, "#ee8a58", "#dc6238", (p) => 0.45 + 0.6 * fbm(q.copy(p).multiplyScalar(5), 3));
  // The macula: a small yellow patch exactly opposite the pupil.
  return merge([base, tint(ball(new Vector3(1.128, 0, -0.07), 0.085, [1, 0.12, 0.8], new Vector3(1, 0, 0), 28), "#f7d154")]);
}

/** Clear fluids, drawn as the sheet where the cut goes through them. */
export const vitreous = () => cutSheet([...arc(1.133, 50, 180, 50), v2(0, 0.52), v2(0.2, 0.55), v2(0.4, 0.66), v2(0.55, 0.76), v2(0.72, 0.76)]);
export const aqueous = () => cutSheet([...arc(CORNEA.inner, 0, 46, 24, CORNEA.centre), v2(0.5, 1.06), v2(0.22, 1.05), v2(0.2, 0.99), v2(0, 1.02)]);

/** Coloured ring with radial fibres; the hole in it is the pupil. */
export function iris() {
  const profile = [v2(0.215, 1.005), v2(0.235, 1.035), v2(0.32, 1.055), v2(0.5, 1.052), v2(0.665, 1.03), v2(0.672, 1.0), v2(0.5, 1.012), v2(0.3, 1.01)];
  const g = halfSolid(profile, "#ffffff", "#ffffff", 220);
  return paint(g, "#7a4a26", "#f0b765", (p) => {
    const a = Math.atan2(p.z, p.y);
    const r = Math.hypot(p.y, p.z);
    const fibres = 0.5 + 0.55 * noise3(a * 22, r * 3, 0) + 0.25 * noise3(a * 48, r * 7, 3);
    const rim = Math.min(1, (0.675 - r) / 0.1) * Math.min(1, (r - 0.2) / 0.06);
    return fibres * Math.max(0, rim);
  });
}

/** Ciliary body with its folds, and the fine threads that hang the lens. */
export function ciliary() {
  const body = halfSolid(
    [v2(0.69, 1.028), v2(0.8, 0.945), v2(0.9, 0.85), v2(0.975, 0.762), v2(0.86, 0.765), v2(0.73, 0.8), v2(0.65, 0.875), v2(0.645, 0.985)],
    "#9c4238",
    "#c8655a",
  );
  const parts: BufferGeometry[] = [mottle(body, "#8f3a33", "#c05c50", 9)];
  const spin = (r: number, axis: number, a: number) => new Vector3(-axis, Math.cos(a) * r, -Math.sin(a) * r);
  for (let i = 0; i <= 34; i++) {
    const a = 0.03 + (i / 34) * (Math.PI - 0.06);
    parts.push(tint(tube([spin(0.655, 0.95, a), spin(0.632, 0.87, a), spin(0.72, 0.785, a), spin(0.88, 0.755, a)], 0.02, 5, 8), "#b9574c"));
    for (const s of [-0.03, 0, 0.03]) parts.push(tint(rod(spin(0.64, 0.86, a + s), spin(0.492, 0.8 + s, a + s * 0.5), 0.0035, 5), "#f3e6d8"));
  }
  return merge(parts);
}

const smoothPath = (points: Vector3[], n: number) => new CatmullRomCurve3(points, false, "centripetal").getSpacedPoints(n);

/** Optic nerve, cut along its length: sheath, a million fibres, and the artery and vein in the middle. */
export function opticNerve() {
  const path = smoothPath([at(1.125, DISC, 180), at(1.36, DISC, 180), new Vector3(1.62, -0.46, 0), new Vector3(1.85, -0.51, 0), new Vector3(2.04, -0.53, 0)], 60);
  const radius = (t: number) => 0.115 + 0.095 * Math.min(1, t * 4.5);
  const sheath = new Color("#fff7ea");
  const fibre = new Color("#f3c987");
  const pale = new Color("#ffe6b8");
  const red = new Color("#d8372f");
  const blue = new Color("#3f66c9");
  const c = new Color();
  const skin = sweep(path, 60, 28, (j, t) => {
    const a = (j / 28) * Math.PI;
    return { n: Math.cos(a) * radius(t), z: -Math.sin(a) * radius(t), color: sheath };
  });
  const face = sweep(path, 60, 80, (j, t) => {
    const s = 1 - (j / 80) * 2;
    const m = Math.abs(s);
    const color = m > 0.84 ? sheath : s > 0.02 && s < 0.1 ? red : s < -0.02 && s > -0.12 ? blue : c.copy(fibre).lerp(pale, 0.5 + 0.5 * Math.sin(s * 60)).clone();
    return { n: s * radius(t), z: 0.004, color };
  });
  const end = sweep([path[59], path[60]], 1, 28, (j, t) => {
    const a = (j / 28) * Math.PI;
    return { n: Math.cos(a) * radius(1) * (1 - t), z: -Math.sin(a) * radius(1) * (1 - t), color: fibre };
  });
  const disc = tint(ball(at(1.13, DISC, 180).setZ(-0.045), 0.1, [1, 0.14, 0.9], at(1, DISC, 180), 24), "#ffe3b0");
  disc.deleteAttribute("uv");
  return merge([skin, face, end, disc]);
}

/** Arteries (red) and veins (blue) spreading from the optic disc over the retina, curving around the macula. */
export function retinalVessels() {
  const rand = rng(23);
  const parts: BufferGeometry[] = [];
  const side = new Vector3();
  const grow = (u: Vector3, h: Vector3, r: number, color: string, depth: number) => {
    const pts: Vector3[] = [];
    const steps = 26 - depth * 5;
    const turn = (rand() - 0.5) * 0.04;
    for (let i = 0; i < steps; i++) {
      pts.push(u.clone().multiplyScalar(1.127));
      if (u.x < -0.3) break; // the retina ends here
      side.crossVectors(u, h).normalize();
      h.addScaledVector(side, turn + (rand() - 0.5) * 0.07);
      const near = 0.34 - Math.hypot(u.y, u.z);
      if (u.x > 0 && near > 0) h.addScaledVector(new Vector3(0, u.y, u.z).normalize(), near * 0.9); // keep off the macula
      if (u.z > -0.05) h.z -= 0.25;
      u.addScaledVector(h, 0.062).normalize();
      h.addScaledVector(u, -h.dot(u)).normalize();
      if (depth < 2 && i > 4 && rand() < 0.13) grow(u.clone(), h.clone().addScaledVector(side, rand() < 0.5 ? 0.6 : -0.6).normalize(), r * 0.62, color, depth + 1);
    }
    if (pts.length > 3) parts.push(tint(tube(pts, r, 3, 7), color));
  };
  const start = at(1, DISC, 180).setZ(-0.05).normalize();
  const headings: [number, number, number][] = [[0.1, 0.9, -0.55], [-0.1, 0.45, -1], [-0.3, -0.35, -1], [-0.4, -1, -0.35]];
  headings.forEach(([x, y, z], i) => {
    grow(start.clone(), new Vector3(x, y, z).normalize(), 0.0135, "#c9231f", 0);
    grow(start.clone(), new Vector3(x + 0.1, y + 0.22 * (i % 2 ? 1 : -1), z).normalize(), 0.017, "#6a3f8f", 0);
  });
  return merge(parts);
}

/** Two of the six muscles that turn the eye: straps from the top and bottom of the eyeball back to the socket. */
export function muscles() {
  const flesh = new Color("#b23a35");
  const dark = new Color("#8c2826");
  const tendon = new Color("#f3e3d6");
  const strap = (points: Vector3[]) => {
    const path = smoothPath(points, 80);
    return sweep(path, 80, 48, (j, t) => {
      const a = (j / 48) * Math.PI * 2;
      const belly = Math.sin(Math.PI * Math.min(1, t * 1.05)) ** 0.7;
      const z = -0.29 + Math.sin(a) * (0.2 + 0.07 * belly);
      const stripe = 0.5 + 0.5 * Math.sin(z * 190 + 1.5 * Math.sin(t * 9));
      const color = flesh.clone().lerp(dark, stripe * 0.75).lerp(tendon, Math.max(0, 1 - t / 0.14));
      return { n: Math.cos(a) * (0.018 + 0.075 * belly), z, color };
    });
  };
  return merge([
    strap([at(1.365, 50, 0), at(1.39, 68, 0), at(1.43, 90, 0), at(1.5, 116, 0), new Vector3(1.32, 0.92, 0), new Vector3(2.02, 0.4, 0)]),
    strap([at(1.365, 50, 180), at(1.39, 68, 180), at(1.43, 90, 180), at(1.52, 114, 180), new Vector3(1.32, -1.2, 0), new Vector3(2.02, -1.0, 0)]),
  ]);
}
