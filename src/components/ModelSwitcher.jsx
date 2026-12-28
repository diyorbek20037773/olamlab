import { useEffect, useState } from 'react';
import { CATEGORIES } from '../config/models';
import { CollapseBtn } from './PanelToggle';

// Modellar ko'paygani uchun bir vaqtda BITTA fan ko'rsatiladi: yuqorida fanlar,
// pastda shu fanning modellari. Panel past bo'lib, stol ustini yopmaydi.
export default function ModelSwitcher({ models, activeId, onSwitch, onCollapse }) {
  const activeCat = models.find(m => m.id === activeId)?.category;
  const [cat, setCat] = useState(activeCat);
  useEffect(() => { if (activeCat) setCat(activeCat); }, [activeCat]);

  const btn = (on) => ({
    display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 3,
    border: on ? '1px solid #5ad2f0' : '1px solid rgba(255,255,255,0.1)',
    background: on ? 'rgba(90,210,240,0.15)' : 'transparent',
    color: on ? '#5ad2f0' : 'rgba(255,255,255,0.6)',
    cursor: 'pointer', fontSize: 12, fontFamily: 'monospace', fontWeight: on ? 700 : 400,
    transition: 'all 0.2s', boxShadow: on ? '0 0 14px rgba(90,210,240,0.25)' : 'none', whiteSpace: 'nowrap',
  });

  return (
    <div style={{
      position: 'fixed', bottom: 16, left: '50%', transform: 'translateX(-50%)',
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
      // Ovozli yordamchi paneli (o'ngda ~340px) ustiga chiqib ketmasligi uchun
      maxWidth: 'max(340px, calc(100vw - 700px))',
      zIndex: 100, background: 'rgba(7,12,38,0.78)', border: '1px solid rgba(90,210,240,0.2)', borderRadius: 3,
      padding: '8px 34px 10px', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)',
      boxShadow: '0 8px 32px rgba(0,0,0,0.35)',
    }}>
      {onCollapse && (
        <div style={{ position: 'absolute', top: 6, right: 8 }}>
          <CollapseBtn collapsed={false} onClick={onCollapse} />
        </div>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 4 }}>
        {CATEGORIES.map(c => (
          <button key={c.id} onClick={() => setCat(c.id)} style={{
            background: 'transparent', border: 'none', borderBottom: `2px solid ${c.id === cat ? '#5ad2f0' : 'transparent'}`,
            padding: '3px 10px 5px', cursor: 'pointer', fontSize: 12, fontWeight: 700, letterSpacing: '0.12em',
            textTransform: 'uppercase', fontFamily: 'monospace', color: c.id === cat ? '#5ad2f0' : 'rgba(190,215,240,0.5)',
          }}>{c.icon} {c.label}</button>
        ))}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 6 }}>
        {models.filter(m => m.category === cat).map(m => (
          <button key={m.id} onClick={() => onSwitch(m.id)} title={`${m.label} ga o'tish`} style={btn(m.id === activeId)}>
            <span style={{ fontSize: 15 }}>{m.icon}</span>
            <span>{m.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
