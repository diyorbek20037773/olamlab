export type ElementInfo = {
  /** Uzbek name. */
  name: string;
  color: string;
  /** Ball radius in ångströms (ball-and-stick scale, not real atomic size). */
  radius: number;
  summary: string;
};

// Colours follow the CPK convention students see in textbooks, tuned to the UI palette.
const ELEMENTS: Record<string, ElementInfo> = {
  H: { name: "Vodorod", color: "#f2f2f5", radius: 0.27, summary: "Eng yengil element. Bitta elektroni bor, shuning uchun faqat bitta bogʻ hosil qiladi." },
  C: { name: "Uglerod", color: "#4a4e57", radius: 0.4, summary: "Organik moddalarning asosi. Toʻrtta bogʻ hosil qiladi va uzun zanjir hamda halqalar quradi." },
  N: { name: "Azot", color: "#3b6cf6", radius: 0.38, summary: "Odatda uchta bogʻ hosil qiladi. Oqsillar, DNK va ammiak tarkibida bor." },
  O: { name: "Kislorod", color: "#ff3b30", radius: 0.37, summary: "Elektronlarni kuchli tortadi va odatda ikkita bogʻ hosil qiladi. Nafas olish va yonish uchun zarur." },
  S: { name: "Oltingugurt", color: "#ffcc00", radius: 0.48, summary: "Sariq rangli nometall. Sulfat kislota va baʼzi oqsillar tarkibida uchraydi." },
  P: { name: "Fosfor", color: "#ff9500", radius: 0.46, summary: "DNK va ATF tarkibidagi muhim element." },
  Cl: { name: "Xlor", color: "#34c759", radius: 0.46, summary: "Faol nometall. Bitta bogʻ hosil qiladi; osh tuzi va xlorid kislota tarkibida bor." },
  F: { name: "Ftor", color: "#30d158", radius: 0.34, summary: "Eng faol nometall — elektronlarni hammadan kuchli tortadi." },
  Na: { name: "Natriy", color: "#af52de", radius: 0.5, summary: "Faol ishqoriy metall. Osh tuzi tarkibida bor." },
};

const FALLBACK: ElementInfo = { name: "Atom", color: "#c7c7cc", radius: 0.42, summary: "Kimyoviy element atomi." };

export function element(symbol: string): ElementInfo {
  return ELEMENTS[symbol] ?? { ...FALLBACK, name: symbol };
}
