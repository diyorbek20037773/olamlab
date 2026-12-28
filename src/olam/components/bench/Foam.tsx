import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  BufferAttribute, BufferGeometry, CanvasTexture, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshPhysicalMaterial, Quaternion, RepeatWrapping, Vector3,
} from "three";
import { now, useBench, type Fired } from "@/chem/bench/store";
import { noise3 } from "@/components/lab/models/cell/organic";
import { rng } from "@/components/lab/models/cell/shapes";
import { BEAKER, RIM_Y, smooth, surfaceY } from "./layout";

const AROUND = 72;
const UP = 64;
const BUBBLES = 620;

/** Open grid, wrapped around; positions are rewritten each frame while the foam moves. */
function grid(rows: number, repeatUp: number) {
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(new Float32Array((AROUND + 1) * (rows + 1) * 3), 3));
  const uv: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= AROUND; j++) {
      uv.push((j / AROUND) * 5, (i / rows) * repeatUp);
      if (i === rows || j === AROUND) continue;
      const k = i * (AROUND + 1) + j;
      index.push(k, k + AROUND + 1, k + 1, k + 1, k + AROUND + 1, k + AROUND + 2);
    }
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

/** Fine bubble relief: overlapping domes of many sizes, painted as a height map. */
function bubbleBump() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#333";
  g.fillRect(0, 0, 512, 512);
  const rand = rng(29);
  for (let i = 0; i < 1500; i++) {
    const r = 5 + rand() ** 2 * 22;
    const x = rand() * 512;
    const y = rand() * 512;
    for (const [ox, oy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) {
      const d = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
      d.addColorStop(0, "#fff");
      d.addColorStop(0.75, "#aaa");
      d.addColorStop(1, "rgba(60,60,60,0)");
      g.fillStyle = d;
      g.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
    }
  }
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

type Shape = { base: number; top: number; tall: boolean; age: number };

/** Radius of the foam body at height y and angle a: it fills the glass, then bulges and rolls once it is out. */
function radiusAt(s: Shape, y: number, a: number) {
  const inside = BEAKER.r * 0.985;
  const free = smooth(RIM_Y - 0.02, RIM_Y + 0.12, y);
  const climb = y - (s.top - s.base) * 0.9; // the pattern travels up with the foam
  const lump = 0.075 * noise3(Math.cos(a) * 1.6, climb * 3.2, Math.sin(a) * 1.6 + 4) + 0.03 * noise3(Math.cos(a) * 4, climb * 8, Math.sin(a) * 4);
  const swell = s.tall ? 0.03 + 0.05 * Math.sin(climb * 5) : 0.1;
  const capHeight = s.tall ? 0.42 : Math.max(0.06, Math.min(0.42, s.top - RIM_Y + 0.02));
  const k = Math.max(0, 1 - (s.top - y) / capHeight);
  const cap = Math.sqrt(Math.max(0, 1 - k * k));
  return (inside + free * (swell + lump)) * cap;
}

function writeBody(g: BufferGeometry, s: Shape) {
  const pos = g.getAttribute("position") as BufferAttribute;
  for (let i = 0; i <= UP; i++) {
    const v = 1 - (1 - i / UP) ** 1.35; // more rows near the rounded top
    const y = s.base + (s.top - s.base) * v;
    for (let j = 0; j <= AROUND; j++) {
      const a = (j % AROUND) * ((Math.PI * 2) / AROUND);
      const r = radiusAt(s, y, a);
      const lean = s.tall ? 0.09 * smooth(RIM_Y, RIM_Y + 1.2, y) * Math.sin(y * 2.2 + 0.6) : 0;
      pos.setXYZ(i * (AROUND + 1) + j, Math.cos(a) * r + lean, y, Math.sin(a) * r);
    }
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
}

const SPILL_ROWS = 26;
/** Foam that runs over the lip and down the outside in uneven tongues. */
function writeSpill(g: BufferGeometry, out: number) {
  const pos = g.getAttribute("position") as BufferAttribute;
  for (let i = 0; i <= SPILL_ROWS; i++) {
    const v = i / SPILL_ROWS;
    for (let j = 0; j <= AROUND; j++) {
      const a = (j % AROUND) * ((Math.PI * 2) / AROUND);
      const tongue = 0.35 + 0.65 * Math.max(0, 0.5 + 1.1 * noise3(Math.cos(a) * 2.1, 7, Math.sin(a) * 2.1));
      const y = RIM_Y + 0.05 - v * out * tongue;
      const thick = 0.1 * Math.sqrt(Math.max(0, 1 - v ** 3)) * (0.7 + 0.5 * tongue);
      const r = BEAKER.r + BEAKER.wall + 0.004 + (i === 0 ? 0 : thick) + 0.018 * noise3(Math.cos(a) * 6, y * 7, Math.sin(a) * 6);
      pos.setXYZ(i * (AROUND + 1) + j, Math.cos(a) * r, y, Math.sin(a) * r);
    }
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
}

const M = new Matrix4();
const Q = new Quaternion();
const P = new Vector3();
const S = new Vector3();
type Bubble = { a: number; v: number; size: number };

/** Loose larger bubbles sitting on the surface break up the outline. */
function writeBubbles(mesh: InstancedMesh, list: Bubble[], s: Shape) {
  list.forEach((b, i) => {
    const from = Math.max(s.base, RIM_Y - 0.25);
    const y = from + (s.top - from) * b.v;
    const r = radiusAt(s, y, b.a) - 0.006;
    const lean = s.tall ? 0.09 * smooth(RIM_Y, RIM_Y + 1.2, y) * Math.sin(y * 2.2 + 0.6) : 0;
    const pop = 0.75 + 0.25 * Math.sin(s.age * 1.5 + i);
    mesh.setMatrixAt(i, M.compose(P.set(Math.cos(b.a) * r + lean, y, Math.sin(b.a) * r), Q, S.setScalar(y > RIM_Y ? b.size * pop : 0)));
  });
  mesh.instanceMatrix.needsUpdate = true;
}

function animate(g: Group, body: Mesh, spill: Mesh, bubbles: InstancedMesh, list: Bubble[], fired: Fired | undefined) {
  g.visible = !!fired;
  if (!fired) return;
  const foam = fired.rule.effect.foam!;
  const age = now() - fired.at;
  if (age > foam.seconds + 13 && body.userData.done === fired) return; // settled: nothing moves any more
  body.userData.done = fired;
  const tall = foam.height > 0.6;
  const grow = smooth(0, foam.seconds, age) ** 0.6;
  const settle = 1 - (tall ? 0.35 : 0.5) * smooth(foam.seconds + 2, foam.seconds + 12, age);
  const base = surfaceY(useBench.getState().level) - 0.01;
  const top = base + Math.max(0.02, (RIM_Y + foam.height * BEAKER.h - base) * grow * settle);
  const s = { base, top, tall, age };
  writeBody(body.geometry, s);
  writeBubbles(bubbles, list, s);
  const out = smooth(foam.seconds * 0.45, foam.seconds + 1.5, age);
  spill.visible = out > 0.01;
  if (spill.visible) writeSpill(spill.geometry, out * (tall ? 0.6 : 0.85));
  for (const m of [body, bubbles]) (m.material as MeshPhysicalMaterial).color.set(foam.color);
}

const lastFoam = (f: Fired[]) => [...f].reverse().find((x) => x.rule.effect.foam);

export function Foam() {
  const group = useRef<Group>(null);
  const body = useRef<Mesh>(null);
  const spill = useRef<Mesh>(null);
  const bubbles = useRef<InstancedMesh>(null);
  const shapes = useMemo(() => ({ body: grid(UP, 5), spill: grid(SPILL_ROWS, 1.4) }), []);
  const material = useMemo(
    () => new MeshPhysicalMaterial({ roughness: 0.55, sheen: 0.8, sheenColor: "#ffffff", bumpMap: bubbleBump(), bumpScale: 1.7, emissive: "#ffffff", emissiveIntensity: 0.1, side: 2 }),
    [],
  );
  const list = useMemo(() => {
    const rand = rng(2);
    return Array.from({ length: BUBBLES }, () => ({ a: rand() * Math.PI * 2, v: rand(), size: 0.012 + rand() ** 3 * 0.034 }));
  }, []);
  useFrame(() => {
    if (group.current && body.current && spill.current && bubbles.current)
      animate(group.current, body.current, spill.current, bubbles.current, list, lastFoam(useBench.getState().fired));
  });
  return (
    <group ref={group} position={[BEAKER.x, 0, BEAKER.z]} visible={false}>
      <mesh ref={body} geometry={shapes.body} material={material} castShadow frustumCulled={false} raycast={() => null} />
      <mesh ref={spill} geometry={shapes.spill} material={material} castShadow frustumCulled={false} raycast={() => null} />
      <instancedMesh ref={bubbles} args={[undefined, undefined, BUBBLES]} frustumCulled={false} raycast={() => null}>
        <sphereGeometry args={[1, 14, 10]} />
        <meshPhysicalMaterial roughness={0.2} clearcoat={1} emissive="#ffffff" emissiveIntensity={0.12} />
      </instancedMesh>
    </group>
  );
}
