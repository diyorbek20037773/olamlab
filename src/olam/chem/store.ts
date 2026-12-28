import { create } from "zustand";
import { LIBRARY, type MoleculeRecord } from "./library";

type ChemState = {
  mode: "molecule" | "reaction" | "bench";
  molecule: MoleculeRecord;
  reactionId: string;
  /** Reaction playback position, 0 → 1. */
  progress: number;
  playing: boolean;
  setMode: (mode: ChemState["mode"]) => void;
  setMolecule: (m: MoleculeRecord) => void;
  setReaction: (id: string) => void;
  togglePlay: () => void;
  setProgress: (p: number) => void;
};

export const useChem = create<ChemState>((set, get) => ({
  mode: "molecule",
  molecule: LIBRARY[0],
  reactionId: "water-synthesis",
  progress: 0,
  playing: false,
  // A reaction starts by itself: the first thing the class sees is the event, not a still picture.
  setMode: (mode) => set({ mode, playing: mode === "reaction", progress: 0 }),
  setMolecule: (molecule) => set({ molecule }),
  setReaction: (reactionId) => set({ reactionId, progress: 0, playing: true }),
  togglePlay: () => {
    const { playing, progress } = get();
    // Pressing play at the end replays from the start.
    set({ playing: !playing, progress: !playing && progress >= 1 ? 0 : progress });
  },
  setProgress: (progress) => set({ progress, playing: progress < 1 && get().playing }),
}));
