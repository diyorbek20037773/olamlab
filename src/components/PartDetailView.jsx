import { useRef, useEffect } from 'react';
import * as THREE from 'three';

// Vibrant palette — 24 rang (texture o'tkazib bo'lmasa shu ishlatiladi)
const PALETTE = [
  0x4a90d9, 0xe8634a, 0x5cb85c, 0xf0ad4e,
  0x9b59b6, 0x1abc9c, 0xe74c3c, 0x3498db,
  0xff6b6b, 0x48c774, 0xffdd57, 0x7c4dff,
  0x00bcd4, 0xff9800, 0x8bc34a, 0xe91e63,
  0x00e5ff, 0xffd600, 0x76ff03, 0xff6d00,
  0xd500f9, 0x00e676, 0xff1744, 0x2979ff,
];

function getDisplayColor(rawData) {
  if (!rawData) return 0x4488cc;
  // If the raw color is not white/light, use it directly
  const c = rawData.color ?? 0xffffff;
  const r = (c >> 16) & 0xff;
  const g = (c >> 8)  & 0xff;
  const b =  c        & 0xff;
  const isLight = r > 200 && g > 200 && b > 200;
  if (!isLight) return c;
  // White/light → use palette by meshIndex
  const idx = rawData.meshIndex ?? 0;
  return PALETTE[idx % PALETTE.length];
}

// ─── Mini vanilla Three.js renderer ──────────────────────────────────────────
function MiniRenderer({ meshRawData }) {
  const mountRef = useRef(null);
  const stateRef = useRef(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    // 30% larger than before (was 210×170)
    const W = 210, H = 168;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(W, H);
    renderer.setClearColor(0x000000, 0);
    el.appendChild(renderer.domElement);
    Object.assign(renderer.domElement.style, { width:'100%', height:'100%', display:'block' });

    const scene  = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, W/H, 0.001, 500);
    camera.position.set(0, 0, 3.5);

    scene.add(new THREE.AmbientLight(0xffffff, 1.0));
    const dl1 = new THREE.DirectionalLight(0xffffff, 1.6); dl1.position.set(3,5,4); scene.add(dl1);
    const dl2 = new THREE.DirectionalLight(0xaabbff, 0.5); dl2.position.set(-2,-2,3); scene.add(dl2);
    const dl3 = new THREE.DirectionalLight(0xffffff, 0.4); dl3.position.set(0,0,5); scene.add(dl3);

    let mesh  = null;
    let angle = 0;

    function setMesh(raw) {
      if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); mesh = null; }
      if (!raw || !raw.positions || raw.positions.length < 9) return;

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(raw.positions), 3));
      if (raw.normals?.length === raw.positions.length) {
        geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(raw.normals), 3));
      }
      if (raw.indices?.length > 0) {
        const idxArr = raw.indices.length > 65535
          ? new Uint32Array(raw.indices)
          : new Uint16Array(raw.indices);
        geo.setIndex(new THREE.BufferAttribute(idxArr, 1));
      }
      if (!geo.attributes.normal) geo.computeVertexNormals();

      // Center + scale
      const box = new THREE.Box3().setFromBufferAttribute(geo.attributes.position);
      const center = new THREE.Vector3(); box.getCenter(center);
      const size   = new THREE.Vector3(); box.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z, 0.01);
      geo.translate(-center.x, -center.y, -center.z);
      geo.scale(2.4/maxDim, 2.4/maxDim, 2.4/maxDim);

      // Determine display color
      const displayColor = getDisplayColor(raw);

      const mat = new THREE.MeshStandardMaterial({
        color: displayColor,
        roughness: 0.50,
        metalness: 0.15,
        side: THREE.DoubleSide,
        emissive: new THREE.Color(displayColor),
        emissiveIntensity: 0.12,
      });

      mesh = new THREE.Mesh(geo, mat);
      scene.add(mesh);
    }

    setMesh(meshRawData);

    let animId;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      angle += 0.009;
      if (mesh) {
        // Y o'qi (gorizontal) + X o'qi (vertikal) — tumbling
        mesh.rotation.y = angle;
        mesh.rotation.x = angle * 0.38;
      }
      renderer.render(scene, camera);
    };
    animate();

    stateRef.current = { setMesh };

    return () => {
      cancelAnimationFrame(animId);
      renderer.dispose();
      if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement);
    };
  }, []); // eslint-disable-line

  useEffect(() => {
    stateRef.current?.setMesh(meshRawData);
  }, [meshRawData]);

  return <div ref={mountRef} style={{ width:'100%', height: 168, overflow:'hidden' }} />;
}

// ─── Main export ──────────────────────────────────────────────────────────────
export default function PartDetailView({ partName, partInfo, onClose, onAskAI, meshRawData, aiInfo, onRetryAI }) {
  if (!partName) return null;

  const SANS = "'Manrope', system-ui, -apple-system, sans-serif";

  return (
    <div style={{ position:'fixed', top:205, left:20, width:250, zIndex:300, animation:'pdvIn 0.24s cubic-bezier(.2,.7,.3,1)', pointerEvents:'auto' }}>
      <style>{`@keyframes pdvIn{from{opacity:0;transform:translateX(-12px)}to{opacity:1;transform:translateX(0)}}@keyframes pdvSpin{to{transform:rotate(360deg)}}`}</style>

      <div style={{
        background:'linear-gradient(180deg, rgba(9,15,46,0.985) 0%, rgba(3,6,28,0.985) 100%)',
        border:'1px solid rgba(126,158,226,0.22)',
        borderRadius:3, overflowY:'auto', overflowX:'hidden',
        maxHeight:'calc(100vh - 235px)', scrollbarWidth:'thin',
        boxShadow:'0 18px 44px rgba(0,0,0,0.5)',
        position:'relative',
      }}>

        {/* Header */}
        <div style={{ padding:'11px 14px 7px', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <div style={{ display:'flex', alignItems:'center', gap:7 }}>
            <div style={{ width:5,height:5,borderRadius:'50%',background:'#f0c14b' }}/>
            <span style={{ fontSize:9,fontFamily:'monospace',color:'rgba(240,193,75,0.8)',letterSpacing:'1.6px',fontWeight:600 }}>TANLANGAN QISM</span>
          </div>
          <button onClick={onClose} title="Yopish (Esc)"
            onMouseEnter={e=>{e.currentTarget.style.background='rgba(255,255,255,0.1)';e.currentTarget.style.color='rgba(255,255,255,0.9)';}}
            onMouseLeave={e=>{e.currentTarget.style.background='transparent';e.currentTarget.style.color='rgba(255,255,255,0.45)';}}
            style={{ background:'transparent',border:'1px solid rgba(255,255,255,0.14)',borderRadius:'50%',width:20,height:20,color:'rgba(255,255,255,0.45)',cursor:'pointer',fontSize:10,display:'flex',alignItems:'center',justifyContent:'center',transition:'all .15s' }}>✕</button>
        </div>

        {/* Mini 3D — 30% larger */}
        <div style={{ margin:'0 10px', border:'1px solid rgba(126,158,226,0.16)', borderRadius:3, overflow:'hidden', background:'rgba(3,9,20,0.92)', position:'relative' }}>
          <MiniRenderer meshRawData={meshRawData} />
          {!meshRawData && (
            <div style={{ position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center' }}>
              <div style={{ width:64,height:64,borderRadius:'50%',background:'radial-gradient(circle at 38% 32%, rgba(90,210,240,0.55), rgba(90,210,240,0.12) 60%, transparent 75%)',boxShadow:'0 0 26px rgba(90,210,240,0.25)' }}/>
            </div>
          )}
          {meshRawData && (
            <div style={{ position:'absolute',bottom:4,left:0,right:0,textAlign:'center',fontSize:8,fontFamily:'monospace',color:'rgba(90,210,240,0.3)',pointerEvents:'none',letterSpacing:'1px' }}>
              3D · AYLANMOQDA
            </div>
          )}
        </div>

        {/* Part name */}
        <div style={{ padding:'12px 14px 0' }}>
          <div style={{ fontSize:17,fontWeight:700,color:'#f5d98a',fontFamily:SANS,lineHeight:1.25,letterSpacing:'-0.01em' }}>
            {partName}
          </div>
        </div>

        <div style={{ height:1,background:'rgba(126,158,226,0.13)',margin:'11px 14px 0' }}/>

        <div style={{ padding:'11px 14px 13px' }}>
          {partInfo ? (
            <div style={{ fontSize:12.5,color:'rgba(214,230,250,0.9)',lineHeight:1.75,marginBottom:13,fontFamily:SANS }}>
              {partInfo}
            </div>
          ) : (
            <div style={{ fontSize:11.5,color:'rgba(255,255,255,0.3)',marginBottom:13,fontFamily:SANS,fontStyle:'italic' }}>
              Ma'lumot yo'q
            </div>
          )}

          {/* ── AI dars — qism tanlanganda avtomatik tayyorlanadi ── */}
          {aiInfo && (
            <div style={{
              margin:'0 0 12px',
              background:'rgba(77,147,218,0.055)',
              border:'1px solid rgba(90,210,240,0.18)',
              borderRadius:3, padding:'9px 11px',
            }}>
              <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:7 }}>
                <span style={{ fontSize:11 }}>🧑‍🏫</span>
                <span style={{ fontSize:8.5, fontFamily:'monospace', color:'rgba(95,216,255,0.8)', letterSpacing:'1.6px', fontWeight:600 }}>AI USTOZ</span>
              </div>
              {aiInfo.loading ? (
                <div style={{ display:'flex', alignItems:'center', gap:8, padding:'2px 0' }}>
                  <div style={{ width:12, height:12, flexShrink:0, border:'2px solid #5ad2f0', borderTopColor:'transparent', borderRadius:'50%', animation:'pdvSpin 0.8s linear infinite' }}/>
                  <span style={{ fontSize:11.5, color:'rgba(190,220,250,0.6)', fontFamily:SANS }}>Dars tayyorlanmoqda…</span>
                </div>
              ) : aiInfo.error ? (
                <div style={{ display:'flex', flexDirection:'column', gap:7 }}>
                  <div style={{ fontSize:11.5, color:'rgba(255,190,130,0.85)', fontFamily:SANS, lineHeight:1.5 }}>
                    {aiInfo.error}
                  </div>
                  {onRetryAI && (
                    <button onClick={onRetryAI}
                      onMouseEnter={e=>{e.currentTarget.style.background='rgba(90,210,240,0.18)';}}
                      onMouseLeave={e=>{e.currentTarget.style.background='rgba(90,210,240,0.08)';}}
                      style={{ alignSelf:'flex-start', background:'rgba(90,210,240,0.08)',
                        border:'1px solid rgba(90,210,240,0.32)', borderRadius:3,
                        padding:'5px 11px', color:'#5ad2f0', fontSize:11, fontWeight:600,
                        fontFamily:SANS, cursor:'pointer', transition:'background .15s' }}>
                      ↻ Qayta urinish
                    </button>
                  )}
                </div>
              ) : (
                <div style={{ fontSize:12, color:'rgba(195,211,242,0.93)', lineHeight:1.7, fontFamily:SANS, maxHeight:190, overflowY:'auto', whiteSpace:'pre-wrap', scrollbarWidth:'thin' }}>
                  {aiInfo.text}
                </div>
              )}
            </div>
          )}

          <div style={{ fontSize:9,color:'rgba(255,255,255,0.3)',fontFamily:'monospace',marginBottom:9,letterSpacing:'0.03em' }}>
            Esc yoki ✕ → bekor qilish
          </div>

          <button
            onClick={onAskAI}
            onMouseEnter={e=>{e.currentTarget.style.background='rgba(90,210,240,0.17)';e.currentTarget.style.borderColor='rgba(90,210,240,0.5)';}}
            onMouseLeave={e=>{e.currentTarget.style.background='rgba(90,210,240,0.09)';e.currentTarget.style.borderColor='rgba(90,210,240,0.3)';}}
            style={{ width:'100%',background:'rgba(90,210,240,0.09)',border:'1px solid rgba(90,210,240,0.3)',borderRadius:3,padding:'9px 0',color:'#5ad2f0',fontSize:12,fontWeight:600,fontFamily:SANS,cursor:'pointer',letterSpacing:'0.01em',transition:'all 0.15s' }}
          >
            🎙 AI ustozdan so'rash
          </button>
        </div>
      </div>
    </div>
  );
}