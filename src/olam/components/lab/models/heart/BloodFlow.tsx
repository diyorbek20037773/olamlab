import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { easing } from "maath";
import { CatmullRomCurve3, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial, Quaternion, Vector2, Vector3 } from "three";
import { rng } from "../cell/shapes";
import { beat } from "./beat";
import { AORTA, BLUE, FOLLOW, LUNGS, RED, STOPS, useFlow } from "./flow";

const PER_BLUE = 170;
const PER_RED = 105;
/** Seconds one followed cell needs for the whole trip. */
const TRIP = 17;

/** Red blood cell: a disc pressed in on both sides. */
function cellGeometry() {
  const half = [[0, 0.16], [0.35, 0.2], [0.68, 0.33], [0.9, 0.27], [1, 0]];
  return new LatheGeometry([...half.map(([x, y]) => [x, -y]), ...half.slice(0, -1).reverse()].map(([x, y]) => new Vector2(x, y)), 18);
}

type Cell = { path: number; at: number; angle: number; out: number; spin: number; size: number };

const M = new Matrix4();
const Q = new Quaternion();
const AXIS = new Vector3();
const P = new Vector3();
const T = new Vector3();
const N = new Vector3();
const S = new Vector3();
const UP = new Vector3(0, 0, 1);

/** Looking a curve up is costly, so each one becomes a table of evenly spaced points once. */
const table = (c: CatmullRomCurve3) => c.getSpacedPoints(240);

function along(points: Vector3[], t: number, out: Vector3) {
  const k = Math.min(0.9999, Math.max(0, t)) * (points.length - 1);
  const i = Math.floor(k);
  return out.lerpVectors(points[i], points[i + 1], k - i);
}

function draw(mesh: InstancedMesh, cells: Cell[], tables: Vector3[][], travelled: number, show: number, lost = 0) {
  cells.forEach((c, i) => {
    const t = (c.at + travelled) % 1;
    const points = tables[c.path];
    along(points, t, P);
    along(points, Math.min(1, t + 0.01), T).sub(P).normalize();
    N.crossVectors(T, UP).normalize();
    P.addScaledVector(N, Math.cos(c.angle) * c.out).addScaledVector(N.cross(T), Math.sin(c.angle) * c.out);
    AXIS.set(Math.cos(c.spin), Math.sin(c.spin * 1.7), Math.sin(c.spin)).normalize();
    Q.setFromAxisAngle(AXIS, c.spin + travelled * 40);
    const ends = Math.min(1, t * 25, (1 - t) * 25);
    // Blood that leaked back never reaches the aorta.
    const here = i % 3 === 0 && t > AORTA ? 1 - lost : 1;
    mesh.setMatrixAt(i, M.compose(P, Q, S.setScalar(c.size * ends * show * here)));
  });
  mesh.instanceMatrix.needsUpdate = true;
}

const smooth = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** One bright cell to follow with the eyes: down the blue side, through the lungs, back up the red side. */
function follow(star: Mesh, blue: Vector3[], red: Vector3[], trip: number, show: number) {
  const inLungs = trip > LUNGS - 0.05 && trip < LUNGS + 0.05;
  if (trip < LUNGS) along(blue, trip / LUNGS, star.position);
  else along(red, (trip - LUNGS) / (1 - LUNGS), star.position);
  const visible = Math.min(1, trip * 30, (1 - trip) * 30) * (inLungs ? Math.abs(trip - LUNGS) / 0.05 : 1);
  star.scale.setScalar(0.12 * show * visible);
  const m = star.material as MeshStandardMaterial;
  m.color.set(trip < LUNGS ? "#2f6bff" : "#ff2a1f");
  m.emissive.copy(m.color);
  let stop = 0;
  STOPS.forEach((s, i) => trip >= s.from && (stop = i));
  if (useFlow.getState().stop !== stop) useFlow.setState({ stop });
}

type Refs = { group: Group; blue: InstancedMesh; red: InstancedMesh; star: Mesh };
type Data = { blue: Cell[]; red: Cell[]; blueT: Vector3[][]; redT: Vector3[][]; follow: { blue: Vector3[]; red: Vector3[] } };

function animate({ group, blue, red, star }: Refs, d: Data, now: number, dt: number) {
  const on = useFlow.getState().on;
  const u = group.userData as { show: number; travelled: number; trip: number; lost: number };
  if (on && u.show < 0.001) u.trip = 0;
  easing.damp(u, "show", on ? 1 : 0, 0.35, dt);
  group.visible = u.show > 0.005;
  if (!group.visible) return;
  // Blood surges with every beat and nearly rests between them.
  const surge = 0.35 + 2.1 * smooth(0, 1, beat(now));
  u.travelled = (u.travelled + dt * 0.05 * surge) % 1;
  u.trip = (u.trip + (dt / TRIP) * (0.6 + surge * 0.55)) % 1;
  easing.damp(u, "lost", useFlow.getState().leak ? 1 : 0, 0.5, dt);
  // While the valve leaks, everything else steps back so the leak is what the class sees.
  const rest = 1 - u.lost;
  draw(blue, d.blue, d.blueT, u.travelled, u.show * (0.2 + 0.8 * rest));
  draw(red, d.red, d.redT, u.travelled, u.show * (0.7 + 0.3 * rest), u.lost);
  follow(star, d.follow.blue, d.follow.red, u.trip, u.show * rest);
}

function scatter(paths: number, each: number, seed: number): Cell[] {
  const rand = rng(seed);
  return Array.from({ length: paths * each }, (_, i) => ({
    path: i % paths,
    at: rand(),
    angle: rand() * Math.PI * 2,
    out: Math.sqrt(rand()) * 0.13,
    spin: rand() * 6,
    size: 0.041 + rand() * 0.016,
  }));
}

/** Blood cells moving through the see-through heart, in time with the beat. */
export function BloodFlow() {
  const group = useRef<Group>(null);
  const blue = useRef<InstancedMesh>(null);
  const red = useRef<InstancedMesh>(null);
  const star = useRef<Mesh>(null);
  const shape = useMemo(() => cellGeometry(), []);
  const data = useMemo<Data>(
    () => ({ blue: scatter(BLUE.length, PER_BLUE, 4), red: scatter(RED.length, PER_RED, 9), blueT: BLUE.map(table), redT: RED.map(table), follow: { blue: table(FOLLOW.blue), red: table(FOLLOW.red) } }),
    [],
  );
  useFrame(({ clock }, dt) => {
    if (group.current && blue.current && red.current && star.current)
      animate({ group: group.current, blue: blue.current, red: red.current, star: star.current }, data, clock.elapsedTime, Math.min(dt, 0.05));
  });
  return (
    <group ref={group} visible={false} userData={{ show: 0, travelled: 0, trip: 0, lost: 0 }}>
      <instancedMesh ref={blue} args={[shape, undefined, data.blue.length]} frustumCulled={false} raycast={() => null}>
        <meshStandardMaterial color="#3a63d8" emissive="#2445b0" emissiveIntensity={0.35} roughness={0.4} side={2} />
      </instancedMesh>
      <instancedMesh ref={red} args={[shape, undefined, data.red.length]} frustumCulled={false} raycast={() => null}>
        <meshStandardMaterial color="#e8291f" emissive="#b01510" emissiveIntensity={0.35} roughness={0.4} side={2} />
      </instancedMesh>
      <mesh ref={star} raycast={() => null}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial emissiveIntensity={1.6} roughness={0.3} />
      </mesh>
    </group>
  );
}
