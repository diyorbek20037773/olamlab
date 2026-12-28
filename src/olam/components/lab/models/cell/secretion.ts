import { CatmullRomCurve3 } from "three";
import { create } from "zustand";
import { onFloor, outline } from "./body";

/** The way a protein leaves the cell: made on the rough ER, packed by the Golgi, let out through the membrane. */
const GATE = -0.5; // where on the membrane (angle, radians)
const edge = outline(GATE, 0.05);
const outward = outline(GATE).normalize();

/** ER edge → Golgi. */
export const TO_GOLGI = new CatmullRomCurve3([onFloor(0.02, -0.98, 0.16), onFloor(0.24, -0.92, 0.24), onFloor(0.46, -0.74, 0.24), onFloor(0.62, -0.62, 0.2)]);
/** Golgi → membrane. */
export const TO_MEMBRANE = new CatmullRomCurve3([onFloor(0.98, -0.52, 0.2), onFloor(1.12, -0.6, 0.24), edge.clone().addScaledVector(outward, -0.24).setY(0.12), edge.clone().setY(0.06)]);
export const MOUTH = edge.clone().setY(0.07);
export const OUT = outward;

export const SECRETION_STOPS = [
  { name: "Donador toʻr: oqsil yasaladi", part: "er" },
  { name: "Golji: pufakchaga joylanadi", part: "golgi" },
  { name: "Membrana: ekzotsitoz", part: "membrane" },
] as const;

export const useSecretion = create<{ on: boolean; stop: number; toggle: () => void }>((set) => ({
  on: false,
  stop: 0,
  toggle: () => set((s) => ({ on: !s.on, stop: 0 })),
}));
