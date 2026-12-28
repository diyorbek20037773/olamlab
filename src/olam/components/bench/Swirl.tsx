import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Vector3 } from "three";
import { reagent } from "@/chem/bench/reagents";
import { now, POUR, useBench } from "@/chem/bench/store";
import { rng } from "@/components/lab/models/cell/shapes";
import { BEAKER, smooth, surfaceY } from "./layout";

const M = new Matrix4();
const Q = new Quaternion();
const P = new Vector3();
const S = new Vector3();
const LASTS = 3.2;

type Puff = { a: number; r: number; delay: number; size: number; turn: number; deep: number };

/** A cloud of the new liquid sinks where the stream lands, curls outward and thins until it has mixed in. */
function draw(mesh: InstancedMesh, puffs: Puff[], pour: { id: string; at: number }) {
  const s = useBench.getState();
  const age = now() - pour.at - POUR.lands + 0.15;
  mesh.visible = age > 0 && age < LASTS && s.level > 0;
  if (!mesh.visible) return;
  const material = mesh.material as MeshBasicMaterial;
  // If this pour set off a reaction, the cloud is what forms there: a solid or a new colour.
  const effect = s.fired.find((f) => f.at > pour.at && f.at < pour.at + POUR.total)?.rule.effect;
  material.color.set(effect?.precipitate?.color ?? effect?.color ?? reagent(pour.id).color);
  material.opacity = (effect?.precipitate ? 0.4 : 0.2) * (1 - smooth(1.4, LASTS, age));
  const top = surfaceY(s.level);
  const depth = top - BEAKER.y0;
  puffs.forEach((p, i) => {
    const k = Math.max(0, age - p.delay);
    const spread = smooth(0, 2.2, k);
    const a = p.a + k * p.turn;
    const r = p.r * BEAKER.r * 0.8 * spread + 0.02;
    const y = top - 0.03 - depth * 0.85 * p.deep * smooth(0, 1.6, k) + 0.05 * Math.sin(k * 2 + p.a);
    P.set(Math.cos(a) * r, Math.max(BEAKER.y0 + 0.04, y), BEAKER.z + Math.sin(a) * r);
    mesh.setMatrixAt(i, M.compose(P, Q, S.setScalar(k > 0 ? p.size * (0.5 + 1.3 * spread) : 0)));
  });
  mesh.instanceMatrix.needsUpdate = true;
}

/** Keeps the last liquid pour until its cloud has faded (the store clears `pour` sooner). */
export function Swirl() {
  const ref = useRef<InstancedMesh>(null);
  const pour = useRef<{ id: string; at: number } | null>(null);
  const puffs = useMemo(() => {
    const rand = rng(8);
    return Array.from({ length: 110 }, (): Puff => ({ a: rand() * Math.PI * 2, r: Math.sqrt(rand()), delay: rand() * 0.6, size: 0.05 + rand() * 0.06, turn: 0.5 + rand() * 1.2, deep: 0.25 + rand() * 0.75 }));
  }, []);
  useFrame(() => {
    const s = useBench.getState();
    if (s.pour && reagent(s.pour.id).kind === "liquid") pour.current = s.pour;
    if (!s.contents.length && !s.pour) pour.current = null; // washed
    if (!ref.current) return;
    if (pour.current) draw(ref.current, puffs, pour.current);
    else ref.current.visible = false;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, puffs.length]} visible={false} frustumCulled={false} raycast={() => null} renderOrder={1}>
      <sphereGeometry args={[1, 16, 12]} />
      <meshBasicMaterial transparent depthWrite={false} />
    </instancedMesh>
  );
}
