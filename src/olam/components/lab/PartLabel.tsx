import { Html } from "@react-three/drei";
import type { Vector3 } from "three";

/** Qism nomi — loyihaning boshqa yorliqlari bilan bir xil ko'rinishda. */
export function PartLabel({ at, label, strong, show }: { at: Vector3; label: string; strong?: boolean; show: boolean }) {
  if (!show) return null;
  const bg = strong ? "rgba(240,193,75,0.95)" : "rgba(77,147,218,0.92)";
  return (
    <Html position={at} zIndexRange={[40, 0]} style={{ pointerEvents: "none", userSelect: "none" }}>
      <div style={{ transform: "translate(-50%, calc(-100% - 14px))", whiteSpace: "nowrap", background: bg, color: strong ? "#231a05" : "#04121f", borderRadius: 3, padding: "3px 9px", fontSize: 12, fontWeight: 700, fontFamily: "'Manrope', system-ui, sans-serif", boxShadow: "0 4px 14px rgba(0,0,0,0.45)" }}>{label}</div>
      <div style={{ position: "absolute", left: 0, top: -14, width: 1.5, height: 14, background: bg, opacity: 0.75 }} />
    </Html>
  );
}
