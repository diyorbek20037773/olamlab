/**
 * The molecule lens: what each beaker looks like at the scale of particles.
 * Shapes are simplified but proportioned (Å), so students recognise water, ions and gases.
 */

type Atom = [el: string, x: number, y: number, z: number];
export type Species = { id: string; name: string; atoms: Atom[]; charge?: string };

const sp = (id: string, name: string, atoms: Atom[], charge?: string): Species => ({ id, name, atoms, charge });
const ion = (id: string, el: string, name: string, charge: string) => sp(id, name, [[el, 0, 0, 0]], charge);

export const SPECIES = {
  water: sp("water", "Suv (H₂O)", [["O", 0, 0, 0], ["H", 0.76, 0.59, 0], ["H", -0.76, 0.59, 0]]),
  h3o: sp("h3o", "Gidroksoniy (H₃O⁺) — kislota", [["O", 0, 0, 0], ["H", 0.95, 0.3, 0], ["H", -0.48, 0.3, 0.82], ["H", -0.48, 0.3, -0.82]], "+"),
  oh: sp("oh", "Gidroksid (OH⁻) — ishqor", [["O", 0, 0, 0], ["H", 0.97, 0, 0]], "−"),
  na: ion("na", "Na", "Natriy ioni (Na⁺)", "+"),
  cl: ion("cl", "Cl", "Xlorid ioni (Cl⁻)", "−"),
  k: ion("k", "K", "Kaliy ioni (K⁺)", "+"),
  i: ion("i", "I", "Yodid ioni (I⁻) — katalizator", "−"),
  ag: ion("ag", "Ag", "Kumush ioni (Ag⁺)", "+"),
  cu: ion("cu", "Cu", "Mis ioni (Cu²⁺)", "2+"),
  mg: sp("mg", "Magniy atomi (Mg)", [["Mg", 0, 0, 0]]),
  mgIon: ion("mgIon", "Mg", "Magniy ioni (Mg²⁺)", "2+"),
  so4: sp("so4", "Sulfat ioni (SO₄²⁻)", [["S", 0, 0, 0], ["O", 0.87, 0.87, 0.87], ["O", -0.87, -0.87, 0.87], ["O", -0.87, 0.87, -0.87], ["O", 0.87, -0.87, -0.87]], "2−"),
  no3: sp("no3", "Nitrat ioni (NO₃⁻)", [["N", 0, 0, 0], ["O", 1.25, 0, 0], ["O", -0.62, 1.08, 0], ["O", -0.62, -1.08, 0]], "−"),
  hco3: sp("hco3", "Gidrokarbonat (HCO₃⁻)", [["C", 0, 0, 0], ["O", 1.27, 0, 0], ["O", -0.63, 1.1, 0], ["O", -0.63, -1.1, 0], ["H", -0.1, -1.9, 0]], "−"),
  acetic: sp("acetic", "Sirka kislota (CH₃COOH)", [["C", 0, 0, 0], ["C", 1.5, 0, 0], ["O", 2.2, 1.05, 0], ["O", 2.2, -1.05, 0], ["H", 3.1, -0.95, 0], ["H", -0.4, 1.0, 0], ["H", -0.4, -0.5, 0.87], ["H", -0.4, -0.5, -0.87]]),
  acetate: sp("acetate", "Atsetat ioni (CH₃COO⁻)", [["C", 0, 0, 0], ["C", 1.5, 0, 0], ["O", 2.2, 1.05, 0], ["O", 2.2, -1.05, 0], ["H", -0.4, 1.0, 0], ["H", -0.4, -0.5, 0.87], ["H", -0.4, -0.5, -0.87]], "−"),
  co2: sp("co2", "Karbonat angidrid (CO₂) — gaz", [["C", 0, 0, 0], ["O", 1.16, 0, 0], ["O", -1.16, 0, 0]]),
  h2: sp("h2", "Vodorod (H₂) — gaz", [["H", 0, 0, 0], ["H", 0.74, 0, 0]]),
  o2: sp("o2", "Kislorod (O₂) — gaz", [["O", 0, 0, 0], ["O", 1.21, 0, 0]]),
  h2o2: sp("h2o2", "Vodorod peroksid (H₂O₂)", [["O", 0, 0, 0], ["O", 1.45, 0, 0], ["H", -0.3, 0.9, 0.3], ["H", 1.75, 0.9, -0.3]]),
  cuoh2: sp("cuoh2", "Mis gidroksid Cu(OH)₂ — choʻkma", [["Cu", 0, 0, 0], ["O", 1.9, 0, 0], ["H", 2.5, 0.75, 0], ["O", -1.9, 0, 0], ["H", -2.5, 0.75, 0]]),
  agcl: sp("agcl", "Kumush xlorid AgCl — choʻkma", [["Ag", 0, 0, 0], ["Cl", 2.3, 0, 0]]),
  phph: sp("phph", "Fenolftalein (indikator)", [["C", 0, 0, 0], ["C", 1.4, 0, 0], ["C", 2.1, 1.2, 0], ["C", 1.4, 2.4, 0], ["C", 0, 2.4, 0], ["C", -0.7, 1.2, 0], ["O", 3.5, 1.2, 0], ["H", 3.9, 2.0, 0]]),
} satisfies Record<string, Species>;

type Key = keyof typeof SPECIES;

/** Where a product goes after it forms. */
export type Fate = "drift" | "rise" | "sink";

export type MicroScene = {
  title: string;
  caption: string;
  /** Reactants that meet, products they become; repeated `times`. */
  event?: { from: Key[]; to: { s: Key; fate: Fate }[]; times: number };
  /** Particles that are present but do not react. */
  bystanders: { s: Key; n: number; note?: string }[];
};

/** Extra colours for metals the molecule library does not cover (CPK-style). */
export const MICRO_COLORS: Record<string, string> = { Cu: "#c8773a", Ag: "#c9ccd6", Mg: "#7fd44a", K: "#8f40d4", I: "#8a1f9e" };

export const MICRO: Record<string, MicroScene> = {
  volcano: {
    title: "CO₂ pufakchalari qayerdan keladi?",
    caption: "Sirka kislota molekulasi gidrokarbonat ioniga vodorod beradi. Hosil boʻlgan karbonat kislota darhol suv va CO₂ ga parchalanadi — gaz yuqoriga koʻtariladi.",
    event: { from: ["acetic", "hco3"], to: [{ s: "acetate", fate: "drift" }, { s: "water", fate: "drift" }, { s: "co2", fate: "rise" }], times: 7 },
    bystanders: [{ s: "na", n: 7, note: "tomoshabin ion" }],
  },
  indicator: {
    title: "Nega eritma pushti boʻldi?",
    caption: "Eritmada gidroksid ionlari (OH⁻) koʻp. Ular indikator molekulasini oʻzgartiradi va u pushti nur qaytara boshlaydi.",
    bystanders: [{ s: "oh", n: 10 }, { s: "na", n: 10 }, { s: "phph", n: 3 }],
  },
  neutralise: {
    title: "Kislota + ishqor = suv",
    caption: "H₃O⁺ va OH⁻ ionlari uchrashib, ikkita suv molekulasiga aylanadi. Na⁺ va Cl⁻ esa reaksiyada qatnashmaydi — ular tomoshabin ionlar, eritmada osh tuzi boʻlib qoladi.",
    event: { from: ["h3o", "oh"], to: [{ s: "water", fate: "drift" }, { s: "water", fate: "drift" }], times: 9 },
    bystanders: [{ s: "na", n: 9, note: "tomoshabin" }, { s: "cl", n: 9, note: "tomoshabin" }],
  },
  copper: {
    title: "Choʻkma qanday hosil boʻladi?",
    caption: "Har bir Cu²⁺ ioni ikkita OH⁻ ionini tortib oladi. Hosil boʻlgan Cu(OH)₂ suvda erimaydi — zarrachalar toʻplanib, tubga choʻkadi.",
    event: { from: ["cu", "oh", "oh"], to: [{ s: "cuoh2", fate: "sink" }], times: 8 },
    bystanders: [{ s: "na", n: 8, note: "tomoshabin" }, { s: "so4", n: 4, note: "tomoshabin" }],
  },
  silver: {
    title: "Oq bulut — bu AgCl",
    caption: "Ag⁺ va Cl⁻ ionlari bir-biriga yopishib, erimaydigan kumush xloridni hosil qiladi. Na⁺ va NO₃⁻ eritmada erkin qoladi.",
    event: { from: ["ag", "cl"], to: [{ s: "agcl", fate: "sink" }], times: 10 },
    bystanders: [{ s: "na", n: 8, note: "tomoshabin" }, { s: "no3", n: 8, note: "tomoshabin" }],
  },
  magnesium: {
    title: "Metall qanday eriydi?",
    caption: "Magniy atomi ikkita elektronini H₃O⁺ ionlariga beradi va Mg²⁺ ioniga aylanib eritmaga oʻtadi. Elektron olgan vodorod H₂ gazi boʻlib uchib chiqadi.",
    event: { from: ["mg", "h3o", "h3o"], to: [{ s: "mgIon", fate: "drift" }, { s: "h2", fate: "rise" }, { s: "water", fate: "drift" }, { s: "water", fate: "drift" }], times: 7 },
    bystanders: [{ s: "cl", n: 10, note: "tomoshabin" }],
  },
  toothpaste: {
    title: "Katalizator nima qiladi?",
    caption: "Ikki H₂O₂ molekulasi suv va kislorodga parchalanadi. Yodid ionlari (I⁻) bu jarayonni juda tezlashtiradi, lekin oʻzi sarflanmaydi — bu katalizator.",
    event: { from: ["h2o2", "h2o2"], to: [{ s: "water", fate: "drift" }, { s: "water", fate: "drift" }, { s: "o2", fate: "rise" }], times: 9 },
    bystanders: [{ s: "i", n: 5, note: "katalizator" }, { s: "k", n: 5, note: "tomoshabin" }],
  },
};

/** Particles a reagent puts into water, for beakers where nothing reacted. */
const DISSOLVED: Record<string, Key[]> = {
  vinegar: ["acetic"], soda: ["na", "hco3"], hcl: ["h3o", "cl"], naoh: ["na", "oh"], phph: ["phph"],
  cuso4: ["cu", "so4"], agno3: ["ag", "no3"], nacl: ["na", "cl"], mg: ["mg"], h2o2: ["h2o2"], ki: ["k", "i"],
};

/** What the lens shows: the last reaction, or just the dissolved particles. */
export function microFor(lastRule: string | null, contents: string[]): MicroScene {
  if (lastRule && MICRO[lastRule]) return MICRO[lastRule];
  const keys = [...new Set(contents.flatMap((c) => DISSOLVED[c] ?? []))];
  return {
    title: keys.length ? "Reaksiya yoʻq — zarrachalar shunchaki aralashdi" : "Toza suv",
    caption: keys.length
      ? "Ionlar va molekulalar suv ichida erkin harakatlanmoqda, lekin bir-biri bilan yangi modda hosil qilmayapti."
      : "Suv molekulalari doimo harakatda — ular bir-biriga urilib, aylanib turadi.",
    bystanders: keys.map((s) => ({ s, n: 8 })),
  };
}
