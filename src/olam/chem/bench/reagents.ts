/** Bottles on the bench shelf. Colours are what the liquid looks like in the beaker. */
export type Reagent = {
  id: string;
  name: string;
  formula: string;
  kind: "liquid" | "solid";
  /** Fraction of the beaker a pour adds (liquids). Indicators add a few drops. */
  amount: number;
  color: string;
  /** Glass tint of the bottle itself. */
  glass: string;
  hazard?: "Oʻyuvchi" | "Oksidlovchi" | "Ehtiyot boʻling";
};

export const REAGENTS: Reagent[] = [
  { id: "vinegar", name: "Sirka", formula: "CH₃COOH", kind: "liquid", amount: 0.24, color: "#fbf6e6", glass: "#e9dcb6" },
  { id: "soda", name: "Ichimlik sodasi", formula: "NaHCO₃", kind: "solid", amount: 0, color: "#ffffff", glass: "#e7e9ee" },
  { id: "hcl", name: "Xlorid kislota", formula: "HCl", kind: "liquid", amount: 0.2, color: "#f3f8ff", glass: "#cfe0f7", hazard: "Oʻyuvchi" },
  { id: "naoh", name: "Natriy gidroksid", formula: "NaOH", kind: "liquid", amount: 0.2, color: "#f3f8ff", glass: "#d9d2f3", hazard: "Oʻyuvchi" },
  { id: "phph", name: "Fenolftalein", formula: "Indikator", kind: "liquid", amount: 0.03, color: "#f6f8ff", glass: "#f2c6dc" },
  { id: "cuso4", name: "Mis(II) sulfat", formula: "CuSO₄", kind: "liquid", amount: 0.2, color: "#2f8de4", glass: "#8cc3f2", hazard: "Ehtiyot boʻling" },
  { id: "agno3", name: "Kumush nitrat", formula: "AgNO₃", kind: "liquid", amount: 0.2, color: "#f5f7fb", glass: "#7a5a3a", hazard: "Ehtiyot boʻling" },
  { id: "nacl", name: "Osh tuzi eritmasi", formula: "NaCl", kind: "liquid", amount: 0.2, color: "#f5f9ff", glass: "#d6e8ee" },
  { id: "mg", name: "Magniy lentasi", formula: "Mg", kind: "solid", amount: 0, color: "#c7ccd4", glass: "#e3e5ea" },
  { id: "h2o2", name: "Vodorod peroksid + sovun", formula: "H₂O₂", kind: "liquid", amount: 0.22, color: "#f2fbff", glass: "#bfe3d6", hazard: "Oksidlovchi" },
  { id: "ki", name: "Kaliy yodid", formula: "KI", kind: "liquid", amount: 0.06, color: "#fdf6e3", glass: "#ead8a8" },
];

export const reagent = (id: string) => REAGENTS.find((r) => r.id === id)!;
