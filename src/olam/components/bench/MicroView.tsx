import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BackSide, Euler, InstancedMesh, Matrix4, Quaternion, Vector3 } from "three";
import { element } from "@/chem/elements";
import { MICRO_COLORS, SPECIES, type Fate, type MicroScene, type Species } from "@/chem/bench/micro";
import { now, useBench } from "@/chem/bench/store";
import { rng } from "@/components/lab/models/cell/shapes";
import { smooth } from "./layout";

const R = 2.0; // radius of the lens
const ANG = 0.3; // world units per ångström
const APPROACH = 1.4; // seconds reactants take to meet

type Particle = {
  s: Species;
  home: Vector3;
  phase: number;
  /** Reactant: vanishes at `at`. Product: appears at `at`. */
  role: "free" | "reactant" | "product";
  at: number;
  meet?: Vector3;
  fate?: Fate;
  slot: number;
};

function inLens(rand: () => number, r = R * 0.8) {
  const v = new Vector3();
  do v.set(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1);
  while (v.length() > 1);
  return v.multiplyScalar(r);
}

function build(scene: MicroScene) {
  const rand = rng(42);
  const list: Particle[] = [];
  const free = (s: Species) => list.push({ s, home: inLens(rand), phase: rand() * 100, role: "free", at: 0, slot: 0 });
  scene.bystanders.forEach((b) => Array.from({ length: b.n }, () => free(SPECIES[b.s])));
  const ev = scene.event;
  for (let k = 0; ev && k < ev.times; k++) {
    const at = 2 + k * 0.9;
    const meet = inLens(rand, R * 0.55);
    ev.from.forEach((key, i) =>
      list.push({ s: SPECIES[key], home: inLens(rand), phase: rand() * 100, role: "reactant", at, meet: meet.clone().add(new Vector3(i * 0.22 - 0.2, 0, 0)), slot: 0 }),
    );
    ev.to.forEach((t, j) =>
      list.push({ s: SPECIES[t.s], home: meet.clone().add(new Vector3((j - (ev.to.length - 1) / 2) * 0.35, 0.05 * j, 0)), phase: rand() * 100, role: "product", at, fate: t.fate, slot: k }),
    );
  }
  const water = Array.from({ length: 46 }, () => ({ home: inLens(rand, R * 0.92), phase: rand() * 100 }));
  return { list, water, flashes: ev ? Array.from({ length: ev.times }, (_, k) => 2 + k * 0.9) : [] };
}

const P = new Vector3();
const A = new Vector3();
const Q = new Quaternion();
const E = new Euler();
const M = new Matrix4();
const S = new Vector3();
const I = new Quaternion();

/** Gentle thermal jiggle: every particle wanders around its home and tumbles. */
function drift(out: Vector3, home: Vector3, phase: number, t: number) {
  return out.set(
    home.x + 0.22 * Math.sin(t * 0.7 + phase),
    home.y + 0.22 * Math.sin(t * 0.55 + phase * 1.3),
    home.z + 0.22 * Math.sin(t * 0.8 + phase * 0.7),
  );
}

/** Position and size of a particle `t` seconds into the lens. Size 0 hides it. */
function place(p: Particle, t: number): number {
  drift(P, p.home, p.phase, t);
  if (p.role === "reactant") {
    if (t >= p.at) return 0;
    P.lerp(p.meet!, smooth(p.at - APPROACH, p.at, t));
    return 1;
  }
  if (p.role === "product") {
    const age = t - p.at;
    if (age < 0) return 0;
    if (p.fate === "rise") {
      P.copy(p.home).add(A.set(0.1 * Math.sin(age * 3 + p.phase), age * 0.55, 0));
      return 1 - smooth(R * 0.85, R * 1.05, P.y);
    }
    if (p.fate === "sink") {
      const a = p.slot * 2.4;
      const target = A.set(Math.cos(a) * 0.22 * Math.sqrt(p.slot), -R * 0.72 + (p.slot % 3) * 0.12, Math.sin(a) * 0.22 * Math.sqrt(p.slot));
      P.copy(p.home).lerp(target, smooth(0, 3, age));
      return smooth(0, 0.3, age);
    }
    drift(P, p.home, p.phase, age);
    return smooth(0, 0.3, age);
  }
  return 1;
}

type Atoms = Record<string, InstancedMesh | null>;

function draw(atoms: Atoms, halos: [InstancedMesh, InstancedMesh], flash: InstancedMesh, data: ReturnType<typeof build>) {
  const start = useBench.getState().lensAt ?? now();
  const t = now() - start;
  const counts: Record<string, number> = {};
  const h = [0, 0];
  for (const p of data.list) {
    const size = place(p, t);
    if (size <= 0.001) continue;
    Q.setFromEuler(E.set(t * 0.4 + p.phase, t * 0.3 + p.phase * 2, 0));
    const single = p.s.atoms.length === 1;
    for (const [el, x, y, z] of p.s.atoms) {
      const mesh = atoms[el];
      if (!mesh) continue;
      const i = (counts[el] = (counts[el] ?? 0) + 1) - 1;
      A.set(x, y, z).multiplyScalar(ANG * size).applyQuaternion(Q).add(P);
      const r = radius(el) * ANG * 1.2 * (single ? 1.35 : 1) * size;
      mesh.setMatrixAt(i, M.compose(A, I, S.setScalar(r)));
    }
    if (p.s.charge) {
      const span = Math.max(0.35, ...p.s.atoms.map(([, x, y, z]) => Math.hypot(x, y, z) * ANG + 0.2));
      // Soft glow shows the charge: blue for positive ions, red for negative.
      const k = p.s.charge.includes("+") ? 0 : 1;
      halos[k].setMatrixAt(h[k]++, M.compose(P, I, S.setScalar(span * 1.05 * size)));
    }
  }
  for (const [el, mesh] of Object.entries(atoms)) {
    if (!mesh) continue;
    mesh.count = counts[el] ?? 0;
    mesh.instanceMatrix.needsUpdate = true;
  }
  halos.forEach((m, k) => {
    m.count = h[k];
    m.instanceMatrix.needsUpdate = true;
  });
  // A bright pop where each reaction happens.
  let f = 0;
  data.flashes.forEach((at) => {
    const age = t - at;
    if (age < 0 || age > 0.6) return;
    const meet = data.list.find((p) => p.role === "reactant" && p.at === at)?.meet;
    if (!meet) return;
    flash.setMatrixAt(f++, M.compose(meet, I, S.setScalar(0.5 * Math.sin((age / 0.6) * Math.PI) + 0.001)));
  });
  flash.count = f;
  flash.instanceMatrix.needsUpdate = true;
}

const radius = (el: string) => (MICRO_COLORS[el] ? 0.5 : element(el).radius);
const colorOf = (el: string) => MICRO_COLORS[el] ?? element(el).color;

function drawWater(o: InstancedMesh, hMesh: InstancedMesh, water: ReturnType<typeof build>["water"]) {
  const t = now();
  water.forEach((w, i) => {
    drift(P, w.home, w.phase, t);
    Q.setFromEuler(E.set(t * 0.5 + w.phase, t * 0.4 + w.phase, 0));
    o.setMatrixAt(i, M.compose(P, I, S.setScalar(element("O").radius * ANG)));
    SPECIES.water.atoms.slice(1).forEach(([, x, y, z], j) => {
      A.set(x, y, z).multiplyScalar(ANG).applyQuaternion(Q).add(P);
      hMesh.setMatrixAt(i * 2 + j, M.compose(A, I, S.setScalar(element("H").radius * ANG)));
    });
  });
  o.instanceMatrix.needsUpdate = true;
  hMesh.instanceMatrix.needsUpdate = true;
}

/** The world inside the beaker: water, ions and molecules, and the reaction between them. */
export function MicroView({ scene }: { scene: MicroScene }) {
  const data = useMemo(() => build(scene), [scene]);
  const elements = useMemo(() => [...new Set(data.list.flatMap((p) => p.s.atoms.map((a) => a[0])))], [data]);
  const capacity = (el: string) => data.list.reduce((n, p) => n + p.s.atoms.filter((a) => a[0] === el).length, 0);
  const atoms = useRef<Atoms>({});
  const plus = useRef<InstancedMesh>(null);
  const minus = useRef<InstancedMesh>(null);
  const flash = useRef<InstancedMesh>(null);
  const wO = useRef<InstancedMesh>(null);
  const wH = useRef<InstancedMesh>(null);

  useFrame(() => {
    if (plus.current && minus.current && flash.current) draw(atoms.current, [plus.current, minus.current], flash.current, data);
    if (wO.current && wH.current) drawWater(wO.current, wH.current, data.water);
  });

  return (
    // The whole droplet fits the view with room around it.
    <group scale={0.62}>
      <mesh>
        <sphereGeometry args={[R * 1.08, 64, 48]} />
        <meshPhysicalMaterial color="#d8ecff" transparent opacity={0.22} side={BackSide} roughness={0.2} depthWrite={false} />
      </mesh>
      {elements.map((el) => (
        <instancedMesh
          key={el}
          ref={(m) => {
            atoms.current[el] = m;
          }}
          args={[undefined, undefined, Math.max(1, capacity(el))]}
          frustumCulled={false}
        >
          <sphereGeometry args={[1, 24, 16]} />
          <meshPhysicalMaterial color={colorOf(el)} roughness={0.3} clearcoat={0.7} />
        </instancedMesh>
      ))}
      {([[plus, "#5b8cff"], [minus, "#ff6a5f"]] as const).map(([ref, color]) => (
        <instancedMesh key={color} ref={ref} args={[undefined, undefined, data.list.length]} frustumCulled={false}>
          <sphereGeometry args={[1, 24, 16]} />
          <meshBasicMaterial color={color} transparent opacity={0.1} depthWrite={false} />
        </instancedMesh>
      ))}
      <instancedMesh ref={flash} args={[undefined, undefined, Math.max(1, data.flashes.length)]} frustumCulled={false}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshBasicMaterial color="#fff3b0" transparent opacity={0.55} depthWrite={false} />
      </instancedMesh>
      <instancedMesh ref={wO} args={[undefined, undefined, data.water.length]} frustumCulled={false}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshPhysicalMaterial color="#ff8a80" transparent opacity={0.35} roughness={0.4} depthWrite={false} />
      </instancedMesh>
      <instancedMesh ref={wH} args={[undefined, undefined, data.water.length * 2]} frustumCulled={false}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshPhysicalMaterial color="#ffffff" transparent opacity={0.35} roughness={0.4} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}
