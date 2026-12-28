import { BufferGeometry, Color, Float32BufferAttribute, LatheGeometry, Shape, ShapeGeometry, Vector2, Vector3 } from "three";
import { merge } from "../dna/geo";
import { tint } from "../cell/sculpt";

/**
 * The eye is modelled around its optical axis and shown as its far half, sliced
 * along that axis: cornea to the left, optic nerve to the right, cut face
 * toward the class (z = 0). 1 mm ≈ 0.1125 units; the eyeball is 24 mm across.
 */
const DEG = Math.PI / 180;

/** Point at distance r from the eye's centre, `deg` away from the cornea, turned `around` (0 = up, 180 = down). */
export function at(r: number, deg: number, around = 0) {
  const s = Math.sin(deg * DEG) * r;
  return new Vector3(-Math.cos(deg * DEG) * r, s * Math.cos(around * DEG), -s * Math.sin(around * DEG));
}

/** Profile points along a circle around the eye's centre: x = distance from the axis, y = along the axis. */
export function arc(r: number, from: number, to: number, n = 40, centre = 0) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (from + ((to - from) * i) / n) * DEG;
    return new Vector2(Math.max(0, Math.sin(a) * r), Math.cos(a) * r + centre);
  });
}

/** A profile spun half a turn, with both cut faces closed. */
export function halfSolid(profile: Vector2[], skin: string, cut: string, seg = 90): BufferGeometry {
  const skinGeometry = new LatheGeometry([...profile, profile[0]], seg, Math.PI / 2, Math.PI);
  const face = (side: 1 | -1) => new ShapeGeometry(new Shape(profile.map((p) => new Vector2(p.x * side, p.y))));
  return merge([tint(skinGeometry, skin), tint(face(1), cut), tint(face(-1), cut)]).rotateZ(Math.PI / 2);
}

/** Only the cut face: used for the clear fluids, which have no visible surface of their own. */
export function cutSheet(profile: Vector2[]): BufferGeometry {
  const face = (side: 1 | -1) => new ShapeGeometry(new Shape(profile.map((p) => new Vector2(p.x * side, p.y))));
  return merge([face(1), face(-1)]).rotateZ(Math.PI / 2);
}

/**
 * Sweeps a cross-section along a path lying in the cut plane. `section(a, t)`
 * gives the offset in the plane (n) and behind it (z), and a colour.
 */
export function sweep(
  points: Vector3[],
  rows: number,
  cols: number,
  section: (j: number, t: number) => { n: number; z: number; color: Color },
): BufferGeometry {
  const position: number[] = [];
  const color: number[] = [];
  const index: number[] = [];
  const tangent = new Vector3();
  const count = points.length - 1;
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const k = Math.min(count, Math.round(t * count));
    const p = points[k];
    tangent.copy(points[Math.min(count, k + 1)]).sub(points[Math.max(0, k - 1)]).normalize();
    for (let j = 0; j <= cols; j++) {
      const s = section(j, t);
      position.push(p.x - tangent.y * s.n, p.y + tangent.x * s.n, p.z + s.z);
      color.push(s.color.r, s.color.g, s.color.b);
      if (i === rows || j === cols) continue;
      const v = i * (cols + 1) + j;
      index.push(v, v + 1, v + cols + 1, v + 1, v + cols + 2, v + cols + 1);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(position, 3));
  g.setAttribute("color", new Float32BufferAttribute(color, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
