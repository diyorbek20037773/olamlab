import { Box3, Mesh, Vector3, type Object3D } from "three";

const FALLBACK = new Vector3(-0.55, 0.35, 0.75).normalize(); // front, upper left
const v = new Vector3();

/**
 * Where a part's label points: a point on its outer surface, on the side facing
 * away from the model's centre (the part group's origin). The label then sits
 * beside the part instead of on top of its middle. `toward` picks another side. Returned in the group's local space.
 */
export function labelAnchor(group: Object3D, toward?: [number, number, number]): Vector3 {
  group.updateWorldMatrix(true, true);
  const centre = group.worldToLocal(new Box3().setFromObject(group).getCenter(new Vector3()));
  const dir = toward ? new Vector3(...toward).normalize() : centre.length() > 0.25 ? centre.clone().normalize() : FALLBACK;

  let best = centre;
  let bestDot = -Infinity;
  group.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const pos = o.geometry.attributes.position;
    const step = Math.max(1, Math.floor(pos.count / 3000)); // a few thousand samples is plenty
    for (let i = 0; i < pos.count; i += step) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      group.worldToLocal(v);
      const d = v.dot(dir);
      if (d > bestDot) {
        bestDot = d;
        best = v.clone();
      }
    }
  });
  return best;
}
