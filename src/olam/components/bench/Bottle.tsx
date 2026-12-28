import { useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { easing } from "maath";
import { CatmullRomCurve3, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, Vector2, Vector3 } from "three";
import type { Reagent } from "@/chem/bench/reagents";
import { now, POUR, useBench } from "@/chem/bench/store";
import { useLesson } from "@/tutor/lesson";
import { PartLabel } from "@/components/lab/PartLabel";
import { rng } from "@/components/lab/models/cell/shapes";
import { BEAKER, RIM_Y, smooth, surfaceY } from "./layout";
import { labelTexture, makeGlass } from "./materials";
import { useTr } from "@/i18n";

type Shape = { glass: LatheGeometry; fill: LatheGeometry; neck: number; mouth: number; label: { r: number; y: number; h: number } };

const lathe = (pts: number[][], seg = 64) => new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), seg);
/** Rounds a hand-drawn profile, so shoulders flow like blown glass. */
const flow = (pts: number[][]) =>
  new CatmullRomCurve3(pts.map(([x, y]) => new Vector3(x, y, 0)), false, "centripetal").getPoints(48).map((p) => [Math.max(0, p.x), p.y]);

function bottleShape(): Shape {
  return {
    glass: lathe(flow([[0, 0], [0.17, 0], [0.198, 0.022], [0.2, 0.06], [0.2, 0.42], [0.19, 0.5], [0.12, 0.585], [0.078, 0.625], [0.075, 0.72], [0.088, 0.735], [0.088, 0.75]])),
    fill: lathe([[0, 0.02], [0.165, 0.02], [0.186, 0.045], [0.186, 0.44], [0, 0.44]]),
    neck: 0.76,
    mouth: 0.09,
    label: { r: 0.2035, y: 0.245, h: 0.24 },
  };
}
function jarShape(): Shape {
  return {
    glass: lathe(flow([[0, 0], [0.2, 0], [0.226, 0.022], [0.23, 0.06], [0.23, 0.36], [0.215, 0.41], [0.195, 0.435], [0.195, 0.47]])),
    fill: lathe([[0, 0.02], [0.195, 0.02], [0.214, 0.045], [0.214, 0.3], [0.1, 0.325], [0, 0.33]]),
    neck: 0.47,
    mouth: 0.2,
    label: { r: 0.2335, y: 0.2, h: 0.24 },
  };
}

const POUR_Y = RIM_Y + 0.46;
/** Bottles pour from their own side of the beaker, tilting toward it. */
const side = (home: Vector3) => (home.x < 0 ? -1 : 1);
const pourAt = (home: Vector3, neck: number) => new Vector3(BEAKER.x + side(home) * neck * 0.82, POUR_Y, BEAKER.z);
const tmp = new Vector3();
const TILT = 1.95;

/** Pose for a pour that started `t` seconds ago: lift, move over the beaker, tilt, return. */
function pose(g: Group, cap: Mesh, home: Vector3, neck: number, t: number | null, hovered: boolean, guided: boolean, dt: number) {
  cap.visible = t === null;
  if (t === null) {
    const bob = guided ? 0.06 + 0.035 * Math.sin(now() * 3.4) : hovered ? 0.07 : 0;
    easing.damp3(g.position, tmp.copy(home).setY(home.y + bob), 0.18, dt);
    easing.damp(g.rotation, "z", 0, 0.2, dt);
    return;
  }
  const out = smooth(0, 0.45, t) * (1 - smooth(1.7, POUR.total, t));
  g.position.lerpVectors(home, pourAt(home, neck), out);
  g.position.y += Math.sin(out * Math.PI) * 0.35; // arc over the other bottles
  g.rotation.z = -side(home) * -TILT * smooth(0.4, 0.75, t) * (1 - smooth(1.5, 1.85, t));
}

/** Where the mouth of the tilted bottle is, in bench space. */
function mouth(home: Vector3, neck: number) {
  const at = pourAt(home, neck);
  const tilt = side(home) * TILT;
  return tmp.set(at.x - neck * Math.sin(tilt), at.y + neck * Math.cos(tilt), BEAKER.z);
}

/** Liquid falls as a thin stream; it lets go of the bottle first, then drains into the beaker. */
function stream(m: Mesh, t: number | null, level: number, home: Vector3, neck: number) {
  m.visible = t !== null && t > 0.6 && t < 1.72;
  if (!m.visible || t === null) return;
  const from = mouth(home, neck);
  const bottom = surfaceY(level);
  const head = from.y - (from.y - bottom) * smooth(0.6, 0.82, t);
  const tail = from.y - (from.y - bottom) * smooth(1.5, 1.72, t);
  m.scale.set(1 + 0.12 * Math.sin(t * 40), Math.max(0.001, tail - head), 1);
  m.position.set(from.x, (tail + head) / 2, from.z);
}

const M = new Matrix4();
const GRAINS = 90;
const grainSeeds = (() => {
  const rand = rng(63);
  return Array.from({ length: GRAINS }, () => ({ at: 0.62 + rand() * 0.8, x: rand() - 0.5, z: rand() - 0.5, size: 0.6 + rand() * 0.9 }));
})();

/** Powder falls as separate grains, speeding up on the way. */
function powder(m: InstancedMesh, t: number | null, level: number, home: Vector3, neck: number) {
  m.visible = t !== null && t > 0.6 && t < 1.95;
  if (!m.visible || t === null) return;
  const from = mouth(home, neck);
  const floor = Math.max(BEAKER.y0 + 0.02, surfaceY(level));
  grainSeeds.forEach((s, i) => {
    const age = t - s.at;
    const y = from.y - 5.5 * age * age;
    const on = age > 0 && y > floor;
    M.makeScale(on ? s.size : 0, on ? s.size : 0, on ? s.size : 0).setPosition(from.x + s.x * (0.12 + age * 0.3), y, from.z + s.z * (0.12 + age * 0.3));
    m.setMatrixAt(i, M);
  });
  m.instanceMatrix.needsUpdate = true;
}

export function Bottle({ reagent, home, guided, hidden }: { reagent: Reagent; home: Vector3; guided: boolean; hidden: boolean }) {
  const tr = useTr();
  const g = useRef<Group>(null);
  const cap = useRef<Mesh>(null);
  const flowing = useRef<Mesh>(null);
  const grains = useRef<InstancedMesh>(null);
  const [hovered, setHovered] = useState(false);
  const solid = reagent.kind === "solid";
  const shape = useMemo(() => (solid ? jarShape() : bottleShape()), [solid]);
  const glass = useMemo(() => makeGlass(reagent.glass, 0.1, 0.72), [reagent.glass]);
  const paper = useMemo(() => labelTexture(reagent), [reagent]);
  const tag = useMemo(() => new Vector3(0, shape.neck + 0.05, 0), [shape]);

  useFrame((_, dt) => {
    const s = useBench.getState();
    const t = s.pour?.id === reagent.id ? now() - s.pour.at : null;
    if (g.current && cap.current) pose(g.current, cap.current, home, shape.neck, t, hovered, guided, dt);
    if (flowing.current) stream(flowing.current, t, s.level, home, shape.neck);
    if (grains.current) powder(grains.current, t, s.level, home, shape.neck);
  });

  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    document.body.style.cursor = "pointer";
  };
  const onOut = () => {
    setHovered(false);
    document.body.style.cursor = "";
  };
  const { r, y, h } = shape.label;

  return (
    <>
      <group
        ref={g}
        userData={{ reagentId: reagent.id }}
        position={home}
        onClick={(e) => {
          e.stopPropagation();
          // During a lesson the bench pours by itself.
          if (!useLesson.getState().tour?.lesson) useBench.getState().pourReagent(reagent.id);
        }}
        onPointerOver={onOver}
        onPointerOut={onOut}
      >
        <mesh geometry={shape.fill} castShadow>
          <meshPhysicalMaterial
            color={reagent.color}
            roughness={solid ? 0.95 : 0.12}
            clearcoat={solid ? 0 : 1}
            transparent={!solid}
            opacity={solid ? 1 : 0.84}
          />
        </mesh>
        <mesh geometry={shape.glass} material={glass} castShadow renderOrder={3} />
        <mesh position-y={y} renderOrder={4}>
          <cylinderGeometry args={[r, r, h, 48, 1, true, -1.05, 2.1]} />
          <meshStandardMaterial map={paper} roughness={0.85} />
        </mesh>
        <mesh ref={cap} position-y={shape.neck - 0.01} castShadow>
          <cylinderGeometry args={[shape.mouth + 0.012, shape.mouth + 0.012, solid ? 0.075 : 0.095, 40]} />
          <meshPhysicalMaterial color="#26282e" roughness={0.45} clearcoat={0.4} />
        </mesh>
        <PartLabel at={tag} label={tr(reagent.name)} strong={guided} show={!hidden && (guided || hovered)} />
      </group>
      {solid ? (
        <instancedMesh ref={grains} args={[undefined, undefined, GRAINS]} visible={false} frustumCulled={false} raycast={() => null}>
          <icosahedronGeometry args={[0.014, 1]} />
          <meshStandardMaterial color={reagent.color} roughness={0.9} />
        </instancedMesh>
      ) : (
        <mesh ref={flowing} visible={false} raycast={() => null}>
          <cylinderGeometry args={[0.03, 0.02, 1, 16]} />
          <meshPhysicalMaterial color={reagent.color} transparent opacity={0.8} roughness={0.05} clearcoat={1} />
        </mesh>
      )}
    </>
  );
}
