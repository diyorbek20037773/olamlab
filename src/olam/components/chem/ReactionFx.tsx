import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, Color, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Quaternion, Vector3 } from "three";
import { rng } from "@/components/lab/models/cell/shapes";
import { MARK, seg, smooth } from "@/chem/motion";
import { useChem } from "@/chem/store";

const M = new Matrix4();
const Q = new Quaternion();
const P = new Vector3();
const S = new Vector3();
const noRaycast = () => {};

/** Soft round light, painted once: strong centre fading to nothing. */
function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.5)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}

type Spark = { dir: Vector3; reach: number; size: number; late: number };

const HOT = ["#ff7a1a", "#ffb020", "#ff4b2b"];
const COLD = ["#3b82ff", "#6aa8ff", "#2456e6"];

function sparks(n: number, seed: number): Spark[] {
  const rand = rng(seed);
  return Array.from({ length: n }, () => {
    const z = rand() * 2 - 1;
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(1 - z * z);
    return { dir: new Vector3(r * Math.cos(a), r * Math.sin(a), z), reach: 1.4 + rand() * 2.4, size: 0.4 + rand(), late: rand() * 0.35 };
  });
}

/** Energy in (blue, flying to the bonds as they break) and out (orange, thrown off as new bonds form). */
function draw(mesh: InstancedMesh, list: Spark[], p: number, energyIn: number, energyOut: number) {
  const half = list.length / 2;
  list.forEach((s, i) => {
    const incoming = i < half;
    const share = (incoming ? i : i - half) / half;
    const [from, to] = incoming ? [MARK.hit - 0.06, MARK.broken] : [MARK.meet + 0.01, 0.98];
    const k = seg(p, from + s.late * (to - from), to);
    const on = share < (incoming ? energyIn : energyOut) && k > 0 && k < 1;
    const d = incoming ? 0.35 + s.reach * 1.2 * (1 - smooth(k)) : 0.3 + s.reach * (1 - (1 - k) ** 2.4);
    P.copy(s.dir).multiplyScalar(d);
    mesh.setMatrixAt(i, M.compose(P, Q, S.setScalar(on ? s.size * Math.sin(Math.PI * k) ** 0.6 : 0)));
  });
  mesh.instanceMatrix.needsUpdate = true;
}

function ring(mesh: Mesh, k: number, reach: number, strength: number) {
  mesh.visible = k > 0 && k < 1;
  mesh.scale.setScalar(0.3 + reach * (1 - (1 - k) ** 3));
  (mesh.material as MeshBasicMaterial).opacity = strength * (1 - k) ** 1.5;
}

export function ReactionFx({ deltaH }: { deltaH: number }) {
  const cloud = useRef<InstancedMesh>(null);
  const hit = useRef<Mesh>(null);
  const born = useRef<Mesh>(null);
  const glow = useRef<Mesh>(null);
  const list = useMemo(() => sparks(180, 12), []);
  const light = useMemo(() => glowTexture(), []);
  const hot = deltaH < 0;
  // Scaled softly, so ammonia (−92 kJ) still shows something and methane (−890) stays readable.
  const out = hot ? Math.min(1, 0.35 + Math.abs(deltaH) / 900) : 0.18;
  const into = hot ? 0.3 : 1;

  useFrame(({ camera }) => {
    const p = useChem.getState().progress;
    if (cloud.current) draw(cloud.current, list, p, into, out);
    for (const m of [hit.current, born.current, glow.current]) m?.quaternion.copy(camera.quaternion);
    if (hit.current) ring(hit.current, seg(p, MARK.hit - 0.005, MARK.hit + 0.13), 2, 0.5);
    if (born.current) ring(born.current, seg(p, MARK.meet + 0.03, MARK.meet + 0.24), hot ? 4.2 : 2, hot ? 0.6 : 0.3);
    if (glow.current) {
      const k = seg(p, MARK.meet - 0.02, 0.97);
      glow.current.visible = k > 0 && k < 1;
      glow.current.scale.setScalar(3 + 5 * k);
      (glow.current.material as MeshBasicMaterial).opacity = (hot ? 0.75 * out : 0.15) * Math.sin(Math.PI * k ** 0.6);
    }
  });

  const paint = (mesh: InstancedMesh | null) => {
    if (!mesh) return;
    const c = new Color();
    list.forEach((_, i) => mesh.setColorAt(i, c.set((i < list.length / 2 ? COLD : HOT)[i % 3])));
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };

  return (
    <group>
      <instancedMesh
        ref={(m) => {
          cloud.current = m;
          paint(m);
        }}
        args={[undefined, undefined, list.length]}
        raycast={noRaycast}
        frustumCulled={false}
      >
        <sphereGeometry args={[0.045, 10, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <mesh ref={glow} position-z={-1.2} raycast={noRaycast} visible={false} renderOrder={-1}>
        <planeGeometry />
        <meshBasicMaterial map={light} color={hot ? "#ff9a3d" : "#6aa8ff"} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={hit} raycast={noRaycast} visible={false}>
        <ringGeometry args={[0.975, 1, 96]} />
        <meshBasicMaterial color="#3b82ff" transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={born} raycast={noRaycast} visible={false}>
        <ringGeometry args={[0.975, 1, 96]} />
        <meshBasicMaterial color={hot ? "#ff8a1f" : "#3b82ff"} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
