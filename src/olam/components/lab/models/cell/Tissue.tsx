import type { BufferGeometry } from "three";

/** Wet, soft tissue. Colours live in the vertices. */
export function Tissue({ geometry, gloss = 0.45 }: { geometry: BufferGeometry; gloss?: number }) {
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshPhysicalMaterial vertexColors roughness={0.46} clearcoat={gloss} clearcoatRoughness={0.3} sheen={0.35} sheenRoughness={0.5} sheenColor="#ffffff" />
    </mesh>
  );
}
