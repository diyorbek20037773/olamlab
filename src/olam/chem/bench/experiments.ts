/** What students see when a rule fires. Every field is optional and they combine. */
export type Effect = {
  /** Bubbles rising through the liquid. */
  gas?: { seconds: number; rate: number };
  /** Foam rising out of the beaker; how far above the rim it reaches, in beaker heights. */
  foam?: { height: number; color: string; seconds: number };
  /** A solid forming in the liquid and settling to the bottom. */
  precipitate?: { color: string };
  /** New liquid colour. */
  color?: string;
  /** Temperature change, °C. */
  dT?: number;
  /** A solid in the beaker that is used up. */
  consumes?: "mg" | "soda";
};

export type Rule = {
  id: string;
  needs: string[];
  /** The rule does not fire if any of these is already in the beaker. */
  blockedBy?: string[];
  title: string;
  equation: string;
  observe: string;
  explain: string;
  effect: Effect;
};

export const RULES: Rule[] = [
  {
    id: "volcano",
    needs: ["vinegar", "soda"],
    title: "Sirka + soda",
    equation: "NaHCO₃ + CH₃COOH → CH₃COONa + H₂O + CO₂↑",
    observe: "Shiddatli koʻpiklanish, stakan biroz soviydi.",
    explain: "Kislota sodani parchalaydi va karbonat angidrid gazi ajraladi. Pufakchalar koʻpikni yuqoriga koʻtaradi. Reaksiya issiqlikni yutadi — shuning uchun harorat pasayadi.",
    effect: { gas: { seconds: 6, rate: 1 }, foam: { height: 0.3, color: "#fffaf0", seconds: 5 }, dT: -4, consumes: "soda" },
  },
  {
    id: "indicator",
    needs: ["naoh", "phph"],
    blockedBy: ["hcl"],
    title: "Ishqor + indikator",
    equation: "Fenolftalein + OH⁻ → pushti rang",
    observe: "Eritma toʻq pushti rangga kiradi.",
    explain: "Fenolftalein ishqoriy muhitda (pH > 8,2) pushti rangga kiradi. Demak, stakanda ishqor bor.",
    effect: { color: "#e8268f" },
  },
  {
    id: "neutralise",
    needs: ["naoh", "hcl"],
    title: "Neytrallanish",
    equation: "NaOH + HCl → NaCl + H₂O",
    observe: "Pushti rang yoʻqoladi, eritma iliydi.",
    explain: "Kislota va ishqor bir-birini neytrallaydi: osh tuzi va suv hosil boʻladi. Muhit neytral boʻlgani uchun indikator rangsizlanadi. Reaksiya issiqlik chiqaradi.",
    effect: { color: "#f3f8ff", dT: 7 },
  },
  {
    id: "copper",
    needs: ["cuso4", "naoh"],
    title: "Mis gidroksid choʻkmasi",
    equation: "CuSO₄ + 2NaOH → Cu(OH)₂↓ + Na₂SO₄",
    observe: "Havorang parchalar hosil boʻlib, tubga choʻkadi.",
    explain: "Eritmadagi mis ionlari gidroksid ionlari bilan birikib, suvda erimaydigan mis(II) gidroksidni hosil qiladi — bu choʻkma.",
    effect: { precipitate: { color: "#3f8fd8" }, color: "#b9dcf7" },
  },
  {
    id: "silver",
    needs: ["agno3", "nacl"],
    title: "Kumush xlorid choʻkmasi",
    equation: "AgNO₃ + NaCl → AgCl↓ + NaNO₃",
    observe: "Oq, sutsimon bulut paydo boʻlib, choʻkadi.",
    explain: "Kumush va xlorid ionlari uchrashganda erimaydigan kumush xlorid hosil boʻladi. Bu reaksiya suvda xlorid borligini aniqlash uchun ishlatiladi.",
    effect: { precipitate: { color: "#f4f4f2" }, color: "#eef0f2" },
  },
  {
    id: "magnesium",
    needs: ["mg", "hcl"],
    title: "Magniy + kislota",
    equation: "Mg + 2HCl → MgCl₂ + H₂↑",
    observe: "Lenta pufakchalar chiqarib eriydi, stakan qiziydi.",
    explain: "Magniy kislotadagi vodorodni siqib chiqaradi: vodorod gazi ajraladi, metall esa tuzga aylanib eriydi. Reaksiya ancha issiqlik chiqaradi.",
    effect: { gas: { seconds: 7, rate: 0.8 }, dT: 18, consumes: "mg" },
  },
  {
    id: "toothpaste",
    needs: ["h2o2", "ki"],
    title: "«Fil tish pastasi»",
    equation: "2H₂O₂ → 2H₂O + O₂↑  (KI — katalizator)",
    observe: "Ulkan koʻpik ustuni otilib chiqadi, issiq boʻladi.",
    explain: "Kaliy yodid vodorod peroksidning parchalanishini juda tezlashtiradi (katalizator). Ajralgan kislorod sovunli eritmani koʻpikka aylantiradi. Yod koʻpikni sargʻish qiladi.",
    effect: { gas: { seconds: 5, rate: 1 }, foam: { height: 0.95, color: "#fbe3a6", seconds: 4 }, dT: 25, color: "#f3d27a" },
  },
];

/** Guided experiments: bottles in order, ending with the rule they show. */
export const GUIDES = [
  { id: "volcano", title: "Vulqon", steps: ["soda", "vinegar"] },
  { id: "neutralise", title: "Rang sehri", steps: ["naoh", "phph", "hcl"] },
  { id: "copper", title: "Havorang choʻkma", steps: ["cuso4", "naoh"] },
  { id: "silver", title: "Oq bulut", steps: ["nacl", "agno3"] },
  { id: "magnesium", title: "Eriyotgan metall", steps: ["mg", "hcl"] },
  { id: "toothpaste", title: "Fil tish pastasi", steps: ["h2o2", "ki"] },
] as const;

/** Rules that become true after adding `id` to `contents` (which already includes it). */
export function newlyFired(contents: string[], fired: string[]) {
  const has = new Set(contents);
  return RULES.filter(
    (r) => !fired.includes(r.id) && r.needs.every((n) => has.has(n)) && !(r.blockedBy ?? []).some((b) => has.has(b)),
  );
}
