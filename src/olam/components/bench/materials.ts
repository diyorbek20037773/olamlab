import { CanvasTexture, Color, DoubleSide, MeshPhysicalMaterial, RepeatWrapping, SRGBColorSpace } from "three";
import type { Reagent } from "@/chem/bench/reagents";
import { rng } from "@/components/lab/models/cell/shapes";

/**
 * Lab glass that reads on a light background: nearly invisible face-on, darker
 * and denser at the edges, with bright reflections kept solid. (Real refraction
 * turns transparent liquids behind it black, so this is done by angle instead.)
 */
export function makeGlass(tint: string, face = 0.07, edge = 0.62) {
  const m = new MeshPhysicalMaterial({
    color: tint,
    transparent: true,
    roughness: 0.04,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.5,
    side: DoubleSide,
    depthWrite: false,
  });
  const rimColor = new Color(tint).lerp(new Color("#4d6684"), 0.55);
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uRim = { value: rimColor };
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "uniform vec3 uRim;\nvoid main() {")
      .replace(
        "#include <opaque_fragment>",
        `float edgeOn = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.4);
        float shine = smoothstep(0.95, 1.5, max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)));
        outgoingLight = mix(outgoingLight, uRim, edgeOn * 0.7);
        diffuseColor.a = max(mix(${face.toFixed(3)}, ${edge.toFixed(3)}, edgeOn), shine * 0.75) * opacity;
        #include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => `bench-glass-${face}-${edge}`;
  return m;
}

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, g: c.getContext("2d")! };
}
function texture(c: HTMLCanvasElement) {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Light oak with long, soft grain, painted in code. */
export function woodTexture() {
  const { c, g } = canvas(1024, 512);
  const rand = rng(77);
  g.fillStyle = "#e2c49c";
  g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 420; i++) {
    const y = rand() * 512;
    const sway = 4 + rand() * 10;
    const phase = rand() * 6;
    g.strokeStyle = rand() < 0.55 ? `rgba(150,102,58,${0.04 + rand() * 0.1})` : `rgba(255,238,212,${0.05 + rand() * 0.12})`;
    g.lineWidth = 0.6 + rand() * 2.6;
    g.beginPath();
    for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y + Math.sin((x / 1024) * Math.PI * 2 + phase) * sway);
    g.stroke();
  }
  const t = texture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

/** Label band colour by kind of substance, so acids and bases are told apart at a glance. */
const BAND: Record<string, string> = {
  vinegar: "#e5484d",
  hcl: "#e5484d",
  naoh: "#6e56cf",
  soda: "#6e56cf",
  phph: "#e93d82",
  h2o2: "#f28c28",
  mg: "#6b7280",
};
export const bandOf = (id: string) => BAND[id] ?? "#2f7de1";

/** Printed paper label: colour band, formula, Uzbek name. */
export function labelTexture(r: Reagent) {
  const { c, g } = canvas(512, 300);
  g.fillStyle = "#fffefb";
  g.fillRect(0, 0, 512, 300);
  g.fillStyle = bandOf(r.id);
  g.fillRect(0, 0, 512, 46);
  g.fillStyle = "#1d1d1f";
  g.textAlign = "center";
  g.textBaseline = "middle";
  const fit = (text: string, size: number, weight: number, y: number) => {
    let s = size;
    do g.font = `${weight} ${s}px Inter, system-ui, sans-serif`;
    while (g.measureText(text).width > 450 && (s -= 4) > 20);
    g.fillText(text, 256, y);
  };
  fit(r.formula, 124, 700, 142);
  g.fillStyle = "#55555a";
  fit(r.name, 46, 600, 246);
  return texture(c);
}

/** White graduation marks with volumes, wrapped on the beaker's front. */
export function scaleTexture() {
  const { c, g } = canvas(256, 1024);
  g.fillStyle = "rgba(70,92,120,0.9)";
  g.font = "600 58px Inter, system-ui, sans-serif";
  g.textBaseline = "middle";
  for (let i = 1; i <= 16; i++) {
    const y = 1024 - (i / 18) * 1024;
    const major = i % 4 === 0;
    g.fillRect(10, y - 3, major ? 92 : 50, 6);
    if (major) g.fillText(String((i / 4) * 100), 116, y);
  }
  return texture(c);
}
