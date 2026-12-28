import { create } from "zustand";

/** The four scales of the DNA journey, from the molecule up to the chromosome. */
export const LEVELS = [
  { name: "Qoʻsh spiral", size: "2 nm", parts: ["backbone", "base-A", "base-T", "base-G", "base-C", "hbonds"] },
  { name: "Nukleosomalar", size: "11 nm", parts: ["histones", "wrapped-dna"] },
  { name: "Xromatin tolasi", size: "30 nm", parts: ["chromatin"] },
  { name: "Xromosoma", size: "1 400 nm", parts: ["chromatids", "centromere", "telomeres"] },
] as const;

export const levelOf = (part: string) => LEVELS.findIndex((l) => (l.parts as readonly string[]).includes(part));

export const useDnaLevel = create<{ level: number; setLevel: (level: number) => void }>((set) => ({
  level: 0,
  setLevel: (level) => set({ level: Math.max(0, Math.min(LEVELS.length - 1, level)) }),
}));
