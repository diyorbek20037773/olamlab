/** Deterministic pseudo-random numbers, so models look the same every time. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** The nucleus opens a quarter of its shell (+x, +z before it is turned toward the class). */
export const CUT = { phiStart: Math.PI, phiLength: Math.PI * 1.5 };
