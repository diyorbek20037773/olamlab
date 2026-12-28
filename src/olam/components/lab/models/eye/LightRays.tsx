import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { easing } from "maath";
import { Color, ConeGeometry, CylinderGeometry, Group, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Vector3, type BufferGeometry } from "three";
import { merge, rod } from "../dna/geo";
import { tint } from "../cell/sculpt";
import { IMAGE, OBJECT, raysFrom, useRays } from "./rays";

const TOP = "#ff7a1a";
const BOTTOM = "#2f6bff";
const PER_RAY = 7;
const M = new Matrix4();
const Q = new Quaternion();
const P = new Vector3();
const S = new Vector3();

/** A small tree, 2 × `half` tall, standing on its base: easy to see when it is upside down. */
function tree(): BufferGeometry {
  const h = OBJECT.half;
  const cone = (r: number, height: number, y: number, color: string) => tint(new ConeGeometry(r, height, 40).translate(0, y, 0), color);
  return merge([
    tint(new CylinderGeometry(0.045, 0.06, 0.24, 24).translate(0, -h + 0.12, 0), "#8a5a33"),
    cone(0.27, 0.36, -h + 0.38, "#2f9e5b"),
    cone(0.22, 0.32, -h + 0.54, "#38b068"),
    cone(0.15, 0.27, h - 0.135, "#46c37a"),
  ]);
}

/** Point a fraction k of the way along a bent ray (by length). */
function along(ray: Vector3[], k: number, out: Vector3) {
  const lengths = ray.slice(1).map((p, i) => p.distanceTo(ray[i]));
  let d = k * lengths.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lengths.length; i++) {
    if (d <= lengths[i]) return out.lerpVectors(ray[i], ray[i + 1], d / lengths[i]);
    d -= lengths[i];
  }
  return out.copy(ray[ray.length - 1]);
}

function animate(g: Group, dots: InstancedMesh, lines: MeshBasicMaterial[], rays: Vector3[][], t: number, dt: number) {
  const on = useRays.getState().on;
  easing.damp(g.userData, "show", on ? 1 : 0, 0.3, dt);
  const show = g.userData.show as number;
  g.visible = show > 0.01;
  if (!g.visible) return;
  for (const m of lines) m.opacity = 0.75 * show;
  rays.forEach((ray, r) => {
    for (let i = 0; i < PER_RAY; i++) {
      const k = (t * 0.22 + i / PER_RAY) % 1;
      M.compose(along(ray, k, P), Q, S.setScalar(show * Math.min(1, k * 12, (1 - k) * 12)));
      dots.setMatrixAt(r * PER_RAY + i, M);
    }
  });
  dots.instanceMatrix.needsUpdate = true;
}

/** Light from a tree enters the eye, bends, and draws the tree upside down on the retina. */
export function LightRays() {
  const group = useRef<Group>(null);
  const dots = useRef<InstancedMesh>(null);
  const warm = useRef<MeshBasicMaterial>(null);
  const cool = useRef<MeshBasicMaterial>(null);
  const { rays, top, bottom, thing } = useMemo(() => {
    const a = raysFrom(1);
    const b = raysFrom(-1);
    const wire = (list: Vector3[][]) => merge(list.flatMap((ray) => ray.slice(1).map((p, i) => rod(ray[i], p, 0.0125, 8))));
    return { rays: [...a, ...b], top: wire(a), bottom: wire(b), thing: tree() };
  }, []);

  useFrame(({ clock }, dt) => {
    if (group.current && dots.current && warm.current && cool.current) animate(group.current, dots.current, [warm.current, cool.current], rays, clock.elapsedTime, dt);
  });

  const paintDots = (mesh: InstancedMesh | null) => {
    dots.current = mesh;
    if (!mesh) return;
    const c = new Color();
    for (let i = 0; i < rays.length * PER_RAY; i++) mesh.setColorAt(i, c.set(i < (rays.length / 2) * PER_RAY ? TOP : BOTTOM));
  };

  return (
    <group ref={group} visible={false} userData={{ show: 0 }}>
      <mesh geometry={thing} position={[OBJECT.x, 0, 0]} castShadow>
        <meshPhysicalMaterial vertexColors roughness={0.6} />
      </mesh>
      {/* The image on the retina */}
      <mesh geometry={thing} position={[IMAGE.x - 0.02, 0, 0.02]} scale={[-0.36, -0.36, 0.1]}>
        <meshBasicMaterial vertexColors toneMapped={false} side={2} />
      </mesh>
      <mesh geometry={top}>
        <meshBasicMaterial ref={warm} color={TOP} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh geometry={bottom}>
        <meshBasicMaterial ref={cool} color={BOTTOM} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <instancedMesh ref={paintDots} args={[undefined, undefined, rays.length * PER_RAY]} frustumCulled={false}>
        <sphereGeometry args={[0.036, 14, 10]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
