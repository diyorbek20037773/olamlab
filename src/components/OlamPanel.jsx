// Yangi modellarning namoyishlari: qon oqimi, nurlar, DNK o'lchamlari, tajribalar…
import { useEffect, useRef } from 'react';
import { useFlow, STOPS } from '@/components/lab/models/heart/flow';
import { useRays } from '@/components/lab/models/eye/rays';
import { useSecretion } from '@/components/lab/models/cell/secretion';
import { LEVELS, useDnaLevel } from '@/components/lab/models/dna/levels';
import { GUIDES } from '@/chem/bench/experiments';
import { useBench, POUR } from '@/chem/bench/store';
import { FEATURED, LIBRARY, moleculeName, prettyFormula } from '@/chem/library';
import { REACTIONS } from '@/chem/reactions';
import { useChem } from '@/chem/store';
import { useLang, useTr } from '@/i18n';
import PARTS from '@/parts.json';

const box = {
  // Chapdagi "Boshqaruv" va o'ngdagi "3 ta harakat" panellari orasida turadi
  position:'fixed', top:58, left:268, right:650, zIndex:101, pointerEvents:'none',
  display:'flex', flexDirection:'column', alignItems:'center', gap:7,
};
const row = {
  pointerEvents:'auto',
  display:'flex', flexWrap:'wrap', justifyContent:'center', gap:6, background:'rgba(7,12,38,0.72)',
  border:'1px solid rgba(90,210,240,0.2)', borderRadius:3, padding:'7px 10px',
  backdropFilter:'blur(10px)', WebkitBackdropFilter:'blur(10px)',
};
const note = { ...row, display:'block', textAlign:'center', color:'#dbe8ff', fontSize:13, lineHeight:1.5, fontFamily:"'Manrope',sans-serif", padding:'8px 16px' };

function Btn({ on, children, onClick }) {
  return (
    <button onClick={onClick} style={{
      padding:'6px 12px', borderRadius:3, cursor:'pointer', fontSize:12, fontFamily:'monospace', whiteSpace:'nowrap', transition:'all 0.2s',
      border: on ? '1px solid #5ad2f0' : '1px solid rgba(255,255,255,0.12)', background: on ? 'rgba(90,210,240,0.18)' : 'transparent',
      color: on ? '#8ae0f7' : 'rgba(255,255,255,0.7)', fontWeight: on ? 700 : 400,
    }}>{children}</button>
  );
}

function BenchPanel({ tr }) {
  const guide = useBench(s => s.guide), last = useBench(s => s.last), temp = useBench(s => s.temp), contents = useBench(s => s.contents);
  const timers = useRef([]);
  const stop = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => stop, []);
  // Tajriba o'zi boshlanadi: shishalar navbat bilan quyiladi
  const run = g => {
    stop();
    useBench.getState().setGuide(g.id);
    g.steps.forEach((id, i) => timers.current.push(setTimeout(() => useBench.getState().pourReagent(id), 400 + i * (POUR.total * 1000 + 500))));
  };
  return (
    <>
      <div style={row}>
        {GUIDES.map(g => <Btn key={g.id} on={guide === g.id && contents.length > 0} onClick={() => run(g)}>{tr(g.title)}</Btn>)}
        <Btn onClick={() => { stop(); useBench.getState().reset(); }}>↺ {tr('Tozalash')}</Btn>
      </div>
      <div style={note}>
        {last?.kind === 'rule' ? <><b style={{ color:'#f8c98c' }}>{last.rule.equation}</b><br/>{tr(last.rule.observe)} · {Math.round(temp)} °C</>
          : last?.kind === 'nothing' ? tr("Reaksiya bo'lmadi. Boshqa modda qo'shib ko'ring.")
          : last?.kind === 'full' ? tr("Stakan to'ldi. Avval tozalang.")
          : tr("Tajribani tanlang yoki shishani tanlang — u stakanga quyiladi")}
      </div>
    </>
  );
}

function MoleculePanel() {
  const m = useChem(s => s.molecule), lang = useLang(s => s.lang);
  return (
    <div style={row}>
      {FEATURED.map(id => LIBRARY.find(x => x.id === id)).filter(Boolean).map(x => (
        <Btn key={x.id} on={x.id === m.id} onClick={() => useChem.getState().setMolecule(x)}>{moleculeName(x, lang)} {prettyFormula(x.formula)}</Btn>
      ))}
    </div>
  );
}

function ReactionPanel({ tr }) {
  const id = useChem(s => s.reactionId), playing = useChem(s => s.playing), r = REACTIONS.find(x => x.id === id);
  return (
    <>
      <div style={row}>
        {REACTIONS.map(x => <Btn key={x.id} on={x.id === id} onClick={() => useChem.getState().setReaction(x.id)}>{tr(x.title)}</Btn>)}
        <Btn onClick={() => useChem.getState().togglePlay()}>{playing ? '⏸' : '▶'}</Btn>
      </div>
      <div style={note}><b style={{ color:'#f8c98c' }}>{r?.equation}</b></div>
    </>
  );
}

function Demo({ use, icon, label, children }) {
  const on = use(s => s.on);
  return (
    <>
      <div style={row}><Btn on={on} onClick={() => use.getState().toggle()}>{icon} {label}</Btn></div>
      {on && <div style={note}>{children}</div>}
    </>
  );
}

function FlowNow({ tr }) {
  const stop = useFlow(s => s.stop);
  return STOPS.map((s, i) => <span key={s.name} style={{ color: i === stop ? '#f8c98c' : 'rgba(219,232,255,0.45)', fontWeight: i === stop ? 700 : 400 }}>{i ? ' → ' : ''}{tr(s.name)}</span>);
}

export default function OlamPanel({ olam, lang }) {
  const tr = useTr();
  useEffect(() => { useLang.setState({ lang: lang === 'ru' ? 'ru' : 'uz' }); }, [lang]);
  const level = useDnaLevel(s => s.level);
  if (!olam || olam === 'plant-cell') return null;
  return (
    <>
    {/* Litsenziya talabi: yurak modeli manbasi ko'rinib turishi shart */}
    {olam === 'heart' && <div style={{ position:'fixed', bottom:4, left:'50%', transform:'translateX(-50%)', zIndex:99, fontSize:9, color:'rgba(219,232,255,0.5)', fontFamily:"'Manrope',sans-serif", whiteSpace:'nowrap' }}>{tr(PARTS.heart.credit)}</div>}
    <div style={box}>
      {olam === 'heart' && <Demo use={useFlow} icon="🩸" label={tr('Qon oqimi')}><FlowNow tr={tr} /></Demo>}
      {olam === 'animal-cell' && <Demo use={useSecretion} icon="🧬" label={tr('Oqsil yoʻli')}>{tr('Donador endoplazmatik toʻr')} → {tr('Golji majmuasi')} → {tr('Hujayra membranasi')}</Demo>}
      {olam === 'eye' && <Demo use={useRays} icon="👁" label={tr('Qanday koʻramiz?')}>{tr('Shox parda va gavhar nurlarni toʻr pardaga yigʻadi. Tasvir kichik va teskari tushadi — uni miya toʻgʻri «koʻradi».')}</Demo>}
      {olam === 'dna' && <div style={row}>{LEVELS.map((l, i) => <Btn key={l.name} on={i === level} onClick={() => useDnaLevel.getState().setLevel(i)}>{tr(l.name)} · {l.size}</Btn>)}</div>}
      {olam === 'bench' && <BenchPanel tr={tr} />}
      {olam === 'molecule' && <MoleculePanel />}
      {olam === 'reaction' && <ReactionPanel tr={tr} />}
    </div>
    </>
  );
}
