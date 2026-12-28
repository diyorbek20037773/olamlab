// Lab (3D ilova) manzili. Ishlab chiqishda localhost:5173, deploy
// qilinganda .env dagi REACT_APP_LAB_URL ishlatiladi.
// Lab qayerdan ochiladi:
//  · REACT_APP_LAB_URL berilgan bo'lsa — o'sha manzil (alohida deploy)
//  · lokalda — Vite dev serveri
//  · aks holda — shu deployning /lab yo'li (sayt va lab bitta joyda)
const LAB_BASE = process.env.REACT_APP_LAB_URL
  || (typeof window !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)
        ? 'http://localhost:5173'
        : '/lab');

// Lab ni sayt kontekstida ochamiz: qaysi fan tanlangani, interfeys tili
// va "embed" belgisi (lab o'z logotipi va qo'llanmasini ko'rsatmaydi).
function buildLabUrl({ model, lesson, lang = 'uz' } = {}) {
  const q = new URLSearchParams({ embed: '1', lang });
  if (model)  q.set('model', model);
  if (lesson) q.set('lesson', lesson);
  return `${LAB_BASE.replace(/\/$/, '')}/?${q.toString()}`;
}

// EducationPage.jsx — Fan bo'limlari tanlash + OlamLab ochish
import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import BorderGlow from './BorderGlow';

const SUBJECTS = [
  {
    id: 'medicine',
    icon: '🫀',
    label: 'TIBBIYOT',
    sublabel: '3D Anatomiya',
    desc: "Ko'z, miya, yuqori tana va boshqa anatomik tuzilmalarni qo'l harakati va AI yordamida o'rganing.",
    color: 'var(--cyan)',
    glow: '190 90 75',
    colors: ['var(--cyan)','var(--indigo)','var(--cyan)'],
    active: true,
    features: ['3D Interaktiv Modellar','Qo\'l bilan Boshqarish','AI Ovoz Tafsiri','24 Anatomik Qism'],
  },
  {
    id: 'chemistry',
    icon: '⚗️',
    label: 'KIMYO',
    sublabel: '3D Molekulalar',
    desc: "Molekulalar, kimyoviy reaksiyalar va atom tuzilishini 3D ko'rinishda o'rganing.",
    color: '#10b981',
    glow: '160 80 65',
    colors: ['#10b981','#34d399','#6ee7b7'],
    active: false,
  },
  {
    id: 'astronomy',
    icon: '🔭',
    label: 'ASTRONOMIYA',
    sublabel: '3D Sayyoralar',
    desc: "Quyosh tizimi, yulduzlar va galaktikalarni 3D interaktiv simulatsiyada kashf eting.",
    color: 'var(--violet)',
    glow: '265 75 68',
    colors: ['var(--violet)','var(--violet)','#c4b5fd'],
    active: false,
  },
  {
    id: 'physics',
    icon: '⚡',
    label: 'FIZIKA',
    sublabel: '3D Simulatsiya',
    desc: "Mexanika, elektr va kvant fizikasi qonunlarini real-time simulatsiyada kuzating.",
    color: 'var(--gold)',
    glow: '45 90 70',
    colors: ['var(--gold)','var(--gold)','#fcd34d'],
    active: false,
  },
];

export default function EducationPage({ navigateTo, dark }) {
  const [hovered, setHovered] = useState(null);
  const [labOpen, setLabOpen] = useState(false);
  // Lab qanday kontekst bilan ochilishi: qaysi model va qaysi dars.
  const [labCfg,  setLabCfg]  = useState({});
  const [labFull, setLabFull] = useState(false);   // to'liq ekran rejimi
  const t1 = 'var(--t1)';
  const t2 = 'var(--t2)';
  const t3 = 'var(--t3)';
  const cardBg = 'var(--surf)';
  const border = 'var(--brd)';

  const openMedicine = () => {
    // Majburiy model/dars berilmaydi — lab odatdagi holatida ochiladi.
    setLabCfg({});
    setLabFull(false);      // har ochilganda oddiy oyna rejimidan boshlanadi
    setLabOpen(true);
  };

  // 1) Modal ochiq bo'lganda sahifa orqada silkinmasin: navbar va futer
  //    aralashib, modal sarlavhasini yopib qo'yardi.
  useEffect(() => {
    if (!labOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [labOpen]);

  // 3) Esc — to'liq ekrandan chiqadi, keyin modalni yopadi.
  useEffect(() => {
    if (!labOpen) return;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (labFull) setLabFull(false); else setLabOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [labOpen, labFull]);

  return (
    <div style={{ padding:'0 0 80px', minHeight:'100vh' }}>
      {/* ── OlamLab Modal ── */}
      {labOpen && createPortal(
        // Portal orqali to'g'ridan-to'g'ri <body> ga chiqariladi: sahifa
        // ichidagi hech qanday stacking context modalga ta'sir qilmaydi.
        <div style={{
          position:'fixed', inset:0, zIndex:2147483000,
          background:'rgba(0,0,0,.94)',
          display:'flex', flexDirection:'column',
        }}>
          {/* Modal sarlavhasi — to'liq ekranda yashiriladi */}
          {!labFull && (
            <div style={{
              height:52, flexShrink:0,
              background: dark?'rgba(2,11,26,.95)':'#0f172a',
              borderBottom:'1px solid rgba(6,182,212,.3)',
              display:'flex', alignItems:'center', justifyContent:'space-between',
              padding:'0 20px',
            }}>
              <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                <div style={{
                  width:28, height:28, borderRadius:8,
                  background:'linear-gradient(135deg,var(--cyan),var(--indigo))',
                  display:'flex', alignItems:'center', justifyContent:'center',
                  fontSize:14, fontWeight:800, color:'#fff',
                }}>O</div>
                <span style={{ color:'#e2e8f0', fontWeight:700, fontSize:14, fontFamily:'var(--font-d)' }}>
                  OlamLab — Tibbiyot Anatomiyasi
                </span>
                <span style={{
                  padding:'2px 10px', borderRadius:100, fontSize:10, fontWeight:700,
                  background:'rgba(16,185,129,.15)', border:'1px solid rgba(16,185,129,.4)',
                  color:'#34d399',
                }}>● LIVE</span>
              </div>
              <div style={{ display:'flex', gap:8 }}>
                {/* Yangi oynada emas — shu yerda to'liq ekranga o'tadi,
                    aks holda saytga qaytish yo'li yo'qolardi. */}
                <button onClick={() => setLabFull(true)} style={{
                  padding:'6px 14px', borderRadius:8, fontSize:12, fontWeight:600,
                  background:'rgba(6,182,212,.15)', border:'1px solid rgba(6,182,212,.35)',
                  color:'#67e8f9', cursor:'pointer',
                }}>⤢ To'liq ekran</button>
                <button onClick={() => setLabOpen(false)} style={{
                  padding:'6px 14px', borderRadius:8, fontSize:12, fontWeight:600,
                  background:'rgba(239,68,68,.15)', border:'1px solid rgba(239,68,68,.35)',
                  color:'#fb7185', cursor:'pointer',
                }}>✕ Yopish</button>
              </div>
            </div>
          )}

          {/* To'liq ekranda ham chiqish yo'li doim ko'rinib turadi */}
          {labFull && (
            <div style={{
              // Chap yuqori burchak — labning o'z paneli o'ngda (right:270)
              // va proyektor tugmasi (right:16) bilan to'qnashmasligi uchun.
              position:'absolute', top:12, left:16, zIndex:5,
              display:'flex', gap:8,
            }}>
              <button onClick={() => setLabFull(false)} title="Esc"
                style={{
                  padding:'7px 14px', borderRadius:9, fontSize:12, fontWeight:600,
                  background:'rgba(2,11,26,.85)', border:'1px solid rgba(6,182,212,.45)',
                  color:'#67e8f9', cursor:'pointer', backdropFilter:'blur(8px)',
                }}>⤡ Oynaga qaytish</button>
              <button onClick={() => { setLabFull(false); setLabOpen(false); }}
                style={{
                  padding:'7px 14px', borderRadius:9, fontSize:12, fontWeight:600,
                  background:'rgba(2,11,26,.85)', border:'1px solid rgba(239,68,68,.45)',
                  color:'#fb7185', cursor:'pointer', backdropFilter:'blur(8px)',
                }}>✕ Saytga qaytish</button>
            </div>
          )}

          <iframe
            src={buildLabUrl(labCfg)}
            title="OlamLab"
            allow="camera; microphone"
            style={{ flex:1, border:'none', width:'100%' }}
          />
        </div>,
        document.body
      )}

      {/* ── Hero ── */}
      <section style={{ padding:'64px clamp(24px,5vw,80px) 48px', maxWidth:1280, margin:'0 auto' }}>
        <div style={{ maxWidth:680 }}>
          <div style={{
            display:'inline-flex', alignItems:'center', gap:8,
            padding:'4px 14px', borderRadius:100, marginBottom:28,
            background: dark?'rgba(6,182,212,.14)':'rgba(6,182,212,.08)',
            border:`1px solid ${dark?'rgba(6,182,212,.45)':'rgba(6,182,212,.3)'}`,
            fontFamily:'monospace', fontSize:10, fontWeight:800,
            letterSpacing:'.16em', textTransform:'uppercase',
            color: dark?'#67e8f9':'#0891b2',
          }}>◎ Ta'lim Markazi</div>
          <h1 style={{
            fontFamily:"var(--font-d)",
            fontSize:'clamp(36px,4.5vw,60px)', fontWeight:900,
            lineHeight:1.08, letterSpacing:'-.04em',
            color:t1, marginBottom:20,
            textShadow: dark?'0 0 40px rgba(6,182,212,.22)':'none',
          }}>Fan Bo'limini Tanlang</h1>
          <div style={{
            background: dark?'rgba(2,11,26,.62)':'#ffffff',
            backdropFilter: dark?'blur(16px)':'none',
            borderRadius:16, padding:'18px 22px',
            border:`1px solid ${dark?'rgba(6,182,212,.2)':'rgba(6,182,212,.18)'}`,
          }}>
            <p style={{ fontSize:'clamp(15px,1.4vw,17px)', lineHeight:1.82, color:t2, margin:0 }}>
              3D interaktiv muhitda o'zingiz tanlagan fan bo'yicha chuqur bilim oling.
              Hozircha{' '}
              <span style={{ color:dark?'var(--cyan)':'#0891b2', fontWeight:700 }}>Tibbiyot</span>{' '}
              bo'limi to'liq ishlaydi. Boshqa bo'limlar tez kunda qo'shiladi.
            </p>
          </div>
        </div>
      </section>

      {/* ── Subject Cards ── */}
      <section style={{ padding:'0 clamp(24px,5vw,80px) 60px', maxWidth:1280, margin:'0 auto' }}>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:20 }}>
          {SUBJECTS.map(sub => (
            <div key={sub.id} style={{ position:'relative' }}>
              {sub.active ? (
                /* ACTIVE — Tibbiyot */
                <BorderGlow
                  backgroundColor={cardBg}
                  glowColor={sub.glow}
                  borderRadius={22}
                  glowRadius={55}
                  glowIntensity={1.5}
                  coneSpread={38}
                  colors={sub.colors}
                >
                  <div
                    onClick={openMedicine}
                    onMouseEnter={() => setHovered(sub.id)}
                    onMouseLeave={() => setHovered(null)}
                    style={{
                      padding:'38px 36px',
                      cursor:'pointer',
                      transition:'transform .22s',
                      transform: hovered===sub.id ? 'translateY(-4px)' : 'none',
                    }}>
                    {/* Header */}
                    <div style={{ display:'flex', alignItems:'center', gap:16, marginBottom:24 }}>
                      <div style={{
                        width:64, height:64, borderRadius:18, flexShrink:0,
                        background: dark?`${sub.color}22`:`${sub.color}14`,
                        border:`2px solid ${sub.color}55`,
                        display:'flex', alignItems:'center', justifyContent:'center', fontSize:30,
                        boxShadow:`0 0 24px ${sub.color}33`,
                      }}>{sub.icon}</div>
                      <div>
                        <div style={{
                          fontSize:22, fontWeight:900, color:t1,
                          fontFamily:"var(--font-d)", letterSpacing:'-.02em',
                        }}>{sub.label}</div>
                        <div style={{
                          fontSize:12, fontWeight:700, color:sub.color,
                          letterSpacing:'.08em', textTransform:'uppercase', marginTop:2,
                        }}>{sub.sublabel}</div>
                      </div>
                      {/* FAOL belgisi */}
                      <div style={{
                        marginLeft:'auto',
                        display:'flex', alignItems:'center', gap:6,
                        padding:'5px 12px', borderRadius:100,
                        background:`${sub.color}18`,
                        border:`1.5px solid ${sub.color}55`,
                        fontSize:11, fontWeight:800, color:sub.color,
                      }}>
                        <span style={{ width:7, height:7, borderRadius:'50%', background:sub.color, boxShadow:`0 0 8px ${sub.color}` }}/>
                        FAOL
                      </div>
                    </div>

                    <p style={{ fontSize:14.5, color:t2, lineHeight:1.7, marginBottom:24 }}>
                      {sub.desc}
                    </p>

                    {/* Features */}
                    <div style={{ display:'flex', flexWrap:'wrap', gap:8, marginBottom:28 }}>
                      {sub.features.map(f => (
                        <span key={f} style={{
                          padding:'5px 12px', borderRadius:100, fontSize:12, fontWeight:600,
                          background:`${sub.color}15`,
                          border:`1px solid ${sub.color}40`,
                          color:dark?sub.color:'#374151',
                        }}>{f}</span>
                      ))}
                    </div>

                    {/* CTA */}
                    <div style={{
                      display:'flex', alignItems:'center', justifyContent:'center', gap:10,
                      padding:'14px', borderRadius:13,
                      background:`linear-gradient(135deg,${sub.color},${sub.colors[1]})`,
                      color:'#fff', fontSize:15, fontWeight:700,
                      boxShadow:`0 8px 28px ${sub.color}44`,
                    }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                        <path d="M5 12h14M12 5l7 7-7 7" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      OlamLab ni Ochish
                    </div>
                  </div>
                </BorderGlow>
              ) : (
                /* INACTIVE — Tez kunda (bezakli) */
                <div style={{
                  borderRadius:22, overflow:'hidden', position:'relative',
                  background: dark?'rgba(4,14,36,.78)':'rgba(248,250,252,.95)',
                  border:`1px solid ${dark?`${sub.color}30`:sub.color+'22'}`,
                  boxShadow: dark?`0 0 32px ${sub.color}18, inset 0 1px 0 rgba(255,255,255,.06)`:
                                  `0 4px 24px ${sub.color}14`,
                  transition:'box-shadow .3s',
                }}>
                  <style>{`@keyframes badge-float{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-4px) rotate(2deg)}}`}</style>

                  {/* Yuqori gradient chiziq */}
                  <div style={{
                    height:3,
                    background:`linear-gradient(90deg, transparent, ${sub.color}88, ${sub.color}, ${sub.color}88, transparent)`,
                  }}/>

                  {/* "TEZ KUNDA" — yuqori o'rta badge */}
                  <div style={{
                    position:'absolute', top:14, left:'50%',
                    transform:'translateX(-50%)',
                    zIndex:6,
                    display:'flex', alignItems:'center', gap:7,
                    padding:'5px 16px', borderRadius:100,
                    background: dark?`rgba(0,0,0,.7)`:'rgba(255,255,255,.9)',
                    backdropFilter:'blur(12px)',
                    border:`1.5px solid ${sub.color}66`,
                    boxShadow:`0 0 18px ${sub.color}44, 0 4px 12px rgba(0,0,0,.3)`,
                    animation:'badge-float 3s ease-in-out infinite',
                    whiteSpace:'nowrap',
                  }}>
                    <span style={{
                      width:7, height:7, borderRadius:'50%', flexShrink:0,
                      background:sub.color,
                      boxShadow:`0 0 8px ${sub.color}`,
                      animation:'pulse 1.4s ease-in-out infinite',
                    }}/>
                    <span style={{
                      fontSize:11, fontWeight:800, letterSpacing:'.12em',
                      textTransform:'uppercase', color:sub.color,
                    }}>Tez Kunda</span>
                    <span style={{ fontSize:14 }}>🚀</span>
                  </div>

                  {/* Overlay — bosilmasin */}
                  <div style={{ position:'absolute', inset:0, zIndex:5, cursor:'not-allowed' }}/>

                  <div style={{ padding:'52px 36px 36px' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:16, marginBottom:18 }}>
                      <div style={{
                        width:64, height:64, borderRadius:18, flexShrink:0,
                        background: dark?`${sub.color}20`:`${sub.color}12`,
                        border:`2px solid ${sub.color}45`,
                        display:'flex', alignItems:'center', justifyContent:'center', fontSize:30,
                        boxShadow:`0 0 20px ${sub.color}22`,
                      }}>{sub.icon}</div>
                      <div>
                        <div style={{
                          fontSize:22, fontWeight:900, color:t1,
                          fontFamily:"var(--font-d)", letterSpacing:'-.02em',
                        }}>{sub.label}</div>
                        <div style={{
                          fontSize:12, fontWeight:700, color:sub.color,
                          letterSpacing:'.08em', textTransform:'uppercase', marginTop:2,
                        }}>{sub.sublabel}</div>
                      </div>
                    </div>

                    <p style={{ fontSize:14, color:t2, lineHeight:1.7, marginBottom:24, opacity:.85 }}>
                      {sub.desc}
                    </p>

                    {/* Kutish paneli */}
                    <div style={{
                      padding:'14px 16px', borderRadius:13,
                      background: dark?`${sub.color}0e`:`${sub.color}08`,
                      border:`1.5px dashed ${sub.color}44`,
                      display:'flex', alignItems:'center', gap:10,
                    }}>
                      <span style={{ fontSize:18 }}>⏳</span>
                      <div>
                        <div style={{ fontSize:12, fontWeight:700, color:sub.color, marginBottom:2 }}>
                          Ishlab chiqilmoqda...
                        </div>
                        <div style={{ fontSize:11, color:t3 }}>
                          Bu bo'lim tez orada sizga taqdim etiladi
                        </div>
                      </div>
                      <div style={{ marginLeft:'auto', fontSize:18 }}>🔧</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ── Info banner ── */}
      <section style={{ padding:'0 clamp(24px,5vw,80px)', maxWidth:1280, margin:'0 auto' }}>
        <div style={{
          padding:'24px 28px', borderRadius:16,
          background: dark?'rgba(6,182,212,.08)':'rgba(6,182,212,.05)',
          border:`1px solid ${dark?'rgba(6,182,212,.25)':'rgba(6,182,212,.2)'}`,
          display:'flex', alignItems:'center', gap:16,
        }}>
          <div style={{ fontSize:28, flexShrink:0 }}>💡</div>
          <div>
            <div style={{ fontSize:14, fontWeight:700, color:dark?'#67e8f9':'#0891b2', marginBottom:4 }}>
              Tibbiyot bo'limi haqida
            </div>
            <div style={{ fontSize:13.5, color:t2, lineHeight:1.65 }}>
              OlamLab da qo'l harakatlari orqali 3D anatomik modellarni aylantiring,
              qismlarni tanlang va AI yordamida ovozli anatomik tushuntirish oling.
              Ko'z (24 qism), Miya 3D va Yuqori Tana modellari mavjud.
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}