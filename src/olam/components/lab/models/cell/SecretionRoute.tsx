import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group, Mesh } from "three";
import { MOUTH, OUT, TO_GOLGI, TO_MEMBRANE, useSecretion } from "./secretion";

const COUNT = 6;
const LAP = 9; // seconds for one protein's whole way
const GOLGI_FROM = 0.36;
const GOLGI_TO = 0.5;
const GATE = 0.82;
const CARGO = [[-0.03, 0.01, 0.018], [0.032, -0.004, 0.014], [0, 0.018, -0.032]];

const smooth = (p: number) => {
  const x = Math.min(1, Math.max(0, p));
  return x * x * (3 - 2 * x);
};

/** Puts one vesicle, and the proteins in it, where they are at moment t of their way (0–1). */
function place(g: Group, t: number) {
  const shell = g.children[0] as Mesh;
  const cargo = g.children[1] as Group;
  const inGolgi = t > GOLGI_FROM && t < GOLGI_TO;
  g.visible = !inGolgi;
  let spread = 1;
  if (t <= GOLGI_FROM) {
    TO_GOLGI.getPointAt(smooth(t / GOLGI_FROM), g.position);
    g.scale.setScalar(smooth(t / 0.06) * (1 - 0.8 * smooth((t - GOLGI_FROM + 0.05) / 0.05)));
    shell.scale.setScalar(1);
  } else if (t < GATE) {
    TO_MEMBRANE.getPointAt(smooth((t - GOLGI_TO) / (GATE - GOLGI_TO)), g.position);
    g.scale.setScalar(1.25 * smooth((t - GOLGI_TO) / 0.06));
    shell.scale.setScalar(1);
  } else {
    // The vesicle melts into the membrane and its cargo drifts away outside.
    const k = (t - GATE) / (1 - GATE);
    g.position.copy(MOUTH).addScaledVector(OUT, 0.62 * smooth(k));
    g.scale.setScalar(1.25);
    shell.scale.setScalar(Math.max(0.001, 1 - smooth(k * 4)));
    spread = 1 + 3.2 * smooth(k);
    cargo.scale.setScalar(1);
    cargo.children.forEach((c) => c.scale.setScalar(1 - smooth((k - 0.7) / 0.3) * 0.999));
  }
  if (t < GATE) cargo.children.forEach((c) => c.scale.setScalar(1));
  cargo.children.forEach((c, i) => c.position.set(CARGO[i][0] * spread, CARGO[i][1] * spread, CARGO[i][2] * spread));
}

function move(root: Group, elapsed: number) {
  root.children.forEach((g, i) => {
    const t = (elapsed / LAP + i / COUNT) % 1;
    place(g as Group, t);
    if (i > 0) return;
    const stop = t < GOLGI_FROM ? 0 : t < GATE - 0.06 ? 1 : 2;
    if (useSecretion.getState().stop !== stop) useSecretion.setState({ stop });
  });
}

/** Proteins on their way out of the cell, in small membrane bubbles. */
export function Secretion() {
  const on = useSecretion((s) => s.on);
  return on ? <Vesicles /> : null;
}

function Vesicles() {
  const ref = useRef<Group>(null);
  const time = useRef(0);
  useFrame((_, dt) => {
    time.current += Math.min(dt, 0.05);
    if (ref.current) move(ref.current, time.current);
  });
  return (
    <group ref={ref}>
      {Array.from({ length: COUNT }, (_, i) => (
        <group key={i} visible={false}>
          <mesh>
            <sphereGeometry args={[0.085, 28, 20]} />
            <meshPhysicalMaterial color="#ffe29a" transparent opacity={0.62} roughness={0.15} clearcoat={1} depthWrite={false} emissive="#ffb84d" emissiveIntensity={i ? 0.12 : 0.4} />
          </mesh>
          <group>
            {CARGO.map((_, k) => (
              <mesh key={k}>
                <sphereGeometry args={[0.028, 16, 12]} />
                <meshStandardMaterial color="#e8268f" roughness={0.4} emissive="#e8268f" emissiveIntensity={0.35} />
              </mesh>
            ))}
          </group>
        </group>
      ))}
    </group>
  );
}
