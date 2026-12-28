import { Vector3 } from "three";
import { REAGENTS } from "@/chem/bench/reagents";

/** Beaker geometry, in bench units. y0 is the inside floor. */
export const BEAKER = { r: 0.5, h: 1.25, wall: 0.025, y0: -0.875, x: 0, z: 0.35 };
export const surfaceY = (level: number) => BEAKER.y0 + level * BEAKER.h * 0.82;
export const RIM_Y = BEAKER.y0 + BEAKER.h;

/** Height of the step the back rows stand on. */
export const STEP = 0.56;
const TABLE_Y = -0.9;

/** Bottles flank the beaker: 6 on the left, 5 on the right, each side 3 across and 2 deep. */
export const SHELF = REAGENTS.map((r, i) => {
  const left = i < 6;
  const j = left ? i : i - 6;
  const back = j >= 3;
  const col = j % 3;
  const x = (left ? -1 : 1) * (0.98 + col * 0.52);
  return { id: r.id, home: new Vector3(x, TABLE_Y + (back ? STEP : 0), back ? -0.62 : 0.12) };
});

export const smooth = (a: number, b: number, t: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
