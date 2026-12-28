import { useMemo } from "react";
import { Part } from "../../Part";
import { Spread } from "../../Spread";
import { golgiGeometry, roughErGeometry } from "../cell/membranes";
import { chromatinGeometry, envelopeGeometry, NUCLEUS, nucleolusGeometry } from "../cell/nucleus";
import { mitochondrionGeometry } from "../cell/organelles";
import { Tissue } from "../cell/Tissue";
import { cytoplasmGeometry, membraneGeometry, onFloor, VACUOLE, vacuoleGeometry, wallGeometry } from "./body";
import { chloroplastGeometry } from "./chloroplast";

type V3 = [number, number, number];
type Place = { x: number; z: number; turn: number; open: boolean };

const CHLOROPLASTS: Place[] = [
  { x: -0.18, z: 0.9, turn: 0.06, open: true },
  { x: 0.55, z: 0.92, turn: -0.05, open: true },
  { x: 1.25, z: 0.86, turn: 0.25, open: false },
  { x: 1.43, z: -0.05, turn: 1.5, open: true },
  { x: 1.12, z: -0.82, turn: -0.2, open: true },
  { x: 0.4, z: -0.86, turn: 0.04, open: false },
  { x: -1.22, z: 0.84, turn: 0.3, open: false },
];
const MITOCHONDRIA: Place[] = [
  { x: -0.7, z: 0.88, turn: 0.5, open: true },
  { x: -0.78, z: 0.36, turn: -1.1, open: true },
  { x: -0.25, z: -0.95, turn: 0.15, open: true },
];
const CORE = 0.56;
const NUCLEUS_AT = onFloor(-1.02, -0.36, 0.05);
const GOLGI_AT = onFloor(-1.3, 0.42, 0);

/** Exploded view: move something whose middle is at (x, z) to a place on the sheet around the box. */
const to = (x: number, z: number, px: number, pz: number): V3 => [px - x, 0.1, pz - z];
const CHLORO_PLACES = [[2.4, -1.5], [3.1, -1.5], [2.4, -1.0], [3.1, -1.0], [2.4, -0.5], [3.1, -0.5], [2.75, -0.02]];
const MITO_PLACES = [[-2.5, 1.35], [-3.1, 1.35], [-3.7, 1.35]];

const REST = { scale: 0.9, position: [-0.02, 0.1, 0] as V3 };
const APART = { scale: 0.68, position: [-0.12, 0.05, 0] as V3 };

function Organelle({ at, make, seed, scale = 1 }: { at: Place; make: (seed: number, open: boolean) => ReturnType<typeof chloroplastGeometry>; seed: number; scale?: number }) {
  const geometry = useMemo(() => make(seed, at.open), [make, seed, at.open]);
  return (
    <group position={onFloor(at.x, at.z, 0.05)} rotation-y={at.turn} scale={scale}>
      <Tissue geometry={geometry} />
    </group>
  );
}

/** Plant cell with its lid off: wall, chloroplasts and the great central vacuole, beside what it shares with an animal cell. */
export function PlantCell() {
  const g = useMemo(
    () => ({
      wall: wallGeometry(),
      membrane: membraneGeometry(),
      cytoplasm: cytoplasmGeometry(),
      vacuole: vacuoleGeometry(),
      envelope: envelopeGeometry(),
      chromatin: chromatinGeometry(),
      nucleolus: nucleolusGeometry(),
      er: roughErGeometry().translate(-NUCLEUS.x, -NUCLEUS.y, -NUCLEUS.z),
      golgi: golgiGeometry().translate(-0.84, 0, 0.62),
    }),
    [],
  );
  return (
    <Spread rest={REST} apart={APART}>
      <group rotation-x={0.98}>
        <Part id="cell_wall" label="Hujayra devori" labelToward={[-0.7, 0.5, -0.8]} backdrop>
          <Tissue geometry={g.wall} gloss={0.2} />
        </Part>
        <Part id="membrane" label="Hujayra membranasi" labelToward={[1, 0.3, 0.6]} backdrop>
          <Tissue geometry={g.membrane} gloss={0.6} />
        </Part>
        <Part id="cytoplasm" label="Sitoplazma" labelToward={[-0.2, 0, 1]} backdrop>
          <Tissue geometry={g.cytoplasm} gloss={0.25} />
        </Part>
        <Part id="vacuole" label="Markaziy vakuola" explode={to(VACUOLE.x, VACUOLE.z, 3.0, 1.12)}>
          <mesh geometry={g.vacuole} position={onFloor(VACUOLE.x, VACUOLE.z, 0.09)} castShadow>
            <meshPhysicalMaterial color="#6fb4ee" transparent opacity={0.6} roughness={0.28} clearcoat={0.8} clearcoatRoughness={0.3} sheen={0.8} sheenRoughness={0.4} sheenColor="#e6f5ff" />
          </mesh>
        </Part>
        <Part id="nucleus" label="Yadro" explode={to(NUCLEUS_AT.x, NUCLEUS_AT.z, -2.75, 0.45)}>
          <group position={NUCLEUS_AT} scale={CORE}>
            <Tissue geometry={g.envelope} />
            <Tissue geometry={g.chromatin} />
            <Tissue geometry={g.nucleolus} />
          </group>
        </Part>
        <Part id="er" label="Endoplazmatik toʻr" explode={to(NUCLEUS_AT.x - 0.2, NUCLEUS_AT.z, -2.75, -0.95)}>
          <group position={NUCLEUS_AT} scale={CORE}>
            <Tissue geometry={g.er} />
          </group>
        </Part>
        <Part id="golgi" label="Golji majmuasi" explode={to(GOLGI_AT.x, GOLGI_AT.z, -3.75, 0.4)}>
          <group position={GOLGI_AT} rotation-y={1.5} scale={0.56}>
            <Tissue geometry={g.golgi} />
          </group>
        </Part>
        {CHLOROPLASTS.map((c, i) => (
          <Part key={i} id="chloroplasts" label="Xloroplast" explode={to(c.x, c.z, CHLORO_PLACES[i][0], CHLORO_PLACES[i][1])}>
            <Organelle at={c} make={chloroplastGeometry} seed={i + 1} />
          </Part>
        ))}
        {MITOCHONDRIA.map((m, i) => (
          <Part key={i} id="mitochondria" label="Mitoxondriya" explode={to(m.x, m.z, MITO_PLACES[i][0], MITO_PLACES[i][1])}>
            <Organelle at={m} make={mitochondrionGeometry} seed={i + 1} scale={0.72} />
          </Part>
        ))}
      </group>
    </Spread>
  );
}
