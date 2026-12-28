export type Atom = { el: string; p: [number, number, number] };
export type Bond = { a: number; b: number; order: number };
export type Structure = { atoms: Atom[]; bonds: Bond[] };

/** Parses an MDL V2000 molfile / SDF record (as served by PubChem). */
export function parseSdf(sdf: string): Structure {
  const lines = sdf.split("\n");
  const counts = lines[3];
  const nAtoms = parseInt(counts.slice(0, 3), 10);
  const nBonds = parseInt(counts.slice(3, 6), 10);

  const atoms: Atom[] = [];
  for (let i = 0; i < nAtoms; i++) {
    const l = lines[4 + i];
    atoms.push({
      p: [parseFloat(l.slice(0, 10)), parseFloat(l.slice(10, 20)), parseFloat(l.slice(20, 30))],
      el: l.slice(31, 34).trim(),
    });
  }

  const bonds: Bond[] = [];
  for (let i = 0; i < nBonds; i++) {
    const l = lines[4 + nAtoms + i];
    bonds.push({
      a: parseInt(l.slice(0, 3), 10) - 1,
      b: parseInt(l.slice(3, 6), 10) - 1,
      order: parseInt(l.slice(6, 9), 10),
    });
  }
  return { atoms, bonds };
}
