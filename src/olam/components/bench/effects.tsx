import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { InstancedMesh, Matrix4, MeshPhysicalMaterial, Quaternion, Vector3 } from "three";
import { rng } from "@/components/lab/models/cell/shapes";
import { now, useBench, type Fired } from "@/chem/bench/store";
import { BEAKER, smooth, surfaceY } from "./layout";

const M = new Matrix4();
const Q0 = new Quaternion();
const QF = new Quaternion();
const P = new Vector3();
const S = new Vector3();
const hide = (mesh: InstancedMesh, i: number) => mesh.setMatrixAt(i, M.makeScale(0, 0, 0));

type Seed = { a: number; r: number; u: number; v: number; size: number };
const seeds = (n: number, seed: number): Seed[] => {
  const rand = rng(seed);
  return Array.from({ length: n }, () => ({ a: rand() * Math.PI * 2, r: Math.sqrt(rand()), u: rand(), v: rand(), size: rand() }));
};

/** Gas: bubbles rise from the floor to the surface while any gas rule is active. */
function drawBubbles(mesh: InstancedMesh, list: Seed[]) {
  const s = useBench.getState();
  const t = now();
  const gas = s.fired.map((f) => ({ f, g: f.rule.effect.gas })).filter((x) => x.g);
  let strength = 0;
  for (const { f, g } of gas) strength = Math.max(strength, g!.rate * (1 - smooth(g!.seconds - 1.5, g!.seconds, t - f.at)));
  const top = surfaceY(s.level);
  list.forEach((b, i) => {
    if (i / list.length >= strength) return hide(mesh, i);
    const k = (t * (0.5 + b.v * 0.7) + b.u) % 1;
    const wob = 0.02 * Math.sin(t * 9 + b.a * 5);
    P.set(Math.cos(b.a) * b.r * BEAKER.r * 0.85 + wob, BEAKER.y0 + k * (top - BEAKER.y0), BEAKER.z + Math.sin(b.a) * b.r * BEAKER.r * 0.85);
    mesh.setMatrixAt(i, M.compose(P, Q0, S.setScalar(0.4 + b.size * (0.6 + k))));
  });
  mesh.instanceMatrix.needsUpdate = true;
}

/** Precipitate: flakes appear through the liquid and settle into a layer on the floor. */
function drawFlakes(mesh: InstancedMesh, list: Seed[], fired: Fired | undefined) {
  (mesh.material as MeshPhysicalMaterial).color.set(fired?.rule.effect.precipitate?.color ?? "#ffffff");
  list.forEach((b, i) => {
    if (!fired) return hide(mesh, i);
    const age = now() - fired.at - b.v * 1.2;
    if (age < 0) return hide(mesh, i);
    const start = BEAKER.y0 + 0.05 + b.u * (surfaceY(useBench.getState().level) - BEAKER.y0 - 0.08);
    const floor = BEAKER.y0 + 0.012 + b.size * 0.15 * (1 - b.r * 0.55); // piles up higher in the middle
    const y = Math.max(floor, start - age * (0.035 + b.v * 0.09));
    const drift = 0.03 * Math.sin(age * 2 + b.a * 3) * (y > floor ? 1 : 0);
    const rad = b.r * BEAKER.r * 0.92;
    P.set(Math.cos(b.a) * rad + drift, y, BEAKER.z + Math.sin(b.a) * rad);
    QF.setFromAxisAngle(S.set(b.u, b.v, b.size).normalize(), b.a + age);
    mesh.setMatrixAt(i, M.compose(P, QF, S.setScalar(smooth(0, 0.8, age) * (0.6 + b.size * 0.8))));
  });
  mesh.instanceMatrix.needsUpdate = true;
}

const lastSolid = (f: Fired[]) => [...f].reverse().find((x) => x.rule.effect.precipitate);

export function Bubbles() {
  const ref = useRef<InstancedMesh>(null);
  const list = useMemo(() => seeds(140, 1), []);
  useFrame(() => ref.current && drawBubbles(ref.current, list));
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, list.length]} raycast={() => null}>
      <sphereGeometry args={[0.016, 10, 8]} />
      <meshPhysicalMaterial color="#ffffff" transparent opacity={0.75} roughness={0.05} clearcoat={1} />
    </instancedMesh>
  );
}

export function Precipitate() {
  const ref = useRef<InstancedMesh>(null);
  const list = useMemo(() => seeds(1800, 3), []);
  useFrame(() => ref.current && drawFlakes(ref.current, list, lastSolid(useBench.getState().fired)));
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, list.length]} raycast={() => null}>
      <icosahedronGeometry args={[0.015, 1]} />
      <meshPhysicalMaterial roughness={0.95} sheen={1} sheenColor="#ffffff" emissive="#ffffff" emissiveIntensity={0.16} />
    </instancedMesh>
  );
}
