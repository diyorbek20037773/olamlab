import { CatmullRomCurve3, Vector3 } from "three";
import { create } from "zustand";
import { useLab } from "@/lab/store";

/**
 * The way blood takes through the heart. Points were measured inside our scan
 * model (centre lines of the vessels, middles of the valves and chambers), in
 * the model's own units: x = the viewer's right, z = toward the viewer.
 */
type P = [number, number, number];

const RIGHT_HEART: P[] = [[-0.95, 0.1, -0.2], [-0.62, -0.12, 0.12], [-0.38, -0.45, 0.5], [0.05, -0.62, 0.88], [0.18, -0.1, 0.88], [0.12, 0.4, 0.75], [0.12, 0.75, 0.6], [0.2, 1.1, 0.4], [0.2, 1.35, 0.05]];
const LEFT_HEART: P[] = [[-0.05, 0.25, -0.85], [0.3, 0.02, -0.55], [0.6, -0.32, -0.1], [0.88, -0.7, 0.35], [0.5, -0.35, 0.28], [0.02, 0.15, 0.12], [-0.22, 0.6, 0.08], [-0.33, 1.2, 0.02], [-0.36, 1.7, 0.05], [-0.33, 2.05, -0.08], [-0.15, 2.28, -0.5], [0, 2.18, -1], [0.02, 1.85, -1.34], [-0.05, 1.45, -1.5], [-0.15, 0.6, -1.6], [-0.22, -0.3, -1.52], [-0.32, -1, -1.2], [-0.25, -1.55, -0.95]];

const SUPERIOR: P[] = [[-0.95, 2.2, -0.15], [-0.95, 1.7, -0.15], [-0.95, 1.2, -0.15], [-0.95, 0.6, -0.2]];
const INFERIOR: P[] = [[-0.74, -1.5, -0.14], [-0.74, -0.95, -0.14], [-0.85, -0.4, -0.2]];
const TO_RIGHT_LUNG: P[] = [[-0.2, 1.33, -0.6], [-0.75, 1.2, -0.84], [-1.12, 1.08, -0.78], [-1.42, 0.86, -0.75]];
const TO_LEFT_LUNG: P[] = [[0.4, 1.38, -0.75], [0.75, 1.3, -0.75], [1, 1.12, -0.42], [1.4, 0.6, 0], [1.75, 0.25, 0.6]];
const VEINS: P[][] = [
  [[-1.64, -0.2, -0.3], [-1.46, 0.22, -0.82], [-1.12, 0.5, -0.88], [-0.55, 0.4, -0.9]],
  [[-1.42, 1.02, 0], [-1.38, 0.98, -0.45], [-1.08, 0.62, -0.84], [-0.55, 0.42, -0.9]],
  [[1.72, 0.02, 0.5], [1.5, 0.22, -0.1], [1.12, 0.37, -0.54], [0.6, 0.45, -0.82]],
  [[1.6, 0.68, -0.12], [1.28, 0.88, -0.5], [0.75, 0.82, -0.78], [0.35, 0.5, -0.88]],
];

const curve = (points: P[]) => new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, "centripetal");

/** Oxygen-poor: body → right heart → lungs. */
export const BLUE = [curve([...SUPERIOR, ...RIGHT_HEART, ...TO_RIGHT_LUNG]), curve([...INFERIOR, ...RIGHT_HEART, ...TO_LEFT_LUNG])];
/** Oxygen-rich: lungs → left heart → body. */
export const RED = VEINS.map((v) => curve([...v, ...LEFT_HEART]));

/** The wrong way: from the left ventricle back through the valve into the left atrium. */
export const LEAK = curve([[0.88, -0.7, 0.35], [0.6, -0.32, -0.1], [0.3, 0.02, -0.55], [-0.05, 0.3, -0.88]]);

/** Share of the followed cell's trip spent before the lungs: there it turns from blue to red. */
export const LUNGS = 0.47;
export const FOLLOW = { blue: BLUE[0], red: RED[2] };

/** How far along a curve (0–1) it passes closest to a point. */
function shareAt(c: CatmullRomCurve3, p: P) {
  const goal = new Vector3(...p);
  const points = c.getSpacedPoints(200);
  return points.reduce((best, q, i) => (q.distanceTo(goal) < points[best].distanceTo(goal) ? i : best), 0) / 200;
}
/** Where along the leak the valve is, and where along the red way the aorta begins. */
export const LEAKY_VALVE = shareAt(LEAK, [0.47, -0.17, -0.3]);
export const AORTA = shareAt(FOLLOW.red, [-0.22, 0.6, 0.08]);
const blueStop = (p: P) => LUNGS * shareAt(FOLLOW.blue, p);
const redStop = (p: P) => LUNGS + (1 - LUNGS) * shareAt(FOLLOW.red, p);

/** The stops of the journey, and the share of the trip at which each begins (valves mark the borders). */
export const STOPS = [
  { name: "Tana", from: 0 },
  { name: "Oʻng boʻlma", from: blueStop([-0.95, 0.6, -0.2]) },
  { name: "Oʻng qorincha", from: blueStop([-0.62, -0.12, 0.12]) },
  { name: "Oʻpka", from: blueStop([0.12, 0.75, 0.6]) },
  { name: "Chap boʻlma", from: redStop([0.6, 0.45, -0.82]) },
  { name: "Chap qorincha", from: redStop([0.3, 0.02, -0.55]) },
  { name: "Aorta → tana", from: redStop([-0.22, 0.6, 0.08]) },
];

export const useFlow = create<{ on: boolean; /** The valve between the left atrium and ventricle does not close. */ leak: boolean; stop: number; toggle: () => void }>((set, get) => ({
  on: false,
  leak: false,
  stop: 0,
  toggle: () => {
    const on = !get().on;
    // The blood follows the assembled heart, so put it back together first.
    if (on) useLab.setState({ exploded: false, selected: null });
    set({ on, stop: 0 });
  },
}));
