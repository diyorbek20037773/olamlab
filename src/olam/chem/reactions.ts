import { place, type Placed, type V3 } from "./templates";

type BondDef = [a: number, b: number, order: number];
export type ReactionAtom = { el: string; from: V3; to: V3 };
/** A molecule in the reaction: which atoms it is made of and where its centre sits. */
export type MoleculeGroup = { ids: number[]; centre: V3 };

export type Reaction = {
  id: string;
  title: string;
  /** Display equation with subscripts. */
  equation: string;
  atoms: ReactionAtom[];
  before: BondDef[];
  after: BondDef[];
  reactants: MoleculeGroup[];
  products: MoleculeGroup[];
  exothermic: boolean;
  /** Standard reaction enthalpy for the equation as written, kJ (water as liquid). */
  deltaH: number;
  fact: string;
};

type Spec = Pick<Reaction, "id" | "title" | "equation" | "deltaH" | "fact"> & { before: Placed[]; after: Placed[] };

/** Builds atoms, bonds and groups from placed molecules; checks that atoms and elements balance. */
function build({ before, after, ...rest }: Spec): Reaction {
  const b = before.map(place);
  const a = after.map(place);
  const from = new Map(b.flatMap((m) => m.atoms.map((x) => [x.id, x] as const)));
  const to = new Map(a.flatMap((m) => m.atoms.map((x) => [x.id, x] as const)));
  const atoms = [...from.keys()].sort((x, y) => x - y).map((id) => {
    const f = from.get(id)!;
    const t = to.get(id);
    if (!t || t.el !== f.el) throw new Error(`${rest.id}: atom ${id} does not balance`);
    return { el: f.el, from: f.p, to: t.p };
  });
  return {
    ...rest,
    atoms,
    before: b.flatMap((m) => m.bonds),
    after: a.flatMap((m) => m.bonds),
    reactants: b.map((m) => ({ ids: m.atoms.map((x) => x.id), centre: m.centre })),
    products: a.map((m) => ({ ids: m.atoms.map((x) => x.id), centre: m.centre })),
    exothermic: rest.deltaH < 0,
  };
}

export const REACTIONS: Reaction[] = [
  build({
    id: "water-synthesis",
    title: "Suvning hosil boʻlishi",
    equation: "2H₂ + O₂ → 2H₂O",
    deltaH: -572,
    fact: "Vodorod kislorodda yonganda juda koʻp energiya ajraladi — shuning uchun u raketa yoqilgʻisi sifatida ishlatiladi.",
    before: [
      { t: "H2", at: [-2.3, 1, 0], ids: [0, 1] },
      { t: "H2", at: [-2.3, -1, 0], ids: [2, 3] },
      { t: "O2", at: [2.1, 0, 0], ids: [4, 5] },
    ],
    after: [
      { t: "H2O", at: [-1.35, 0.55, 0], ids: [4, 0, 1] },
      { t: "H2O", at: [1.35, -0.55, 0], ids: [5, 2, 3] },
    ],
  }),
  build({
    id: "methane-combustion",
    title: "Metanning yonishi",
    equation: "CH₄ + 2O₂ → CO₂ + 2H₂O",
    deltaH: -890,
    fact: "Uydagi gaz plitasida aynan shu reaksiya boradi: tabiiy gaz (metan) yonib, issiqlik, karbonat angidrid va suv bugʻi hosil boʻladi.",
    before: [
      { t: "CH4", at: [-2.3, 0, 0], ids: [0, 1, 2, 3, 4] },
      { t: "O2", at: [2, 1.2, 0], ids: [5, 6] },
      { t: "O2", at: [2, -1.2, 0], ids: [7, 8] },
    ],
    after: [
      { t: "CO2", at: [0, 1.35, 0], ids: [0, 5, 6] },
      { t: "H2O", at: [-1.6, -0.9, 0], ids: [7, 3, 4] },
      { t: "H2O", at: [1.6, -0.9, 0], ids: [8, 1, 2] },
    ],
  }),
  build({
    id: "ammonia-synthesis",
    title: "Ammiak sintezi",
    equation: "N₂ + 3H₂ → 2NH₃",
    deltaH: -92,
    fact: "Azotdagi uch karrali bogʻ juda mustahkam, shuning uchun zavodda yuqori bosim, 450 °C issiqlik va temir katalizator kerak. Ammiakdan oʻgʻit tayyorlanadi. Sanoatda bu reaksiya qaytar.",
    before: [
      { t: "N2", at: [2.1, 0, 0], ids: [0, 1] },
      { t: "H2", at: [-2.2, 1.35, 0], ids: [2, 3] },
      { t: "H2", at: [-2.2, 0, 0], ids: [4, 5] },
      { t: "H2", at: [-2.2, -1.35, 0], ids: [6, 7] },
    ],
    after: [
      { t: "NH3", at: [-1.35, 0.3, 0], ids: [0, 2, 3, 4] },
      { t: "NH3", at: [1.35, -0.3, 0], ids: [1, 5, 6, 7] },
    ],
  }),
  build({
    id: "hydrogen-chloride",
    title: "Vodorod xlorid hosil boʻlishi",
    equation: "H₂ + Cl₂ → 2HCl",
    deltaH: -185,
    fact: "Vodorod va xlor aralashmasi qorongʻida turaveradi, lekin yorugʻlik tushsa portlab reaksiyaga kirishadi. HCl suvda erib, xlorid kislotani hosil qiladi.",
    before: [
      { t: "H2", at: [-2.1, 0, 0], ids: [0, 1] },
      { t: "Cl2", at: [1.9, 0, 0], ids: [2, 3] },
    ],
    after: [
      { t: "HCl", at: [-1.35, 0.6, 0], ids: [2, 0] },
      { t: "HCl", at: [1.35, -0.6, 0], ids: [3, 1] },
    ],
  }),
  build({
    id: "water-electrolysis",
    title: "Suvning parchalanishi",
    equation: "2H₂O → 2H₂ + O₂",
    deltaH: 572,
    fact: "Bu suv hosil boʻlishining teskarisi: elektr toki energiya berib, suvni vodorod va kislorodga ajratadi. Shu yoʻl bilan toza yoqilgʻi — vodorod olinadi.",
    before: [
      { t: "H2O", at: [-1.7, 0.4, 0], ids: [4, 0, 1] },
      { t: "H2O", at: [1.7, -0.4, 0], ids: [5, 2, 3] },
    ],
    after: [
      { t: "H2", at: [-2, 0.9, 0], ids: [0, 2] },
      { t: "H2", at: [-2, -0.9, 0], ids: [1, 3] },
      { t: "O2", at: [1.9, 0, 0], ids: [4, 5] },
    ],
  }),
];

export function getReaction(id: string) {
  return REACTIONS.find((r) => r.id === id) ?? REACTIONS[0];
}

/** Timeline stages, as fractions of the playback (motion.ts follows the same marks). */
export const STAGES = [
  { until: 0.26, text: "Molekulalar toʻqnashadi" },
  { until: 0.42, text: "Eski bogʻlar uziladi — buning uchun energiya sarflanadi" },
  { until: 0.7, text: "Atomlar qayta guruhlanadi" },
  { until: 0.84, text: "Yangi bogʻlar hosil boʻladi — energiya ajralib chiqadi" },
  { until: 1.01, text: "Yangi moddalar hosil boʻldi" },
];

export const stageAt = (p: number) => STAGES.findIndex((s) => p < s.until);
