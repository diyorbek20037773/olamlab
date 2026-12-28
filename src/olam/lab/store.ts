import { create } from "zustand";
import type { CameraControls } from "@react-three/drei";

/**
 * Lab state. Mouse, keyboard and (later) hand gestures all drive the lab
 * through these actions, so every input behaves the same way.
 */
type LabState = {
  selected: string | null;
  /** The model that is on screen now, or null while one is loading. */
  drawn: string | null;
  hovered: string | null;
  exploded: boolean;
  labels: boolean;
  controls: CameraControls | null;
  select: (id: string | null) => void;
  hover: (id: string | null) => void;
  toggleExplode: () => void;
  toggleLabels: () => void;
  resetView: () => void;
  setControls: (c: CameraControls | null) => void;
};

export const useLab = create<LabState>((set, get) => ({
  selected: null,
  drawn: null,
  hovered: null,
  exploded: false,
  labels: false,
  controls: null,
  select: (selected) => set({ selected }),
  hover: (hovered) => set({ hovered }),
  toggleExplode: () => set((s) => ({ exploded: !s.exploded })),
  toggleLabels: () => set((s) => ({ labels: !s.labels })),
  resetView: () => {
    set({ selected: null, exploded: false });
    get().controls?.reset(true);
  },
  setControls: (controls) => set({ controls }),
}));

// Lets the browser console read the selection while developing (not in production builds).
if (import.meta.env.DEV && typeof window !== "undefined") {
  (window as unknown as { __lab: typeof useLab }).__lab = useLab;
}
