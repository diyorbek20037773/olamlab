import { BufferAttribute, BufferGeometry, Vector3 } from "three";
import { merge, tube } from "../dna/geo";

/** The scan leaves small loose shards where branches were cut off: drops every piece under `min` points. */
export function withoutShards(source: BufferGeometry, min: number): BufferGeometry {
  const position = source.attributes.position;
  const index = source.index;
  if (!index) return source;
  // Points at the same place belong to one piece, even when the mesh stores them twice.
  const same = new Map<string, number>();
  const root = Array.from({ length: position.count }, (_, i) => {
    const key = `${position.getX(i).toFixed(4)},${position.getY(i).toFixed(4)},${position.getZ(i).toFixed(4)}`;
    if (!same.has(key)) same.set(key, i);
    return same.get(key)!;
  });
  const find = (i: number) => {
    while (root[i] !== i) i = root[i] = root[root[i]];
    return i;
  };
  for (let i = 0; i < index.count; i += 3) {
    const a = find(index.getX(i));
    root[find(index.getX(i + 1))] = a;
    root[find(index.getX(i + 2))] = a;
  }
  const size = new Map<number, number>();
  for (let i = 0; i < position.count; i++) size.set(find(i), (size.get(find(i)) ?? 0) + 1);
  const keep: number[] = [];
  for (let i = 0; i < index.count; i += 3)
    if (size.get(find(index.getX(i)))! >= min) keep.push(index.getX(i), index.getX(i + 1), index.getX(i + 2));
  const g = source.clone();
  g.setIndex(new BufferAttribute(new Uint32Array(keep), 1));
  return g;
}

/**
 * The two great veins, modelled by us: the scan has only a rough block for the upper
 * one and almost nothing for the lower. Same places and widths as in the scan.
 */
export function venaCava(): BufferGeometry {
  const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
  const upper = tube([v(-0.97, 2.2, -0.14), v(-0.93, 1.9, -0.17), v(-0.95, 1.55, -0.16), v(-0.96, 1.1, -0.15)], 0.27, 12, 40);
  const lower = tube([v(-0.7, -1.62, -0.16), v(-0.72, -1.3, -0.14), v(-0.75, -0.8, -0.13)], 0.22, 12, 36);
  return merge([upper, lower]);
}
