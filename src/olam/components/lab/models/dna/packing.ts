import { CatmullRomCurve3, Vector3, type BufferGeometry } from "three";
import { ball, coil, merge, tube } from "./geo";
import { noise3 } from "../cell/organic";
import { rng } from "../cell/shapes";

/**
 * How 2 metres of DNA fit in a nucleus, at three scales:
 * nucleosomes (11 nm "beads on a string": DNA wraps 1.65 turns around 8 histones),
 * the 30 nm chromatin fibre (nucleosomes coiled into a thick thread),
 * and the mitotic chromosome (two identical sister chromatids joined at the centromere).
 */

const wrapTurns = 1.65;

/** Two axes across `axis`, for drawing circles around it. */
function across(axis: Vector3) {
  const ax = axis.clone().normalize();
  const e1 = new Vector3(0, 0, 1).cross(ax);
  if (e1.lengthSq() < 1e-3) e1.set(1, 0, 0);
  e1.normalize();
  return { ax, e1, e2: ax.clone().cross(e1) };
}

/** The DNA's path around one histone core: 1.65 turns, climbing along the core's axis. */
function wrapAround(c: Vector3, axis: Vector3, r: number, height: number, phase: number, steps: number) {
  const { ax, e1, e2 } = across(axis);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const u = i / steps;
    const a = u * wrapTurns * Math.PI * 2 + phase;
    return c.clone().addScaledVector(e1, Math.cos(a) * r).addScaledVector(e2, Math.sin(a) * r).addScaledVector(ax, (u - 0.5) * height);
  });
}

/** One histone octamer: 8 proteins in two layers of 4. */
function octamer(c: Vector3, axis: Vector3): BufferGeometry[] {
  const { ax, e1, e2 } = across(axis);
  return Array.from({ length: 8 }, (_, i) => {
    const layer = i < 4 ? -0.5 : 0.5;
    const a = ((i % 4) / 4) * Math.PI * 2 + layer * 0.78;
    const p = c.clone().addScaledVector(e1, Math.cos(a) * 0.17).addScaledVector(e2, Math.sin(a) * 0.17).addScaledVector(ax, layer * 0.23);
    return ball(p, 0.18, [1, 0.95, 1], ax, 22);
  });
}

/** Beads on a string: spools seen from the side, so both turns of DNA show. */
export function buildNucleosomes() {
  const core: BufferGeometry[] = [];
  const path: Vector3[] = [new Vector3(0.75, 1.85, -0.1), new Vector3(0.3, 1.72, 0.1)];
  const spots: [number, number, number, number][] = [
    [-0.42, 1.22, 0, 0.35],
    [0.46, 0.42, -0.05, -0.4],
    [-0.44, -0.4, 0.05, 0.42],
    [0.42, -1.2, 0, -0.3],
  ];
  spots.forEach(([x, y, z, tilt], i) => {
    const c = new Vector3(x, y, z);
    const axis = new Vector3(tilt, 1, 0.55);
    core.push(...octamer(c, axis));
    path.push(...wrapAround(c, axis, 0.42, -0.34, i % 2 ? 2.6 : 0.5, 34));
  });
  path.push(new Vector3(-0.35, -1.72, 0.1), new Vector3(-0.8, -1.85, 0));
  // The string is itself the double helix: two strands twisted around the path.
  const curve = new CatmullRomCurve3(path, false, "centripetal");
  const axis = (t: number) => curve.getPointAt(Math.min(1, Math.max(0, t)));
  const strands = [0, Math.PI].map((phase) => tube(coil(axis, () => 0.034, 74, 1100, phase), 0.027, 1, 7));
  return { histones: merge(core), strand: merge(strands) };
}

/** 30 nm fibre: a solenoid of nucleosomes, six per turn, standing on edge side by side. */
export function buildFibre() {
  const beads: BufferGeometry[] = [];
  const path: Vector3[] = [];
  const perTurn = 6;
  const pitch = 0.5;
  const count = 40;
  for (let i = 0; i < count; i++) {
    const a = (i / perTurn) * Math.PI * 2;
    const y = ((i - (count - 1) / 2) / perTurn) * pitch;
    const c = new Vector3(Math.cos(a) * 0.46, y, Math.sin(a) * 0.46);
    const axis = new Vector3(-Math.sin(a), 0.22, Math.cos(a));
    beads.push(ball(c, 0.205, [1, 0.72, 1], axis, 20));
    path.push(...wrapAround(c, axis, 0.212, 0.15, 0.6, 15));
  }
  return { beads: merge(beads), strand: tube(path, 0.031, 2, 8) };
}

/** Arm axis of one chromatid; `side` −1 left, +1 right. The centromere sits above the middle (short p arm on top). */
function armPath(side: number) {
  const pts = [
    [0.62, 1.35],
    [0.4, 0.95],
    [0.2, 0.42],
    [0.38, -0.25],
    [0.56, -0.95],
    [0.66, -1.6],
  ].map(([x, y]) => new Vector3(x * side, y, 0));
  return new CatmullRomCurve3(pts);
}

/** Each chromatid is a scaffold with chromatin loops packed all around it. */
function chromatid(side: number, rand: () => number): BufferGeometry[] {
  const path = armPath(side);
  const axis = (t: number) => path.getPoint(Math.min(1, Math.max(0, t)));
  // Rounded ends, pinched at the centromere (t≈0.4), slightly uneven elsewhere.
  const radius = (t: number) => {
    const end = Math.min(t, 1 - t) / 0.075;
    const round = end < 1 ? Math.sqrt(Math.max(0, 1 - (1 - end) ** 2)) : 1;
    return (0.235 - 0.13 * Math.exp(-((t - 0.4) ** 2) / 0.005) + 0.02 * noise3(t * 14, side, 0)) * round;
  };
  const parts: BufferGeometry[] = [tube(coil(axis, (t) => radius(t) * 0.82, 30, 620), 0.085, 1, 9)];
  parts.push(tube(path.getPoints(60), 0.1, 2, 12));
  for (let i = 0; i < 620; i++) {
    const t = (i + rand()) / 620;
    const a = i * 2.39996; // golden angle: even cover without rows
    const { ax, e1, e2 } = across(path.getTangent(t));
    const out = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a));
    const swing = ax.clone().multiplyScalar(rand() - 0.5).addScaledVector(out.clone().cross(ax), rand() < 0.5 ? 0.8 : -0.8).normalize();
    const base = axis(t);
    const r = radius(t);
    const reach = 0.055 + rand() * 0.05;
    const at = (s: number, h: number) => base.clone().addScaledVector(out, r * 0.92 + h * reach).addScaledVector(swing, s * 0.075);
    parts.push(tube([at(-1, 0), at(-1.1, 0.8), at(0, 1.35), at(1.1, 0.8), at(1, 0)], 0.026, 3, 6));
  }
  return parts;
}

export function buildChromosome() {
  const rand = rng(6);
  const caps = [-1, 1].flatMap((side) => {
    const path = armPath(side);
    return [0, 1].map((t) => ball(path.getPoint(t ? 0.985 : 0.015), 0.2, [1.02, 0.8, 1.02], path.getTangent(t), 24));
  });
  return {
    chromatids: merge([-1, 1].flatMap((side) => chromatid(side, rand))),
    telomeres: merge(caps),
    centromere: ball(new Vector3(0, 0.38, 0), 0.2, [1.7, 1, 1.15], new Vector3(0, 1, 0), 28),
  };
}
