import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { easing } from "maath";
import { Color, LatheGeometry, Mesh, MeshPhysicalMaterial, Vector2 } from "three";
import { now, useBench } from "@/chem/bench/store";
import { BEAKER, smooth, surfaceY } from "./layout";
import { diveIn } from "./lens";
import { makeGlass, scaleTexture } from "./materials";

const noRay = () => null;
const TARGET = new Color();
const WHITE = new Color("#ffffff");
const CLOUD = new Color();
const HSL = { h: 0, s: 0, l: 0 };

const lathe = (pts: number[][]) => new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), 96);

function beakerProfile() {
  const { r, h, wall } = BEAKER;
  return lathe([
    [0, -wall],
    [r - 0.05, -wall],
    [r - 0.005, -wall + 0.012],
    [r + wall, 0.05],
    [r + wall, h - 0.05],
    [r + wall + 0.012, h - 0.015],
    [r + wall + 0.035, h], // lip
    [r + wall + 0.02, h + 0.016],
    [r, h - 0.015],
    [r, 0.05],
    [r - 0.05, 0],
    [0, 0],
  ]);
}

/** A solid that has just formed hangs in the liquid and turns it milky, then slowly settles out. */
function cloud() {
  const f = useBench.getState().fired.findLast((x) => x.rule.effect.precipitate);
  if (!f) return { k: 0, color: "#ffffff" };
  const age = now() - f.at;
  return { k: smooth(0, 1.6, age) * (1 - 0.6 * smooth(9, 26, age)), color: f.rule.effect.precipitate!.color };
}

/** Ease the liquid's height and colour, its surface, and the thermometer column, toward the store. */
function animate(liquid: Mesh, surface: Mesh, column: Mesh, dt: number) {
  const s = useBench.getState();
  const height = Math.max(0.001, surfaceY(s.level) - BEAKER.y0);
  easing.damp(liquid.scale, "y", height, 0.35, dt);
  liquid.position.y = BEAKER.y0 + liquid.scale.y / 2;
  liquid.visible = surface.visible = s.level > 0;
  surface.position.y = BEAKER.y0 + liquid.scale.y + 0.002;
  const m = liquid.material as MeshPhysicalMaterial;
  const c = cloud();
  easing.dampC(m.color, TARGET.set(s.color).lerp(CLOUD.set(c.color), c.k * 0.75), 0.5, dt);
  // Clear solutions stay see-through; strong colours read as dense.
  m.color.getHSL(HSL);
  m.opacity = Math.min(0.9, 0.34 + (1 - HSL.l) * 1.3 + HSL.s * (1 - HSL.l) * 0.4);
  m.opacity += (0.95 - m.opacity) * c.k;
  const top = surface.material as MeshPhysicalMaterial;
  top.color.copy(m.color).lerp(WHITE, 0.3);
  // Milky liquid scatters light all through, so it has no dark side.
  for (const x of [m, top]) {
    x.emissive.copy(x.color);
    x.emissiveIntensity = 0.42 * c.k;
  }
  top.opacity = Math.min(0.96, m.opacity + 0.12);
  // Thermometer: 0 °C at the bulb, 60 °C at the top of the scale.
  const k = Math.min(1, Math.max(0.02, s.temp / 60));
  easing.damp(column.scale, "y", k, 0.8, dt);
  column.position.y = column.scale.y * 0.5;
}

export function Beaker() {
  const glass = useMemo(() => beakerProfile(), []);
  const material = useMemo(() => makeGlass("#eaf3fb", 0.05, 0.7), []);
  const scale = useMemo(() => scaleTexture(), []);
  const liquid = useRef<Mesh>(null);
  const surface = useRef<Mesh>(null);
  const column = useRef<Mesh>(null);
  useFrame((_, dt) => {
    if (liquid.current && surface.current && column.current) animate(liquid.current, surface.current, column.current, dt);
  });

  return (
    <group position={[BEAKER.x, 0, BEAKER.z]}>
      <mesh geometry={glass} material={material} position-y={BEAKER.y0} raycast={noRay} renderOrder={5} />
      <mesh position={[0, BEAKER.y0 + BEAKER.h * 0.5, 0]} rotation-y={0.25} raycast={noRay} renderOrder={6}>
        <cylinderGeometry args={[BEAKER.r + BEAKER.wall + 0.003, BEAKER.r + BEAKER.wall + 0.003, BEAKER.h * 0.92, 32, 1, true, 0, 0.55]} />
        <meshBasicMaterial map={scale} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={liquid} raycast={noRay} renderOrder={1}>
        <cylinderGeometry args={[BEAKER.r - 0.006, BEAKER.r - 0.03, 1, 96, 1, true]} />
        <meshPhysicalMaterial transparent roughness={0.1} clearcoat={1} color="#f3f8ff" depthWrite={false} />
      </mesh>
      <mesh ref={surface} rotation-x={-Math.PI / 2} raycast={noRay} renderOrder={2}>
        <circleGeometry args={[BEAKER.r - 0.006, 96]} />
        <meshPhysicalMaterial transparent roughness={0.06} clearcoat={1} color="#f3f8ff" depthWrite={false} />
      </mesh>
      {/* Tap the beaker to look inside at the molecules. */}
      <mesh
        position-y={BEAKER.y0 + BEAKER.h / 2}
        onClick={(e) => {
          e.stopPropagation();
          if (useBench.getState().contents.length) diveIn();
        }}
        onPointerOver={() => (document.body.style.cursor = useBench.getState().contents.length ? "zoom-in" : "")}
        onPointerOut={() => (document.body.style.cursor = "")}
      >
        <cylinderGeometry args={[BEAKER.r + 0.05, BEAKER.r + 0.05, BEAKER.h, 24]} />
        <meshBasicMaterial visible={false} />
      </mesh>
      <Thermometer columnRef={column} />
    </group>
  );
}

function Thermometer({ columnRef }: { columnRef: React.RefObject<Mesh | null> }) {
  const L = 1.5;
  const glass = useMemo(() => makeGlass("#f4f8fc", 0.18, 0.7), []);
  return (
    <group position={[-0.24, BEAKER.y0 + 0.06, -0.2]} rotation={[0.1, 0, 0.17]}>
      <mesh position-y={L / 2} material={glass} raycast={noRay} renderOrder={3}>
        <capsuleGeometry args={[0.034, L, 8, 24]} />
      </mesh>
      <mesh raycast={noRay}>
        <sphereGeometry args={[0.044, 24, 16]} />
        <meshPhysicalMaterial color="#e5243b" roughness={0.3} clearcoat={1} />
      </mesh>
      <group scale-y={L * 0.9}>
        <mesh ref={columnRef} raycast={noRay}>
          <cylinderGeometry args={[0.014, 0.014, 1, 12]} />
          <meshPhysicalMaterial color="#e5243b" roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}
