/** Resting heart rate, beats per minute (the textbook's figure). */
const BPM = 70;

/** "Lub-dub": a strong contraction followed by a softer one, 0–1. */
export function beat(t: number) {
  const phase = ((t * BPM) / 60) % 1;
  const pulse = (center: number, width: number) => Math.exp(-(((phase - center) / width) ** 2));
  return pulse(0.08, 0.045) + 0.55 * pulse(0.26, 0.04);
}

/** How hard the ventricles are squeezing, 0–1: about 0.3 seconds of every beat. */
export function squeeze(t: number) {
  const phase = ((t * BPM) / 60) % 1;
  return phase < 0.36 ? Math.sin((phase / 0.36) * Math.PI) : 0;
}
