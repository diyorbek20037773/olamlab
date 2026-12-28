import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshPhysicalMaterial, Quaternion, SphereGeometry, Vector3 } from "three";
import type { Reaction } from "@/chem/reactions";
import { element } from "@/chem/elements";
import { symbolMaterial } from "@/chem/symbolSprite";
import { perpendicular, span, stickOffsets } from "@/chem/geometry";
import { atomAt, newBond, oldBond, planMotion, type Plan } from "@/chem/motion";
import { useChem } from "@/chem/store";
import { useLab } from "@/lab/store";
import { ReactionFx } from "./ReactionFx";

const DURATION = 11; // seconds for the full reaction
const STICK = new CylinderGeometry(1, 1, 1, 18);
const noRaycast = () => {};
/** Share of the view width left free by the info panel. */
const FREE_WIDTH = 0.6;

/** Half of one stick of one bond, coloured like the atom at its end. */
type Half = { a: number; b: number; offset: number; radius: number; old: boolean };
type Rig = {
  plan: Plan;
  pos: Vector3[];
  halves: Half[];
  /** Bond slots (one per electron pair): the two atoms and the pair's sideways offset. */
  slots0: Half[];
  slots1: Half[];
  atoms: (Group | null)[];
  sticks: (Mesh | null)[];
};

const mid = new Vector3();
const side = new Vector3();
const dir = new Vector3();
const e0 = new Vector3();
const e1 = new Vector3();
const free = new Vector3();
const M = new Matrix4();
const Q = new Quaternion();
const S = new Vector3();

function drawBodies(rig: Rig, p: number, t: number) {
  rig.plan.atoms.forEach((a, i) => {
    atomAt(a, p, t, rig.pos[i]);
    rig.atoms[i]?.position.copy(rig.pos[i]);
  });
  const hold = { old: oldBond(p), fresh: newBond(p) };
  rig.halves.forEach((h, i) => {
    const mesh = rig.sticks[i];
    if (!mesh) return;
    const k = h.old ? hold.old : hold.fresh;
    mesh.visible = k > 0.01;
    if (!mesh.visible) return;
    const a = rig.pos[h.a];
    const b = rig.pos[h.b];
    const shift = side.copy(perpendicular(a, b)).multiplyScalar(h.offset);
    // The half reaches from its atom toward the middle: a breaking bond pulls apart there, a new one closes.
    mid.copy(a).lerp(b, 0.5 * (0.45 + 0.55 * k));
    const s = span(e0.copy(a).add(shift), e1.copy(mid).add(shift));
    mesh.position.copy(s.position);
    mesh.quaternion.copy(s.quaternion);
    mesh.scale.set(h.radius * (0.35 + 0.65 * k), s.length, h.radius * (0.35 + 0.65 * k));
  });
}

/** An electron of a shared pair circles its bond; between bonds it circles its own atom. */
function inBond(rig: Rig, slot: Half, second: number, t: number, phase: number, out: Vector3) {
  const a = rig.pos[slot.a];
  const b = rig.pos[slot.b];
  dir.copy(b).sub(a).normalize();
  side.copy(perpendicular(a, b));
  out.copy(a).lerp(b, 0.5).addScaledVector(side, slot.offset * 1.4);
  const angle = t * 3.2 + phase + second * Math.PI;
  const r = 0.15;
  out.addScaledVector(side, Math.cos(angle) * r).addScaledVector(side.cross(dir), Math.sin(angle) * r);
}

function drawElectrons(mesh: InstancedMesh, rig: Rig, p: number, t: number) {
  const k0 = oldBond(p);
  const k1 = newBond(p);
  rig.plan.electrons.forEach((e, i) => {
    inBond(rig, rig.slots0[e.slot0], e.side, t, e.slot0, e0);
    inBond(rig, rig.slots1[e.slot1], e.side, t, e.slot1, e1);
    const angle = t * 4 + i * 2.4;
    free.set(Math.cos(angle), Math.sin(angle) * Math.cos(i), Math.sin(angle) * Math.sin(i)).multiplyScalar(0.62).add(rig.pos[e.atom]);
    free.lerp(e0, k0).lerp(e1, k1);
    mesh.setMatrixAt(i, M.compose(free, Q, S.setScalar(1)));
  });
  mesh.instanceMatrix.needsUpdate = true;
}

function advance(dt: number) {
  const chem = useChem.getState();
  if (chem.playing) chem.setProgress(Math.min(1, chem.progress + Math.min(dt, 0.05) / DURATION));
  return useChem.getState().progress;
}

/** Plays a reaction: molecules collide, bonds break, atoms and electrons regroup, new bonds form. */
export function ReactionView({ reaction }: { reaction: Reaction }) {
  const labels = useLab((s) => s.labels);
  const atoms = useRef<(Group | null)[]>([]);
  const sticks = useRef<(Mesh | null)[]>([]);
  const electrons = useRef<InstancedMesh>(null);

  const looks = useMemo(
    () =>
      Object.fromEntries(
        [...new Set(reaction.atoms.map((a) => a.el))].map((el) => {
          const { color, radius } = element(el);
          return [
            el,
            {
              geometry: new SphereGeometry(radius, 48, 48),
              ball: new MeshPhysicalMaterial({ color, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 }),
              stick: new MeshPhysicalMaterial({ color, roughness: 0.4, clearcoat: 0.6 }),
            },
          ];
        }),
      ),
    [reaction],
  );

  const rig = useMemo(() => {
    const slots = (bonds: Reaction["before"], old: boolean): Half[] =>
      bonds.flatMap(([a, b, order]) => stickOffsets(order).map((s) => ({ a, b, ...s, old })));
    const slots0 = slots(reaction.before, true);
    const slots1 = slots(reaction.after, false);
    // Seen from b, "perpendicular" points the other way, so its half needs the opposite offset.
    const halves = [...slots0, ...slots1].flatMap((s) => [s, { ...s, a: s.b, b: s.a, offset: -s.offset }]);
    return { plan: planMotion(reaction), pos: reaction.atoms.map(() => new Vector3()), slots0, slots1, halves };
  }, [reaction]);

  // Fit the whole reaction (before and after) into the free part of the view, whatever the screen shape.
  const viewport = useThree((s) => s.viewport);
  const scale = useMemo(() => {
    const all = reaction.atoms.flatMap((a) => [a.from, a.to]);
    const w = 2 * Math.max(...all.map((v) => Math.abs(v[0]))) + 1.1;
    const h = 2 * Math.max(...all.map((v) => Math.abs(v[1]))) + 1.6;
    return Math.min(0.72, (viewport.width * FREE_WIDTH) / w, (viewport.height * 0.8) / h);
  }, [reaction, viewport.width, viewport.height]);

  useFrame(({ clock }, dt) => {
    const p = advance(dt);
    const t = clock.elapsedTime;
    const live = { ...rig, atoms: atoms.current, sticks: sticks.current };
    drawBodies(live, p, t);
    if (electrons.current) drawElectrons(electrons.current, live, p, t);
  });

  return (
    <group scale={scale}>
      {reaction.atoms.map((a, i) => (
        <group key={i} ref={(g) => void (atoms.current[i] = g)} position={a.from}>
          <mesh geometry={looks[a.el].geometry} material={looks[a.el].ball} castShadow />
          {labels && <sprite material={symbolMaterial(a.el)} scale={0.42} renderOrder={20} raycast={noRaycast} />}
        </group>
      ))}
      {rig.halves.map((h, i) => (
        <mesh key={i} ref={(m) => void (sticks.current[i] = m)} geometry={STICK} material={looks[reaction.atoms[h.a].el].stick} castShadow />
      ))}
      <instancedMesh key={reaction.id} ref={electrons} args={[undefined, undefined, rig.plan.electrons.length]} raycast={noRaycast} frustumCulled={false}>
        <sphereGeometry args={[0.052, 14, 10]} />
        <meshBasicMaterial color="#1f6bff" toneMapped={false} />
      </instancedMesh>
      <ReactionFx deltaH={reaction.deltaH} />
    </group>
  );
}
