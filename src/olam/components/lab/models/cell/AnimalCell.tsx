import { useMemo } from "react";
import { Part } from "../../Part";
import { Spread } from "../../Spread";
import { cytoplasmGeometry, membraneGeometry, onFloor, proteinGeometry } from "./body";
import { golgiGeometry, roughErGeometry, smoothErGeometry } from "./membranes";
import { chromatinGeometry, envelopeGeometry, NUCLEUS, nucleolusGeometry } from "./nucleus";
import { centriolesGeometry, cytoskeletonGeometry, lysosomeGeometries, mitochondrionGeometry, ribosomesGeometry } from "./organelles";
import { useSecretion } from "./secretion";
import { Secretion } from "./SecretionRoute";
import { Tissue } from "./Tissue";

type V3 = [number, number, number];

const MITOCHONDRIA = [
  { x: 0.9, z: 0.55, turn: -0.5, open: true },
  { x: -0.12, z: 0.98, turn: 0.12, open: true },
  { x: 1.32, z: -0.02, turn: 1.35, open: true },
  { x: 0.42, z: -1.12, turn: -0.15, open: false },
  { x: 0.56, z: 1.0, turn: 0.4, open: false },
];
const LYSOSOMES = [
  { x: 0.3, z: 0.7 },
  { x: -0.62, z: 1.06 },
  { x: 1.32, z: 0.42 },
  { x: -1.32, z: 0.18 },
  { x: 0.3, z: -0.78 },
];
const CENTROSOME = onFloor(0.48, 0.2, 0.02);

/** Free ribosomes keep off the larger organelles. */
const blocked = (x: number, z: number) => {
  const d = Math.hypot(x - NUCLEUS.x, z - NUCLEUS.z);
  if (d < 0.66 || (d < 1.1 && (x < -0.5 || z < -0.4) && x < 0.1 && z < 0.45)) return true;
  if (Math.hypot(x - 0.84, z + 0.5) < 0.42 || Math.hypot(x + 0.88, z - 0.62) < 0.36) return true;
  return MITOCHONDRIA.some((m) => Math.hypot(x - m.x, z - m.z) < 0.27) || LYSOSOMES.some((l) => Math.hypot(x - l.x, z - l.z) < 0.12);
};

/**
 * Exploded view: organelles leave the cell and line up on both sides of it, none
 * over another. `to` moves something whose middle is at (x, z) to a place on that sheet.
 */
const to = (x: number, z: number, px: number, pz: number): V3 => [px - x, 0.1, pz - z];
const MITO_PLACES = [[2.35, -0.62], [3.1, -0.62], [2.35, 0.1], [3.1, 0.1], [2.75, 0.72]];
const LYSO_PLACES = [[2.92, 1.4], [3.2, 1.4], [3.48, 1.4], [3.06, 1.68], [3.34, 1.68]];

const REST = { scale: 0.94, position: [-0.05, 0.12, 0] as V3 };
const APART = { scale: 0.76, position: [-0.24, 0.05, 0] as V3 };

function Lysosome({ x, z, seed }: { x: number; z: number; seed: number }) {
  const { shell, grains } = useMemo(() => lysosomeGeometries(seed), [seed]);
  return (
    <group position={onFloor(x, z, 0.055)}>
      <mesh geometry={grains}>
        <meshPhysicalMaterial color="#187a52" roughness={0.6} />
      </mesh>
      <mesh geometry={shell} castShadow>
        <meshPhysicalMaterial color="#5ecb8f" transparent opacity={0.55} roughness={0.2} clearcoat={1} clearcoatRoughness={0.15} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Mitochondrion({ x, z, turn, open, seed }: { x: number; z: number; turn: number; open: boolean; seed: number }) {
  const geometry = useMemo(() => mitochondrionGeometry(seed, open), [seed, open]);
  return (
    <group position={onFloor(x, z, 0.045)} rotation-y={turn}>
      <Tissue geometry={geometry} />
    </group>
  );
}

/** Animal cell sliced flat, like a textbook plate: cytoplasm fills it and every organelle sits in place. */
export function AnimalCell() {
  const g = useMemo(
    () => ({
      membrane: membraneGeometry(),
      proteins: proteinGeometry(),
      cytoplasm: cytoplasmGeometry(),
      envelope: envelopeGeometry(),
      chromatin: chromatinGeometry(),
      nucleolus: nucleolusGeometry(),
      roughEr: roughErGeometry(),
      smoothEr: smoothErGeometry(),
      golgi: golgiGeometry(),
      ribosomes: ribosomesGeometry(blocked),
      cytoskeleton: cytoskeletonGeometry(CENTROSOME),
      centrioles: centriolesGeometry(CENTROSOME),
    }),
    [],
  );

  // While a protein travels, whatever is not on its way steps back.
  const aside = useSecretion((s) => s.on) ? 0.22 : 1;

  return (
    // Tilted so the cut face looks at the class.
    <Spread rest={REST} apart={APART}>
      <group rotation-x={0.98}>
      <Part id="membrane" label="Hujayra membranasi" labelToward={[-0.8, 0.5, -0.7]} backdrop>
        <Tissue geometry={g.membrane} gloss={0.6} />
        <Tissue geometry={g.proteins} />
      </Part>
      <Part id="cytoplasm" label="Sitoplazma" labelToward={[0.1, 0, 1]} backdrop>
        <Tissue geometry={g.cytoplasm} gloss={0.25} />
      </Part>

      <group position={NUCLEUS}>
        <Part id="nucleus" ghost={aside} label="Yadro" labelToward={[-0.3, 1, -0.2]} explode={to(-0.23, -0.1, -2.75, 0.62)}>
          <Tissue geometry={g.envelope} />
          <Tissue geometry={g.chromatin} />
        </Part>
        <Part id="nucleolus" ghost={aside} label="Yadrocha" explode={to(-0.22, -0.1, -3.65, 0.62)}>
          <Tissue geometry={g.nucleolus} />
        </Part>
      </group>

      <Part id="er" label="Donador endoplazmatik toʻr" explode={to(-0.6, -0.24, -2.75, -1.35)}>
        <Tissue geometry={g.roughEr} />
      </Part>
      <Part id="smooth_er" ghost={aside} label="Silliq endoplazmatik toʻr" explode={to(-0.87, 0.62, -2.7, 1.75)}>
        <Tissue geometry={g.smoothEr} />
      </Part>
      <Part id="golgi" label="Golji majmuasi" explode={to(0.75, -0.6, 2.7, -1.6)}>
        <Tissue geometry={g.golgi} />
      </Part>

      {MITOCHONDRIA.map((m, i) => (
        <Part key={i} id="mitochondria" ghost={aside} label="Mitoxondriya" explode={to(m.x, m.z, MITO_PLACES[i][0], MITO_PLACES[i][1])}>
          <Mitochondrion {...m} seed={i + 1} />
        </Part>
      ))}
      {LYSOSOMES.map((l, i) => (
        <Part key={i} id="lysosomes" ghost={aside} label="Lizosoma" explode={to(l.x, l.z, LYSO_PLACES[i][0], LYSO_PLACES[i][1])}>
          <Lysosome {...l} seed={i * 7 + 3} />
        </Part>
      ))}

      <Part id="ribosomes" label="Ribosomalar" explode={[0, 0.5, 0]}>
        <Tissue geometry={g.ribosomes} />
      </Part>
      <Part id="cytoskeleton" ghost={aside} label="Hujayra skeleti" labelToward={[1, 0, -0.35]} explode={[0, 0.2, 0]}>
        <Tissue geometry={g.cytoskeleton} />
      </Part>
      <Part id="centrioles" ghost={aside} label="Sentriolalar" explode={to(0.58, 0.21, 2.35, 1.5)}>
        <Tissue geometry={g.centrioles} />
      </Part>
      <Secretion />
      </group>
    </Spread>
  );
}
