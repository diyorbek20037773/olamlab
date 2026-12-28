import { useMemo } from "react";
import { useBench } from "@/chem/bench/store";
import { microFor, type MicroScene } from "@/chem/bench/micro";
import { useLab } from "@/lab/store";

/** Camera flies into the beaker, then the molecule world takes over. */
export function diveIn() {
  const { controls } = useLab.getState();
  controls?.dollyTo(1.1, true);
  setTimeout(() => {
    useBench.getState().openLens();
    // Start close and pull back, so the particles rush toward the class.
    controls?.dollyTo(0.6, false);
    controls?.reset(true);
  }, 520);
}

/** Back to the bench, arriving from inside the beaker. */
export function diveOut() {
  const { controls } = useLab.getState();
  useBench.getState().closeLens();
  controls?.dollyTo(1.1, false);
  controls?.reset(true);
}

/** The micro scene for the beaker as it is now. */
export function useMicroScene(): MicroScene {
  const contents = useBench((s) => s.contents);
  const fired = useBench((s) => s.fired);
  const last = fired.length ? fired[fired.length - 1].rule.id : null;
  return useMemo(() => microFor(last, contents), [last, contents]);
}
