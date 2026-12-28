// App.jsx — OlamLab · Hujayradan Koinotgacha
import React, { useState, useEffect, useRef } from 'react';

import LandingPage    from './LandingPage';
import EducationPage  from './EducationPage';
import AboutPage      from './AboutPage';
import ContactPage    from './ContactPage';
import LoginPage      from './LoginPage';
import { isLoggedIn, getUser, logout } from './utils/auth';

/* ── Fon videosi ───────────────────────────────────────────────
   Video bezak emas — u labning tezisini ko'rsatadi: anatomiya,
   hujayra/DNK va galaktika bitta uzluksiz maydonda. Palindrom
   qilib kodlangan (oldinga + orqaga), shuning uchun choki
   sezilmaydi va cheksiz aylanaveradi.                          */
function Backdrop() {
  const ref = useRef(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    // React `muted` ni atribut sifatida ishonchli qo'ymaydi, brauzer esa
    // ovozli videoni avtomatik ijro etmaydi — shuning uchun qo'lda qo'yamiz.
    v.muted = true;
    v.defaultMuted = true;

    // play() ni mount paytida chaqirsak, media hali tayyor bo'lmagani uchun
    // promise rad etiladi. Shuning uchun tayyor bo'lganda qayta urinamiz,
    // avtoijro siyosati to'sib qo'ysa — birinchi teginishda yoqamiz.
    const tryPlay = () => { v.play?.().catch(() => {}); };
    tryPlay();
    v.addEventListener('canplay', tryPlay);
    const onFirstTouch = () => { tryPlay(); window.removeEventListener('pointerdown', onFirstTouch); };
    window.addEventListener('pointerdown', onFirstTouch);
    return () => {
      v.removeEventListener('canplay', tryPlay);
      window.removeEventListener('pointerdown', onFirstTouch);
    };
  }, []);
  return (
    <div className="bgvid-layer" aria-hidden="true">
      {/* Poster videodan pastda turadi: video yuklanmasa yoki
          harakat kamaytirilgan bo'lsa — shu kadr ko'rinadi. */}
      <img className="bgvid" src="/olamlab-bg.jpg" alt="" aria-hidden="true" />
      <video ref={ref} className="bgvid" poster="/olamlab-bg.jpg"
        autoPlay muted loop playsInline preload="auto">
        <source src="/olamlab-bg.mp4" type="video/mp4" />
      </video>
      <div className="bgvid-veil" />
    </div>
  );
}

/* ── Logotip ───────────────────────────────────────────────────
   Orbita belgisi: markazda hujayra, atrofida koinot yo'li.
   Gradient to'ldirilgan kvadrat emas — sohaning o'z grammatikasi. */
const Mark = ({ size = 30 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <ellipse cx="16" cy="16" rx="14.2" ry="6.4" stroke="var(--rose)"
      strokeWidth="1.1" opacity=".85" transform="rotate(-28 16 16)" />
    <ellipse cx="16" cy="16" rx="10.4" ry="4.4" stroke="var(--indigo)"
      strokeWidth="1.1" opacity=".9" transform="rotate(22 16 16)" />
    <circle cx="16" cy="16" r="4.1" fill="var(--cyan)" />
    <circle cx="16" cy="16" r="1.7" fill="var(--void)" />
  </svg>
);

const Logo = ({ onClick }) => (
  <button onClick={onClick} style={{
    display:'flex', alignItems:'center', gap:11, cursor:'pointer',
    background:'none', border:'none', padding:0, textAlign:'left',
  }}>
    <Mark />
    <span>
      <span style={{
        display:'block', fontFamily:'var(--font-d)', fontSize:15, fontWeight:800,
        letterSpacing:'-.045em', lineHeight:1, color:'var(--t1)',
      }}>OlamLab</span>
      <span className="kicker" style={{ display:'block', fontSize:8, marginTop:3 }}>
        Hujayradan koinotgacha
      </span>
    </span>
  </button>
);

/* ── NAV ──────────────────────────────────────────────────────── */
const NAV_ITEMS = [
  { id:'landing',   label:'Bosh sahifa' },
  { id:'education', label:"Ta'lim"      },
  { id:'about',     label:'Haqimizda'   },
  { id:'contact',   label:"Bog'lanish"  },
];

export default function App() {
  const [page, setPage] = useState('landing');
  const [dark, setDark] = useState(true);
  const [user, setUser] = useState(() => isLoggedIn() ? getUser() : null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  }, [dark]);

  if (!user) {
    return (
      <div data-theme={dark ? 'dark' : 'light'}>
        <Backdrop />
        <LoginPage onLogin={(u) => setUser(u)} />
      </div>
    );
  }

  const handleLogout = () => { logout(); setUser(null); setPage('landing'); };
  const nav = (p) => { setPage(p); window.scrollTo({ top:0, behavior:'smooth' }); };

  return (
    <div data-theme={dark ? 'dark' : 'light'} style={{ minHeight:'100vh', position:'relative' }}>
      <Backdrop />

      {/* ── NAVBAR ── */}
      <nav className="navbar" style={{ position:'sticky', zIndex:200 }}>
        <div className="nav-wrap">
          <Logo onClick={() => nav('landing')} />

          <div className="nav-links">
            {NAV_ITEMS.map(n => (
              <button key={n.id}
                className={`nav-link${page === n.id ? ' on' : ''}`}
                onClick={() => nav(n.id)}>
                {n.label}
              </button>
            ))}
          </div>

          <div style={{ display:'flex', alignItems:'center', gap:14 }}>
            <button className="tgl" onClick={() => setDark(d => !d)}
              title={dark ? 'Kunduzgi rejim' : 'Tungi rejim'}
              aria-label={dark ? 'Kunduzgi rejimga o\'tish' : 'Tungi rejimga o\'tish'}>
              <span className="tgl-k" />
            </button>

            {page !== 'education' && (
              <button className="btn btn-p" onClick={() => nav('education')}>
                <span>Labni ochish</span>
              </button>
            )}

            <div style={{ display:'flex', alignItems:'center', gap:9 }}>
              <div className="nav-user" style={{
                display:'flex', alignItems:'center', gap:8,
                paddingLeft:14, borderLeft:'1px solid var(--brd)',
              }}>
                <span style={{
                  width:6, height:6, borderRadius:'50%', flexShrink:0,
                  background:'var(--ok)',
                }}/>
                <span style={{ fontSize:12, fontWeight:600, color:'var(--t2)' }}>
                  {user.full_name || user.username}
                </span>
              </div>
              <button title="Chiqish" aria-label="Chiqish" onClick={handleLogout} style={{
                width:30, height:30, borderRadius:2, background:'transparent',
                border:'1px solid var(--brd)', cursor:'pointer', padding:0,
                display:'flex', alignItems:'center', justifyContent:'center',
                color:'var(--t3)', transition:'color .2s, border-color .2s',
              }}
                onMouseOver={e => { e.currentTarget.style.color='var(--er)'; e.currentTarget.style.borderColor='var(--er-b)'; }}
                onMouseOut={e  => { e.currentTarget.style.color='var(--t3)'; e.currentTarget.style.borderColor='var(--brd)'; }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  <polyline points="16 17 21 12 16 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <line x1="21" y1="12" x2="9" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* ── SAHIFALAR ── */}
      <div style={{ position:'relative', zIndex:1 }}>
        {page === 'landing'   && <LandingPage   navigateTo={nav} dark={dark}/>}
        {page === 'education' && <EducationPage navigateTo={nav} dark={dark}/>}
        {page === 'about'     && <AboutPage     navigateTo={nav} dark={dark}/>}
        {page === 'contact'   && <ContactPage   navigateTo={nav} dark={dark}/>}
      </div>

      {/* ── FUTER ── */}
      <footer style={{
        position:'relative', zIndex:1,
        borderTop:'1px solid var(--brd)',
        background:'rgba(3,6,28,.62)',
        backdropFilter:'blur(18px)', WebkitBackdropFilter:'blur(18px)',
        padding:'34px 0 30px',
      }}>
        <div className="container">
          <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between',
                        flexWrap:'wrap', gap:28 }}>
            <div style={{ maxWidth:300 }}>
              <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:10 }}>
                <Mark size={22} />
                <span style={{ fontFamily:'var(--font-d)', fontSize:14, fontWeight:800,
                               letterSpacing:'-.04em', color:'var(--t1)' }}>OlamLab</span>
              </div>
              <p style={{ fontSize:12.5, color:'var(--t3)', lineHeight:1.7 }}>
                O'zbek maktablari uchun 3D ta'lim laboratoriyasi.
                Brauzerda ishlaydi, server talab qilmaydi.
              </p>
            </div>

            <div style={{ display:'flex', gap:44, flexWrap:'wrap' }}>
              <div>
                <div className="kicker" style={{ marginBottom:12 }}>Sahifalar</div>
                <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                  {NAV_ITEMS.slice(1).map(n => (
                    <button key={n.id} onClick={() => nav(n.id)} style={{
                      background:'none', border:'none', cursor:'pointer', padding:0,
                      fontSize:12.5, color:'var(--t2)', fontFamily:'var(--font)',
                      textAlign:'left', transition:'color .2s',
                    }}
                      onMouseOver={e => e.currentTarget.style.color='var(--cyan)'}
                      onMouseOut={e  => e.currentTarget.style.color='var(--t2)'}>
                      {n.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div className="kicker" style={{ marginBottom:12 }}>Fanlar</div>
                <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                  {[['Biologiya','var(--cyan)'],['Anatomiya','var(--indigo)'],['Astronomiya','var(--rose)']].map(([t,c]) => (
                    <span key={t} style={{ fontSize:12.5, color:'var(--t2)', display:'flex',
                                           alignItems:'center', gap:8 }}>
                      <span style={{ width:5, height:5, borderRadius:'50%', background:c }}/>
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div style={{ marginTop:28, paddingTop:16, borderTop:'1px solid var(--brd)',
                        display:'flex', justifyContent:'space-between', flexWrap:'wrap', gap:10 }}>
            <span className="mono" style={{ fontSize:11, color:'var(--t3)' }}>OlamLab · 2026</span>
            <span className="mono" style={{ fontSize:11, color:'var(--t3)' }}>
              MediaPipe · three.js · Gemini
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
