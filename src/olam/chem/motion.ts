import { Quaternion, Vector3 } from "three";
import type { MoleculeGroup, Reaction } from "./reactions";

/**
 * Where every atom and electron is at playback position p (0–1). Everything is a
 * pure function of p (plus a small idle motion), so the slider can scrub freely.
 * Molecules tumble in as rigid bodies, collide, their bonds stretch and snap,
 * atoms swing past each other on arcs, and the products ring, spin and drift off.
 */
export const MARK = { hit: 0.26, broken: 0.42, meet: 0.7, bonded: 0.84 };

export const seg = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
export const smooth = (t: number) => t * t * (3 - 2 * t);
const outCubic = (t: number) => 1 - (1 - t) ** 3;

type Body = { centre: Vector3; axis: Vector3; spin: number; phase: number };
type AtomPlan = { before: Body; after: Body; local0: Vector3; local1: Vector3; lane: number; delay: number };
export type Electron = { atom: number; side: 0 | 1; slot0: number; slot1: number };
export type Plan = { atoms: AtomPlan[]; electrons: Electron[] };

function bodies(groups: MoleculeGroup[], flip: number): Body[] {
  return groups.map((g, i) => ({
    centre: new Vector3(...g.centre),
    axis: new Vector3(0.35 + 0.3 * i, 1, 0.5 - 0.4 * i).normalize(),
    spin: flip * (i % 2 ? -1 : 1) * (2.2 + 0.5 * i),
    phase: i * 2.1 + (flip < 0 ? 1 : 0),
  }));
}

/** Every bond of order n holds n pairs; each atom brings one electron of each pair, before and after. */
function electronPlan(r: Reaction): Electron[] {
  const slots = (bonds: Reaction["before"]) => {
    const per: { slot: number; side: 0 | 1 }[][] = r.atoms.map(() => []);
    let slot = 0;
    for (const [a, b, order] of bonds)
      for (let k = 0; k < order; k++, slot++) {
        per[a].push({ slot, side: 0 });
        per[b].push({ slot, side: 1 });
      }
    return per;
  };
  const s0 = slots(r.before);
  const s1 = slots(r.after);
  return r.atoms.flatMap((_, atom) => s0[atom].map((x, k) => ({ atom, side: x.side, slot0: x.slot, slot1: s1[atom][k].slot })));
}

export function planMotion(r: Reaction): Plan {
  const b0 = bodies(r.reactants, 1);
  const b1 = bodies(r.products, -1);
  const atoms = r.atoms.map((a, i) => {
    const before = b0[r.reactants.findIndex((g) => g.ids.includes(i))];
    const after = b1[r.products.findIndex((g) => g.ids.includes(i))];
    return {
      before,
      after,
      local0: new Vector3(...a.from).sub(before.centre),
      local1: new Vector3(...a.to).sub(after.centre),
      lane: (i % 2 ? -1 : 1) * (0.5 + 0.25 * (i % 3)),
      delay: ((i * 7) % 5) / 5,
    };
  });
  return { atoms, electrons: electronPlan(r) };
}

const q = new Quaternion();
const c = new Vector3();
const x0 = new Vector3();
const x1 = new Vector3();
const Z = new Vector3(0, 0, 1);

/** Free molecules turn and vibrate a little even when nothing plays. */
const idle = (b: Body, t: number) => 0.32 * Math.sin(t * 0.7 + b.phase);

export function atomAt(plan: AtomPlan, p: number, t: number, out: Vector3) {
  const { before: b, after: f } = plan;
  // Reactants: gather speed toward the centre, tumbling; after the hit their bonds stretch.
  const fly = seg(p, 0.03, MARK.hit) ** 1.8;
  const strain = seg(p, MARK.hit, MARK.broken);
  const stretch = 1 + 0.55 * smooth(strain) + 0.05 * Math.sin(t * 26 + b.phase) * Math.sin(Math.PI * strain);
  q.setFromAxisAngle(b.axis, idle(b, t) + b.spin * fly);
  // Close in sideways more than up and down, so neighbours meet the others and not each other.
  c.copy(b.centre);
  c.x *= 1 - 0.6 * fly;
  c.y *= 1 - 0.12 * fly;
  c.y += Math.sin(Math.PI * fly) * 0.22 * Math.sign(b.spin);
  x0.copy(plan.local0).multiplyScalar(stretch).applyQuaternion(q).add(c);

  // Products: form near the centre, ring like a struck spring, then drift to their places.
  const settle = outCubic(seg(p, MARK.meet, 1));
  const u = seg(p, MARK.meet + 0.04, 1);
  const ring = u > 0 ? 0.22 * Math.exp(-7 * u) * Math.cos(u * 34) : 0.22;
  q.setFromAxisAngle(f.axis, idle(f, t) * settle + f.spin * (1 - settle));
  c.copy(f.centre).multiplyScalar(0.62 + 0.38 * settle);
  x1.copy(plan.local1).multiplyScalar(1 + ring).applyQuaternion(q).add(c);

  // In between: each atom leaves at its own moment and swings round the others.
  const start = MARK.broken - 0.06 + plan.delay * 0.07;
  const e = smooth(seg(p, start, start + 0.29));
  out.lerpVectors(x0, x1, e);
  const arc = Math.sin(Math.PI * e);
  out.applyAxisAngle(Z, 0.7 * arc);
  out.z += plan.lane * arc;
  return out;
}

/** How strongly old bonds (0) and new bonds (1) hold at p. */
export const oldBond = (p: number) => 1 - smooth(seg(p, MARK.hit + 0.07, MARK.broken));
export const newBond = (p: number) => smooth(seg(p, MARK.meet, MARK.bonded));

/** Energy along the reaction, 0 = reactants, 1 = top of the barrier. */
export function energyAt(p: number, end: number) {
  const up = smooth(seg(p, 0.2, 0.5));
  const down = smooth(seg(p, 0.56, MARK.bonded));
  return up * (1 - down) + end * down;
}
