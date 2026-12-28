import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { easing } from "maath";
import type { BufferGeometry, Group } from "three";
import { useLab } from "@/lab/store";
import { useLesson } from "@/tutor/lesson";
import { Part } from "../../Part";
import { BASE_COLORS, buildHelix } from "./helix";
import { buildChromosome, buildFibre, buildNucleosomes } from "./packing";
import { levelOf, LEVELS, useDnaLevel } from "./levels";

/**
 * DNA from the molecule up to the chromosome, as one continuous zoom: going up a
 * level, the current structure shrinks into the next one, which grows in from
 * beyond the screen. Each level is ~5× the one before (the real steps are 5–50×).
 */
const STEP = 5;
let snap = false; // jump straight to a level (when a part list click needs another level)

function frame(groups: (Group | null)[], spin: Group | null, dt: number) {
  const level = useDnaLevel.getState().level; // read live, never from a stale closure
  const selected = !!useLab.getState().selected;
  groups.forEach((g, i) => {
    if (!g) return;
    const target = i === level ? 1 : i < level ? 1 / STEP : STEP;
    if (snap) g.scale.setScalar(target);
    else easing.damp3(g.scale, [target, target, target], 0.45, dt);
  });
  snap = false;
  if (spin && !selected) spin.rotation.y += dt * 0.2;
}

const Mat = ({ color, rough = 0.42, coat = 0.5 }: { color: string; rough?: number; coat?: number }) => (
  <meshPhysicalMaterial color={color} roughness={rough} clearcoat={coat} clearcoatRoughness={0.3} />
);
const M = ({ g, color, rough, coat }: { g: BufferGeometry; color: string; rough?: number; coat?: number }) => (
  <mesh geometry={g} castShadow receiveShadow>
    <Mat color={color} rough={rough} coat={coat} />
  </mesh>
);

export function DnaJourney() {
  const helix = useMemo(() => buildHelix(), []);
  const nuc = useMemo(() => buildNucleosomes(), []);
  const fibre = useMemo(() => buildFibre(), []);
  const chromo = useMemo(() => buildChromosome(), []);
  const level = useDnaLevel((s) => s.level);
  const selected = useLab((s) => s.selected);
  const g0 = useRef<Group>(null);
  const g1 = useRef<Group>(null);
  const g2 = useRef<Group>(null);
  const g3 = useRef<Group>(null);
  const spin = useRef<Group>(null);

  // Picking a part in the list that lives on another level takes you there.
  useEffect(() => {
    if (!selected) return;
    const l = levelOf(selected);
    if (l >= 0 && l !== useDnaLevel.getState().level) {
      snap = true;
      useDnaLevel.getState().setLevel(l);
    }
  }, [selected]);
  // The quiz can ask about any level, so show the one that holds the answer.
  const target = useLesson((s) => s.quiz?.target);
  useEffect(() => {
    if (target) useDnaLevel.getState().setLevel(levelOf(target));
  }, [target]);
  // Changing level lets go of a part that is no longer shown.
  useEffect(() => {
    const sel = useLab.getState().selected;
    if (sel && levelOf(sel) !== level) useLab.getState().select(null);
  }, [level]);
  useEffect(() => () => useDnaLevel.getState().setLevel(0), []);

  useFrame((_, dt) => frame([g0.current, g1.current, g2.current, g3.current], spin.current, dt));
  const off = (i: number) => level !== i;

  return (
    <group ref={spin} scale={0.78}>
      <group ref={g0}>
        <Part id="backbone" label="Shakar-fosfat zanjiri" hidden={off(0)}>
          <M g={helix.backbone} color="#9db3e0" rough={0.35} coat={0.8} />
        </Part>
        {(["A", "T", "G", "C"] as const).map((b) => (
          <Part key={b} id={`base-${b}`} label={LEVEL_NAMES[b]} hidden={off(0)}>
            <M g={helix.bases[b]} color={BASE_COLORS[b]} rough={0.5} />
          </Part>
        ))}
        <Part id="hbonds" label="Vodorod bogʻlar" hidden={off(0)} allLabels={false}>
          <M g={helix.bonds} color="#f4f6fb" rough={0.3} />
        </Part>
      </group>
      <group ref={g1} scale={STEP}>
        <Part id="histones" label="Giston oqsillari" hidden={off(1)}>
          <M g={nuc.histones} color="#f4b06a" rough={0.6} coat={0.2} />
        </Part>
        <Part id="wrapped-dna" label="DNK ipi" hidden={off(1)}>
          <M g={nuc.strand} color="#4f7fe8" rough={0.35} coat={0.7} />
        </Part>
      </group>
      <group ref={g2} scale={STEP}>
        <Part id="chromatin" label="Xromatin tolasi" hidden={off(2)}>
          <M g={fibre.beads} color="#f2b27a" rough={0.6} coat={0.2} />
          <M g={fibre.strand} color="#4f7fe8" rough={0.35} coat={0.6} />
        </Part>
      </group>
      <group ref={g3} scale={STEP}>
        <Part id="chromatids" label="Xromatidalar" hidden={off(3)}>
          <M g={chromo.chromatids} color="#a283ee" rough={0.65} coat={0.15} />
        </Part>
        <Part id="centromere" label="Sentromera" hidden={off(3)}>
          <M g={chromo.centromere} color="#e86f8f" rough={0.5} />
        </Part>
        <Part id="telomeres" label="Telomeralar" hidden={off(3)}>
          <M g={chromo.telomeres} color="#c3b4ee" rough={0.5} />
        </Part>
      </group>
    </group>
  );
}

const LEVEL_NAMES: Record<string, string> = { A: "Adenin", T: "Timin", G: "Guanin", C: "Sitozin" };
export { LEVELS };
