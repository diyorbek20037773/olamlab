import { CanvasTexture, SRGBColorSpace, SpriteMaterial } from "three";

/** A white disc with the element symbol, drawn once per element and shared by every atom. */
const cache = new Map<string, SpriteMaterial>();

export function symbolMaterial(symbol: string): SpriteMaterial {
  const hit = cache.get(symbol);
  if (hit) return hit;
  const size = 128;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgba(255,255,255,0.94)";
  g.shadowColor = "rgba(0,0,0,0.18)";
  g.shadowBlur = 8;
  g.beginPath();
  g.arc(size / 2, size / 2, size / 2 - 10, 0, Math.PI * 2);
  g.fill();
  g.shadowBlur = 0;
  g.fillStyle = "#1d1d1f";
  g.font = `700 ${symbol.length > 1 ? 54 : 64}px -apple-system, "SF Pro Display", Inter, sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(symbol, size / 2, size / 2 + 3);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  const mat = new SpriteMaterial({ map: tex, depthTest: false, transparent: true });
  cache.set(symbol, mat);
  return mat;
}
