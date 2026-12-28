export type V3 = [number, number, number];
type Template = { atoms: { el: string; p: V3 }[]; bonds: [number, number, number][] };
/** A molecule placed on the stage. `ids` name its atoms in template order. */
export type Placed = { t: keyof typeof TEMPLATES; at: V3; ids: number[] };

const a = (el: string, x = 0, y = 0, z = 0) => ({ el, p: [x, y, z] as V3 });
const T = 1.09 / Math.sqrt(3);
const pyramid = (k: number): [number, number, number] => {
  const t = (k / 3) * Math.PI * 2 + Math.PI / 6;
  return [Math.cos(t) * 0.94, -0.28, Math.sin(t) * 0.94];
};

/** Real bond lengths (ångströms) and angles. */
const TEMPLATES = {
  H2: { atoms: [a("H", -0.37), a("H", 0.37)], bonds: [[0, 1, 1]] },
  O2: { atoms: [a("O", 0, 0.6), a("O", 0, -0.6)], bonds: [[0, 1, 2]] },
  N2: { atoms: [a("N", 0, 0.55), a("N", 0, -0.55)], bonds: [[0, 1, 3]] },
  Cl2: { atoms: [a("Cl", 0, 0.99), a("Cl", 0, -0.99)], bonds: [[0, 1, 1]] },
  HCl: { atoms: [a("Cl", -0.3), a("H", 0.97)], bonds: [[0, 1, 1]] },
  H2O: { atoms: [a("O", 0, 0.2), a("H", 0.76, -0.39), a("H", -0.76, -0.39)], bonds: [[0, 1, 1], [0, 2, 1]] },
  CO2: { atoms: [a("C"), a("O", -1.16), a("O", 1.16)], bonds: [[0, 1, 2], [0, 2, 2]] },
  NH3: {
    atoms: [a("N", 0, 0.1), a("H", ...pyramid(0)), a("H", ...pyramid(1)), a("H", ...pyramid(2))],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]],
  },
  CH4: {
    atoms: [a("C"), a("H", T, T, T), a("H", T, -T, -T), a("H", -T, T, -T), a("H", -T, -T, T)],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]],
  },
} satisfies Record<string, Template>;

export function place({ t, at, ids }: Placed) {
  const m: Template = TEMPLATES[t];
  return {
    centre: at,
    atoms: m.atoms.map(({ el, p }, i) => ({ id: ids[i], el, p: [p[0] + at[0], p[1] + at[1], p[2] + at[2]] as V3 })),
    bonds: m.bonds.map(([x, y, o]) => [ids[x], ids[y], o] as [number, number, number]),
  };
}
