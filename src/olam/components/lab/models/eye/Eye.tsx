import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { easing } from "maath";
import { SphereGeometry, type BufferGeometry, type Group } from "three";
import { makeGlass } from "@/components/bench/materials";
import { useLab } from "@/lab/store";
import { Part } from "../../Part";
import { reshape } from "../cell/sculpt";
import * as anatomy from "./anatomy";
import { LightRays } from "./LightRays";
import { useRays } from "./rays";

const noRay = () => null;

/** Biconvex lens, flatter in front. */
function lensGeometry() {
  return reshape(new SphereGeometry(1, 64, 48), (p) => p.set(p.x * (p.x < 0 ? 0.19 : 0.27), p.y * 0.5, p.z * 0.5));
}

function Tissue({ geometry, gloss = 0.5, sheer = false }: { geometry: BufferGeometry; gloss?: number; sheer?: boolean }) {
  return (
    <mesh geometry={geometry} castShadow={!sheer} receiveShadow>
      <meshPhysicalMaterial vertexColors roughness={0.42} clearcoat={gloss} clearcoatRoughness={0.25} side={2} />
    </mesh>
  );
}

/** A clear fluid: a faint glossy sheet on the cut. `through` lets a pick pass to what is behind it. */
function Fluid({ geometry, color, through = false }: { geometry: BufferGeometry; color: string; through?: boolean }) {
  return (
    <mesh geometry={geometry} position-z={-0.004} {...(through ? { raycast: noRay } : {})} renderOrder={4}>
      <meshPhysicalMaterial color={color} transparent opacity={0.2} roughness={0.08} clearcoat={1} depthWrite={false} side={2} />
    </mesh>
  );
}

/** Makes room for the tree on the left while the rays are shown, and for the spread-out parts. */
function frame(g: Group, dt: number) {
  const on = useRays.getState().on;
  const apart = useLab.getState().exploded;
  const scale = on ? 0.62 : apart ? 0.47 : 0.8;
  easing.damp3(g.scale, [scale, scale, scale], 0.45, dt);
  easing.damp3(g.position, [on ? 0.3 : apart ? -0.2 : -0.24, -0.05, 0], 0.45, dt);
}

/** Human eye sliced along its axis, built in code from standard anatomical measurements. */
export function Eye() {
  const root = useRef<Group>(null);
  const g = useMemo(
    () => ({
      cornea: anatomy.cornea(),
      sclera: anatomy.sclera(),
      choroid: anatomy.choroid(),
      retina: anatomy.retina(),
      vitreous: anatomy.vitreous(),
      aqueous: anatomy.aqueous(),
      iris: anatomy.iris(),
      ciliary: anatomy.ciliary(),
      nerve: anatomy.opticNerve(),
      vessels: anatomy.retinalVessels(),
      muscles: anatomy.muscles(),
      lens: lensGeometry(),
    }),
    [],
  );
  const clear = useMemo(() => ({ cornea: makeGlass("#dcefff", 0.16, 0.7), lens: makeGlass("#fff0c2", 0.4, 0.85) }), []);
  useFrame((_, dt) => root.current && frame(root.current, dt));

  return (
    // Turned a little, so the bowl of the eye and the iris read in depth.
    <group rotation={[0.12, -0.2, 0]}>
      <group ref={root} scale={0.8} position={[-0.24, -0.05, 0]}>
        <Part id="sclera" label="Oqsil parda" explode={[2.85, 0, 0]} labelToward={[-0.55, 0.8, 0]} backdrop>
          <Tissue geometry={g.sclera} />
        </Part>
        <Part id="choroid" label="Tomirli parda" explode={[0.95, 0, 0]} labelToward={[0.6, -1, 0.3]} backdrop>
          <Tissue geometry={g.choroid} />
        </Part>
        <Part id="retina" label="Toʻr parda" explode={[-0.85, 0, 0]} labelToward={[0.8, 0.8, 0.2]}>
          <Tissue geometry={g.retina} gloss={0.7} />
          <Tissue geometry={g.vessels} sheer />
        </Part>
        <Part id="vitreous" label="Shishasimon tana" explode={[-0.85, 0, 0]} labelToward={[0, -1, 0]}>
          <Fluid geometry={g.vitreous} color="#cfe4ff" through />
        </Part>
        <Part id="ciliary" label="Kipriksimon tana" explode={[-1.75, 0, 0]} labelToward={[0.4, -1, 0.4]}>
          <Tissue geometry={g.ciliary} />
        </Part>
        <Part id="lens" label="Gavhar" explode={[-2.2, 0, 0]} labelToward={[0.2, -0.6, 1]}>
          <mesh geometry={g.lens} material={clear.lens} position-x={-0.8} renderOrder={5} />
        </Part>
        <Part id="iris" label="Rangdor parda" explode={[-2.7, 0, 0]} labelToward={[0, 1, 0.2]}>
          <Tissue geometry={g.iris} />
        </Part>
        <Part id="aqueous" label="Old kamera suyuqligi" explode={[-2.95, 0, 0]} labelToward={[-0.8, -0.6, 0]}>
          <Fluid geometry={g.aqueous} color="#a9d8ff" />
        </Part>
        <Part id="cornea" label="Shox parda" explode={[-3.35, 0, 0]} labelToward={[-1, 0.35, 0.2]}>
          <mesh geometry={g.cornea} material={clear.cornea} renderOrder={6} />
        </Part>
        <Part id="nerve" label="Koʻrish nervi" explode={[3.5, 0, 0]} labelToward={[1, -0.6, 0]}>
          <Tissue geometry={g.nerve} />
        </Part>
        <Part id="muscles" label="Koʻz muskullari" explode={[3.2, 0, 0]} labelToward={[0.55, 0.9, 0]}>
          <Tissue geometry={g.muscles} />
        </Part>
        <LightRays />
      </group>
    </group>
  );
}
