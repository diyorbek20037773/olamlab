import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { easing } from "maath";
import { Group, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Quaternion, SphereGeometry, Vector3 } from "three";
import { rng } from "../cell/shapes";
import { squeeze } from "./beat";
import { LEAK, LEAKY_VALVE, useFlow } from "./flow";

const COUNT = 130;
const M = new Matrix4();
const Q = new Quaternion();
const P = new Vector3();
const S = new Vector3();
const FACING = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), LEAK.getTangent(LEAKY_VALVE));

/**
 * Blood going the wrong way: while the ventricle squeezes, some of it shoots back
 * through the valve that does not close, and spreads out in the left atrium.
 */
export function Leak() {
  const group = useRef<Group>(null);
  const jet = useRef<InstancedMesh>(null);
  const ring = useRef<Mesh>(null);
  const drop = useMemo(() => new SphereGeometry(1, 12, 8), []);
  const points = useMemo(() => LEAK.getSpacedPoints(120), []);
  const cells = useMemo(() => {
    const rand = rng(21);
    return Array.from({ length: COUNT }, () => ({ at: rand(), way: new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(2), size: 0.05 + rand() * 0.025 }));
  }, []);

  useFrame(({ clock }, dt) => {
    if (!group.current || !jet.current || !ring.current) return;
    const u = group.current.userData as { show: number; travelled: number };
    easing.damp(u, "show", useFlow.getState().leak ? 1 : 0, 0.3, Math.min(dt, 0.05));
    group.current.visible = u.show > 0.005;
    if (!group.current.visible) return;
    const push = squeeze(clock.elapsedTime);
    u.travelled = (u.travelled + Math.min(dt, 0.05) * (0.05 + 1.5 * push)) % 1;
    cells.forEach((c, i) => {
      const t = (c.at + u.travelled) % 1;
      P.copy(points[Math.floor(t * 119)]);
      // Narrow at the valve, wide once it is through.
      P.addScaledVector(c.way, 0.05 + 0.22 * Math.max(0, t - LEAKY_VALVE));
      const ends = Math.min(1, t * 10, (1 - t) * 5);
      jet.current!.setMatrixAt(i, M.compose(P, Q, S.setScalar(c.size * ends * u.show * (0.55 + 0.45 * push))));
    });
    jet.current.instanceMatrix.needsUpdate = true;
    ring.current.scale.setScalar(u.show * (1 + 0.18 * push));
    (ring.current.material as MeshStandardMaterial).emissiveIntensity = 0.8 + 1.4 * push;
  });

  return (
    <group ref={group} visible={false} userData={{ show: 0, travelled: 0 }}>
      <instancedMesh ref={jet} args={[drop, undefined, COUNT]} frustumCulled={false} raycast={() => null}>
        <meshStandardMaterial color="#ffb020" emissive="#ff8a00" emissiveIntensity={0.9} roughness={0.4} />
      </instancedMesh>
      <mesh ref={ring} position={LEAK.getPointAt(LEAKY_VALVE)} quaternion={FACING} raycast={() => null}>
        <torusGeometry args={[0.32, 0.034, 14, 56]} />
        <meshStandardMaterial color="#ffb020" emissive="#ff8a00" roughness={0.4} />
      </mesh>
    </group>
  );
}
