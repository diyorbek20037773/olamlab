import { Vector3 } from "three";
import { create } from "zustand";

/** Whether the light-ray demonstration is on. */
export const useRays = create<{ on: boolean; toggle: () => void }>((set) => ({ on: false, toggle: () => set((s) => ({ on: !s.on })) }));

/** The object being looked at, and its image: smaller and upside down on the retina. */
export const OBJECT = { x: -2.85, half: 0.42 };
export const IMAGE = { x: 1.125, half: 0.15 };
const Z = 0.035;

/** Rays from one point of the object: bent strongly at the cornea, a little more at the lens, meeting on the retina. */
export function raysFrom(sign: 1 | -1): Vector3[][] {
  const target = new Vector3(IMAGE.x, -sign * IMAGE.half, Z);
  return [0.15, 0, -0.15].map((h) => {
    const cornea = new Vector3(-1.47 + h * h * 0.6, h, Z);
    const lens = new Vector3(-0.8, h * 0.82 - sign * 0.022, Z);
    return [new Vector3(OBJECT.x, sign * OBJECT.half, Z), cornea, lens, target];
  });
}
