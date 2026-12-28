import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { easing } from "maath";
import { Group } from "three";
import { GUIDES } from "@/chem/bench/experiments";
import { REAGENTS } from "@/chem/bench/reagents";
import { now, useBench } from "@/chem/bench/store";
import { Beaker } from "./Beaker";
import { Bottle } from "./Bottle";
import { Bubbles, Precipitate } from "./effects";
import { Foam } from "./Foam";
import { Swirl } from "./Swirl";
import { woodTexture } from "./materials";
import { MicroView } from "./MicroView";
import { useMicroScene } from "./lens";
import { BEAKER, SHELF, smooth, STEP } from "./layout";

/** Next bottle the guided experiment wants, if any. */
export function useNextStep() {
  const guide = useBench((s) => s.guide);
  const contents = useBench((s) => s.contents);
  const steps = GUIDES.find((g) => g.id === guide)?.steps ?? [];
  return steps.find((id) => !contents.includes(id)) ?? null;
}

/** A solid that sits on the beaker floor and is used up by its reaction. */
function solidState(id: "mg" | "soda", dt: number, obj: Group) {
  const s = useBench.getState();
  const present = s.contents.includes(id);
  const used = s.fired.find((f) => f.rule.effect.consumes === id);
  const left = used ? 1 - smooth(0, used.rule.effect.gas?.seconds ?? 4, now() - used.at) : 1;
  easing.damp(obj.scale, "x", present ? Math.max(0.001, left) : 0.001, 0.25, dt);
  obj.scale.y = obj.scale.z = obj.scale.x;
  obj.visible = present && left > 0.02;
}

function Solids() {
  const soda = useRef<Group>(null);
  const mg = useRef<Group>(null);
  useFrame((_, dt) => {
    if (soda.current) solidState("soda", dt, soda.current);
    if (mg.current) solidState("mg", dt, mg.current);
  });
  return (
    <group position={[BEAKER.x, BEAKER.y0, BEAKER.z]}>
      <group ref={soda} visible={false}>
        <mesh scale={[1, 0.35, 1]}>
          <sphereGeometry args={[0.32, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshPhysicalMaterial color="#ffffff" roughness={1} sheen={1} sheenColor="#ffffff" />
        </mesh>
      </group>
      <group ref={mg} visible={false} position={[0.08, 0.02, 0.05]} rotation={[0, 0.6, 0.12]}>
        <mesh>
          <boxGeometry args={[0.6, 0.012, 0.07]} />
          <meshPhysicalMaterial color="#c9ced6" metalness={1} roughness={0.25} />
        </mesh>
      </group>
    </group>
  );
}

/** Slow turntable sway so the glass catches the light. */
function sway(g: Group, dt: number) {
  easing.damp(g.rotation, "y", Math.sin(now() * 0.25) * 0.06, 0.5, dt);
}

/** The bench and, while the lens is open, the molecule world inside the beaker.
 *  The bench stays mounted and is only hidden, so closing the lens is instant. */
export function Bench() {
  const lens = useBench((s) => s.lensAt !== null);
  const micro = useMicroScene();
  return (
    <>
      <BenchTable hidden={lens} />
      {lens && <MicroView scene={micro} />}
    </>
  );
}

function BenchTable({ hidden }: { hidden: boolean }) {
  const next = useNextStep();
  const root = useRef<Group>(null);
  // Shrink on narrow screens so both groups of bottles stay in view.
  const aspect = useThree((s) => s.size.width / s.size.height);
  const wood = useMemo(() => woodTexture(), []);
  const fit = 0.84 * Math.min(1, Math.max(0.55, aspect / 1.65));
  useFrame((_, dt) => root.current && sway(root.current, dt));

  return (
    // Tilted toward the class so the liquid surface and both rows of bottles read.
    <group ref={root} scale={fit} position={[0, 0.02, 0]} rotation-x={0.3} visible={!hidden}>
      <RoundedBox args={[4.7, 0.12, 2.1]} radius={0.055} smoothness={6} position={[0, -0.96, -0.05]} receiveShadow castShadow>
        <meshPhysicalMaterial map={wood} roughness={0.42} clearcoat={0.35} clearcoatRoughness={0.3} />
      </RoundedBox>
      {[-1, 1].map((s) => (
        <RoundedBox key={s} args={[1.62, STEP, 0.56]} radius={0.05} smoothness={6} position={[s * 1.5, -0.9 + STEP / 2, -0.62]} castShadow receiveShadow>
          <meshPhysicalMaterial color="#f3f3f6" roughness={0.4} clearcoat={0.4} />
        </RoundedBox>
      ))}
      {REAGENTS.map((r) => (
        <Bottle key={r.id} reagent={r} home={SHELF.find((s) => s.id === r.id)!.home} guided={next === r.id} hidden={hidden} />
      ))}
      <Solids />
      <Precipitate />
      <Bubbles />
      <Swirl />
      <Beaker />
      <Foam />
    </group>
  );
}
