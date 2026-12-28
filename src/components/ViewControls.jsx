import { t } from '../config/i18n';
import { CollapseBtn } from './PanelToggle';

const SANS = "'Manrope', system-ui, -apple-system, sans-serif";

function SideSelect({ label, value, models, exclude, onChange, accent }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:5 }}>
      <span style={{ fontSize:12, color:accent, width:12, flexShrink:0 }}>{label}</span>
      <select value={value || ''} onChange={e => onChange(e.target.value)}
        style={{
          flex:1, minWidth:0, background:'rgba(7,12,38,0.9)',
          border:`1px solid ${accent}55`, borderRadius:3, color:accent,
          fontSize:10, fontFamily:'monospace', padding:'4px 5px',
          cursor:'pointer', outline:'none',
        }}>
        {models.filter(m => m.id !== exclude).map(m => (
          <option key={m.id} value={m.id} style={{ background:'#04122a' }}>
            {m.icon} {m.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function Toggle({ on, icon, label, onClick, accent = '#5ad2f0' }) {
  return (
    <button onClick={onClick} title={label}
      style={{
        display:'flex', alignItems:'center', gap:6,
        background: on ? `${accent}26` : 'rgba(255,255,255,0.05)',
        border:`1px solid ${on ? accent : 'rgba(126,158,226,0.16)'}`,
        borderRadius:3, padding:'6px 10px',
        color: on ? accent : 'rgba(195,211,242,0.75)',
        fontSize:11, fontWeight:600, fontFamily:SANS,
        cursor:'pointer', whiteSpace:'nowrap',
        transition:'background 0.15s, border-color 0.15s, color 0.15s',
      }}>
      <span style={{ fontSize:13 }}>{icon}</span>{label}
    </button>
  );
}

/**
 * O'qituvchi uchun asosiy boshqaruv paneli:
 * yorliqlar, taqqoslash, rasmga olish va proyektor rejimi.
 */
export default function ViewControls({
  lang, showLabels, onToggleLabels,
  compareOn, onToggleCompare,
  onScreenshot, projector, onToggleProjector,
  hidden, models, leftId, rightId, onPickLeft, onPickRight, onCollapse,
}) {
  if (hidden) return null;
  return (
    <div style={{
      position:'fixed', top:82, left:20, zIndex:150,
      display:'flex', flexDirection:'column', gap:7,
      background:'linear-gradient(180deg, rgba(9,15,46,0.96) 0%, rgba(3,6,28,0.96) 100%)',
      border:'1px solid rgba(126,158,226,0.22)',
      borderRadius:3, padding:'10px 11px',
      boxShadow:'0 14px 34px rgba(0,0,0,0.42)',
      width:236,
    }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:8 }}>
        <span style={{ fontSize:8.5, fontFamily:'monospace', letterSpacing:'1.6px',
          color:'rgba(147,168,212,0.5)', fontWeight:600 }}>
          {t('controls', lang)}
        </span>
        {onCollapse && <CollapseBtn collapsed={false} onClick={onCollapse} />}
      </div>

      <div style={{ display:'flex', flexWrap:'wrap', gap:5 }}>
        <Toggle on={showLabels} icon="🏷" label={t('labels', lang)} onClick={onToggleLabels} />
        <Toggle on={compareOn} icon="⇋" label={t('compare', lang)} onClick={onToggleCompare} accent="#c48ce8" />
      </div>

      {/* Taqqoslashda IKKALA tomonni ham shu yerdan tanlanadi */}
      {compareOn && models && (
        <div style={{ display:'flex', flexDirection:'column', gap:5,
          padding:'7px 8px', borderRadius:3,
          background:'rgba(169,98,221,0.08)', border:'1px solid rgba(169,98,221,0.22)' }}>
          <SideSelect label="◧" value={leftId}  models={models} exclude={rightId}
            onChange={onPickLeft}  accent="#8ae0f7" />
          <SideSelect label="◨" value={rightId} models={models} exclude={leftId}
            onChange={onPickRight} accent="#d2b3ee" />
        </div>
      )}

      <div style={{ display:'flex', gap:5, flexWrap:'wrap' }}>
        <Toggle on={false} icon="📸" label={t('screenshot', lang)} onClick={onScreenshot} />
        <Toggle on={projector} icon="🖥" label={t('projector', lang)} onClick={onToggleProjector} accent="#f8c98c" />
      </div>
    </div>
  );
}
