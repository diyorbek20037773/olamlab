import data from "@/content/molecules.json";
import { translate, type Lang } from "@/i18n";

export type MoleculeRecord = {
  id: string;
  /** Uzbek name. */
  uz: string;
  en: string;
  cid: number;
  formula: string;
  weight: number;
  sdf: string;
};

export const LIBRARY = data as MoleculeRecord[];

export const FEATURED = ["water", "methane", "ammonia", "carbon-dioxide", "ethanol", "glucose", "benzene", "caffeine"];

/** The molecule's name in the class's language. */
export const moleculeName = (m: MoleculeRecord, lang: Lang) => (lang === "en" ? m.en.charAt(0).toUpperCase() + m.en.slice(1) : translate(lang, m.uz));

const norm = (s: string) => s.toLowerCase().replace(/[ʻʼ'‘’`]/g, "").replace(/\s+/g, " ").trim();

/** Library matches for a typed query: exact names and formulas first, then prefixes. */
export function searchLibrary(query: string, limit = 6): MoleculeRecord[] {
  const q = norm(query);
  if (!q) return [];
  const scored = LIBRARY.map((m) => {
    const keys = [norm(m.uz), norm(m.en), norm(translate("ru", m.uz)), m.formula.toLowerCase()];
    const score = keys.some((k) => k === q) ? 0 : keys.some((k) => k.startsWith(q)) ? 1 : keys.some((k) => k.includes(q)) ? 2 : 9;
    return { m, score };
  });
  return scored
    .filter((s) => s.score < 9)
    .sort((a, b) => a.score - b.score)
    .slice(0, limit)
    .map((s) => s.m);
}

/** "C6H12O6" → "C₆H₁₂O₆" */
export function prettyFormula(formula: string) {
  return formula.replace(/\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[Number(d)]);
}
