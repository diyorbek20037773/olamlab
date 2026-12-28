import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import type { BufferGeometry, Group, Mesh } from "three";
import { useLab } from "@/lab/store";
import { Part } from "../../Part";
import { Spread } from "../../Spread";
import { beat } from "./beat";
import { BloodFlow } from "./BloodFlow";
import { Leak } from "./Leak";
import { useFlow } from "./flow";
import { venaCava, withoutShards } from "./vessels";

const URL = `${import.meta.env.BASE_URL}models/olam_heart.glb`;

type Look = { color: string; roughness: number; sheen?: number };

// Textbook convention: oxygen-rich vessels red, oxygen-poor vessels blue.
// `apart`: the exploded view lays every part out side by side around the wall, near
// the side it belongs to. Offsets come from the parts' measured sizes, so none overlap.
// `glass`: how solid the part stays while the blood is shown running through it.
const PARTS: { id: string; label: string; look: Look; apart: [number, number, number]; glass?: number; backdrop?: boolean }[] = [
  { id: "wall", label: "Yurak devori", look: { color: "#a3302c", roughness: 0.42, sheen: 0.6 }, apart: [0, -1.3, 0], glass: 0.16, backdrop: true },
  { id: "aorta", label: "Aorta", look: { color: "#d8423a", roughness: 0.38 }, apart: [0.25, 1.95, 0], glass: 0.3 },
  { id: "pulmonary_artery", label: "Oʻpka arteriyasi", look: { color: "#4a78d0", roughness: 0.38 }, apart: [2.95, 2.25, 0], glass: 0.3 },
  { id: "pulmonary_veins", label: "Oʻpka venalari", look: { color: "#e0574e", roughness: 0.4 }, apart: [-3, 2.35, 0], glass: 0.3 },
  { id: "vena_cava", label: "Kovak venalar", look: { color: "#3c64bd", roughness: 0.4 }, apart: [-4.55, 0.1, 0], glass: 0.3 },
  { id: "coronary_arteries", label: "Toj arteriyalar", look: { color: "#ff4436", roughness: 0.32 }, apart: [-3.35, -1.05, 0], glass: 0.25 },
  { id: "cardiac_veins", label: "Yurak venalari", look: { color: "#3657b8", roughness: 0.35 }, apart: [3.05, -0.95, 0], glass: 0.25 },
  { id: "valves", label: "Klapanlar", look: { color: "#f2d9cc", roughness: 0.5, sheen: 0.4 }, apart: [5.9, 0.95, 0], glass: 0.45 },
  { id: "papillary", label: "Soʻrgʻichsimon muskullar", look: { color: "#c04a40", roughness: 0.45, sheen: 0.5 }, apart: [5.3, -1.15, 0], glass: 0.4 },
];

const REST = { scale: 0.56, position: [0, -0.32, 0] as [number, number, number] };
const APART = { scale: 0.43, position: [-0.34, -0.3, 0] as [number, number, number] };

/** Human heart built from BodyParts3D scan data (see ASSETS.md). */
export function Heart() {
  const { nodes } = useGLTF(URL) as unknown as { nodes: Record<string, Mesh> };
  const shapes = useMemo<Record<string, BufferGeometry>>(
    () => ({
      vena_cava: venaCava(),
      pulmonary_artery: withoutShards(nodes.pulmonary_artery.geometry, 400),
      pulmonary_veins: withoutShards(nodes.pulmonary_veins.geometry, 300),
    }),
    [nodes],
  );
  const beating = useRef<Group>(null);
  const flow = useFlow((s) => s.on);

  useFrame(({ clock }) => {
    // Laid out apart, the parts rest: a beat would make them all jump about.
    const s = 1 + (useLab.getState().exploded ? 0 : 0.018 * beat(clock.elapsedTime));
    beating.current?.scale.setScalar(s);
  });

  return (
    <Spread rest={REST} apart={APART}>
      <group ref={beating}>
        {PARTS.map((p) => (
          <Part
            key={p.id}
            id={p.id}
            label={p.label}
            explode={p.apart}
            ghost={flow ? p.glass : 1}
            backdrop={p.backdrop}
          >
            {/* Node transform undoes the mesh quantization applied at compression time. */}
            <mesh
              geometry={shapes[p.id] ?? nodes[p.id].geometry}
              {...(p.id === "vena_cava" ? {} : { position: nodes[p.id].position, quaternion: nodes[p.id].quaternion, scale: nodes[p.id].scale })}
              castShadow
              receiveShadow
            >
              <meshPhysicalMaterial
                color={p.look.color}
                roughness={p.look.roughness}
                clearcoat={0.7}
                clearcoatRoughness={0.25}
                sheen={p.look.sheen ?? 0}
                sheenColor="#ffb3a8"
              />
            </mesh>
          </Part>
        ))}
        <BloodFlow />
        <Leak />
      </group>
    </Spread>
  );
}

if (typeof window !== "undefined") useGLTF.preload(URL);
