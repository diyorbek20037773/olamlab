// LandingPage.jsx — OlamLab
//
// Kompozitsiya: sahifa "masshtab bo'ylab sayohat". Chapdagi spektr
// relsi uzluksiz — yuqorida siyanit (hujayra), pastda pushti
// (koinot). Har bo'lim shu chiziqning bir nuqtasida turadi, ya'ni
// pastga aylantirish = kattalashib borish. Shuning uchun bu yerda
// bir xil o'lchamdagi ikonka-kartochkalar yo'q: kartochka
// masshtabni ko'rsata olmaydi, band ko'rsatadi.
import React from 'react';

/* Labning HAQIQIY tarkibi — reklama emas, ro'yxat. */
const DOMAINS = [
  {
    hue:'var(--cyan)', kicker:'Biologiya', scale:'10⁻⁵ m',
    title:'Hujayra',
    body:"Hayvon va o'simlik hujayrasi. Musht ochilganda model organoidlarga ajraladi — yadro, mitoxondriya, Golji apparati, endoplazmatik to'r va 2002 ta ribosoma.",
    items:['Hayvon hujayrasi · 23 organoid', "O'simlik hujayrasi · 23 qism"],
  },
  {
    hue:'var(--indigo)', kicker:'Anatomiya', scale:'10⁰ m',
    title:'Inson',
    body:"Skelet va miya. Qismni chimdib tanlaysiz — AI ustoz uni o'zbek tilida tushuntiradi, doskaga yozib boradi.",
    items:['Inson skeleti · 206 suyak', "Miya · bo'laklar bo'yicha"],
  },
  {
    hue:'var(--rose)', kicker:'Astronomiya', scale:'10¹² m',
    title:'Koinot',
    body:"Quyosh sistemasi. Sayyoralarni ajratib, ichki tuzilishini — yadro, mantiya, po'stloq — alohida ko'rsatish mumkin.",
    items:['Quyosh sistemasi · 8 sayyora', 'Sayyora kesimi · qatlamlar'],
  },
];

/* Uchta imo-ishora — labda haqiqatan ishlaydigani. */
const GESTURES = [
  { g:'Chimdish',        d:"Bosh barmoq va ko'rsatkich barmoq birlashadi — model aylanadi, qism tanlanadi." },
  { g:'Musht → kaft',    d:'Mushtni ochsangiz model qismlarga ajraladi, yana yumsangiz yig\'iladi.' },
  { g:"Ikki qo'l",       d:"Ikkala kaftni yaqinlashtiring yoki uzoqlashtiring — masshtab o'zgaradi." },
];

/* Masshtab chizig'i — sahifaning tezisi bitta qatorda. */
const SCALE = [
  { l:'Ribosoma',        v:'2 × 10⁻⁸ m', c:'var(--cyan)'   },
  { l:'Hujayra',         v:'2 × 10⁻⁵ m', c:'var(--azure)'  },
  { l:'Inson',           v:'1.7 m',      c:'var(--indigo)' },
  { l:'Quyosh sistemasi',v:'9 × 10¹² m', c:'var(--violet)' },
  { l:'Galaktika',       v:'10²¹ m',     c:'var(--rose)'   },
];

export default function LandingPage({ navigateTo }) {
  return (
    <div style={{ position:'relative' }}>

      {/* Spektr relsi — butun sahifa bo'ylab */}
      <div style={{ position:'absolute', left:'clamp(18px,3vw,36px)', top:0, bottom:0, width:1 }}>
        <div className="rail" />
        <div style={{
          position:'absolute', left:-1, width:3, height:'14%',
          background:'linear-gradient(180deg,transparent,var(--t1),transparent)',
          opacity:.5, filter:'blur(1px)',
          animation:'rail-run 9s linear infinite',
        }}/>
      </div>

      {/* ══ 1 · TEZIS ══════════════════════════════════════════ */}
      <section style={{
        minHeight:'min(88vh, 780px)', display:'flex', alignItems:'center',
        padding:'clamp(56px,9vh,110px) clamp(18px,3vw,36px) clamp(40px,6vh,72px)',
        paddingLeft:'clamp(44px,6vw,88px)', maxWidth:1400, margin:'0 auto',
      }}>
        <div style={{ maxWidth:640 }}>
          <div className="kicker a-fd d0" style={{ marginBottom:26, color:'var(--cyan)' }}>
            3D laboratoriya · sun'iy intellekt · qo'l harakati
          </div>

          <h1 className="wordmark a-su d1" style={{
            fontSize:'clamp(40px,7.2vw,92px)', marginBottom:26, color:'var(--t1)',
          }}>
            Hujayradan<br/>
            <span style={{ color:'var(--rose)' }}>koinotgacha</span>
          </h1>

          <p className="a-su d2" style={{
            fontSize:'clamp(15px,1.35vw,18px)', lineHeight:1.72, color:'var(--t2)',
            maxWidth:'62ch', marginBottom:36,
          }}>
            Bitta laboratoriyada — ribosomadan galaktikagacha. O'quvchi modelni
            qo'li bilan aylantiradi, mushtini ochib qismlarga ajratadi, istalgan
            qismni tanlab AI ustozdan o'zbek tilida tushuntirish oladi.
            Hammasi brauzerda, serversiz.
          </p>

          <div className="a-su d3" style={{ display:'flex', gap:12, flexWrap:'wrap', marginBottom:52 }}>
            <button onClick={() => navigateTo('education')} className="btn btn-p btn-lg">
              <span>Labni ochish</span>
            </button>
            <button onClick={() => navigateTo('about')} className="btn btn-g btn-lg">
              <span>Qanday ishlaydi</span>
            </button>
          </div>

          {/* Masshtab ko'rsatkichi — da'vo emas, o'lchov */}
          <div className="a-fd d5">
            <div className="kicker" style={{ marginBottom:14 }}>Qamrov</div>
            <div style={{ display:'flex', flexWrap:'wrap', gap:'0 28px' }}>
              {SCALE.map((s, i) => (
                <div key={s.l} style={{
                  paddingTop:11, borderTop:`2px solid ${s.c}`,
                  minWidth:96, flex:'1 1 96px', maxWidth:150,
                  opacity: 1 - i * 0.04,
                }}>
                  <div className="mono" style={{ fontSize:13, fontWeight:700, color:'var(--t1)' }}>
                    {s.v}
                  </div>
                  <div style={{ fontSize:11, color:'var(--t3)', marginTop:3 }}>{s.l}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══ 2 · UCH FAN ════════════════════════════════════════ */}
      <section style={{ maxWidth:1400, margin:'0 auto',
                        padding:'0 clamp(18px,3vw,36px) 0 clamp(44px,6vw,88px)' }}>
        {DOMAINS.map((d, i) => (
          <div key={d.title} className="band">
            <div>
              <div className="kicker" style={{ color:d.hue, marginBottom:14 }}>
                {d.kicker}
              </div>
              <h2 style={{
                fontSize:'clamp(30px,4.4vw,58px)', fontWeight:800,
                color:'var(--t1)', marginBottom:10,
              }}>{d.title}</h2>
              <div className="mono" style={{
                display:'inline-block', marginTop:4, padding:'4px 9px',
                fontSize:12, fontWeight:700, color:d.hue,
                border:`1px solid ${d.hue}`, opacity:.9,
              }}>
                {d.scale}
              </div>
            </div>

            <div style={{ paddingTop:6 }}>
              <p style={{ fontSize:'clamp(14px,1.2vw,16.5px)', lineHeight:1.76,
                          color:'var(--t2)', maxWidth:'66ch', marginBottom:22 }}>
                {d.body}
              </p>
              <div style={{ display:'flex', flexDirection:'column', gap:0 }}>
                {d.items.map(it => (
                  <div key={it} className="readout">
                    <span style={{ width:5, height:5, borderRadius:'50%',
                                   background:d.hue, flexShrink:0,
                                   transform:'translateY(-3px)' }}/>
                    <span style={{ fontSize:13.5, color:'var(--t2)', fontWeight:500 }}>{it}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* ══ 3 · BOSHQARUV ══════════════════════════════════════
          Tinch bo'lim — oldingi zich qismdan keyin nafas.        */}
      <section style={{ maxWidth:1400, margin:'0 auto',
                        padding:'clamp(48px,8vh,96px) clamp(18px,3vw,36px) clamp(40px,6vh,72px) clamp(44px,6vw,88px)',
                        borderTop:'1px solid var(--brd)' }}>
        <div className="kicker" style={{ marginBottom:16, color:'var(--violet)' }}>
          Boshqaruv
        </div>
        <h2 style={{ fontSize:'clamp(24px,3.2vw,40px)', fontWeight:800,
                     color:'var(--t1)', marginBottom:12, maxWidth:'20ch' }}>
          Sichqoncha ham, sensor ekran ham shart emas
        </h2>
        <p style={{ fontSize:15, color:'var(--t2)', maxWidth:'58ch', marginBottom:40, lineHeight:1.75 }}>
          Oddiy veb-kamera yetarli. O'qituvchi doska oldida turib, sinfga
          qarab turib modelni boshqaradi — uchta harakat bilan.
        </p>

        <div style={{ display:'grid', gap:'clamp(16px,3vw,48px)',
                      gridTemplateColumns:'repeat(auto-fit,minmax(230px,1fr))' }}>
          {GESTURES.map((x, i) => (
            <div key={x.g}>
              <div style={{ width:26, height:2, marginBottom:14,
                background:['var(--cyan)','var(--indigo)','var(--rose)'][i] }}/>
              <h3 style={{ fontSize:18, fontWeight:700, color:'var(--t1)', marginBottom:9,
                           letterSpacing:'-.02em' }}>{x.g}</h3>
              <p style={{ fontSize:13.5, color:'var(--t2)', lineHeight:1.72 }}>{x.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ══ 4 · YAKUN ══════════════════════════════════════════ */}
      <section style={{ maxWidth:1400, margin:'0 auto',
                        padding:'clamp(56px,9vh,110px) clamp(18px,3vw,36px) clamp(64px,10vh,120px) clamp(44px,6vw,88px)',
                        borderTop:'1px solid var(--brd)' }}>
        <h2 className="wordmark" style={{
          fontSize:'clamp(30px,5vw,64px)', color:'var(--t1)', marginBottom:22, maxWidth:'16ch',
        }}>
          Darsni bugun boshlang
        </h2>
        <p style={{ fontSize:16, color:'var(--t2)', maxWidth:'52ch', marginBottom:34, lineHeight:1.75 }}>
          O'rnatish yo'q, hisob yo'q, internetga bog'liqlik minimal.
          Brauzerni oching — laboratoriya tayyor.
        </p>
        <button onClick={() => navigateTo('education')} className="btn btn-p btn-lg">
          <span>Labni ochish</span>
        </button>
      </section>
    </div>
  );
}
