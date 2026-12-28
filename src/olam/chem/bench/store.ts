import { Color } from "three";
import { create } from "zustand";
import { newlyFired, RULES, type Rule } from "./experiments";
import { reagent } from "./reagents";

/** Seconds on the same clock the 3D effects use. */
export const now = () => performance.now() / 1000;

/** How long a pour takes, and when in it the liquid reaches the beaker. */
export const POUR = { total: 2.3, lands: 1.0 };
const ROOM = 22;

export type Fired = { rule: Rule; at: number };

type BenchState = {
  contents: string[];
  fired: Fired[];
  /** Liquid level, 0 → 1 of the beaker. */
  level: number;
  color: string;
  temp: number;
  pour: { id: string; at: number } | null;
  /** Result of the last pour, for the panel. */
  last: { kind: "rule"; rule: Rule } | { kind: "nothing" | "full" } | null;
  guide: string | null;
  /** When the molecule lens opened (its animation clock), or null when closed. */
  lensAt: number | null;
  openLens: () => void;
  closeLens: () => void;
  pourReagent: (id: string) => void;
  setGuide: (id: string | null) => void;
  reset: () => void;
};

function mixColor(contents: string[]) {
  const liquids = contents.map(reagent).filter((r) => r.kind === "liquid");
  if (!liquids.length) return "#f3f8ff";
  const c = new Color(0, 0, 0);
  let w = 0;
  for (const r of liquids) {
    c.add(new Color(r.color).multiplyScalar(r.amount));
    w += r.amount;
  }
  return `#${c.multiplyScalar(1 / w).getHexString()}`;
}

/** Bumped on every wash, so a pour still in the air cannot land in a clean beaker. */
let generation = 0;

const EMPTY = { contents: [], fired: [], level: 0, color: "#f3f8ff", temp: ROOM, pour: null, last: null };

export const useBench = create<BenchState>((set, get) => ({
  ...EMPTY,
  guide: "volcano",
  lensAt: null,
  openLens: () => set({ lensAt: now() }),
  closeLens: () => set({ lensAt: null }),
  pourReagent: (id) => {
    const s = get();
    if (s.pour) return;
    const r = reagent(id);
    if (r.kind === "liquid" && s.level + r.amount > 1.0001) return set({ last: { kind: "full" } });
    const gen = generation;
    set({ pour: { id, at: now() } });
    setTimeout(() => gen === generation && land(id), POUR.lands * 1000);
    setTimeout(() => gen === generation && set({ pour: null }), POUR.total * 1000);
  },
  setGuide: (guide) => {
    generation++;
    set({ ...EMPTY, guide, lensAt: null });
  },
  reset: () => {
    generation++;
    set({ ...EMPTY, lensAt: null });
  },
}));

/** The moment the reagent reaches the beaker: update contents and fire reactions. */
function land(id: string) {
  const s = useBench.getState();
  const r = reagent(id);
  const contents = [...s.contents, id];
  const rules = newlyFired(
    contents,
    s.fired.map((f) => f.rule.id),
  );
  const at = now();
  const fired = [...s.fired, ...rules.map((rule) => ({ rule, at }))];
  // The latest rule that sets a colour wins; otherwise the liquids mix.
  const ruleColor = [...fired].reverse().find((f) => f.rule.effect.color)?.rule.effect.color;
  useBench.setState({
    contents,
    fired,
    level: Math.min(1, s.level + r.amount),
    color: ruleColor ?? mixColor(contents),
    temp: s.temp + rules.reduce((t, x) => t + (x.effect.dT ?? 0), 0),
    // Keep showing the last reaction until something new happens.
    last: rules.length
      ? { kind: "rule", rule: rules[rules.length - 1] }
      : s.fired.length
        ? s.last
        : contents.length > 1
          ? { kind: "nothing" }
          : null,
  });
}

export const ruleById = (id: string) => RULES.find((r) => r.id === id);

// Lets the browser console drive the bench while developing (not in production builds).
if (import.meta.env.DEV && typeof window !== "undefined") {
  (window as unknown as { __bench: typeof useBench }).__bench = useBench;
}
