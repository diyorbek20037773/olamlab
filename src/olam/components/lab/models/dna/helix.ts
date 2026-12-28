import { BoxGeometry, Matrix4, Quaternion, Vector3, type BufferGeometry } from "three";
import { ball, merge, rod, tube } from "./geo";

/**
 * B-DNA at true proportions: 2 nm wide, 0.34 nm per base pair, 10.5 pairs per
 * turn, strands ~137° apart around the axis (which makes the major and minor
 * grooves). Bases are flat plates stacked like steps; purines (A, G) are longer
 * than pyrimidines (T, C); A–T hold by 2 hydrogen bonds, G–C by 3.
 */
const SEQUENCE = "ATGCGTACCTGAAGTCCGATTAGCATGGCTAC";
const BP_PER_TURN = 10.5;
const RISE = 0.11;
const RADIUS = 0.36;
const GROOVE = (137 / 180) * Math.PI;
const GAP = 0.06; // between the two bases of a pair, bridged by hydrogen bonds

const PAIR: Record<string, string> = { A: "T", T: "A", G: "C", C: "G" };
const PURINE = new Set(["A", "G"]);
export const BASE_COLORS: Record<string, string> = { A: "#e5675c", T: "#efbd45", G: "#45b57a", C: "#4f8fe0" };

const Y = new Vector3(0, 1, 0);

function plate(from: Vector3, to: Vector3): BufferGeometry {
  const dir = to.clone().sub(from);
  const len = dir.length();
  const g = new BoxGeometry(len, 0.034, 0.12);
  const q = new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), dir.normalize());
  return g.applyMatrix4(new Matrix4().compose(from.clone().add(to).multiplyScalar(0.5), q, new Vector3(1, 1, 1)));
}

export function buildHelix() {
  const n = SEQUENCE.length;
  const h = (n - 1) * RISE;
  const strands: Vector3[][] = [[], []];
  const bases: Record<string, BufferGeometry[]> = { A: [], T: [], G: [], C: [] };
  const bonds: BufferGeometry[] = [];
  const beads: BufferGeometry[] = [];

  for (let i = 0; i < n; i++) {
    const t = (i / BP_PER_TURN) * Math.PI * 2;
    const y = i * RISE - h / 2;
    const a = new Vector3(Math.cos(t) * RADIUS, y, Math.sin(t) * RADIUS);
    const b = new Vector3(Math.cos(t + GROOVE) * RADIUS, y, Math.sin(t + GROOVE) * RADIUS);
    strands[0].push(a);
    strands[1].push(b);

    const x = SEQUENCE[i];
    const pair = PAIR[x];
    const chord = b.clone().sub(a);
    const span = chord.length() - 0.1; // plates start just inside the backbone
    const dir = chord.normalize();
    const start = a.clone().addScaledVector(dir, 0.05);
    const end = b.clone().addScaledVector(dir, -0.05);
    const share = PURINE.has(x) ? 0.57 : 0.43;
    const meet = start.clone().addScaledVector(dir, (span - GAP) * share);
    const meet2 = meet.clone().addScaledVector(dir, GAP);
    bases[x].push(plate(start, meet));
    bases[pair].push(plate(meet2, end));

    // Hydrogen bonds: short bars across the gap, spread over the plate's width.
    const across = new Vector3().crossVectors(dir, Y).normalize();
    const count = x === "G" || x === "C" ? 3 : 2;
    for (let k = 0; k < count; k++) {
      const off = (k - (count - 1) / 2) * 0.038;
      bonds.push(rod(meet.clone().addScaledVector(across, off), meet2.clone().addScaledVector(across, off), 0.008, 6));
    }

    // Sugar at each step, phosphate between steps.
    for (const p of [a, b]) beads.push(ball(p, 0.048, [1, 0.8, 1], Y, 12));
  }
  for (const s of strands)
    for (let i = 0; i < n - 1; i++) {
      const p = s[i].clone().lerp(s[i + 1], 0.5);
      const out = Math.hypot(s[i].x, s[i].z) / Math.hypot(p.x, p.z); // back out onto the helix radius
      beads.push(ball(p.set(p.x * out, p.y, p.z * out), 0.062, [1, 1, 1], Y, 14));
    }

  return {
    backbone: merge([tube(strands[0], 0.034, 8, 10), tube(strands[1], 0.034, 8, 10), ...beads]),
    bases: Object.fromEntries(Object.entries(bases).map(([k, v]) => [k, merge(v)])) as Record<string, BufferGeometry>,
    bonds: merge(bonds),
  };
}
