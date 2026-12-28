// ═══════════════════════════════════════════════════════════════════════════
// OlamLab yangi versiyasining modellari (src/olam) uchun ko'prik.
// Sahna modelga nima bersa (pinchPoint, explodeOpen, highlightPart…), shu yerda
// yangi modellar tiliga o'giriladi. Qo'l kuzatish kodiga tegilmagan.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { AnimalCell } from '@/components/lab/models/cell/AnimalCell';
import { PlantCell } from '@/components/lab/models/plant/PlantCell';
import { Heart } from '@/components/lab/models/heart/Heart';
import { Eye } from '@/components/lab/models/eye/Eye';
import { DnaJourney } from '@/components/lab/models/dna/DnaJourney';
import { Bench } from '@/components/bench/Bench';
import { Molecule } from '@/components/chem/Molecule';
import { ReactionView } from '@/components/chem/ReactionView';
import { parseSdf } from '@/chem/sdf';
import { useChem } from '@/chem/store';
import { getReaction } from '@/chem/reactions';
import { useBench } from '@/chem/bench/store';
import { useLab } from '@/lab/store';
import { useFlow } from '@/components/lab/models/heart/flow';
import { useRays } from '@/components/lab/models/eye/rays';
import { useSecretion } from '@/components/lab/models/cell/secretion';

function MoleculeNow() {
  const m = useChem(s => s.molecule);
  const structure = useMemo(() => parseSdf(m.sdf), [m]);
  return <Molecule key={m.id} structure={structure} />;
}

function ReactionNow() {
  const id = useChem(s => s.reactionId);
  useEffect(() => { useChem.getState().setMode('reaction'); return () => useChem.getState().setMode('molecule'); }, []);
  return <ReactionView key={id} reaction={getReaction(id)} />;
}

// Har bir model: nima chiziladi, qanday kattalikda va stol ustida qayerda turadi
const VIEWS = {
  'animal-cell': { el: AnimalCell,  scale: 0.62, y: 0.04 },
  'plant-cell':  { el: PlantCell,   scale: 0.62, y: 0.04 },
  heart:         { el: Heart,       scale: 0.68, y: 0.06 },
  eye:           { el: Eye,         scale: 0.68, y: 0.04 },
  dna:           { el: DnaJourney,  scale: 0.66, y: 0.05 },
  bench:         { el: Bench,       scale: 0.74, y: -0.22 },
  molecule:      { el: MoleculeNow, scale: 0.68, y: 0.05 },
  reaction:      { el: ReactionNow, scale: 0.68, y: 0.05 },
};

// Shisha va yaltiroq materiallar atrofni aks ettirishi uchun — faqat shu modelga
let env = null;
function studio(gl) {
  if (!env) {
    const pmrem = new THREE.PMREMGenerator(gl);
    env = { gl, map: pmrem.fromScene(new RoomEnvironment(), 0.04).texture };
    pmrem.dispose();
  }
  if (env.gl !== gl) { env = null; return studio(gl); }
  return env.map;
}

// Pinch aniq bir nuqtaga tushmaydi: markazda qism bo'lmasa, yaqin atrofga ham qaraladi
const RING = [[0, 0], ...[0.02, 0.045].flatMap(r => Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4) * r, Math.sin(k * Math.PI / 4) * r]))];

/** Shu nishonda nima bor: qism, kolba yoki hech narsa. */
function ownerOf(o, root) {
  for (let p = o; p && p !== root.parent; p = p.parent) {
    if (p.visible === false || p.userData.hidden) return null;
    if (p.userData.partId)    return { part: p.userData.partId, backdrop: p.userData.backdrop, seeThrough: p.userData.seeThrough };
    if (p.userData.reagentId) return { reagent: p.userData.reagentId };
  }
  return null;
}

// Taqqoslashda ikkita model bitta holatni bo'lishadi — har tomon o'z tanlovini yozadi
const chosen = { left: null, right: null };

export default function OlamModel({
  modelCfg, explodeOpen, highlightPart, selectedMeshKey,
  onPartHover, onPartClick, pinchPoint, showLabels, side,
}) {
  const view = VIEWS[modelCfg.olam];
  const root = useRef(null);
  const { camera, gl, size } = useThree();
  const ray = useMemo(() => { const r = new THREE.Raycaster(); r.firstHitOnly = true; return r; }, []);
  const parts = modelCfg.parts || {};
  const known = key => (key && parts[key] ? key : modelCfg.legacyKeys?.[key] ?? null);

  // ── Holat: tanlangan qism, yonib turgan qism, ajratish, yorliqlar ──
  useEffect(() => {
    chosen[side] = known(selectedMeshKey);
    useLab.setState({ selected: chosen.left ?? chosen.right });
    return () => { chosen[side] = null; useLab.setState({ selected: chosen.left ?? chosen.right }); };
  }, [selectedMeshKey, modelCfg.id, side]); // eslint-disable-line
  useEffect(() => { useLab.setState({ hovered: known(highlightPart) }); }, [highlightPart, modelCfg.id]); // eslint-disable-line
  useEffect(() => { useLab.setState({ labels: !!showLabels }); }, [showLabels]);
  useEffect(() => {
    if (modelCfg.olam === 'bench') {
      const b = useBench.getState();
      if (explodeOpen) b.openLens(); else b.closeLens();
      return;
    }
    if (explodeOpen) { useFlow.setState({ on: false }); useSecretion.setState({ on: false }); useRays.setState({ on: false }); }
    useLab.setState({ exploded: !!explodeOpen && modelCfg.isExplodable !== false });
  }, [explodeOpen, modelCfg]);
  // Model almashganda namoyishlar o'chadi
  useEffect(() => () => {
    useFlow.setState({ on: false, leak: false }); useSecretion.setState({ on: false }); useRays.setState({ on: false });
    useBench.getState().closeLens(); useLab.setState({ exploded: false, hovered: null });
  }, []);

  // ── Aks ettirish: material keyin qo'shilsa ham oladi ──
  const tick = useRef(0);
  useFrame(() => {
    if (tick.current++ % 45 || !root.current) return;
    const map = studio(gl);
    root.current.traverse(o => {
      if (!o.isMesh) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material])
        if (m.isMeshStandardMaterial && !m.envMap) { m.envMap = map; m.envMapIntensity = 0.32 * (m.envMapIntensity ?? 1); m.needsUpdate = true; }
    });
  });

  // Chap paneldagi aylanuvchi ko'rinish uchun qismning eng katta bo'lagi
  function shapeOf(id) {
    let best = null;
    root.current.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || !o.geometry?.attributes.position || ownerOf(o, root.current)?.part !== id) return;
      if (!best || o.geometry.attributes.position.count > best.geometry.attributes.position.count) best = o;
    });
    if (!best) return null;
    const read = a => { if (!a) return null; const out = new Array(a.count * 3); for (let i = 0; i < a.count; i++) { out[i*3] = a.getX(i); out[i*3+1] = a.getY(i); out[i*3+2] = a.getZ(i); } return out; };
    const g = best.geometry, m = Array.isArray(best.material) ? best.material[0] : best.material;
    return { positions: read(g.attributes.position), normals: read(g.attributes.normal), indices: g.index ? Array.from(g.index.array) : null, color: m?.color?.getHex() ?? 0x4488cc, meshIndex: 0 };
  }

  function act(hit) {
    if (hit.reagent) { if (useBench.getState().lensAt === null) useBench.getState().pourReagent(hit.reagent); return; }
    onPartClick?.(hit.part, parts[hit.part]?.label ?? hit.part, shapeOf(hit.part));
  }

  function look(nx, ny) {
    ray.setFromCamera(new THREE.Vector2(nx, ny), camera);
    let behind = null;
    for (const h of ray.intersectObject(root.current, true)) {
      const own = ownerOf(h.object, root.current);
      if (!own) continue;
      if (!own.seeThrough) return own;
      behind ??= own;
    }
    return behind;
  }

  // ── Pinch → tanlash (nuqta qo'l kuzatishdan tayyor keladi) ──
  useEffect(() => {
    if (!pinchPoint || !root.current) return;
    const x = pinchPoint.normX * 2 - 1, y = -(pinchPoint.normY * 2 - 1), aspect = size.width / size.height;
    let backdrop = null;
    for (const [dx, dy] of RING) {
      const hit = look(x + dx / aspect * 1.6, y + dy * 1.6);
      if (!hit) continue;
      if (!hit.backdrop) return act(hit);
      backdrop ??= hit;
    }
    if (backdrop) act(backdrop);
  }, [pinchPoint?.id]); // eslint-disable-line

  const View = view.el;
  return (
    <group
      ref={root} scale={view.scale} position={[0, view.y, 0]}
      onPointerMove={e => {
        const own = ownerOf(e.object, root.current);
        if (!own?.part) return;
        e.stopPropagation();
        if (useLab.getState().hovered !== own.part) { useLab.setState({ hovered: own.part }); onPartHover?.(own.part, parts[own.part]?.label ?? own.part); }
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => { useLab.setState({ hovered: known(highlightPart) }); onPartHover?.(null, null); document.body.style.cursor = 'default'; }}
      onClick={e => {
        if (e.delta > 6) return; // aylantirish edi, bosish emas
        const own = ownerOf(e.object, root.current);
        if (!own?.part) return; // kolbalar o'z onClick'iga ega
        e.stopPropagation();
        act(own);
      }}
    >
      <View />
    </group>
  );
}
