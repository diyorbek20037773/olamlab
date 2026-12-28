import { Box3, type Object3D } from "three";

/**
 * Scene objects per part id. Several objects can share one id
 * (e.g. four mitochondria), and they are selected together.
 */
const parts = new Map<string, Set<Object3D>>();

export function registerPart(id: string, obj: Object3D) {
  if (!parts.has(id)) parts.set(id, new Set());
  parts.get(id)!.add(obj);
  return () => {
    parts.get(id)?.delete(obj);
  };
}

/** The first object registered under an id: the one that carries the label. */
export function primaryPart(id: string): Object3D | null {
  const objs = parts.get(id);
  return objs?.size ? objs.values().next().value! : null;
}

/** World-space bounding box of every object with this id. */
export function partBounds(id: string): Box3 | null {
  const objs = parts.get(id);
  if (!objs?.size) return null;
  const box = new Box3();
  objs.forEach((o) => box.expandByObject(o));
  return box;
}

/** Every registered part object, for picking. */
export function partRoots(): Object3D[] {
  const all: Object3D[] = [];
  parts.forEach((set) => set.forEach((o) => all.push(o)));
  return all;
}

// Lets layout checks measure parts while developing (not in production builds).
if (import.meta.env.DEV && typeof window !== "undefined") {
  Object.assign(window, { __parts: parts, __bounds: partBounds });
}
