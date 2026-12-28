import { useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { easing } from "maath";
import type { Group } from "three";
import { useLab } from "@/lab/store";

export type Place = { scale: number; position: [number, number, number] };

function move(g: Group, to: Place, dt: number) {
  easing.damp3(g.scale, [to.scale, to.scale, to.scale], 0.4, dt);
  easing.damp3(g.position, to.position, 0.4, dt);
}

/** Holds a model, and steps back when its parts are laid out side by side, so all of them fit the stage. */
export function Spread({ rest, apart, children }: { rest: Place; apart: Place; children: ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame((_, dt) => ref.current && move(ref.current, useLab.getState().exploded ? apart : rest, dt));
  return (
    <group ref={ref} scale={rest.scale} position={rest.position}>
      {children}
    </group>
  );
}
