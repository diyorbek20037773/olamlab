import { useState, useRef, useEffect, useCallback } from 'react';
import ModelScene     from './components/ModelScene';
import CameraFeed     from './components/CameraFeed';
import VoiceAssistant from './components/VoiceAssistant';
import ModelSwitcher  from './components/ModelSwitcher';
import HandOverlay    from './components/HandOverlay';
import PartDetailView from './components/PartDetailView';
import useHandTracking from './hooks/useHandTracking';
import useVoiceAI     from './hooks/useVoiceAI';
import { MODELS, DEFAULT_MODEL_ID } from './config/models';
import { aiReady, askWithFallback, availableProviders, isLimitError } from './config/aiProviders';
import { LANGS, t } from './config/i18n';
import { LESSONS } from './config/lessons';
import ViewControls from './components/ViewControls';
import LessonBar from './components/LessonBar';
import { CollapseBtn, CollapsedPill } from './components/PanelToggle';
import { createLogger } from './utils/logger';
import GuidePage from './components/GuidePage';
import CompareAI from './components/CompareAI';
import OlamPanel from './components/OlamPanel';

const log = createLogger('APP');

// Qism tanlanganda chap paneldagi AI dars uchun prompt. Chat panelidagi
// to'liq darsdan qisqaroq — panel tor, o'quvchi tez o'qiy olishi kerak.
const PART_AI_SYS = `Sen "OlamLab" 3D ta'lim platformasining AI o'qituvchisisan. O'quvchi 3D modelda bitta qismni tanladi. Shu qism haqida qisqa dars ber:
1) VAZIFASI — nima ish bajaradi va nima uchun muhim (2-3 gap)
2) TUZILISHI — nimadan iborat (1-2 gap)
3) QIZIQARLI FAKT — aniq son yoki hayotiy taqqoslash bilan (1-2 gap)
FAQAT O'ZBEK TILIDA, 5-7 gap. Markdown belgilarisiz (*, #, -), oddiy matn, xatboshilar bilan. Berilgan ma'lumotnomani takrorlama — uni KENGAYTIR.`;

// Taqqoslash darsi uchun prompt. Erkin matn emas, QAT'IY format so'raymiz:
// o'quvchiga kerak bo'lgan narsa — "qaysi xususiyat bo'yicha qanday farq
// qiladi", ya'ni jadval. Model formatga rioya qilmasa, matn xom holda
// ko'rsatiladi (parser hech qachon bo'sh panel qoldirmaydi).
const COMPARE_AI_SYS = `Sen "OlamLab" 3D ta'lim platformasining AI o'qituvchisisan. O'quvchi ikkita modelni yonma-yon qo'yib TAQQOSLAMOQCHI. Javobni ANIQ shu formatda ber, boshqa hech narsa yozma:

UMUMIY: <ikkalasiga xos 1-2 gap>
FARQ; <xususiyat nomi>; <birinchi modeldagi holati>; <ikkinchi modeldagi holati>
FARQ; <xususiyat nomi>; <birinchi modeldagi holati>; <ikkinchi modeldagi holati>
MUHIM: <bu farq nima uchun ahamiyatli, 1-2 gap>

Qoidalar:
- 4 tadan 6 tagacha FARQ qatori ber, eng muhimidan boshla.
- Har katak QISQA bo'lsin — 3-8 so'z, jadvalga sig'ishi kerak.
- Xususiyat nomi aniq bo'lsin ("Hujayra devori", "O'lchami", "Energiya manbai"), umumiy so'z emas.
- Markdown ishlatma (*, #, |). Nuqta-vergul (;) faqat ajratgich sifatida ishlatiladi.`;

/** AI javobini jadval satrlariga ajratish. Format buzilsa — xom matn. */
function parseCompare(text) {
  const out = { same: '', rows: [], why: '', raw: String(text || '').trim() };
  for (const line of out.raw.split(/\r?\n/)) {
    const t = line.trim();
    if (!t) continue;
    const mSame = t.match(/^UMUMIY\s*:\s*(.+)$/i);
    const mWhy  = t.match(/^MUHIM\s*:\s*(.+)$/i);
    if (mSame) { out.same = mSame[1].trim(); continue; }
    if (mWhy)  { out.why  = mWhy[1].trim();  continue; }
    if (/^FARQ\s*;/i.test(t)) {
      const parts = t.split(';').map(x => x.trim());
      if (parts.length >= 4 && parts[1]) {
        out.rows.push({ feature: parts[1], left: parts[2] || '—', right: parts[3] || '—' });
      }
    }
  }
  // Tuzilgan javob chiqsa xom matn kerak emas
  if (out.rows.length || out.same) out.raw = '';
  return out;
}

function stripMd(t) {
  return String(t)
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/^\s*#{1,6}\s*/gm, '')
    .replace(/^\s*[-*]\s+/gm, '• ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// Tanlangan qismning nomi va ma'lumotini modeldan olish.
// Modul darajasida — App ichidagi closure eskirib qolmasligi uchun
// (avval AI kontekstiga qism ma'lumoti umuman yetib bormasdi).
function partDetailOf(model, selectedPart) {
  if (!model || !selectedPart) return { name:'', info:'' };
  if (model.meshNames) {
    const idx = parseInt(String(selectedPart.key).replace(/\D/g,''));
    const entry = model.meshNames[isNaN(idx) ? -1 : idx]
      ?? (model.meshNames.length === 1 ? model.meshNames[0] : null);
    if (entry) return { name:entry.name, info:entry.info };
  }
  const part = model.parts?.[selectedPart.key];
  if (part) return { name:part.label, info:part.info || '' };
  return { name:selectedPart.label, info:'' };
}
const MAX_SCALE      = 8.0;
const MIN_SCALE      = 0.1;
// Aylantirish yo'nalishi. Gorizontal teskari (oyna effekti — kamera
// tasvirini ko'zgu qilib ko'rsatamiz), vertikal esa TO'G'RI:
// qo'lni tepaga ko'tarsang model ham tepaga qarab ag'dariladi.
// (Avval ikkalasi ham -1 edi va vertikal harakat teskari ishlardi.)
const ROT_SIGN_H = -1;  // chap ↔ o'ng
const ROT_SIGN_V =  1;  // yuqori ↔ past
const PINCH_HOLD_MS  = 400;

// Landing saytdan URL orqali kelgan sozlamalar:
//   ?model=animal_cell  — darhol shu modelni ochadi
//   ?lang=ru            — interfeys tili
//   ?embed=1            — sayt ichida: o'z logotipi va qo'llanma ko'rsatilmaydi
//   ?lesson=cell-basics — darhol shu darsni boshlaydi
function readUrlParams() {
  try {
    const q = new URLSearchParams(window.location.search);
    return {
      model:  q.get('model'),
      lang:   q.get('lang'),
      lesson: q.get('lesson'),
      embed:  q.get('embed') === '1',
    };
  } catch { return {}; }
}
const URL_CFG = readUrlParams();

export default function App({ onOpenQuiz }) {
  const videoRef = useRef(null);
  // Embed rejimida qo'llanma o'tkazib yuboriladi — sayt allaqachon
  // kontekst bergan va iframe ichida modal ortiqcha.
  const [showGuide, setShowGuide] = useState(!URL_CFG.embed);

  const [activeModelIdx, setActiveModelIdx] = useState(() => {
    const wanted = URL_CFG.model
      ? MODELS.findIndex(m => m.id === URL_CFG.model)
      : -1;
    return wanted >= 0 ? wanted : Math.max(0, MODELS.findIndex(m => m.id === DEFAULT_MODEL_ID));
  });
  const activeModel = MODELS[activeModelIdx] || MODELS[0];

  const [rotation,      setRotation]     = useState({ x:0, y:0 });
  const [scale,         setScale]        = useState(1.0);
  const [selectedPart,  setSelectedPart] = useState(null);       // { key, label }
  const [selectedMeshRawData, setSelectedMeshRawData] = useState(null); // geometry arrays
  const [highlightPart, setHighlightPart]= useState(null);
  const [hoverLabel,    setHoverLabel]   = useState(null);
  const [explodeOpen,   setExplodeOpen]  = useState(false);
  const [pinchPoint,    setPinchPoint]   = useState(null);

  const [pinchHoldMs,      setPinchHoldMs]      = useState(0);
  const [showQuizSelect,   setShowQuizSelect]   = useState(false);
  const [camOn,            setCamOn]            = useState(true);
  const [lang,             setLang]             = useState(
    LANGS.some(l => l.id === URL_CFG.lang) ? URL_CFG.lang : 'uz');
  const [showLabels,       setShowLabels]       = useState(false);
  const [compareOn,        setCompareOn]        = useState(false);
  const [compareId,        setCompareId]        = useState(null);
  // Tanlangan qism qaysi tomondan: 'left' (asosiy) yoki 'right' (taqqoslash)
  const [selectedSide,     setSelectedSide]     = useState('left');
  const [projector,        setProjector]        = useState(false);
  // Qaysi panel yig'ilgan. O'qituvchining tanlovi saqlanadi.
  const [panels, setPanels] = useState(() => {
    try { return { hints:false, controls:false, lessons:false, subjects:false, compare:false,
                   ...JSON.parse(localStorage.getItem('olamlab_panels') || '{}') }; }
    catch { return { hints:false, controls:false, lessons:false, subjects:false, compare:false }; }
  });
  const togglePanel = useCallback((k) => setPanels(p => {
    const next = { ...p, [k]: !p[k] };
    try { localStorage.setItem('olamlab_panels', JSON.stringify(next)); } catch {}
    return next;
  }), []);
  const [lessonId,         setLessonId]         = useState(null);
  const [lessonStep,       setLessonStep]       = useState(0);
  const captureRef = useRef(null);
  // Tanlangan qism uchun AI dars: { key, text, loading, error }
  const [aiPartInfo,       setAiPartInfo]       = useState(null);
  const [compareAI,        setCompareAI]        = useState(null);
  const aiPartReqRef   = useRef(null);
  const aiPartCacheRef = useRef({});

  const hand  = useHandTracking(videoRef, camOn);
  const voice = useVoiceAI();

  const handRef         = useRef(hand);
  const selectedPartRef = useRef(selectedPart);
  const activeModelRef  = useRef(activeModel);
  const compareModelRef = useRef(null);
  const compareCacheRef = useRef({});   // "chapId|o'ngId" → tayyor natija
  const compareReqRef   = useRef(null); // eskirgan javobni tashlab yuborish uchun

  useEffect(()=>{handRef.current=hand;},[hand]);
  useEffect(()=>{selectedPartRef.current=selectedPart;},[selectedPart]);
  useEffect(()=>{activeModelRef.current=activeModel;},[activeModel]);

  const lessonRef      = useRef(null);
  const lessonGoRef    = useRef(() => {});
  const prevPalmRef    = useRef(null);
  const prevPinchMidRef= useRef(null);
  const voiceActiveRef = useRef(false);
  const pinchStartRef  = useRef(null);
  const pinchFiredRef  = useRef(false);

  const doDeselect = useCallback(() => {
    log.info('DESELECT');
    setSelectedPart(null);
    setSelectedMeshRawData(null);
    setHighlightPart(null);
    aiPartReqRef.current = null;
    setAiPartInfo(null);
    setSelectedSide('left');
  }, []);

  // Qism tanlanganda AI avtomatik qisqa dars tayyorlaydi (chap panel uchun).
  // Natija model+qism bo'yicha keshlanadi — qayta tanlashda so'rov ketmaydi.
  const requestPartAI = useCallback(async (key, label, model) => {
    const m = model || activeModelRef.current;
    const cacheKey = `${m.id}:${key}`;
    const cached = aiPartCacheRef.current[cacheKey];
    if (cached) { setAiPartInfo({ key, text: cached, loading: false }); return; }

    aiPartReqRef.current = key;
    await aiReady();
    if (aiPartReqRef.current !== key) return;
    if (!availableProviders().length) return; // AI ulanmagan — jim o'tamiz
    setAiPartInfo({ key, text: '', loading: true });
    const d = partDetailOf(m, { key, label });
    try {
      const { text } = await askWithFallback(null, [
        { role: 'system', content: PART_AI_SYS },
        { role: 'user', content:
          `Model: "${m.label}" (${m.labelEn || ''}). Tanlangan qism: "${d.name || label}".`
          + (d.info ? ` Ma'lumotnoma: ${d.info}` : '')
          + ` Shu qism haqida dars ber.` },
      ], { maxTokens: 700, temperature: 0.6 });
      if (aiPartReqRef.current !== key) return; // boshqa qism tanlab bo'lingan
      const clean = stripMd(text);
      aiPartCacheRef.current[cacheKey] = clean;
      setAiPartInfo({ key, text: clean, loading: false });
    } catch (e) {
      if (aiPartReqRef.current !== key) return;
      const msg = isLimitError(e)
        ? "AI limiti tugadi — quyidagi ta'rif matni ishlayveradi"
        : "AI javob bera olmadi";
      setAiPartInfo({ key, text: '', loading: false, error: msg });
    }
  }, []);

  // Ikkala model tanlanganda AI ularning FARQINI tayyorlaydi.
  // Natija juftlik bo'yicha keshlanadi — taqqoslashni qayta yoqqanda
  // so'rov ketmaydi (bepul limit tez tugaydi).
  const requestCompareAI = useCallback(async (left, right, force) => {
    if (!left || !right) return;
    const key = `${left.id}|${right.id}`;
    if (!force && compareCacheRef.current[key]) {
      setCompareAI({ key, ...compareCacheRef.current[key] });
      return;
    }
    compareReqRef.current = key;
    setCompareAI({ key, loading: true });
    await aiReady(force);
    if (compareReqRef.current !== key) return;
    if (!availableProviders().length) {
      setCompareAI({ key, error: "AI ulanmagan — ikkala modelni ekranda o'zingiz solishtiring" });
      return;
    }
    try {
      const { text } = await askWithFallback(null, [
        { role: 'system', content: COMPARE_AI_SYS },
        { role: 'user', content:
            `Birinchi model (chapda): "${left.label}". ${left.aiContext || ''}\n` +
            `Ikkinchi model (o'ngda): "${right.label}". ${right.aiContext || ''}\n` +
            `Shu ikkisini taqqosla.` },
      ], { maxTokens: 900, temperature: 0.5 });
      if (compareReqRef.current !== key) return;   // boshqa juftlik tanlandi
      const parsed = parseCompare(stripMd(text));
      compareCacheRef.current[key] = parsed;
      setCompareAI({ key, ...parsed });
    } catch (e) {
      if (compareReqRef.current !== key) return;
      setCompareAI({ key, error: isLimitError(e)
        ? "AI limiti tugadi — farqlarni hozir tayyorlab bo'lmadi"
        : 'AI javob bera olmadi' });
    }
  }, []);

  const switchModel = useCallback((delta) => {
    setActiveModelIdx(i=>{const next=(i+delta+MODELS.length)%MODELS.length;log.info(`Model → ${MODELS[next].id}`);return next;});
    setRotation({x:0,y:0}); setScale(1.0);
    setHighlightPart(null); setSelectedPart(null); setSelectedMeshRawData(null);
    setExplodeOpen(false); prevPalmRef.current=null;
    aiPartReqRef.current=null; setAiPartInfo(null);
  }, []);

  useEffect(() => {
    const onKey = e => {
      switch(e.key.toLowerCase()) {
        case 'e': setExplodeOpen(o=>!o); break;
        case 'r': setRotation({x:0,y:0}); setScale(1.0); prevPalmRef.current=null; break;
        case 'c': setCamOn(o=>!o); break;
        case 'p': setProjector(o=>!o); break;
        case 'l': setShowLabels(o=>!o); break;
        case 'escape': doDeselect(); break;
        // Dars ketayotganda strelkalar qadamlarni almashtiradi
        case 'arrowright': lessonRef.current ? lessonGoRef.current(1)  : switchModel(1);  break;
        case 'arrowleft':  lessonRef.current ? lessonGoRef.current(-1) : switchModel(-1); break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [switchModel, doDeselect]);

  useEffect(() => {
    let raf;
    const loop = () => {
      const h = handRef.current;

      // PINCH HOLD — faqat TURG'UN pinch tanlaydi; harakatlansa taymer qayta boshlanadi
      // (pinch + harakat aylantirish uchun ishlatiladi)
      const pinching = h.isTracking && h.h1PinchNorm < 0.33;
      if (pinching) {
        const mid = h.h1PinchMid;
        const st  = pinchStartRef.current;
        if (!st) {
          pinchStartRef.current={t:Date.now(),x:mid?.x??0.5,y:mid?.y??0.5};
          pinchFiredRef.current=false;
        } else if (mid && Math.hypot(mid.x-st.x, mid.y-st.y) > 0.04) {
          pinchStartRef.current={t:Date.now(),x:mid.x,y:mid.y};
          pinchFiredRef.current=false;
          setPinchHoldMs(0);
        } else {
          const held=Date.now()-st.t;
          setPinchHoldMs(held);
          if (held>=PINCH_HOLD_MS && !pinchFiredRef.current && mid) {
            pinchFiredRef.current=true;
            setPinchPoint({id:Date.now(),normX:1-mid.x,normY:mid.y});
            log.info('Pinch fired');
          }
        }
      } else {
        if (pinchStartRef.current) { pinchStartRef.current=null; pinchFiredRef.current=false; setPinchHoldMs(0); }
      }

      raf=requestAnimationFrame(loop);
    };
    raf=requestAnimationFrame(loop);
    return()=>cancelAnimationFrame(raf);
  }, []); // eslint-disable-line

  const buildVoiceCtx = useCallback(() => {
    const sp = selectedPartRef.current;
    const m  = activeModelRef.current;
    if (sp) {
      const d = partDetailOf(m, sp);
      return `Model: "${m.label}". O'quvchi tanlagan qism: "${d.name || sp.label}".`
        + (d.info ? ` Shu qism haqida ma'lumotnoma: ${d.info}` : '')
        + ` Umumiy kontekst: ${m.aiContext}`;
    }
    return `Model: "${m.label}". Hozircha qism tanlanmagan. Kontekst: ${m.aiContext}`;
  }, []);

  useEffect(() => {
    if (!hand.isTracking) { prevPalmRef.current=null; return; }
    const { gesture, h1PalmCenter, zoomDelta } = hand;
    if (gesture !== 'PINCH_SELECT') prevPinchMidRef.current = null;
    switch(gesture) {
      case 'EXPLODE_TOGGLE':
        // ✊ musht — ajratish useHandTracking ichida kuzatiladi (explodeTick)
        prevPalmRef.current=null;
        break;
      case 'OPEN_PALM':
        // 🖐 Ochiq kaft — TINCH holat, model aylanmaydi.
        // Avval kaft ham aylantirardi: o'qituvchi gapirayotib qo'lini
        // qimirlatsa model o'z-o'zidan burilib ketardi. Endi aylantirish
        // faqat ataylab qilinadigan harakat — pinch bilan.
        // Ochiq kaft yana mushtdan keyin "ajratish" ni ishga tushiradi.
        prevPalmRef.current=null;
        break;
      case 'PINCH_SELECT': {
        // 🤏 + harakat = aylantirish (turg'un pinch rAF loopda tanlaydi).
        // Qism tanlangan bo'lsa ham ishlaydi — aks holda birinchi tanlashdan
        // keyin pinch faqat "tanlash" bo'lib qolardi.
        prevPalmRef.current=null;
        const mid=hand.h1PinchMid;
        if (mid) {
          if (prevPinchMidRef.current) {
            const dx=mid.x-prevPinchMidRef.current.x;
            const dy=mid.y-prevPinchMidRef.current.y;
            if (Math.abs(dx)>0.0015||Math.abs(dy)>0.0015)
              setRotation(r=>({y:r.y+ROT_SIGN_H*dx*9,x:r.x+ROT_SIGN_V*dy*6}));
          }
          prevPinchMidRef.current={x:mid.x,y:mid.y};
        }
        break;
      }
      case 'ZOOM':
        // 🙌 Ikki kaft — orasidagi masofa o'zgarishi zoom qiladi
        prevPalmRef.current=null; prevPinchMidRef.current=null;
        if (Math.abs(zoomDelta)>0.0005) setScale(s=>Math.min(MAX_SCALE,Math.max(MIN_SCALE,s+zoomDelta)));
        break;
      default:
        prevPalmRef.current=null;
    }
  }, [hand.gesture, hand.h1PalmCenter, hand.h1PinchMid, hand.zoomDelta, hand.isTracking]);

  // ✊ → 🖐 : useHandTracking musht ochilganini aniqlaganda tick oshadi
  useEffect(() => {
    if (!hand.explodeTick) return;
    log.info('EXPLODE toggle (gesture)');
    setExplodeOpen(o => !o);
  }, [hand.explodeTick]);

  useEffect(()=>{ if(voice.highlightPart) setHighlightPart(voice.highlightPart); },[voice.highlightPart]);

  const handlePartHover = useCallback((key,label)=>{setHoverLabel(label||null);},[]);

  // onPartClick now receives rawData as 3rd argument
  const handlePartClick = useCallback((key, label, rawData) => {
    log.info('Part select (chap):', key, label);
    if (selectedPart?.key === key && selectedSide === 'left') { doDeselect(); return; }
    setSelectedSide('left');
    setSelectedPart({key,label});
    setHighlightPart(key);
    setSelectedMeshRawData(rawData || null);
    requestPartAI(key, label, activeModelRef.current);
  }, [selectedPart, selectedSide, doDeselect, requestPartAI]);

  // Taqqoslashdagi O'NG model qismi — ma'lumot O'SHA modeldan olinadi,
  // aks holda nomi/izohi chap modelnikidan qidirilib, topilmasdi.
  const handleComparePartClick = useCallback((key, label, rawData) => {
    const cm = compareModelRef.current;
    if (!cm) return;
    log.info('Part select (o\'ng):', key, label);
    if (selectedPart?.key === key && selectedSide === 'right') { doDeselect(); return; }
    setSelectedSide('right');
    setSelectedPart({key,label});
    setHighlightPart(key);
    setSelectedMeshRawData(rawData || null);
    requestPartAI(key, label, cm);
  }, [selectedPart, selectedSide, doDeselect, requestPartAI]);

  const handleMicToggle = useCallback(()=>{
    if (voice.isListening) { voiceActiveRef.current=false; voice.stopListening(); }
    else voice.startListening(buildVoiceCtx());
  },[voice, buildVoiceCtx]);

  // ── Dars rejimi ───────────────────────────────────────────────────────────
  const lesson = LESSONS.find(l => l.id === lessonId) || null;

  const applyLessonStep = useCallback((les, idx) => {
    const step = les.steps[idx];
    if (!step) return;
    const mi = MODELS.findIndex(m => m.id === step.modelId);
    if (mi >= 0) setActiveModelIdx(mi);
    setRotation({x:0,y:0}); setScale(1.0); setExplodeOpen(false);
    prevPalmRef.current = null;
    if (step.partKey) {
      const m = MODELS[mi] || activeModel;
      const d = partDetailOf(m, { key: step.partKey, label: step.partKey });
      setSelectedPart({ key: step.partKey, label: d.name || step.partKey });
      setHighlightPart(step.partKey);
      setSelectedMeshRawData(null);
      requestPartAI(step.partKey, d.name || step.partKey);
    } else {
      setSelectedPart(null); setHighlightPart(null); setSelectedMeshRawData(null);
      aiPartReqRef.current = null; setAiPartInfo(null);
    }
  }, [activeModel, requestPartAI]);

  const pickLesson = useCallback((id) => {
    const les = LESSONS.find(l => l.id === id);
    if (!les) return;
    setLessonId(id); setLessonStep(0); applyLessonStep(les, 0);
  }, [applyLessonStep]);

  const lessonGo = useCallback((delta) => {
    if (!lesson) return;
    setLessonStep(i => {
      const next = Math.min(lesson.steps.length - 1, Math.max(0, i + delta));
      if (next !== i) applyLessonStep(lesson, next);
      return next;
    });
  }, [lesson, applyLessonStep]);

  // Saytdan ?lesson=... bilan kelingan bo'lsa — darsni darhol boshlaymiz
  const lessonBootRef = useRef(false);
  useEffect(() => {
    if (lessonBootRef.current || !URL_CFG.lesson) return;
    lessonBootRef.current = true;
    if (LESSONS.some(l => l.id === URL_CFG.lesson)) pickLesson(URL_CFG.lesson);
  }, [pickLesson]);

  useEffect(()=>{ lessonRef.current = lesson; },[lesson]);
  useEffect(()=>{ lessonGoRef.current = lessonGo; },[lessonGo]);

  // ── Rasmga olish ──────────────────────────────────────────────────────────
  const handleScreenshot = useCallback(() => {
    const cv = captureRef.current;
    if (!cv) return;
    try {
      const url = cv.toDataURL('image/png');
      const a = document.createElement('a');
      const name = (activeModelRef.current?.id || 'olamlab');
      a.href = url;
      a.download = `olamlab-${name}-${Date.now()}.png`;
      a.click();
      log.info('Screenshot saqlandi');
    } catch (e) { log.error('Screenshot xato:', e.message); }
  }, []);

  const handleModelSwitch = useCallback((id)=>{
    const idx=MODELS.findIndex(m=>m.id===id);
    if (idx>=0) {
      setActiveModelIdx(idx); setRotation({x:0,y:0}); setScale(1.0);
      setHighlightPart(null); setSelectedPart(null); setSelectedMeshRawData(null);
      setExplodeOpen(false); prevPalmRef.current=null;
    aiPartReqRef.current=null; setAiPartInfo(null);
    }
  },[]);

  const handleInfoAskAI = useCallback(()=>{ voice.startListening(buildVoiceCtx()); },[voice, buildVoiceCtx]);

  // Taqqoslash uchun ikkinchi model (birinchisidan boshqasi).
  // MUHIM: partDetail undan foydalanadi — shuning uchun OLDIN e'lon qilinadi.
  const compareModel = compareOn
    ? (MODELS.find(m => m.id === compareId && m.id !== activeModel.id)
       || MODELS.find(m => m.id !== activeModel.id))
    : null;
  compareModelRef.current = compareModel;

  // Taqqoslash yoqilganda yoki tomonlardan biri almashganda — farqlarni
  // qayta so'raymiz. Keshlangan juftlik bo'lsa so'rov ketmaydi.
  useEffect(() => {
    if (!compareOn || !compareModel) { setCompareAI(null); return; }
    requestCompareAI(activeModel, compareModel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compareOn, activeModel.id, compareModel?.id]);

  // Qism ma'lumoti tanlangan TOMONNING modelidan olinadi
  const partDetail = partDetailOf(
    selectedSide === 'right' ? compareModel : activeModel, selectedPart);

  // 3D yorliq matnini kalit bo'yicha topish
  const labelForKey = useCallback((key) => {
    const d = partDetailOf(activeModelRef.current, { key, label: key });
    return d.name || null;
  }, []);
  const canExplode=activeModel.isExplodable||activeModel.isProcedural;

  const handleGuideDone = () => setShowGuide(false);

  return (
    <div style={{width:'100vw',height:'100vh',background:'radial-gradient(ellipse at 30% 30%, #1c3a5e 0%, #12294a 45%, #0b1c38 100%)',position:'relative',overflow:'hidden'}}>

      {/* Yulduzlar + nebula qatlami — 3D orqasida, statik (perf ta'sir qilmaydi) */}
      <div style={{position:'absolute',inset:0,pointerEvents:'none',backgroundImage:[
        'radial-gradient(600px 420px at 80% 12%, rgba(90,210,240,0.08), transparent 70%)',
        'radial-gradient(520px 380px at 12% 78%, rgba(169,98,221,0.09), transparent 70%)',
        'radial-gradient(1.5px 1.5px at 12% 22%, rgba(255,255,255,0.55) 50%, transparent 100%)',
        'radial-gradient(1px 1px at 28% 64%, rgba(255,255,255,0.4) 50%, transparent 100%)',
        'radial-gradient(1.5px 1.5px at 45% 15%, rgba(200,230,255,0.5) 50%, transparent 100%)',
        'radial-gradient(1px 1px at 62% 42%, rgba(255,255,255,0.35) 50%, transparent 100%)',
        'radial-gradient(2px 2px at 74% 70%, rgba(180,220,255,0.45) 50%, transparent 100%)',
        'radial-gradient(1px 1px at 88% 30%, rgba(255,255,255,0.4) 50%, transparent 100%)',
        'radial-gradient(1.5px 1.5px at 52% 85%, rgba(255,255,255,0.35) 50%, transparent 100%)',
        'radial-gradient(1px 1px at 8% 45%, rgba(200,230,255,0.4) 50%, transparent 100%)',
      ].join(',')}}/>

      {showGuide && <GuidePage onDone={handleGuideDone}/>}
      <div style={{position:'absolute',top:0,left:0,right:0,bottom:projector?0:72}}>
        <ModelScene
          modelCfg={activeModel} rotation={rotation} scale={scale}
          highlightPart={selectedSide === 'left' ? highlightPart : null}
          onPartHover={handlePartHover} onPartClick={handlePartClick}
          hoverLabel={hoverLabel} explodeOpen={explodeOpen}
          selectedMeshKey={selectedSide === 'left' ? selectedPart?.key : null}
          meshRotation={{x:0,y:0}} pinchPoint={pinchPoint}
          selectedPartName={selectedPart ? partDetail.name || selectedPart.label : null}
          selectedPartInfo={selectedPart ? partDetail.info : null}
          showLabels={showLabels}
          partLabelOf={labelForKey}
          captureRef={captureRef}
          compareCfg={compareModel}
          compareSelectedKey={selectedSide === 'right' ? selectedPart?.key : null}
          onComparePartHover={handlePartHover}
          onComparePartClick={handleComparePartClick}
        />
      </div>

      {!projector && <HandOverlay landmarks={hand.landmarks} gesture={hand.gesture} pinchHoldMs={pinchHoldMs} hand1PinchMid={hand.h1PinchMid}/>}

      {!projector && panels.controls && (
        <CollapsedPill icon="⚙" label={t('controls', lang)} style={{top:82,left:20}}
          onClick={()=>togglePanel('controls')} />
      )}
      <ViewControls
        lang={lang} hidden={projector || panels.controls}
        onCollapse={()=>togglePanel('controls')}
        showLabels={showLabels} onToggleLabels={()=>setShowLabels(o=>!o)}
        compareOn={compareOn} onToggleCompare={()=>{ setCompareOn(o=>!o); doDeselect(); }}
        models={MODELS} leftId={activeModel.id} rightId={compareModel?.id}
        onPickLeft={(id)=>handleModelSwitch(id)}
        onPickRight={(id)=>{ setCompareId(id); if (selectedSide==='right') doDeselect(); }}
        onScreenshot={handleScreenshot}
        projector={projector} onToggleProjector={()=>setProjector(o=>!o)}
      />

      {/* ── Taqqoslash darsi: ikkita modelning FARQI ──
          Faqat taqqoslash yoqilganda va qism tanlanmaganda ko'rinadi
          (qism tanlansa chap ustunni "Tanlangan qism" egallaydi). */}
      {compareOn && compareModel && !projector && !selectedPart && (
        panels.compare
          ? <CollapsedPill icon="⇋" label="Farqi" style={{top:276,left:20}}
              onClick={()=>togglePanel('compare')} />
          : <CompareAI
              leftLabel={activeModel.label}
              rightLabel={compareModel.label}
              data={compareAI && compareAI.key === `${activeModel.id}|${compareModel.id}` ? compareAI : { loading:true }}
              onRetry={()=>requestCompareAI(activeModel, compareModel, true)}
              onCollapse={()=>togglePanel('compare')}
            />
      )}

      {!projector && !lesson && !selectedPart && panels.lessons && (
        <CollapsedPill icon="📚" label={t('lessons', lang)} style={{bottom:16,left:20}}
          onClick={()=>togglePanel('lessons')} />
      )}
      {(lesson || !selectedPart) && !(panels.lessons && !lesson) && <LessonBar
        lang={lang} lesson={lesson} stepIdx={lessonStep} projector={projector}
        onCollapse={()=>togglePanel('lessons')}
        onPick={pickLesson} onPrev={()=>lessonGo(-1)} onNext={()=>lessonGo(1)}
        onExit={()=>{ setLessonId(null); setLessonStep(0); }}
      />}

      {/* Proyektor rejimidan chiqish tugmasi */}
      {projector && (
        <button onClick={()=>setProjector(false)} title="Proyektor rejimi [P]"
          style={{position:'fixed',top:14,right:16,zIndex:200,
            background:'rgba(7,12,38,0.75)',border:'1px solid rgba(248,201,140,0.45)',
            borderRadius:3,padding:'6px 12px',color:'#f8c98c',fontSize:12,
            fontFamily:'monospace',cursor:'pointer'}}>
          🖥 {t('projector', lang)} · P
        </button>
      )}

      {/* Part detail — mini 3D + info */}
      <PartDetailView
        partName={selectedPart ? partDetail.name : null}
        partInfo={partDetail.info}
        onClose={doDeselect}
        onAskAI={handleInfoAskAI}
        meshRawData={selectedMeshRawData}
        aiInfo={selectedPart && aiPartInfo?.key === selectedPart.key ? aiPartInfo : null}
        onRetryAI={()=>{
          if (!selectedPart) return;
          const m = selectedSide === 'right' ? compareModelRef.current : activeModelRef.current;
          delete aiPartCacheRef.current[`${m?.id}:${selectedPart.key}`];
          requestPartAI(selectedPart.key, selectedPart.label, m);
        }}
      />

      {/* Logo + Quiz tugmasi */}
      {/* Sayt ichida (embed=1) faqat LOGO yashiriladi — sayt o'z logotipini
          allaqachon ko'rsatadi. Quiz tugmasi va til almashtirgichi esa
          har doim qoladi: ular ish qurollari, bezak emas. */}
      <div style={{position:'fixed',top:18,left:20,zIndex:100,transition:'opacity 0.3s',opacity:selectedPart?0:1,pointerEvents:selectedPart?'none':'auto',display:'flex',alignItems:'center',gap:14}}>
        {!URL_CFG.embed && (
          <div>
            <img src={`${import.meta.env.BASE_URL}logo-dark.webp`} alt="OlamLab" width="768" height="160" style={{display:'block',height:34,width:'auto'}} />
            <div style={{fontSize:9,color:'#93a8d4',letterSpacing:'0.3em',textTransform:'uppercase',fontFamily:"'Manrope',sans-serif",marginTop:2}}>Hujayradan koinotgacha</div>
          </div>
        )}
        {onOpenQuiz && (
          <button onClick={() => setShowQuizSelect(true)} style={{
            background:'rgba(248,201,140,0.1)',border:'1px solid rgba(248,201,140,0.35)',
            borderRadius:3,padding:'6px 14px',color:'#f8c98c',
            fontSize:12,fontFamily:'monospace',cursor:'pointer',
            display:'flex',alignItems:'center',gap:6,
            transition:'all 0.2s',whiteSpace:'nowrap',
          }}
            onMouseOver={e=>e.currentTarget.style.background='rgba(248,201,140,0.2)'}
            onMouseOut={e=>e.currentTarget.style.background='rgba(248,201,140,0.1)'}
          >
            🧠 {t('quiz', lang)}
          </button>
        )}
        {/* Til almashtirish — ko'p maktablarda darslar rus tilida */}
        <div style={{display:'flex',gap:3,background:'rgba(7,12,38,0.6)',border:'1px solid rgba(126,158,226,0.2)',borderRadius:3,padding:2}}>
          {LANGS.map(L=>(
            <button key={L.id} onClick={()=>setLang(L.id)} title={L.label}
              style={{
                background: lang===L.id?'rgba(77,147,218,0.2)':'transparent',
                border:'none', borderRadius:3, padding:'4px 8px',
                color: lang===L.id?'#8ae0f7':'rgba(190,215,240,0.45)',
                fontSize:10, fontWeight:700, fontFamily:'monospace', cursor:'pointer',
              }}>{L.short}</button>
          ))}
        </div>
      </div>

      {/* Top center */}
      <div style={{position:'fixed',top:18,left:268,right:projector||panels.hints?268:650,zIndex:100,display:'flex',alignItems:'center',gap:8,flexWrap:'wrap',justifyContent:'center',pointerEvents:'none'}}>
        <div style={{background:'rgba(90,210,240,0.07)',border:'1px solid rgba(90,210,240,0.2)',borderRadius:3,padding:'5px 16px',fontSize:12,color:'rgba(90,210,240,0.75)',fontFamily:'monospace'}}>
          {activeModel.icon} {activeModel.label.toUpperCase()}
          {selectedPart&&<span style={{color:'#f8c98c',marginLeft:8}}>★ {partDetail.name||selectedPart.label}</span>}
        </div>
        <div style={{background:'rgba(0,0,0,0.4)',border:'1px solid rgba(255,255,255,0.1)',borderRadius:3,padding:'4px 10px',fontSize:11,color:'rgba(255,255,255,0.4)',fontFamily:'monospace'}}>
          ×{scale.toFixed(2)}
        </div>
        {canExplode&&(
          <button onClick={()=>setExplodeOpen(o=>!o)} style={{pointerEvents:'auto',background:explodeOpen?'rgba(255,165,0,0.18)':'rgba(90,210,240,0.07)',border:`1px solid ${explodeOpen?'#f8c98c':'rgba(90,210,240,0.3)'}`,borderRadius:3,padding:'4px 14px',fontSize:11,color:explodeOpen?'#f8c98c':'rgba(90,210,240,0.7)',fontFamily:'monospace',cursor:'pointer',transition:'all 0.2s'}}>
            {explodeOpen?(activeModel.closeLabel||'🔴 Yig'):(activeModel.openLabel||'💥 Ajrat')} [E]
          </button>
        )}
        {selectedPart&&(
          <button onClick={doDeselect} style={{pointerEvents:'auto',background:'rgba(248,201,140,0.1)',border:'1px solid rgba(248,201,140,0.4)',borderRadius:3,padding:'4px 12px',fontSize:11,color:'#f8c98c',fontFamily:'monospace',cursor:'pointer'}}>
            ✕ [Esc]
          </button>
        )}
        {hand.gesture==='VOICE_GESTURE'&&<div style={{background:'rgba(255,68,68,0.15)',border:'1px solid #ff8098',borderRadius:3,padding:'4px 12px',fontSize:11,color:'#ffa8ba',fontFamily:'monospace'}}>☝️+🖐 Tinglanmoqda...</div>}
        {hand.gesture==='DESELECT'&&<div style={{background:'rgba(248,201,140,0.1)',border:'1px solid rgba(248,201,140,0.4)',borderRadius:3,padding:'4px 12px',fontSize:11,color:'#f8c98c',fontFamily:'monospace'}}>🤙 Bekor qilindi</div>}
        {hand.gesture==='EXPLODE_TOGGLE'&&<div style={{background:'rgba(255,165,0,0.15)',border:'1px solid #f8c98c',borderRadius:3,padding:'4px 12px',fontSize:11,color:'#f8c98c',fontFamily:'monospace'}}>✊ Kaftni yoying → {explodeOpen?"yig'ish":'ajratish'}</div>}
        {hand.gesture==='SCALPEL'&&<div style={{background:'rgba(255,30,30,0.15)',border:'1px solid #ff3030',borderRadius:3,padding:'4px 12px',fontSize:11,color:'#ff8098',fontFamily:'monospace'}}>🔪 Scalpel</div>}
      </div>

      {/* Yangi modellarning namoyishlari (qon oqimi, tajribalar…) */}
      {!projector && !compareOn && <OlamPanel olam={activeModel.olam} lang={lang} />}

      {/* Hints */}
      {!projector && (panels.hints
        ? <CollapsedPill icon="🖐" label="Harakatlar" style={{top:18,right:270}}
            onClick={()=>togglePanel('hints')} />
        : <div style={{position:'fixed',top:18,right:270,zIndex:100,fontFamily:'monospace',fontSize:10,color:'rgba(195,211,242,0.55)',textAlign:'right',lineHeight:2.0,background:'rgba(7,12,38,0.55)',border:'1px solid rgba(90,210,240,0.12)',borderRadius:3,padding:'8px 12px',backdropFilter:'blur(6px)',WebkitBackdropFilter:'blur(6px)'}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'flex-end',gap:7,marginBottom:2}}>
          <span style={{color:'rgba(90,210,240,0.75)'}}>3 TA HARAKAT</span>
          <CollapseBtn collapsed={false} onClick={()=>togglePanel('hints')} />
        </div>
        🤏 Pinch + harakat → aylantir<br/>
        🖐 Ochiq kaft → tinch (aylanmaydi)<br/>
        🤏 Pinch turg'un 0.4s → tanlash<br/>
        ✊ Musht → 🖐 och → ajrat/yig'<br/>
        🙌 Ikki kaft → uzoq/yaqin = zoom<br/>
        ⌨ E ajrat · R reset · C kamera · P proyektor · Esc bekor
      </div>)}

      {!projector && <CameraFeed videoRef={videoRef} landmarks={hand.landmarks} gesture={hand.gesture} pinchNorm={hand.h1PinchNorm} isTracking={hand.isTracking} handsCount={hand.handsCount} fps={hand.fps} error={hand.error} status={hand.status} tooFar={hand.tooFar} camOn={camOn} onToggleCamera={()=>setCamOn(o=>!o)}/>}
      {!projector && !lesson && (panels.subjects
        ? <CollapsedPill icon="🧬" label="Fanlar"
            style={{bottom:16,left:'50%',transform:'translateX(-50%)'}}
            onClick={()=>togglePanel('subjects')} />
        : <ModelSwitcher models={MODELS} activeId={activeModel.id}
            onSwitch={handleModelSwitch} onCollapse={()=>togglePanel('subjects')}/>)}
      <VoiceAssistant
        isListening={voice.isListening} isTranscribing={voice.isTranscribing}
        isWaitingConfirm={voice.isWaitingConfirm} isLoading={voice.isLoading}
        isSpeaking={voice.isSpeaking} pendingTranscript={voice.pendingTranscript}
        transcript={voice.transcript} answer={voice.answer}
        history={voice.history} error={voice.error}
        onMicToggle={handleMicToggle} onStopSpeaking={voice.stopSpeaking}
        onConfirm={voice.confirmAndSend} onDiscard={voice.discardTranscript}
        providerId={voice.providerId} onProviderChange={voice.setProvider}
        onSendText={(t)=>voice.sendText(t, buildVoiceCtx())}
        onTeach={(a)=>voice.teach(a, buildVoiceCtx())}
        selectedPartName={selectedPart ? partDetail.name || selectedPart.label : null}
      />

      {/* Quiz turi tanlash modali */}
      {showQuizSelect && (
        <div style={{position:'fixed',inset:0,zIndex:300,background:'rgba(0,0,0,0.78)',backdropFilter:'blur(10px)',display:'flex',alignItems:'center',justifyContent:'center'}}
          onClick={()=>setShowQuizSelect(false)}>
          <div style={{background:'rgba(4,14,36,0.98)',border:'1px solid rgba(90,210,240,0.25)',borderRadius:3,padding:'30px 28px',width:400,maxWidth:'92vw'}}
            onClick={e=>e.stopPropagation()}>
            <div style={{textAlign:'center',marginBottom:22}}>
              <div style={{fontSize:32,marginBottom:8}}>🧠</div>
              <h2 style={{color:'#f0f6ff',fontFamily:"'Manrope',sans-serif",fontSize:20,fontWeight:900,margin:'0 0 6px'}}>Quiz Turini Tanlang</h2>
              <p style={{color:'rgba(200,220,255,0.45)',fontSize:12,fontFamily:'monospace',margin:0}}>Bilimingizni qanday sinashni tanlang</p>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
              <button
                onClick={()=>{setShowQuizSelect(false);onOpenQuiz('open');}}
                style={{padding:'18px 12px',borderRadius:3,border:'1px solid rgba(90,210,240,0.3)',background:'rgba(90,210,240,0.06)',color:'#eef3ff',cursor:'pointer',textAlign:'center',transition:'all 0.2s',fontFamily:'inherit'}}
                onMouseOver={e=>e.currentTarget.style.background='rgba(90,210,240,0.15)'}
                onMouseOut={e=>e.currentTarget.style.background='rgba(90,210,240,0.06)'}>
                <div style={{fontSize:34,marginBottom:8}}>📝</div>
                <div style={{fontSize:14,fontWeight:700,color:'#5ad2f0',marginBottom:6}}>Ochiq Test</div>
                <div style={{fontSize:11,color:'rgba(200,220,255,0.5)',lineHeight:1.6}}>10 ta savol<br/>Variantlardan tanlash<br/>30 soniya/savol</div>
              </button>
              <button
                onClick={()=>{setShowQuizSelect(false);onOpenQuiz('closed');}}
                style={{padding:'18px 12px',borderRadius:3,border:'1px solid rgba(169,98,221,0.3)',background:'rgba(169,98,221,0.06)',color:'#eef3ff',cursor:'pointer',textAlign:'center',transition:'all 0.2s',fontFamily:'inherit'}}
                onMouseOver={e=>e.currentTarget.style.background='rgba(169,98,221,0.15)'}
                onMouseOut={e=>e.currentTarget.style.background='rgba(169,98,221,0.06)'}>
                <div style={{fontSize:34,marginBottom:8}}>🎙️</div>
                <div style={{fontSize:14,fontWeight:700,color:'#c48ce8',marginBottom:6}}>Yopiq Test</div>
                <div style={{fontSize:11,color:'rgba(200,220,255,0.5)',lineHeight:1.6}}>5 ta savol<br/>O'z so'zingiz bilan<br/>AI foizda baholaydi</div>
              </button>
            </div>
            <button onClick={()=>setShowQuizSelect(false)} style={{marginTop:16,width:'100%',padding:'8px',borderRadius:3,background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.1)',color:'rgba(255,255,255,0.35)',fontSize:12,cursor:'pointer',fontFamily:'monospace'}}>
              Bekor qilish
            </button>
          </div>
        </div>
      )}
    </div>
  );
}