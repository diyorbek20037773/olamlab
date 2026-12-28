import { create } from "zustand";
import { en } from "./en";
import { ru } from "./ru";

/** Uzbek is the language everything is written in; the other two are looked up by the Uzbek text. */
export type Lang = "uz" | "ru" | "en";
export const LANGS: { id: Lang; label: string; name: string }[] = [
  { id: "uz", label: "UZ", name: "Oʻzbekcha" },
  { id: "ru", label: "RU", name: "Русский" },
  { id: "en", label: "EN", name: "English" },
];
const DICTIONARY: Record<Exclude<Lang, "uz">, Record<string, string>> = { ru, en };
const KEY = "olamlab.lang";

export const useLang = create<{ lang: Lang }>(() => ({ lang: "uz" }));

export function setLang(lang: Lang) {
  useLang.setState({ lang });
  document.documentElement.lang = lang;
  localStorage.setItem(KEY, lang);
}

/** The language picked last time; read after the page is up, since the server always sends Uzbek. */
export function restoreLang() {
  const saved = localStorage.getItem(KEY);
  if (LANGS.some((l) => l.id === saved)) setLang(saved as Lang);
}

const missing = new Set<string>();
if (import.meta.env.DEV && typeof window !== "undefined") Object.assign(window, { __missing: missing, __setLang: setLang });

/** `{0}`, `{1}` in the text are filled with the values that follow. */
export function translate(lang: Lang, uz: string, ...values: (string | number)[]): string {
  let text = uz;
  if (lang !== "uz") {
    const found = DICTIONARY[lang][uz];
    if (found) text = found;
    else if (/\p{L}{2}/u.test(uz)) missing.add(uz);
  }
  return values.length ? text.replace(/\{(\d)\}/g, (_, i) => String(values[Number(i)])) : text;
}

/** For code outside components: the language as it is right now. */
export const tr = (uz: string, ...values: (string | number)[]) => translate(useLang.getState().lang, uz, ...values);

/** A text on its own, for places that are not inside a component. */
export function T({ children }: { children: string }) {
  return useTr()(children);
}

/** For components: redraws them when the language changes. */
export function useTr() {
  const lang = useLang((s) => s.lang);
  return (uz: string, ...values: (string | number)[]) => translate(lang, uz, ...values);
}
