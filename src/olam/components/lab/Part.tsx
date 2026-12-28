import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { easing } from "maath";
import { Group, Mesh, MeshStandardMaterial, Vector3 } from "three";
import { useLab } from "@/lab/store";
import { primaryPart, registerPart } from "@/lab/registry";
import { useLesson } from "@/tutor/lesson";
import { labelAnchor } from "@/lab/anchor";
import { PartLabel } from "./PartLabel";
import { useTr } from "@/i18n";

type Fadeable = { mat: MeshStandardMaterial; baseOpacity: number; baseTransparent: boolean };

/** Eases each material toward the target opacity and highlight glow. */
function animateMaterials(list: Fadeable[], opacity: number, glow: number, dt: number) {
  for (const f of list) {
    easing.damp(f.mat, "opacity", f.baseOpacity * opacity, 0.25, dt);
    const needsTransparent = f.baseTransparent || f.mat.opacity < 0.99;
    if (f.mat.transparent !== needsTransparent) {
      f.mat.transparent = needsTransparent;
      f.mat.depthWrite = !needsTransparent;
      f.mat.needsUpdate = true;
    }
    f.mat.emissive.copy(f.mat.color);
    easing.damp(f.mat, "emissiveIntensity", glow, 0.2, dt);
  }
}
/**
 * A selectable piece of a model. Handles highlight, focus-dimming, the exploded
 * view and its label. Picking itself is done by <Picker>, which finds parts by
 * `userData.partId`. Parts that share an id act as one.
 */
export function Part({
  id,
  label,
  explode = [0, 0, 0],
  ghost = 1,
  backdrop = false,
  allLabels = true,
  hidden = false,
  labelToward,
  children,
}: {
  id: string;
  label: string;
  /** Exploded view: move by this offset. */
  explode?: [number, number, number];
  /** Below 1: see-through glass, and picks pass to what is inside (the heart wall while the blood shows). */
  ghost?: number;
  /** A large body others sit on (heart wall, cell membrane): picked only when nothing smaller is near. */
  backdrop?: boolean;
  /** Faded out and not pickable (e.g. another zoom level of the same model). */
  hidden?: boolean;
  /** Show this part's label when "all labels" is on. */
  allLabels?: boolean;
  /** Side of the part its label points at (default: away from the model's centre). */
  labelToward?: [number, number, number];
  children: ReactNode;
}) {
  const tr = useTr();
  const ref = useRef<Group>(null);
  const fadeables = useRef<Fadeable[]>([]);
  const startHidden = useRef(hidden);
  const toward = useRef(labelToward);
  const [anchor, setAnchor] = useState<Vector3 | null>(null);
  /** Only one copy of a repeated part (six mitochondria) shows the label. */
  const [primary, setPrimary] = useState(false);

  // Narrow selectors: a hover change re-renders only the two parts involved, not every part.
  const isSelected = useLab((s) => s.selected === id);
  const anySelected = useLab((s) => s.selected !== null);
  const isHovered = useLab((s) => s.hovered === id);
  const exploded = useLab((s) => s.exploded);
  const quiz = useLesson((s) => !!s.quiz);
  const showAll = useLab((s) => s.labels);

  const dimmed = anySelected && !isSelected;
  const target = useMemo(() => (exploded ? explode : [0, 0, 0]) as [number, number, number], [exploded, explode]);

  useEffect(() => {
    const g = ref.current!;
    const list: Fadeable[] = [];
    const seen = new Set<MeshStandardMaterial>();
    g.traverse((o) => {
      if (o instanceof Mesh && o.material instanceof MeshStandardMaterial && !seen.has(o.material)) {
        seen.add(o.material);
        o.material.emissiveIntensity = 0;
        // Recorded once per material: effects can run twice (dev), after a fade began.
        o.material.userData.base ??= { opacity: o.material.opacity, transparent: o.material.transparent };
        const base = o.material.userData.base as { opacity: number; transparent: boolean };
        list.push({ mat: o.material, baseOpacity: base.opacity, baseTransparent: base.transparent });
      }
    });
    fadeables.current = list;
    if (startHidden.current) for (const f of list) f.mat.opacity = 0; // no flash of a level that starts out of view
    setAnchor(labelAnchor(g, toward.current));
    const unregister = registerPart(id, g);
    setPrimary(primaryPart(id) === g);
    return unregister;
  }, [id]);

  useEffect(() => {
    const g = ref.current!;
    g.userData.partId = id;
    g.userData.backdrop = backdrop;
    g.userData.seeThrough = ghost < 0.6;
    g.userData.hidden = hidden;
  }, [id, backdrop, ghost, hidden]);

  useFrame((_, dt) => {
    const g = ref.current!;
    easing.damp3(g.position, target, 0.4, dt);
    const opacity = hidden ? 0 : dimmed ? Math.min(0.12, ghost) : ghost;
    // Hover is clearly brighter than rest, so you always see what a click will take.
    const glow = isHovered ? 0.34 : isSelected ? 0.22 : 0;
    animateMaterials(fadeables.current, opacity, glow, dt);
    g.visible = !hidden || (fadeables.current[0]?.mat.opacity ?? 0) > 0.01;
  });

  const showLabel = primary && !dimmed && !hidden && (isSelected || (isHovered && !quiz) || (showAll && allLabels));

  return (
    <group ref={ref}>
      {children}
      {/* Always mounted (only shown or hidden): mounting a label on every hover made the view stutter. */}
      {anchor && primary && <PartLabel at={anchor} label={tr(label)} strong={isSelected} show={showLabel} />}
    </group>
  );
}
