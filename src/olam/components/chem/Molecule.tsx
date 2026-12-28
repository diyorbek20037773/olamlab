import { useMemo } from "react";
import { CylinderGeometry, Matrix4, MeshPhysicalMaterial, SphereGeometry, Vector3 } from "three";
import type { Structure } from "@/chem/sdf";
import { element } from "@/chem/elements";
import { symbolMaterial } from "@/chem/symbolSprite";
import { perpendicular, span, stickOffsets } from "@/chem/geometry";
import { useLab } from "@/lab/store";
import { Part } from "@/components/lab/Part";

const STICK = new CylinderGeometry(1, 1, 1, 20);
const noRaycast = () => {};

export function elementOrder(structure: Structure) {
  const els = [...new Set(structure.atoms.map((a) => a.el))];
  const rank = (e: string) => (e === "C" ? 0 : e === "H" ? 2 : 1);
  return els.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

/**
 * Centres the molecule, turns its widest face toward the camera and picks a
 * scale that fits the stage.
 */
function layout(structure: Structure) {
  const pts = structure.atoms.map((a) => new Vector3(...a.p));
  const c = pts.reduce((s, p) => s.add(p), new Vector3()).divideScalar(pts.length || 1);
  pts.forEach((p) => p.sub(c));
  if (pts.length > 2) {
    const m = principalAxes(pts);
    pts.forEach((p) => p.applyMatrix4(m));
  }
  const r = Math.max(...pts.map((p) => p.length())) + 0.5;
  // Fit every molecule to the same stage, from H₂ to caffeine and glucose.
  return { pts, scale: Math.min(1.2, 1.55 / r) };
}

/**
 * Rotation that puts the direction of greatest spread on x, the next on y and
 * the flattest on z (toward the viewer). Always a proper rotation, never a
 * mirror, so chiral molecules keep their handedness.
 */
function principalAxes(pts: Vector3[]): Matrix4 {
  const a = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (const p of pts) {
    const v = [p.x, p.y, p.z];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) a[i][j] += v[i] * v[j];
  }
  // Jacobi eigen-decomposition of the symmetric 3×3 covariance matrix.
  const v = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  for (let sweep = 0; sweep < 12; sweep++) {
    for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
      if (Math.abs(a[p][q]) < 1e-10) continue;
      const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
      const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
      const cs = 1 / Math.sqrt(t * t + 1);
      const sn = t * cs;
      for (let k = 0; k < 3; k++) {
        const akp = a[k][p], akq = a[k][q];
        a[k][p] = cs * akp - sn * akq;
        a[k][q] = sn * akp + cs * akq;
      }
      for (let k = 0; k < 3; k++) {
        const apk = a[p][k], aqk = a[q][k];
        a[p][k] = cs * apk - sn * aqk;
        a[q][k] = sn * apk + cs * aqk;
      }
      for (let k = 0; k < 3; k++) {
        const vkp = v[k][p], vkq = v[k][q];
        v[k][p] = cs * vkp - sn * vkq;
        v[k][q] = sn * vkp + cs * vkq;
      }
    }
  }
  const order = [0, 1, 2].sort((i, j) => a[j][j] - a[i][i]);
  const axis = (i: number) => new Vector3(v[0][i], v[1][i], v[2][i]).normalize();
  const x = axis(order[0]);
  const y = axis(order[1]);
  const z = new Vector3().crossVectors(x, y);
  return new Matrix4().makeBasis(x, y, z).transpose();
}

/** Ball-and-stick model of any molecule, built from its 3D structure. */
export function Molecule({ structure }: { structure: Structure }) {
  const labels = useLab((s) => s.labels);
  const { pts, scale } = useMemo(() => layout(structure), [structure]);
  const elements = useMemo(() => elementOrder(structure), [structure]);

  const looks = useMemo(
    () =>
      Object.fromEntries(
        elements.map((el) => {
          const info = element(el);
          return [
            el,
            {
              geometry: new SphereGeometry(info.radius, 48, 48),
              material: new MeshPhysicalMaterial({ color: info.color, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.15 }),
            },
          ];
        }),
      ),
    [elements],
  );
  // Each bond is drawn in two halves, coloured like the atom at that end (as in research viewers).
  const bondLooks = useMemo(
    () => Object.fromEntries(elements.map((el) => [el, new MeshPhysicalMaterial({ color: element(el).color, roughness: 0.4, clearcoat: 0.6 })])),
    [elements],
  );

  const sticks = useMemo(() => {
    const neighbours = (i: number, not: number) =>
      structure.bonds.find((b) => (b.a === i && b.b !== not) || (b.b === i && b.a !== not));
    return structure.bonds.flatMap((bond, i) => {
      const a = pts[bond.a];
      const b = pts[bond.b];
      const n = neighbours(bond.a, bond.b) ?? neighbours(bond.b, bond.a);
      const hint = n ? pts[n.a === bond.a || n.a === bond.b ? n.b : n.a] : undefined;
      const perp = perpendicular(a, b, hint);
      return stickOffsets(bond.order).flatMap(({ offset, radius }, k) => {
        const shift = perp.clone().multiplyScalar(offset);
        const from = a.clone().add(shift);
        const to = b.clone().add(shift);
        const mid = from.clone().lerp(to, 0.5);
        return [
          { key: `${i}-${k}a`, ...span(from, mid), radius, el: structure.atoms[bond.a].el },
          { key: `${i}-${k}b`, ...span(mid, to), radius, el: structure.atoms[bond.b].el },
        ];
      });
    });
  }, [structure, pts]);

  return (
    <group scale={scale}>
      <Part id="bonds" label="Kimyoviy bogʻlar" allLabels={false}>
        {sticks.map((s) => (
          <mesh
            key={s.key}
            geometry={STICK}
            material={bondLooks[s.el]}
            position={s.position}
            quaternion={s.quaternion}
            scale={[s.radius, s.length, s.radius]}
            castShadow
          />
        ))}
      </Part>

      {elements.map((el) => (
        <Part key={el} id={`el-${el}`} label={element(el).name} allLabels={false}>
          {structure.atoms.map((a, i) =>
            a.el === el ? <mesh key={i} position={pts[i]} geometry={looks[el].geometry} material={looks[el].material} castShadow /> : null,
          )}
        </Part>
      ))}

      {labels &&
        structure.atoms.map((a, i) => (
          <sprite key={i} position={pts[i]} material={symbolMaterial(a.el)} scale={0.42} renderOrder={20} raycast={noRaycast} />
        ))}
    </group>
  );
}
