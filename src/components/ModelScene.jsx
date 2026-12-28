import React, { Suspense, useRef, useEffect, useMemo, useState, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useGLTF, Html } from '@react-three/drei';
import ModelErrorBoundary from './ModelErrorBoundary';
import OlamModel from './OlamModel';
import * as THREE from 'three';

// TARGET_SIZE = 1.1 * 1.2 (20% kattaroq)
const TARGET_SIZE = 1.975;


// ─── Yoritish ─────────────────────────────────────────────────────────────────
// Yoritish fanga qarab o'zgaradi: astronomiyada koinot qorong'i va
// kontrastli, biologiyada laboratoriya yorug'i, anatomiyada betaraf.
function Lights({ category, olam }) {
  // Yangi modellar materiallari atrofni ham aks ettiradi — yorug'lik yumshoqroq
  if (olam) {
    return (
      <>
        <ambientLight intensity={0.62} />
        <directionalLight position={[3, 5, 5]} intensity={1.35} />
        <directionalLight position={[-3, 1.5, 5]} intensity={0.45} />
      </>
    );
  }
  if (category === 'astronomy') {
    return (
      <>
        <ambientLight intensity={0.32} />
        <pointLight position={[0, 0, 0]} intensity={2.6} color="#fff0c4" distance={14} decay={1.4} />
        <directionalLight position={[6, 5, 6]} intensity={0.5} color="#cfe4ff" />
        <directionalLight position={[-6, -3, -4]} intensity={0.22} color="#5f7fd0" />
      </>
    );
  }
  if (category === 'anatomy') {
    return (
      <>
        <ambientLight intensity={1.0} />
        <directionalLight position={[5, 8, 6]} intensity={1.9} color="#fff4ea" />
        <directionalLight position={[-4, -2, 4]} intensity={0.7} color="#ffd9d0" />
        <directionalLight position={[0, 3, -5]} intensity={0.55} />
      </>
    );
  }
  return (
    <>
      <ambientLight intensity={1.2} />
      <directionalLight position={[5,  8,  6]} intensity={2.0} />
      <directionalLight position={[-4,-3,  4]} intensity={0.8} color="#aabbff" />
      <directionalLight position={[0,  3, -5]} intensity={0.5} />
      <pointLight       position={[0,  0,  6]} intensity={0.5} color="#5ad2f0" />
    </>
  );
}

// ─── 3D yorliqlar ────────────────────────────────────────────────────────────
// Qism nomi modelning O'ZIGA biriktiriladi — o'quvchi nomni narsaning
// yonida ko'radi, yon paneldan izlab o'tirmaydi.
function PartLabel({ position, text, tone = 'sel' }) {
  const bg = tone === 'sel' ? 'rgba(240,193,75,0.95)' : 'rgba(77,147,218,0.92)';
  const fg = tone === 'sel' ? '#231a05' : '#04121f';
  return (
    <Html position={position} center distanceFactor={7} zIndexRange={[40, 0]}
      style={{ pointerEvents:'none', userSelect:'none' }}>
      <div style={{
        display:'flex', alignItems:'center', gap:5, whiteSpace:'nowrap',
        transform:'translateY(-14px)',
      }}>
        <span style={{
          background:bg, color:fg, borderRadius:3,
          padding:'3px 9px', fontSize:12, fontWeight:700,
          fontFamily:"'Manrope', system-ui, sans-serif",
          boxShadow:'0 4px 14px rgba(0,0,0,0.45)',
        }}>{text}</span>
      </div>
      <div style={{
        width:1.5, height:14, margin:'0 auto',
        background:bg, opacity:0.75, transform:'translateY(-14px)',
      }}/>
    </Html>
  );
}

// ─── Sinf xonasi — doska, deraza, soat, chiroqlar, stol ──────────────────────
// Model endi bo'shliqda emas, sinf o'rtasidagi stol ustida turadi. Hamma
// meshda raycast o'chirilgan — pinch/scalpel tanlash faqat model meshlariga
// tegadi. Deraza teshigidan CSS yulduzli fon ko'rinadi (canvas alpha).
const NO_RAYCAST = () => null;

// Doskaga matn yozish — o'zbekcha so'zlarni bo'lmasdan qatorlarga bo'ladi
function chalkWrap(g, text, maxWidth, maxLines) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (g.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
      if (lines.length === maxLines) break;
    } else line = test;
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines) {
    const last = lines[maxLines - 1];
    if (g.measureText(last).width > maxWidth - 40) lines[maxLines - 1] = last.replace(/\s+\S+$/, '…');
  }
  return lines;
}

/**
 * Doska — jonli o'quv taxtasi. Mavzu sarlavhasi tanlangan modeldan,
 * pastdagi izoh esa tanlangan qismdan olinadi: o'quvchi qismni tanlasa,
 * doskada shu qism haqidagi dars paydo bo'ladi.
 */
function makeChalkboardTexture({ topic, subtitle, partName, partInfo, terms }) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#2E3A36'; g.fillRect(0, 0, 1024, 512);

  // eski bo'r izlari — artilgan doska hissi
  g.globalAlpha = 0.045; g.fillStyle = '#F2EFE6';
  for (let i = 0; i < 16; i++) g.fillRect((i * 137) % 880, (i * 91) % 440, 130, 20);
  g.globalAlpha = 1;

  const CHALK = 'rgba(242,239,230,0.94)';
  const CHALK_DIM = 'rgba(242,239,230,0.62)';
  const FONT = "'Comic Sans MS', 'Segoe Print', 'Bradley Hand', cursive";

  // Sarlavha — mavzu
  g.fillStyle = CHALK;
  g.font = `600 56px ${FONT}`;
  g.fillText(topic, 56, 92);
  g.strokeStyle = 'rgba(242,239,230,0.8)'; g.lineWidth = 3;
  const tw = Math.min(g.measureText(topic).width, 880);
  g.beginPath(); g.moveTo(56, 118); g.lineTo(56 + tw, 113); g.stroke();

  g.fillStyle = CHALK_DIM;
  g.font = `400 30px ${FONT}`;
  g.fillText(subtitle, 58, 158);

  if (partName) {
    // Qism tanlangan — dars rejimi
    g.fillStyle = CHALK;
    g.font = `600 42px ${FONT}`;
    g.fillText('→ ' + partName, 58, 232);

    g.fillStyle = CHALK_DIM;
    g.font = `400 28px ${FONT}`;
    chalkWrap(g, partInfo || '', 900, 6).forEach((ln, i) => {
      g.fillText(ln, 58, 288 + i * 38);
    });
  } else {
    // Qism tanlanmagan — mavzu atamalari ro'yxati
    g.fillStyle = CHALK;
    g.font = `400 32px ${FONT}`;
    terms.slice(0, 6).forEach((t, i) => {
      const col = i % 2, row = (i / 2) | 0;
      g.fillText('• ' + t, 62 + col * 470, 236 + row * 62);
    });
    g.fillStyle = 'rgba(242,239,230,0.45)';
    g.font = `400 26px ${FONT}`;
    g.fillText('🤏 qismni tanlang — bu yerda tushuntirish chiqadi', 62, 452);
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Model konfiguratsiyasidan doska mazmunini yig'ish
function boardContent(modelCfg, partName, partInfo) {
  const CAT = { biology:'BIOLOGIYA · hujayra', anatomy:'ANATOMIYA · inson tanasi', astronomy:'ASTRONOMIYA · koinot', chemistry:'KIMYO · tajriba va molekulalar' };
  const terms = modelCfg?.parts && Object.keys(modelCfg.parts).length
    ? Object.values(modelCfg.parts).map(p => p.label)
    : (modelCfg?.meshNames || []).map(m => m.name);
  return {
    topic: modelCfg?.label || 'OlamLab',
    subtitle: CAT[modelCfg?.category] || 'OlamLab · 3D dars',
    partName: partName || '',
    partInfo: partInfo || '',
    terms: terms.length ? terms : ['3D modelni aylantiring', 'qismlarni tanlang', 'AI ustozdan so\'rang'],
  };
}

// Astronomiya uchun sinf xonasi o'rniga koinot: yulduzlar maydoni.
function SpaceRoom() {
  const stars = useMemo(() => {
    const n = 420, pos = new Float32Array(n * 3);
    let seed = 7;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let i = 0; i < n; i++) {
      const r = 16 + rnd() * 22;
      const th = rnd() * Math.PI * 2, ph = Math.acos(rnd() * 2 - 1);
      pos[i*3]   = r * Math.sin(ph) * Math.cos(th);
      pos[i*3+1] = r * Math.cos(ph) * 0.6;
      pos[i*3+2] = r * Math.sin(ph) * Math.sin(th);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  return (
    <group>
      <points raycast={NO_RAYCAST} geometry={stars}>
        <pointsMaterial size={0.13} color="#dce9ff" sizeAttenuation transparent opacity={0.85} />
      </points>
      <mesh raycast={NO_RAYCAST}>
        <sphereGeometry args={[42, 24, 16]} />
        <meshBasicMaterial color="#060b1a" side={THREE.BackSide} />
      </mesh>
    </group>
  );
}

function LabRoom({ board }) {
  const chalkTex = useMemo(
    () => makeChalkboardTexture(board),
    [board.topic, board.subtitle, board.partName, board.partInfo],
  );
  const floorY = -2.6;
  const backZ  = -5.5;
  const ceilY  = 3.4;
  // Deraza teshigi: x -6.25..-1.75, y -0.45..2.25 (chapda)
  // Doska: x markazi 3.8 (o'ngda) · Soat: x 0, tepada
  const winL = -6.25, winR = -1.75, winB = -0.45, winT = 2.25;
  return (
    <group>
      {/* pol — yog'och */}
      <mesh raycast={NO_RAYCAST} position={[0, floorY, 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[16, 12]} />
        <meshStandardMaterial color="#7a5f3f" roughness={0.85} />
      </mesh>
      {/* shift */}
      <mesh raycast={NO_RAYCAST} position={[0, ceilY, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[16, 12]} />
        <meshStandardMaterial color="#8c8577" roughness={1} />
      </mesh>

      {/* orqa devor — deraza teshigi bilan 4 segment */}
      <mesh raycast={NO_RAYCAST} position={[(winL - 8) / 2, 0.4, backZ]}>
        <planeGeometry args={[8 + winL, 6]} />
        <meshStandardMaterial color="#8a8172" roughness={0.95} />
      </mesh>
      <mesh raycast={NO_RAYCAST} position={[(winR + 8) / 2, 0.4, backZ]}>
        <planeGeometry args={[8 - winR, 6]} />
        <meshStandardMaterial color="#8a8172" roughness={0.95} />
      </mesh>
      <mesh raycast={NO_RAYCAST} position={[(winL + winR) / 2, (floorY + winB) / 2, backZ]}>
        <planeGeometry args={[winR - winL, winB - floorY]} />
        <meshStandardMaterial color="#8a8172" roughness={0.95} />
      </mesh>
      <mesh raycast={NO_RAYCAST} position={[(winL + winR) / 2, (winT + ceilY) / 2, backZ]}>
        <planeGeometry args={[winR - winL, ceilY - winT]} />
        <meshStandardMaterial color="#8a8172" roughness={0.95} />
      </mesh>
      {/* pastki panel (wainscot) — orqa devor bo'ylab */}
      <mesh raycast={NO_RAYCAST} position={[0, -1.85, backZ + 0.02]}>
        <planeGeometry args={[16, 1.5]} />
        <meshStandardMaterial color="#6b5f4d" roughness={0.9} />
      </mesh>
      {/* plintus */}
      <mesh raycast={NO_RAYCAST} position={[0, floorY + 0.08, backZ + 0.04]}>
        <boxGeometry args={[16, 0.16, 0.06]} />
        <meshStandardMaterial color="#4a4034" roughness={0.85} />
      </mesh>

      {/* deraza romi — yog'och, o'rtada bitta to'siq */}
      {[
        { p: [winL - 0.1, 0.9, backZ + 0.05], s: [0.2, 2.95, 0.18] },
        { p: [winR + 0.1, 0.9, backZ + 0.05], s: [0.2, 2.95, 0.18] },
        { p: [(winL + winR) / 2, winT + 0.1, backZ + 0.05], s: [4.9, 0.2, 0.18] },
        { p: [(winL + winR) / 2, winB - 0.1, backZ + 0.05], s: [4.9, 0.2, 0.18] },
        { p: [(winL + winR) / 2, 0.9, backZ + 0.05], s: [0.09, 2.7, 0.14] },
        { p: [(winL + winR) / 2, 0.9, backZ + 0.05], s: [4.6, 0.09, 0.14] },
      ].map((f, i) => (
        <mesh key={`wf${i}`} raycast={NO_RAYCAST} position={f.p}>
          <boxGeometry args={f.s} />
          <meshStandardMaterial color="#5b4a35" roughness={0.7} />
        </mesh>
      ))}
      {/* deraza tokchasi */}
      <mesh raycast={NO_RAYCAST} position={[(winL + winR) / 2, winB - 0.24, backZ + 0.14]}>
        <boxGeometry args={[5.1, 0.09, 0.34]} />
        <meshStandardMaterial color="#5b4a35" roughness={0.7} />
      </mesh>

      {/* doska — yashil, yog'och romli, bo'r yozuvli */}
      <group position={[3.8, 0.9, backZ + 0.06]}>
        <mesh raycast={NO_RAYCAST} position={[0, 0, -0.02]}>
          <boxGeometry args={[4.9, 2.7, 0.06]} />
          <meshStandardMaterial color="#5b4a35" roughness={0.7} />
        </mesh>
        <mesh raycast={NO_RAYCAST} position={[0, 0, 0.02]}>
          <planeGeometry args={[4.6, 2.4]} />
          <meshStandardMaterial map={chalkTex} roughness={0.92} />
        </mesh>
        {/* bo'r tokchasi + bo'r */}
        <mesh raycast={NO_RAYCAST} position={[0, -1.42, 0.1]}>
          <boxGeometry args={[4.9, 0.07, 0.22]} />
          <meshStandardMaterial color="#5b4a35" roughness={0.7} />
        </mesh>
        <mesh raycast={NO_RAYCAST} position={[-1.6, -1.36, 0.1]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.02, 0.02, 0.14, 8]} />
          <meshStandardMaterial color="#F2EFE6" roughness={0.9} />
        </mesh>
      </group>

      {/* devor soati — 10:10 */}
      <group position={[0, 2.65, backZ + 0.06]}>
        <mesh raycast={NO_RAYCAST}>
          <cylinderGeometry args={[0.38, 0.38, 0.05, 28]} />
          <meshStandardMaterial color="#5b4a35" roughness={0.5} />
        </mesh>
        <mesh raycast={NO_RAYCAST} position={[0, 0, 0.028]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.33, 28]} />
          <meshBasicMaterial color="#e8e4d8" />
        </mesh>
        <mesh raycast={NO_RAYCAST} position={[-0.09, 0.09, 0.032]} rotation={[Math.PI / 2, 0, Math.PI / 4]}>
          <planeGeometry args={[0.035, 0.2]} />
          <meshBasicMaterial color="#23282B" />
        </mesh>
        <mesh raycast={NO_RAYCAST} position={[0.1, 0.12, 0.032]} rotation={[Math.PI / 2, 0, -Math.PI / 3.2]}>
          <planeGeometry args={[0.028, 0.28]} />
          <meshBasicMaterial color="#23282B" />
        </mesh>
      </group>

      {/* doska ostidagi shkaf */}
      <mesh raycast={NO_RAYCAST} position={[3.8, -2.05, backZ + 0.32]}>
        <boxGeometry args={[3.6, 1.1, 0.55]} />
        <meshStandardMaterial color="#4A3826" roughness={0.8} />
      </mesh>
      {[2.9, 3.8, 4.7].map((x) => (
        <mesh key={`kn${x}`} raycast={NO_RAYCAST} position={[x, -2.0, backZ + 0.61]}>
          <sphereGeometry args={[0.035, 10, 8]} />
          <meshStandardMaterial color="#8a765c" roughness={0.5} metalness={0.4} />
        </mesh>
      ))}

      {/* yon devorlar */}
      <mesh raycast={NO_RAYCAST} position={[-8, 0.4, 0.5]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[12, 6]} />
        <meshStandardMaterial color="#7d7566" roughness={0.95} />
      </mesh>
      <mesh raycast={NO_RAYCAST} position={[8, 0.4, 0.5]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[12, 6]} />
        <meshStandardMaterial color="#7d7566" roughness={0.95} />
      </mesh>

      {/* shift chiroqlari — iliq nur (geometriya, haqiqiy nur emas) */}
      {[-2.6, 2.6].map((x) => (
        <group key={`lamp${x}`} position={[x, ceilY, -2]}>
          <mesh raycast={NO_RAYCAST} position={[0, -0.4, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.8, 6]} />
            <meshStandardMaterial color="#4a4034" roughness={0.7} />
          </mesh>
          <mesh raycast={NO_RAYCAST} position={[0, -0.85, 0]}>
            <coneGeometry args={[0.34, 0.26, 20, 1, true]} />
            <meshStandardMaterial color="#8b7355" roughness={0.6} side={THREE.DoubleSide} />
          </mesh>
          <mesh raycast={NO_RAYCAST} position={[0, -0.94, 0]}>
            <sphereGeometry args={[0.09, 14, 10]} />
            <meshBasicMaterial color="#ffe9bd" toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* ── stol — model shu yerda turadi ── */}
      <group>
        <mesh raycast={NO_RAYCAST} position={[0, -1.23, 0]}>
          <boxGeometry args={[7, 0.16, 4.4]} />
          <meshStandardMaterial color="#7d5f40" roughness={0.62} />
        </mesh>
        <mesh raycast={NO_RAYCAST} position={[0, -1.42, 2.14]}>
          <boxGeometry args={[7, 0.22, 0.1]} />
          <meshStandardMaterial color="#553F28" roughness={0.75} />
        </mesh>
        {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => (
          <mesh
            key={`leg${sx}${sz}`}
            raycast={NO_RAYCAST}
            position={[sx * 3.2, -1.955, sz * 1.9]}
          >
            <boxGeometry args={[0.2, 1.29, 0.2]} />
            <meshStandardMaterial color="#4A3826" roughness={0.8} />
          </mesh>
        ))}
        {/* model ostidagi yumshoq soya */}
        <mesh raycast={NO_RAYCAST} position={[0, -1.148, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.05, 32]} />
          <meshBasicMaterial color="#000000" transparent opacity={0.28} />
        </mesh>
      </group>
    </group>
  );
}

// ─── Aylanish + zoom ──────────────────────────────────────────────────────────
function SceneGroup({ rotation, scale, children }) {
  const ref = useRef();
  useFrame(() => {
    if (!ref.current) return;
    ref.current.rotation.x += (rotation.x - ref.current.rotation.x) * 0.12;
    ref.current.rotation.y += (rotation.y - ref.current.rotation.y) * 0.12;
    const s = ref.current.scale.x;
    ref.current.scale.setScalar(s + (scale - s) * 0.12);
  });
  return <group ref={ref}>{children}</group>;
}

// ─── Spinner ──────────────────────────────────────────────────────────────────
function Spinner() {
  const ref = useRef();
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.y = clock.getElapsedTime() * 1.2;
    ref.current.rotation.x = Math.sin(clock.getElapsedTime() * 0.7) * 0.4;
  });
  return (
    <mesh ref={ref}>
      <torusKnotGeometry args={[0.45, 0.13, 80, 16]} />
      <meshStandardMaterial color="#5ad2f0" wireframe emissive="#5ad2f0" emissiveIntensity={0.4} />
    </mesh>
  );
}

// ─── GLB Scene ────────────────────────────────────────────────────────────────
// Centering useMemo ichida bir marta — model o'zgarganda ham ishlaydi
function GLBScene({ modelCfg, explodeOpen, highlightPart, selectedMeshKey,
                    onPartHover, onPartClick, pinchPoint,
                    scalpelTrail, scalpelClipPlane, onScalpelHit,
                    showLabels = false, partLabelOf }) {
  // Modellar Draco bilan siqilgan (270MB → 28MB). Dekoder '/draco/' dan —
  // ya'ni LOKAL fayllardan yuklanadi, CDN dan emas: internet sekin yoki
  // yo'q bo'lsa ham modellar ochiladi.
  const { scene, animations }  = useGLTF(modelCfg.file, `${import.meta.env.BASE_URL}draco/`);
  const { camera, raycaster, gl } = useThree();
  const origPos                = useRef([]);
  const origCenter             = useRef(new THREE.Vector3());

  const { obj, meshes, scl, span, objCenter, groupOf, groupCount } = useMemo(() => {
    const c  = scene.clone(true);
    const ms = [];
    const matKeys = [];

    // Material klonlash + rang
    c.traverse(node => {
      if (!node.isMesh) return;
      // Material nomini klonlashdan OLDIN olamiz — guruhlash uchun kalit
      const srcMat = Array.isArray(node.material) ? node.material[0] : node.material;
      matKeys.push(srcMat?.name || `__${ms.length}`);
      node.material = Array.isArray(node.material)
        ? node.material.map(m => m.clone())
        : node.material.clone();
      const col = modelCfg.meshColors?.[ms.length];
      if (col != null) {
        const mat = Array.isArray(node.material) ? node.material[0] : node.material;
        mat?.color?.setHex(col);
      }
      ms.push(node);
    });

    // ── Mantiqiy qismlar ────────────────────────────────────────────────
    // Ba'zi GLB'larda bitta organoid minglab alohida meshdan iborat
    // (hayvon hujayrasida 2002 ta ribosoma sharchasi). Bunday modelda
    // mesh indeksi qism nomi bo'la olmaydi. `groupBy: 'material'` bo'lsa
    // bir xil materialli meshlar BITTA qism sifatida qaraladi.
    let groups, gCount;
    if (modelCfg.groupBy === 'material') {
      const seen = new Map();
      groups = matKeys.map(k => {
        if (!seen.has(k)) seen.set(k, seen.size);
        return seen.get(k);
      });
      gCount = seen.size;
    } else {
      groups = ms.map((_, i) => i);
      gCount = ms.length;
    }

    // ── TO'G'RI centering: useMemo ichida, matrixlar yangilangandan keyin ──
    // c.updateMatrixWorld endi barcha nodes ni to'g'ri hisoblaydi
    c.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(c);

    let scaleFactor = 1;
    const center = new THREE.Vector3();
    let maxDim = 1;
    if (!box.isEmpty()) {
      const size = new THREE.Vector3();
      box.getCenter(center);
      box.getSize(size);
      maxDim = Math.max(size.x, size.y, size.z, 0.001);
      scaleFactor = TARGET_SIZE / maxDim;

      // Scene root ni markazga keltirish — barcha bolalar shu bilan siljiydi
      // Bu usul matrixlarga bog'liq emas, to'g'ridan-to'g'ri ishlaydi
      c.position.sub(center);
      c.updateMatrixWorld(true);
    }

    // span/objCenter — modelning O'Z birligidagi kattaligi va markazi.
    // Ajratish masofasi shular orqali hisoblanadi, shuning uchun model
    // qanday birlikda chizilganidan qat'i nazar bir xil ko'rinadi.
    return { obj: c, meshes: ms, scl: scaleFactor, span: maxDim,
             objCenter: center, groupOf: groups, groupCount: gCount };
  }, [scene, modelCfg.id]); // eslint-disable-line

  // ── Yorliqlar uchun mesh dunyo pozitsiyalari ───────────────────────────
  const [labelPts, setLabelPts] = useState([]);
  useEffect(() => {
    if (!showLabels && !selectedMeshKey) { setLabelPts([]); return; }
    const box = new THREE.Box3(), c = new THREE.Vector3();
    // Bitta organoid ko'p meshdan iborat bo'lishi mumkin — yorliq guruhga
    // bitta qo'yiladi va guruhning umumiy bbox'i ustida turadi.
    const acc = new Map();
    meshes.forEach((m, i) => {
      const g = groupOf[i] ?? i;
      if (!showLabels && `mesh_${g}` !== selectedMeshKey) return;
      box.setFromObject(m); if (box.isEmpty()) return;
      const cur = acc.get(g);
      if (cur) cur.union(box); else acc.set(g, box.clone());
    });
    const pts = [];
    acc.forEach((bb, g) => {
      const key = `mesh_${g}`;
      const label = partLabelOf?.(key);
      if (!label) return;
      bb.getCenter(c);
      pts.push({ key, label, pos: [c.x, bb.max.y, c.z] });
    });
    setLabelPts(pts.slice(0, 14));
  }, [showLabels, selectedMeshKey, meshes, explodeOpen, partLabelOf, groupOf]);

  // GLB ichidagi animatsiya (masalan, sayyoralar orbitasi)
  const mixer = useMemo(() => {
    if (!modelCfg.hasAnimation || !animations?.length) return null;
    const m = new THREE.AnimationMixer(obj);
    animations.forEach(clip => m.clipAction(clip).play());
    return m;
  }, [obj, animations, modelCfg.hasAnimation]);

  useFrame((_, delta) => mixer?.update(delta));

  // Explode uchun world bbox pozitsiyalarini saqlash
  const capturedRef = useRef(false);

  useEffect(() => {
    capturedRef.current = false;
    origPos.current = meshes.map(m => ({ local: m.position.clone(), target: null }));
    origCenter.current = new THREE.Vector3(0, 0, 0);
  }, [meshes]);

  // Highlight
  useEffect(() => {
    meshes.forEach((mesh, i) => {
      const gk = `mesh_${groupOf[i] ?? i}`;
      const active = gk === highlightPart || gk === selectedMeshKey;
      const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      if (!mat) return;
      if (!mat.emissive) mat.emissive = new THREE.Color(0);
      mat.emissive.setHex(active ? 0x00aaff : 0x000000);
      mat.emissiveIntensity = active ? 0.6 : 0;
    });
  }, [highlightPart, selectedMeshKey, meshes, groupOf]);

  // Explode animatsiyasi
  useFrame(() => {
    // Animatsiyali model — mixer pozitsiyalarni boshqaradi, explode lerp aralashmasin
    if (mixer) return;
    const origs = origPos.current;
    if (!origs.length) return;

    // ── Birinchi frame: ajralish yo'nalishi va masofasi BIR MARTA hisoblanadi ──
    if (!capturedRef.current) {
      capturedRef.current = true;

      // Markazlarni modelning O'Z (obj) fazosida olamiz — world fazoda emas.
      // Aks holda foydalanuvchi modelni burganda ajralish yo'nalishi ham
      // burilib, qismlar suzib ketardi.
      const ctrs = meshes.map(mesh => {
        const box = new THREE.Box3().setFromObject(mesh);
        const wp  = new THREE.Vector3();
        box.isEmpty() ? mesh.getWorldPosition(wp) : box.getCenter(wp);
        return obj.worldToLocal(wp).sub(objCenter);
      });

      // Guruh markazlari — bitta organoidning barcha meshlari yaxlit siljiydi
      // (2002 ta ribosoma alohida-alohida uchib ketmaydi).
      const gSum = Array.from({ length: groupCount }, () => new THREE.Vector3());
      const gNum = new Array(groupCount).fill(0);
      ctrs.forEach((v, i) => { const g = groupOf[i]; gSum[g].add(v); gNum[g]++; });
      const gCtr = gSum.map((v, g) => (gNum[g] ? v.divideScalar(gNum[g]) : v));

      const a = new THREE.Vector3(), b = new THREE.Vector3();
      meshes.forEach((mesh, i) => {
        const d = origs[i];
        if (!d || !mesh.parent) return;
        const ctr = gCtr[groupOf[i]];
        const r   = ctr.length();

        // Konsentrik qatlamlar (hujayra devori, membrana, markaziy vakuola)
        // markazda yotadi — radius ~0. Ularni oltin burchak bo'yicha
        // yelpig'ich qilib yoyamiz, aks holda joyida qolib ketardi.
        const dir = r > span * 0.012
          ? ctr.clone().divideScalar(r)
          : (() => {
              const t = groupOf[i] * 2.39996;
              return new THREE.Vector3(Math.cos(t), Math.sin(t) * 0.62,
                                       Math.sin(t * 0.5) * 0.45).normalize();
            })();

        // Konsentrik qatlamlar bir-birining ichida yotadi — ular kattaroq
        // masofaga chiqmasa, tashqi qobiq (hujayra devori) ichkarisini
        // baribir yopib turadi.
        const spread = r > span * 0.012
          ? Math.max(r * 0.85, span * 0.22)
          : span * 0.46;

        // obj fazosidagi siljishni meshning OTA-ONA fazosiga o'tkazamiz.
        // GLB'lar ko'pincha 0.01 ichki scale bilan keladi; buni hisobga
        // olmaganimiz uchun o'simlik hujayrasi umuman ajralmayotgan edi.
        a.copy(ctr).add(objCenter);
        obj.localToWorld(a); mesh.parent.worldToLocal(a);
        b.copy(ctr).addScaledVector(dir, spread).add(objCenter);
        obj.localToWorld(b); mesh.parent.worldToLocal(b);

        d.target = d.local.clone().add(b.sub(a));
      });
      return;
    }

    meshes.forEach((mesh, i) => {
      const d = origs[i];
      if (!d) return;
      const to = explodeOpen && d.target ? d.target : d.local;
      mesh.position.lerp(to, explodeOpen ? 0.09 : 0.12);
    });
  });

  // ── Scalpel raycast — trail bo'ylab kesishgan meshlarni topish ────────────
  useEffect(() => {
    if (!scalpelTrail || scalpelTrail.length < 3) return;
    const hitSet = new Set();
    // Har 4 nuqtadan raycast (performance uchun)
    for (let i = 0; i < scalpelTrail.length; i += 4) {
      const pt  = scalpelTrail[i];
      const ndc = new THREE.Vector2(pt.x * 2 - 1, -(pt.y * 2 - 1));
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(meshes, true);
      hits.forEach(h => {
        let obj = h.object;
        while (obj && !meshes.includes(obj)) obj = obj.parent;
        if (!obj && meshes.length === 1) obj = meshes[0];
        if (obj) hitSet.add(meshes.indexOf(obj));
      });
    }
    if (hitSet.size > 0) onScalpelHit?.(Array.from(hitSet));
  }, [scalpelTrail]); // eslint-disable-line

  // ── Clipping plane — scalpeldan kesim tekisligi qo'llash ─────────────────
  useEffect(() => {
    if (!scalpelClipPlane) {
      // Kesimni o'chirish
      meshes.forEach(mesh => {
        const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        if (mat) { mat.clippingPlanes = []; mat.needsUpdate = true; }
      });
      gl.localClippingEnabled = false;
      return;
    }
    // Kesimni qo'llash — har bir meshga clipping plane
    gl.localClippingEnabled = true;
    meshes.forEach(mesh => {
      const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      if (mat) {
        mat.clippingPlanes = [scalpelClipPlane];
        mat.clipShadows    = true;
        mat.side           = THREE.DoubleSide; // ichki yuzani ko'rish uchun
        mat.needsUpdate    = true;
      }
    });
    return () => {
      // cleanup: komponent unmount bo'lganda kesimni o'chirish
      meshes.forEach(mesh => {
        const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        if (mat) { mat.clippingPlanes = []; mat.needsUpdate = true; }
      });
    };
  }, [scalpelClipPlane, meshes]); // eslint-disable-line

  // Pinch → raycast tanlash
  useEffect(() => {
    if (!pinchPoint || !meshes.length) return;
    const ndc = new THREE.Vector2(pinchPoint.normX * 2 - 1, -(pinchPoint.normY * 2 - 1));
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(meshes, true);
    if (!hits.length) return;
    let hit = hits[0].object;
    while (hit && !meshes.includes(hit)) hit = hit.parent;
    // 1 ta mesh bo'lsa — fallback
    if (!hit && meshes.length === 1) hit = meshes[0];
    if (!hit) return;
    const idx = meshes.indexOf(hit);
    if (idx >= 0) doClick(idx, meshes[idx]);
  }, [pinchPoint?.id]); // eslint-disable-line

  function doClick(idx, meshObj) {
    const geo = meshObj.geometry;
    const rawData = {
      positions: geo.attributes.position ? Array.from(geo.attributes.position.array) : [],
      normals:   geo.attributes.normal   ? Array.from(geo.attributes.normal.array)   : null,
      indices:   geo.index               ? Array.from(geo.index.array)               : null,
      color:     modelCfg.meshColors?.[idx] ?? 0x4488cc,
      meshIndex: idx,
    };

    // Mantiqiy qism indeksi (material bo'yicha guruhlangan modellarda
    // mesh indeksidan farq qiladi).
    const g = groupOf[idx] ?? idx;

    // 1-ustuvorlik: meshNames[g]; bitta yozuvli model — barcha meshlar uchun
    const mn = modelCfg.meshNames;
    const mnEntry = mn?.[g] ?? (mn?.length === 1 ? mn[0] : null);
    if (mnEntry) {
      onPartClick?.(`mesh_${g}`, mnEntry.name, rawData);
      return;
    }

    // 2-ustuvorlik: mesh.name → parts key bilan moslashtirish
    // (brain.glb da meshlar "frontal", "parietal" kabi nomlar bilan saqlangan bo'lishi mumkin)
    const meshRawName = (meshObj.name || '').toLowerCase();
    const parts = modelCfg.parts || {};
    const matchedKey = Object.keys(parts).find(k =>
      meshRawName.includes(k.toLowerCase()) || k.toLowerCase().includes(meshRawName)
    );
    if (matchedKey) {
      onPartClick?.(matchedKey, parts[matchedKey].label, rawData);
      return;
    }

    // 3-ustuvorlik: mesh indeksi bo'yicha parts qiymatlaridan birini olish
    const partValues = Object.entries(parts);
    if (partValues[g]) {
      const [pKey, pVal] = partValues[g];
      onPartClick?.(pKey, pVal.label, rawData);
      return;
    }

    // Fallback
    onPartClick?.(`mesh_${g}`, `Qism ${g + 1}`, rawData);
  }

  const initRot = modelCfg.initialRotation ?? [0, 0, 0];

  // scl — JSX da scale sifatida beriladi (group transformi), birorta useFrame kerak emas
  return (
    <group scale={scl}>
      <group rotation={initRot}>
        {labelPts.map(p => (
          <PartLabel key={p.key} position={p.pos} text={p.label}
            tone={p.key === selectedMeshKey ? 'sel' : 'hl'} />
        ))}
        <primitive
          object={obj}
          onPointerOver={e => {
            e.stopPropagation();
            let idx = meshes.indexOf(e.object);
            if (idx < 0) {
              let p = e.object.parent;
              while (p && idx < 0) { idx = meshes.indexOf(p); p = p.parent; }
            }
            if (idx < 0 && meshes.length === 1) idx = 0;
            if (idx < 0) return;
            const gh = groupOf[idx] ?? idx;
            onPartHover?.(`mesh_${gh}`, (modelCfg.meshNames?.[gh] ?? (modelCfg.meshNames?.length === 1 ? modelCfg.meshNames[0] : null))?.name ?? `Qism ${gh + 1}`);
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            onPartHover?.(null, null);
            document.body.style.cursor = 'default';
          }}
          onClick={e => {
            e.stopPropagation();
            // e.object ni to'g'ridan-to'g'ri tekshir
            let idx = meshes.indexOf(e.object);
            // Topilmasa — parent chain bo'yicha qidirish
            if (idx < 0) {
              let p = e.object.parent;
              while (p && idx < 0) { idx = meshes.indexOf(p); p = p.parent; }
            }
            // Hali ham topilmasa va 1 ta mesh bo'lsa — uni tanlash
            if (idx < 0 && meshes.length === 1) idx = 0;
            if (idx >= 0) doClick(idx, meshes[idx]);
          }}
        />
      </group>
    </group>
  );
}


// ─── Scalpel Trail — 3D da model bilan birga aylanadi ────────────────────────

// ─── Procedural Miya ──────────────────────────────────────────────────────────
const BRAIN_GEO = {
  frontal:    { pos: [0,    0.28,  0.52],  sc: [0.58, 0.46, 0.46] },
  parietal:   { pos: [0,    0.52, -0.08],  sc: [0.50, 0.38, 0.40] },
  temporal_l: { pos: [-0.54, 0,    0.10],  sc: [0.28, 0.28, 0.44] },
  temporal_r: { pos: [ 0.54, 0,    0.10],  sc: [0.28, 0.28, 0.44] },
  occipital:  { pos: [0,    0.08, -0.62],  sc: [0.44, 0.38, 0.36] },
  cerebellum: { pos: [0,   -0.52, -0.42],  sc: [0.46, 0.30, 0.40] },
  brainstem:  { pos: [0,   -0.80,  0],     sc: [0.13, 0.38, 0.13], cyl: true },
};

function BrainPart({ partKey, cfg, partDef, isHL, isSel, onHover, onClick }) {
  const meshRef = useRef();
  const color   = partDef?.color ?? 0x888888;
  const active  = isHL || isSel;
  const geo = useMemo(() =>
    cfg.cyl
      ? new THREE.CylinderGeometry(0.5, 0.65, 1, 14)
      : new THREE.SphereGeometry(0.5, 22, 18),
  [cfg.cyl]);
  useFrame(() => {
    if (!meshRef.current?.material) return;
    const t = active ? 0.55 : 0;
    meshRef.current.material.emissiveIntensity +=
      (t - meshRef.current.material.emissiveIntensity) * 0.12;
  });
  return (
    <mesh ref={meshRef} position={cfg.pos} scale={cfg.sc} geometry={geo}
      onPointerOver={e => { e.stopPropagation(); onHover?.(partKey, partDef?.label ?? partKey); document.body.style.cursor='pointer'; }}
      onPointerOut={() => { onHover?.(null,null); document.body.style.cursor='default'; }}
      onClick={e => { e.stopPropagation(); onClick?.(partKey, partDef?.label ?? partKey, null); }}
    >
      <meshStandardMaterial color={color} roughness={0.6} metalness={0.08}
        emissive={new THREE.Color(color)} emissiveIntensity={0} />
    </mesh>
  );
}

function ProceduralBrain({ modelCfg, highlightPart, selectedMeshKey, onPartHover, onPartClick }) {
  return (
    <group>
      {Object.entries(BRAIN_GEO).map(([key, cfg]) => (
        <BrainPart key={key} partKey={key} cfg={cfg}
          partDef={modelCfg.parts?.[key]}
          isHL={highlightPart===key} isSel={selectedMeshKey===key}
          onHover={onPartHover} onClick={onPartClick}
        />
      ))}
    </group>
  );
}

// ─── Protsedural Quyosh tizimi ────────────────────────────────────────────────
// GLB o'rniga kod bilan chizilgan: har bir sayyora alohida mesh — pinch bilan
// tanlanadi, musht→kaft bilan hujayra kabi ajraladi. Orbitalar raycast'siz.
const SOLAR_BODIES = [
  { key: 'sun',     r: 0.30,  dist: 0,    color: '#FFC24D', speed: 0,    phase: 0 },
  { key: 'mercury', r: 0.045, dist: 0.48, color: '#9c8a7a', speed: 0.62, phase: 0.5 },
  { key: 'venus',   r: 0.075, dist: 0.66, color: '#d8a35c', speed: 0.45, phase: 2.2 },
  { key: 'earth',   r: 0.085, dist: 0.86, color: '#3d6fd6', speed: 0.36, phase: 4.0 },
  { key: 'mars',    r: 0.06,  dist: 1.05, color: '#c1502e', speed: 0.29, phase: 1.4 },
  { key: 'jupiter', r: 0.19,  dist: 1.32, color: '#c9a878', speed: 0.16, phase: 5.2 },
  { key: 'saturn',  r: 0.16,  dist: 1.66, color: '#d9c08a', speed: 0.12, phase: 3.0, ring: true },
  { key: 'uranus',  r: 0.11,  dist: 1.95, color: '#8fd8d8', speed: 0.09, phase: 0.9 },
  { key: 'neptune', r: 0.105, dist: 2.2,  color: '#3f66e0', speed: 0.07, phase: 5.8 },
  { key: 'pluto',   r: 0.03,  dist: 2.4,  color: '#b8a89a', speed: 0.05, phase: 2.6 },
];
const EXPLODE_MUL = 1.28;

function SolarBody({ body, partDef, moonDef, isHL, isSel, ringHL, moonHL, onHover, onClick, explodeOpen, showLabel = false }) {
  const grp = useRef();
  const meshRef = useRef();
  const ringRef = useRef();
  const moonRef = useRef();
  const distMul = useRef(1);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (!grp.current) return;
    distMul.current += ((explodeOpen ? EXPLODE_MUL : 1) - distMul.current) * 0.06;
    const a = body.phase + t * body.speed * 0.5;
    const d = body.dist * distMul.current;
    grp.current.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
    if (meshRef.current) {
      meshRef.current.rotation.y = t * 0.4;
      const target = isHL || isSel ? 0.6 : body.key === 'sun' ? 0.9 : 0;
      const m = meshRef.current.material;
      m.emissiveIntensity += (target - m.emissiveIntensity) * 0.12;
    }
    if (ringRef.current) {
      const rt = ringHL ? 0.5 : 0;
      ringRef.current.material.emissiveIntensity += (rt - ringRef.current.material.emissiveIntensity) * 0.12;
    }
    if (moonRef.current) {
      const ma = t * 1.4;
      moonRef.current.position.set(Math.cos(ma) * 0.17, 0.03, Math.sin(ma) * 0.17);
      const mt = moonHL ? 0.6 : 0;
      moonRef.current.material.emissiveIntensity += (mt - moonRef.current.material.emissiveIntensity) * 0.12;
    }
  });

  const hover = (key, def) => (e) => {
    e.stopPropagation();
    onHover?.(key, def?.label ?? key);
    document.body.style.cursor = 'pointer';
  };
  const unhover = () => { onHover?.(null, null); document.body.style.cursor = 'default'; };
  const click = (key, def) => (e) => { e.stopPropagation(); onClick?.(key, def?.label ?? key, null); };

  return (
    <group ref={grp}>
      {(showLabel || isSel) && partDef?.label && (
        <PartLabel position={[0, body.r + 0.06, 0]} text={partDef.label}
          tone={isSel ? 'sel' : 'hl'} />
      )}
      <mesh ref={meshRef} userData={{ partKey: body.key }}
        onPointerOver={hover(body.key, partDef)} onPointerOut={unhover}
        onClick={click(body.key, partDef)}
      >
        <sphereGeometry args={[body.r, 26, 20]} />
        <meshStandardMaterial
          color={body.color} roughness={body.key === 'sun' ? 0.4 : 0.65}
          emissive={new THREE.Color(body.key === 'sun' ? '#FF9E1F' : body.color)}
          emissiveIntensity={body.key === 'sun' ? 0.9 : 0}
        />
      </mesh>
      {body.ring && (
        <mesh ref={ringRef} userData={{ partKey: 'saturn_ring' }}
          rotation={[Math.PI / 2.4, 0, 0]}
          onPointerOver={hover('saturn_ring', moonDef?.ringDef)} onPointerOut={unhover}
          onClick={click('saturn_ring', moonDef?.ringDef)}
        >
          <ringGeometry args={[body.r * 1.35, body.r * 2.1, 48]} />
          <meshStandardMaterial
            color="#cdb98e" roughness={0.8} transparent opacity={0.85}
            side={THREE.DoubleSide}
            emissive={new THREE.Color('#cdb98e')} emissiveIntensity={0}
          />
        </mesh>
      )}
      {body.key === 'earth' && (
        <mesh ref={moonRef} userData={{ partKey: 'moon' }}
          onPointerOver={hover('moon', moonDef?.moon)} onPointerOut={unhover}
          onClick={click('moon', moonDef?.moon)}
        >
          <sphereGeometry args={[0.028, 14, 12]} />
          <meshStandardMaterial color="#b9b4ab" roughness={0.9}
            emissive={new THREE.Color('#b9b4ab')} emissiveIntensity={0} />
        </mesh>
      )}
    </group>
  );
}

function ProceduralSolarSystem({
  modelCfg, explodeOpen, highlightPart, selectedMeshKey,
  onPartHover, onPartClick, pinchPoint,
  showLabels = false,
}) {
  const { camera, raycaster } = useThree();
  const rootRef = useRef();
  const ringsRef = useRef();

  // Pinch → sayyora tanlash (GLBScene'dagi bilan bir xil NDC raycast)
  useEffect(() => {
    if (!pinchPoint || !rootRef.current) return;
    const ndc = new THREE.Vector2(pinchPoint.normX * 2 - 1, -(pinchPoint.normY * 2 - 1));
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(rootRef.current.children, true);
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData?.partKey) o = o.parent;
      if (o?.userData?.partKey) {
        const key = o.userData.partKey;
        const def = modelCfg.parts?.[key];
        onPartClick?.(key, def?.label ?? key, null);
        return;
      }
    }
  }, [pinchPoint]); // eslint-disable-line

  // Explode paytida orbita chiziqlari sayyoralar bilan birga kengayadi
  useFrame(() => {
    if (!ringsRef.current) return;
    const s = ringsRef.current.scale.x;
    const target = explodeOpen ? EXPLODE_MUL : 1;
    const ns = s + (target - s) * 0.06;
    ringsRef.current.scale.set(ns, 1, ns);
  });

  const active = (k) => highlightPart === k || selectedMeshKey === k;

  return (
    <group rotation={[0.5, 0, 0]}>
      <group ref={ringsRef}>
        {SOLAR_BODIES.filter((b) => b.dist > 0).map((b) => (
          <mesh key={`orb-${b.key}`} raycast={NO_RAYCAST} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[b.dist - 0.004, b.dist + 0.004, 72]} />
            <meshBasicMaterial color="#9fb6cc" transparent opacity={0.18} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </group>
      <group ref={rootRef}>
        {SOLAR_BODIES.map((b) => (
          <SolarBody key={b.key} body={b}
            partDef={modelCfg.parts?.[b.key]}
            moonDef={{ moon: modelCfg.parts?.moon, ringDef: modelCfg.parts?.saturn_ring }}
            isHL={active(b.key)} isSel={selectedMeshKey === b.key}
            ringHL={active('saturn_ring')} moonHL={active('moon')}
            onHover={onPartHover} onClick={onPartClick}
            explodeOpen={explodeOpen}
            showLabel={showLabels}
          />
        ))}
      </group>
    </group>
  );
}

// Model turiga qarab kerakli komponentni tanlaydi — taqqoslashda ikkala
// tomonda ham ishlatiladi.
function ModelContent({
  cfg, explodeOpen, highlightPart, selectedMeshKey, onPartHover, onPartClick,
  pinchPoint, scalpelTrail, scalpelClipPlane, onScalpelHit,
  showLabels, partLabelOf, side = 'left',
}) {
  if (cfg.olam) {
    return (
      <OlamModel
        key={cfg.id} modelCfg={cfg} explodeOpen={explodeOpen}
        highlightPart={highlightPart} selectedMeshKey={selectedMeshKey}
        onPartHover={onPartHover} onPartClick={onPartClick}
        pinchPoint={pinchPoint} showLabels={showLabels} side={side}
      />
    );
  }
  if (cfg.isProcedural && cfg.id === 'solar_system') {
    return (
      <ProceduralSolarSystem
        modelCfg={cfg} explodeOpen={explodeOpen}
        highlightPart={highlightPart} selectedMeshKey={selectedMeshKey}
        onPartHover={onPartHover} onPartClick={onPartClick}
        pinchPoint={pinchPoint}
        showLabels={showLabels}
      />
    );
  }
  if (cfg.isProcedural) {
    return (
      <ProceduralBrain
        modelCfg={cfg} highlightPart={highlightPart}
        selectedMeshKey={selectedMeshKey}
        onPartHover={onPartHover} onPartClick={onPartClick}
      />
    );
  }
  if (cfg.file) {
    return (
      <GLBScene
        key={cfg.id} modelCfg={cfg} explodeOpen={explodeOpen}
        highlightPart={highlightPart} selectedMeshKey={selectedMeshKey}
        onPartHover={onPartHover} onPartClick={onPartClick}
        pinchPoint={pinchPoint}
        scalpelTrail={scalpelTrail} scalpelClipPlane={scalpelClipPlane}
        onScalpelHit={onScalpelHit}
        showLabels={showLabels} partLabelOf={partLabelOf}
      />
    );
  }
  return <Spinner />;
}

// ─── Asosiy eksport ───────────────────────────────────────────────────────────
export default function ModelScene({
  modelCfg, rotation, scale,
  highlightPart, onPartHover, onPartClick,
  explodeOpen, selectedMeshKey, pinchPoint,
  scalpelTrail, scalpelClipPlane, onScalpelHit,
  selectedPartName, selectedPartInfo,
  showLabels = false,
  partLabelOf, hideRoom = false, captureRef, compareCfg = null,
  compareSelectedKey = null, onComparePartHover, onComparePartClick,
}) {
  const dual = !!compareCfg;
  // Doska mazmuni — model va tanlangan qismga qarab yangilanadi
  const board = useMemo(
    () => boardContent(modelCfg, selectedPartName, selectedPartInfo),
    [modelCfg, selectedPartName, selectedPartInfo],
  );

  // Sichqoncha drag
  const [mouseRot,   setMouseRot]   = useState({ x:0, y:0 });
  const [wheelScale, setWheelScale] = useState(1.0);
  const drag = useRef(null);

  // Model o'zgarganda reset
  useEffect(() => {
    setMouseRot({ x:0, y:0 });
    setWheelScale(1.0);
  }, [modelCfg.id]);

  const onMouseDown = useCallback(e => {
    if (e.button !== 0) return;
    drag.current = { x:e.clientX, y:e.clientY, rot:{...mouseRot} };
  }, [mouseRot]);

  const onMouseMove = useCallback(e => {
    if (!drag.current) return;
    const dx = (e.clientX - drag.current.x) * 0.006;
    const dy = (e.clientY - drag.current.y) * 0.005;
    setMouseRot({ y:drag.current.rot.y+dx, x:drag.current.rot.x+dy });
  }, []);

  const onMouseUp = useCallback(() => { drag.current=null; }, []);

  // ── Sensorli ekran (planshet) ─────────────────────────────────────────────
  // Kamerasiz planshetda ham modelni aylantirish/zoom qilish mumkin bo'lsin.
  const touch = useRef(null);
  const onTouchStart = useCallback(e => {
    if (e.touches.length === 1) {
      touch.current = { mode:'rot', x:e.touches[0].clientX, y:e.touches[0].clientY, rot:{...mouseRot} };
    } else if (e.touches.length === 2) {
      const d = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY);
      touch.current = { mode:'zoom', d, base:wheelScaleRef.current };
    }
  }, [mouseRot]); // eslint-disable-line

  const onTouchMove = useCallback(e => {
    const t = touch.current; if (!t) return;
    if (t.mode === 'rot' && e.touches.length === 1) {
      const dx = (e.touches[0].clientX - t.x) * 0.006;
      const dy = (e.touches[0].clientY - t.y) * 0.005;
      setMouseRot({ y:t.rot.y+dx, x:t.rot.x+dy });
    } else if (t.mode === 'zoom' && e.touches.length === 2) {
      const d = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY);
      setWheelScale(Math.min(8, Math.max(0.1, t.base * (d / (t.d || 1)))));
    }
  }, []); // eslint-disable-line

  const onTouchEnd = useCallback(() => { touch.current = null; }, []);

  // Sichqoncha g'ildiragi — zoom
  // Native listener ishlatamiz (React onWheel passive=true muammosini hal qilish uchun)
  const containerRef = useRef(null);
  const wheelScaleRef = useRef(wheelScale);
  useEffect(() => { wheelScaleRef.current = wheelScale; }, [wheelScale]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handleWheel = e => {
      e.preventDefault();
      const factor = e.deltaY > 0 ? 0.92 : 1.09;
      setWheelScale(s => Math.min(8.0, Math.max(0.1, s * factor)));
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);

  const effectiveRot = {
    x: rotation.x + mouseRot.x,
    y: rotation.y + mouseRot.y,
  };
  // App.jsx scale (hand gesture) * sichqoncha wheel scale
  const effectiveScale = scale * wheelScale;

  return (
    <div ref={containerRef} style={{ width:'100%', height:'100%', touchAction:'none' }}
      onMouseDown={onMouseDown} onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}    onMouseLeave={onMouseUp}
      onTouchStart={onTouchStart} onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}  onTouchCancel={onTouchEnd}
    >
      <Canvas
        camera={{ position:[0,0,5], fov:38, near:0.01, far:2000 }}
        // preserveDrawingBuffer — "Rasmga olish" uchun kerak, aks holda
        // toDataURL bo'sh rasm qaytaradi
        gl={{ antialias:true, alpha:true, localClippingEnabled:true, preserveDrawingBuffer:true }}
        onCreated={({ gl }) => { if (captureRef) captureRef.current = gl.domElement; }}
        style={{ background:'transparent', width:'100%', height:'100%' }}
        dpr={[1,2]}
      >
        <Lights category={modelCfg.category} olam={modelCfg.olam} />
        {!hideRoom && (modelCfg.category === 'astronomy'
          ? <SpaceRoom />
          : <LabRoom board={board} />)}

        {/* Asosiy model */}
        <group position={dual ? [-0.98, 0, 0] : [0, 0, 0]}>
          <SceneGroup rotation={effectiveRot} scale={effectiveScale * (dual ? 0.34 : 1)}>
            <ModelErrorBoundary resetKey={modelCfg.id}>
            <Suspense fallback={<Spinner />}>
              <ModelContent
                cfg={modelCfg} explodeOpen={explodeOpen}
                highlightPart={highlightPart} selectedMeshKey={selectedMeshKey}
                onPartHover={onPartHover} onPartClick={onPartClick}
                pinchPoint={pinchPoint}
                scalpelTrail={scalpelTrail} scalpelClipPlane={scalpelClipPlane}
                onScalpelHit={onScalpelHit}
                showLabels={showLabels} partLabelOf={partLabelOf}
              />
            </Suspense>
            </ModelErrorBoundary>
          </SceneGroup>
        </group>

        {/* Taqqoslash modeli — BIR XIL sahnada, shuning uchun yoritish va
            burchak aynan bir xil bo'ladi (ikkinchi Canvas ishlamagan edi) */}
        {dual && (
          <group position={[0.98, 0, 0]}>
            <SceneGroup rotation={effectiveRot} scale={effectiveScale * 0.34}>
              <ModelErrorBoundary resetKey={compareCfg.id}>
              <Suspense fallback={<Spinner />}>
                <ModelContent
                  side="right" cfg={compareCfg} explodeOpen={explodeOpen}
                  highlightPart={compareSelectedKey}
                  selectedMeshKey={compareSelectedKey}
                  onPartHover={onComparePartHover}
                  onPartClick={onComparePartClick}
                  pinchPoint={pinchPoint}
                  showLabels={showLabels} partLabelOf={partLabelOf}
                />
              </Suspense>
              </ModelErrorBoundary>
            </SceneGroup>
          </group>
        )}
      </Canvas>
    </div>
  );
}