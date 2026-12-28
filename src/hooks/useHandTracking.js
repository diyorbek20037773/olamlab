// import { useEffect, useRef, useState, useCallback } from 'react';
// import { createLogger } from '../utils/logger';

// const log = createLogger('HAND');

// function clamp(v,lo=0,hi=1){ return Math.max(lo,Math.min(hi,v)); }
// function remap01(v,from,to){ return clamp((v-from)/(to-from)); }
// function expSmooth(prev,next,alpha){ return prev+(next-prev)*alpha; }
// function dist2D(a,b){ if(!a||!b) return 0; return Math.sqrt((a.x-b.x)**2+(a.y-b.y)**2); }
// function dist3D(a,b){ if(!a||!b) return 0; return Math.sqrt((a.x-b.x)**2+(a.y-b.y)**2+((a.z||0)-(b.z||0))**2); }

// const PINCH_CLOSED  = 0.02;
// const PINCH_OPEN    = 0.28;
// const PINCH_THRESH  = 0.28;
// const ALPHA_FAST    = 0.50;
// const ALPHA_SLOW    = 0.20;
// const CONFIRM       = 3;
// const CONFIRM_RESET = 10;

// function analyzeHand(lm) {
//   if (!lm || lm.length < 21) return null;

//   const rawPinch  = dist3D(lm[4], lm[8]);
//   const pinchNorm = remap01(rawPinch, PINCH_CLOSED, PINCH_OPEN);
//   const isPinch   = pinchNorm < PINCH_THRESH;

//   const ext = (tip, pip) => lm[tip] && lm[pip] && lm[tip].y < lm[pip].y - 0.03;
//   const idx  = ext(8,  6);
//   const mid  = ext(12, 10);
//   const ring = ext(16, 14);
//   const pink = ext(20, 18);
//   const extCount = [idx, mid, ring, pink].filter(Boolean).length;

//   const isOpen = extCount >= 4;
//   const isIndexOnly = idx && !mid && !ring && !pink && !isPinch;

//   // Strict fist base
//   const strictFist =
//     lm[8]  && lm[6]  && lm[8].y  > lm[6].y  &&
//     lm[12] && lm[10] && lm[12].y > lm[10].y &&
//     lm[16] && lm[14] && lm[16].y > lm[14].y &&
//     lm[20] && lm[18] && lm[20].y > lm[18].y;

//   const thumbUp = lm[4] && lm[0] && lm[4].y < lm[0].y - 0.13;
//   const isFist  = !!strictFist && !thumbUp;

//   // 👌 Thumb + pinky touch → model switch
//   const isThumbPinkyTouch = lm[4] && lm[20] && dist2D(lm[4], lm[20]) < 0.12;

//   // 🤙 DESELECT: o'rta barmoq uchi (lm[12]) + bosh barmoq uchi (lm[4]) yaqin
//   // Ko'rsatkich YUQORIDA bo'lishi shart emas — faqat o'rta + bosh barmoq tegishi
//   // Ring va pinky yig'ilgan bo'lsin (yoki ochiq farq qilmaydi)
//   const isMiddleThumbTouch = lm[4] && lm[12] && dist2D(lm[4], lm[12]) < 0.10;

//   return {
//     isPinch, pinchNorm, isOpen, isIndexOnly, isFist,
//     isThumbPinkyTouch, isMiddleThumbTouch,
//     idx, mid, ring, pink, extCount,
//     wrist:    lm[0],
//     pinchMid: { x: (lm[4].x + lm[8].x) / 2, y: (lm[4].y + lm[8].y) / 2 },
//     indexTip: lm[8],
//     rawPinchDist: rawPinch,
//   };
// }

// export default function useHandTracking(videoRef) {
//   const handsRef   = useRef(null);
//   const rafRef     = useRef(null);
//   const mountedRef = useRef(true);
//   const streamRef  = useRef(null);
//   const sm         = useRef({ h1PalmX:0.5, h1PalmY:0.5, h1Pinch:1.0, h2Pinch:1.0 });
//   const buf        = useRef({ name:'IDLE', count:0 });
//   const resetCnt   = useRef(0);
//   const fpsRef     = useRef({ n:0, last:Date.now(), val:0 });
//   const prevH2Raw  = useRef(null);

//   const [state, setState] = useState({
//     hand1:null, hand2:null, gesture:'IDLE',
//     h1PalmCenter:{x:0.5,y:0.5},
//     h1PinchNorm:1.0, h2PinchNorm:1.0, h1PinchMid:null,
//     zoomDelta:0, landmarks:null, scalpelHand:null,
//     isTracking:false, handsCount:0, fps:0, error:null, status:'idle',
//   });

//   const onResults = useCallback((results) => {
//     if (!mountedRef.current) return;
//     fpsRef.current.n++;
//     const now = Date.now();
//     if (now - fpsRef.current.last >= 1000) {
//       fpsRef.current.val=fpsRef.current.n; fpsRef.current.n=0; fpsRef.current.last=now;
//     }

//     const lms = results.multiHandLandmarks;
//     if (!lms || !lms.length) {
//       buf.current={name:'IDLE',count:0}; resetCnt.current=0; prevH2Raw.current=null;
//       setState(s=>({...s,landmarks:null,gesture:'IDLE',hand1:null,hand2:null,
//         isTracking:false,handsCount:0,fps:fpsRef.current.val,zoomDelta:0,h1PinchMid:null,scalpelHand:null}));
//       return;
//     }

//     const h1 = analyzeHand(lms[0]);
//     const h2 = lms.length >= 2 ? analyzeHand(lms[1]) : null;

//     sm.current.h1PalmX = expSmooth(sm.current.h1PalmX, h1.wrist.x, ALPHA_SLOW);
//     sm.current.h1PalmY = expSmooth(sm.current.h1PalmY, h1.wrist.y, ALPHA_SLOW);
//     sm.current.h1Pinch = expSmooth(sm.current.h1Pinch, h1.pinchNorm, ALPHA_FAST);

//     let zoomDelta = 0;
//     if (h2) {
//       sm.current.h2Pinch = expSmooth(sm.current.h2Pinch, h2.pinchNorm, ALPHA_FAST);
//       const curRaw = h2.rawPinchDist;
//       if (prevH2Raw.current !== null) zoomDelta = -(curRaw - prevH2Raw.current) * 8;
//       prevH2Raw.current = curRaw;
//     } else {
//       prevH2Raw.current=null; sm.current.h2Pinch=1.0;
//     }

//     // ── Gesture detection ──────────────────────────────────────────────────
//     let raw = 'IDLE';

//     // 1. RESET — both hands open
//     if (h2 && h1.isOpen && h2.isOpen) {
//       resetCnt.current++;
//       if (resetCnt.current >= CONFIRM_RESET) raw = 'RESET';
//     } else { resetCnt.current = 0; }

//     // 2. SCALPEL
//     if (raw==='IDLE') {
//       if (h2 && h1.isPinch && h2.isIndexOnly) raw = 'SCALPEL';
//       else if (h2 && h2.isPinch && h1.isIndexOnly) raw = 'SCALPEL';
//     }

//     // 3. VOICE — ☝️ + 🖐
//     if (raw==='IDLE' && h2) {
//       if ((h1.isIndexOnly && h2.isOpen) || (h2.isIndexOnly && h1.isOpen)) {
//         raw = 'VOICE_GESTURE';
//       }
//     }

//     // 4. ZOOM
//     if (raw==='IDLE' && h2 && h1.isPinch) raw = 'ZOOM';

//     // 5. DESELECT — o'rta barmoq + bosh barmoq tegilsa (bitta qo'l)
//     // Ko'rsatkhdan keyingi o'rta barmoq + bosh barmoq yaqin
//     if (raw==='IDLE' && h1.isMiddleThumbTouch && !h2) raw = 'DESELECT';

//     // 6. EXPLODE_TOGGLE — ✊ fist
//     if (raw==='IDLE' && h1.isFist && !h2) raw = 'EXPLODE_TOGGLE';

//     // 7. MODEL SWITCH — thumb + pinky
//     if (raw==='IDLE' && h1.isThumbPinkyTouch && !h2) {
//       raw = h1.wrist.x < 0.5 ? 'NEXT_MODEL' : 'PREV_MODEL';
//     }

//     // 8. PINCH SELECT
//     if (raw==='IDLE' && h1.isPinch && !h2) raw = 'PINCH_SELECT';

//     // 9. ROTATE — open palm
//     if (raw==='IDLE' && h1.isOpen && !h2) raw = 'ROTATE';

//     // 10. SELECT — index only
//     if (raw==='IDLE' && h1.isIndexOnly && !h2) raw = 'SELECT';

//     // Stability buffer
//     if (raw !== 'RESET') {
//       if (raw === buf.current.name) buf.current.count = Math.min(buf.current.count+1, CONFIRM+10);
//       else buf.current = { name:raw, count:1 };
//     }
//     const confirmed = raw==='RESET' ? 'RESET' : (buf.current.count>=CONFIRM ? buf.current.name : 'IDLE');
//     if (confirmed !== 'IDLE') log.debug(`✓ ${confirmed}`);

//     let scalpelHand = null;
//     if (confirmed==='SCALPEL') {
//       if (h2?.isIndexOnly) scalpelHand=h2;
//       else if (h1.isIndexOnly) scalpelHand=h1;
//     }

//     setState({
//       hand1:h1, hand2:h2, handsCount:lms.length, gesture:confirmed,
//       h1PalmCenter:{x:sm.current.h1PalmX,y:sm.current.h1PalmY},
//       h1PinchNorm:sm.current.h1Pinch, h2PinchNorm:sm.current.h2Pinch,
//       h1PinchMid:h1.pinchMid, zoomDelta,
//       landmarks:lms, scalpelHand,
//       isTracking:true, fps:fpsRef.current.val, error:null, status:'active',
//     });
//   }, []);

//   useEffect(() => {
//     mountedRef.current=true;
//     if (!videoRef?.current) return;
//     let cancelled=false;
//     setState(s=>({...s,status:'loading'}));

//     async function init() {
//       let stream;
//       try {
//         stream=await navigator.mediaDevices.getUserMedia({
//           video:{width:{ideal:640},height:{ideal:480},facingMode:'user',frameRate:{ideal:30}},audio:false
//         });
//         streamRef.current=stream;
//       } catch(e) { if(!cancelled) setState(s=>({...s,status:'error',error:'Camera: '+e.message})); return; }
//       if (cancelled) { stream.getTracks().forEach(t=>t.stop()); return; }

//       const video=videoRef.current;
//       video.srcObject=stream; video.muted=true; video.playsInline=true;
//       try { await video.play(); } catch(e) { log.warn(e.message); }
//       await new Promise(r=>{if(video.readyState>=2){r();return;}video.addEventListener('loadeddata',r,{once:true});setTimeout(r,2000);});
//       if (cancelled) return;

//       try { await loadMediaPipe(); } catch(e) { if(!cancelled) setState(s=>({...s,status:'error',error:'MediaPipe: '+e.message})); return; }
//       if (cancelled) return;

//       try {
//         if (typeof window.Hands!=='function') throw new Error('Hands not found');
//         const hands=new window.Hands({locateFile:f=>`https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${f}`});
//         hands.setOptions({maxNumHands:2,modelComplexity:1,minDetectionConfidence:0.65,minTrackingConfidence:0.55});
//         hands.onResults(onResults);
//         handsRef.current=hands;
//       } catch(e) { if(!cancelled) setState(s=>({...s,status:'error',error:'Hands: '+e.message})); return; }
//       if (cancelled) return;

//       const loop=async()=>{
//         if(cancelled)return;
//         try{const v=videoRef.current;if(v?.readyState>=2&&v.videoWidth>0)await handsRef.current.send({image:v});}catch(e){log.warn(e.message);}
//         rafRef.current=requestAnimationFrame(loop);
//       };
//       rafRef.current=requestAnimationFrame(loop);
//       log.info('HAND TRACKING ACTIVE');
//     }
//     init().catch(e=>{if(!cancelled)setState(s=>({...s,status:'error',error:e.message}));});
//     return()=>{
//       cancelled=true; mountedRef.current=false;
//       if(rafRef.current)cancelAnimationFrame(rafRef.current);
//       handsRef.current?.close?.().catch(()=>{});
//       streamRef.current?.getTracks().forEach(t=>t.stop());
//     };
//   },[videoRef,onResults]);

//   return state;
// }

// function loadMediaPipe(){
//   return new Promise((resolve,reject)=>{
//     if(window.__mp_loaded&&typeof window.Hands==='function'){resolve();return;}
//     const load=src=>new Promise((res,rej)=>{
//       if(document.querySelector(`script[src="${src}"]`)){res();return;}
//       const s=document.createElement('script');
//       s.src=src;s.async=false;s.crossOrigin='anonymous';
//       s.onload=()=>res();s.onerror=()=>rej(new Error('Failed: '+src));
//       document.head.appendChild(s);
//     });
//     const B='https://cdn.jsdelivr.net/npm/@mediapipe';
//     load(`${B}/hands@0.4.1675469240/hands.js`)
//       .then(()=>load(`${B}/camera_utils@0.3.1675466862/camera_utils.js`))
//       .then(()=>{window.__mp_loaded=true;resolve();})
//       .catch(reject);
//   });
// }

import { useEffect, useRef, useState, useCallback } from 'react';
import { createLogger } from '../utils/logger';

const log = createLogger('HAND');

function clamp(v,lo=0,hi=1){ return Math.max(lo,Math.min(hi,v)); }
function remap01(v,from,to){ return clamp((v-from)/(to-from)); }
function expSmooth(prev,next,alpha){ return prev+(next-prev)*alpha; }
function dist2D(a,b){ if(!a||!b) return 0; return Math.sqrt((a.x-b.x)**2+(a.y-b.y)**2); }
function dist3D(a,b){ if(!a||!b) return 0; return Math.sqrt((a.x-b.x)**2+(a.y-b.y)**2+((a.z||0)-(b.z||0))**2); }

const PINCH_CLOSED  = 0.10; // thumb-index masofa / qo'l o'lchami nisbati
const PINCH_OPEN    = 1.10;
const PINCH_THRESH  = 0.28;

// Uzoqdagi qo'llarni rad etish chegarasi — qo'lning ekrandagi o'lchami
// (barcha nuqtalar bo'yicha to'rtburchak diagonali, 0..1.41).
// Orqa fondagi odamlarning qo'llari kichik ko'rinadi va boshqaruvni
// o'g'irlab ketardi; faqat kameraga yaqin (katta) qo'llar qabul qilinadi.
// (Qo'llar o'lchami bo'yicha saralanadi ham — shuning uchun chegara mo'tadil:
//  foydalanuvchi biroz orqaroq o'tirsa ham qo'li rad etilmasin.)
const MIN_HAND_SIZE = 0.18;

function handSize(lm) {
  let minX = 1, maxX = 0, minY = 1, maxY = 0;
  for (const p of lm) {
    if (!p) continue;
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  return Math.hypot(maxX - minX, maxY - minY);
}
const ALPHA_FAST    = 0.50;
const ALPHA_SLOW    = 0.20;
const CONFIRM       = 3;
const CONFIRM_RESET = 10;

function analyzeHand(lm) {
  if (!lm || lm.length < 21) return null;

  // Qo'l o'lchamiga normalizatsiya — kameraga yaqin yoki uzoq turganda ham
  // bir xil ishlaydi (bilak → o'rta barmoq asosi masofasi etalon)
  const wrist0 = lm[0];
  const handSpan = Math.max(0.06, dist2D(wrist0, lm[9]));

  const rawPinch  = dist3D(lm[4], lm[8]);
  const pinchNorm = remap01(rawPinch / handSpan, PINCH_CLOSED, PINCH_OPEN);
  const pinchClose = pinchNorm < PINCH_THRESH;

  // Barmoq ochiqligi — qo'l qiya turganda ham ishlaydi:
  // (a) uchi PIP dan yuqorida, YOKI (b) uchi bilakdan PIP ga qaraganda ancha uzoq
  const extUp  = (tip, pip) => lm[tip] && lm[pip] && lm[tip].y < lm[pip].y - 0.03;
  const extFar = (tip, pip) => lm[tip] && lm[pip] && dist2D(lm[tip], wrist0) > dist2D(lm[pip], wrist0) * 1.12;
  const ext = (tip, pip) => extUp(tip, pip) || extFar(tip, pip);
  const idx  = ext(8,  6);
  const mid  = ext(12, 10);
  const ring = ext(16, 14);
  const pink = ext(20, 18);
  const extCount = [idx, mid, ring, pink].filter(Boolean).length;

  const isOpen = extCount >= 4;

  // Musht — barmoq uchlari bilakka PIP dan yaqin (yo'nalishdan qat'i nazar).
  // Ko'rsatkich barmoq ALBATTA yig'ilgan bo'lishi kerak: bu mushtni pinch va
  // ko'rsatish harakatlaridan ajratadi. Qolganidan 3 tasi yetarli.
  const curled = (tip, pip) => lm[tip] && lm[pip] && dist2D(lm[tip], wrist0) < dist2D(lm[pip], wrist0) * 1.05;
  const curledCount = [curled(8,6), curled(12,10), curled(16,14), curled(20,18)].filter(Boolean).length;
  // Pinch'da ko'rsatkich barmoq bosh barmoq tomon CHO'ZILADI va o'rta barmoq
  // uchidan uzoqroqda bo'ladi; mushtda esa hamma uch kaftga teng yig'iladi.
  // Musht bilan pinch'ni ajratadigan asosiy belgi shu.
  const indexReaches = dist2D(lm[8], wrist0) > dist2D(lm[12], wrist0) * 1.05;
  const strictFist = curled(8, 6) && curledCount >= 3 && !indexReaches;

  // 👍 ni mushtdan ajratish. Avval "bosh barmoq bilakdan 0.13 dan yuqorimi?"
  // deb qaralardi — bu QAT'IY masofa edi va tik turgan oddiy mushtda ham
  // rost bo'lib, HAR QANDAY mushtni rad etardi (shu sababli ajratish
  // umuman ishlamasdi). Endi nisbiy: bosh barmoq yig'ilgan barmoq
  // uchlaridan sezilarli darajada uzoqda bo'lsagina 👍 hisoblanadi.
  const maxTipDist = Math.max(
    dist2D(lm[8], wrist0), dist2D(lm[12], wrist0),
    dist2D(lm[16], wrist0), dist2D(lm[20], wrist0),
  );
  const thumbOut = dist2D(lm[4], wrist0) > maxTipDist * 1.35;
  const isFist   = !!strictFist && !thumbOut;

  // MUHIM: mushtda bosh barmoq yig'ilgan ko'rsatkich barmoqqa tegib turadi va
  // "pinch" kabi ko'rinadi. Shu sababli musht pinch'dan chiqarib tashlanadi —
  // aks holda musht hech qachon aniqlanmasdi va ajratish ishlamasdi.
  const isPinch = pinchClose && !isFist;
  const isIndexOnly = idx && !mid && !ring && !pink && !isPinch;

  // 👌 Thumb + pinky touch → model switch
  const isThumbPinkyTouch = lm[4] && lm[20] && dist2D(lm[4], lm[20]) < 0.45 * handSpan;

  // 🤙 DESELECT: o'rta barmoq uchi (lm[12]) + bosh barmoq uchi (lm[4]) yaqin
  // Ko'rsatkich YUQORIDA bo'lishi shart emas — faqat o'rta + bosh barmoq tegishi
  // Ring va pinky yig'ilgan bo'lsin (yoki ochiq farq qilmaydi)
  const isMiddleThumbTouch = lm[4] && lm[12] && dist2D(lm[4], lm[12]) < 0.38 * handSpan;

  return {
    isPinch, pinchNorm, isOpen, isIndexOnly, isFist,
    isThumbPinkyTouch, isMiddleThumbTouch,
    idx, mid, ring, pink, extCount,
    wrist:    lm[0],
    pinchMid: { x: (lm[4].x + lm[8].x) / 2, y: (lm[4].y + lm[8].y) / 2 },
    indexTip: lm[8],
    rawPinchDist: rawPinch,
  };
}

export default function useHandTracking(videoRef, enabled = true) {
  const handsRef   = useRef(null);
  const rafRef     = useRef(null);
  const mountedRef = useRef(true);
  const streamRef  = useRef(null);
  const sm         = useRef({ h1PalmX:0.5, h1PalmY:0.5, h1Pinch:1.0, h2Pinch:1.0 });
  const buf        = useRef({ name:'IDLE', count:0 });
  const resetCnt   = useRef(0);
  const fpsRef     = useRef({ n:0, last:Date.now(), val:0 });
  const prevH2Raw  = useRef(null);
  const fistAtRef      = useRef(0); // oxirgi musht vaqti
  const explodeTickRef = useRef(0); // ✊→🖐 har safar oshadi

  const [state, setState] = useState({
    hand1:null, hand2:null, gesture:'IDLE',
    h1PalmCenter:{x:0.5,y:0.5},
    h1PinchNorm:1.0, h2PinchNorm:1.0, h1PinchMid:null,
    zoomDelta:0, landmarks:null, scalpelHand:null,
    isTracking:false, handsCount:0, fps:0, error:null, status:'idle', tooFar:false,
    explodeTick:0,
  });

  const onResults = useCallback((results) => {
    if (!mountedRef.current) return;
    fpsRef.current.n++;
    const now = Date.now();
    if (now - fpsRef.current.last >= 1000) {
      fpsRef.current.val=fpsRef.current.n; fpsRef.current.n=0; fpsRef.current.last=now;
    }

    // Faqat kameraga YAQIN qo'llar. MediaPipe xonadagi hamma qo'lni topadi —
    // orqa fondagi odamlarniki ham. Ularni o'lchami bo'yicha saralab,
    // eng katta (eng yaqin) ikkitasini olamiz.
    const detected = results.multiHandLandmarks || [];
    const ranked = detected
      .filter(lm => lm && lm.length >= 21)
      .map(lm => ({ lm, size: handSize(lm) }))
      .sort((a, b) => b.size - a.size);
    const lms = ranked.filter(h => h.size >= MIN_HAND_SIZE).slice(0, 2).map(h => h.lm);
    // Qo'l ko'rindi-yu, lekin juda uzoq — foydalanuvchiga xabar berish uchun
    const farOnly = lms.length === 0 && ranked.length > 0;

    if (!lms.length) {
      buf.current={name:'IDLE',count:0}; resetCnt.current=0; prevH2Raw.current=null;
      setState(s=>({...s,landmarks:null,gesture:'IDLE',hand1:null,hand2:null,
        isTracking:false,handsCount:0,fps:fpsRef.current.val,zoomDelta:0,h1PinchMid:null,scalpelHand:null,
        tooFar:farOnly}));
      return;
    }

    const h1 = analyzeHand(lms[0]);
    const h2 = lms.length >= 2 ? analyzeHand(lms[1]) : null;
    if (!h1) return;

    sm.current.h1PalmX = expSmooth(sm.current.h1PalmX, h1.wrist.x, ALPHA_SLOW);
    sm.current.h1PalmY = expSmooth(sm.current.h1PalmY, h1.wrist.y, ALPHA_SLOW);
    sm.current.h1Pinch = expSmooth(sm.current.h1Pinch, h1.pinchNorm, ALPHA_FAST);

    // ZOOM — ikki kaft orasidagi masofa: qo'llarni yozsang kattalashadi,
    // yaqinlashtirsang kichrayadi. Masofa silliqlanadi (raw qiymat titraydi
    // va zoom sakrab ketardi), chegara past — sekin harakat ham ishlasin.
    let zoomDelta = 0;
    if (h2) {
      sm.current.h2Pinch = expSmooth(sm.current.h2Pinch, h2.pinchNorm, ALPHA_FAST);
      const span = dist2D(h1.wrist, h2.wrist);
      const prev = prevH2Raw.current;
      const smoothed = prev === null ? span : expSmooth(prev, span, 0.45);
      if (prev !== null) {
        const d = smoothed - prev;
        if (Math.abs(d) > 0.0012) zoomDelta = d * 5.0;
      }
      prevH2Raw.current = smoothed;
    } else {
      prevH2Raw.current=null; sm.current.h2Pinch=1.0;
    }

    // ── Gesture detection — atigi 3 ta asosiy harakat ──────────────────────
    // Avval 10 ta harakat bor edi; ular bir-biriga o'xshab ketardi va
    // tasodifan ishga tushardi. Endi faqat kerakli uchtasi qoldi:
    //   1. 🤏 PINCH   — harakat = aylantirish · turg'un = qism tanlash
    //   2. ✊→🖐 MUSHT — musht qilib, kaftni yozsang = ajratish / yig'ish
    //   3. 🙌 IKKI QO'L — kaftlar orasi = zoom
    // Ochiq kaft harakati ham aylantiradi (pinch bilan bir oila).
    let raw = 'IDLE';
    resetCnt.current = 0;

    if (h2) {
      raw = 'ZOOM';
    } else if (h1.isFist) {
      raw = 'EXPLODE_TOGGLE';   // musht — pinch'dan OLDIN tekshiriladi
    } else if (h1.isPinch) {
      raw = 'PINCH_SELECT';
    } else if (h1.isOpen) {
      raw = 'OPEN_PALM';
    }

    // Stability buffer. ZOOM buni chetlab o'tadi: ikkala qo'l ko'ringan
    // zahoti ishlashi kerak — 3 kadr kutilsa, qo'l bir lahza yo'qolganda
    // hisob nolga tushib, zoom umuman ishlamay qolardi.
    if (raw === buf.current.name) buf.current.count = Math.min(buf.current.count+1, CONFIRM+10);
    else buf.current = { name:raw, count:1 };
    const confirmed = raw === 'ZOOM'
      ? 'ZOOM'
      : (buf.current.count>=CONFIRM ? buf.current.name : 'IDLE');
    if (confirmed !== 'IDLE') log.debug(`✓ ${confirmed}`);

    // ── ✊ → 🖐 AJRATISH ────────────────────────────────────────────────────
    // Bu shu yerda hisoblanadi, App.jsx da emas: musht ochilayotganda oraliq
    // kadrlarda qo'l bir lahza "pinch" ko'rinishida bo'ladi va App'dagi
    // hisoblagich o'sha kadrda nolga tushib, ajratish umuman ishlamasdi.
    // Bu yerda faqat OCHIQ KAFT hisobni "iste'mol qiladi".
    if (confirmed === 'EXPLODE_TOGGLE') fistAtRef.current = Date.now();
    else if (confirmed === 'OPEN_PALM' && fistAtRef.current
             && Date.now() - fistAtRef.current < 2000) {
      fistAtRef.current = 0;
      explodeTickRef.current += 1;
      log.info('✊→🖐 AJRATISH');
    }

    const scalpelHand = null;

    setState({
      hand1:h1, hand2:h2, handsCount:lms.length, gesture:confirmed,
      h1PalmCenter:{x:sm.current.h1PalmX,y:sm.current.h1PalmY},
      h1PinchNorm:sm.current.h1Pinch, h2PinchNorm:sm.current.h2Pinch,
      h1PinchMid:h1.pinchMid, zoomDelta,
      landmarks:lms, scalpelHand,
      isTracking:true, fps:fpsRef.current.val, error:null, status:'active',
      tooFar:false, explodeTick:explodeTickRef.current,
    });
  }, []);

  useEffect(() => {
    mountedRef.current=true;
    // Kamera o'chirilgan — hech narsa ishga tushirilmaydi. Oldingi effekt
    // cleanup'i oqim va MediaPipe'ni allaqachon to'xtatgan bo'ladi.
    if (!enabled) {
      buf.current={name:'IDLE',count:0};
      setState(s=>({...s, isTracking:false, landmarks:null, gesture:'IDLE',
        handsCount:0, status:'off', error:null, tooFar:false, zoomDelta:0}));
      return;
    }
    if (!videoRef?.current) return;
    let cancelled=false;
    setState(s=>({...s,status:'loading'}));

    async function init() {
      let stream;
      try {
        stream=await navigator.mediaDevices.getUserMedia({
          video:{width:{ideal:640},height:{ideal:480},facingMode:'user',frameRate:{ideal:30}},audio:false
        });
        streamRef.current=stream;
      } catch(e) { if(!cancelled) setState(s=>({...s,status:'error',error:'Camera: '+e.message})); return; }
      if (cancelled) { stream.getTracks().forEach(t=>t.stop()); return; }

      const video=videoRef.current;
      video.srcObject=stream; video.muted=true; video.playsInline=true;
      try { await video.play(); } catch(e) { log.warn(e.message); }
      await new Promise(r=>{if(video.readyState>=2){r();return;}video.addEventListener('loadeddata',r,{once:true});setTimeout(r,2000);});
      if (cancelled) return;

      try { await loadMediaPipe(); } catch(e) { if(!cancelled) setState(s=>({...s,status:'error',error:'MediaPipe: '+e.message})); return; }
      if (cancelled) return;

      try {
        if (typeof window.Hands!=='function') throw new Error('Hands not found');
        const hands=new window.Hands({locateFile:f=>`${window.__mp_base||'https://cdn.jsdelivr.net/npm/@mediapipe'}/hands@0.4.1675469240/${f}`});
        // modelComplexity 1 — "lite" (0) modeli IKKINCHI qo'lni ishonchsiz
        // topardi va shu sababli zoom ishlamasdi.
        // maxNumHands 4 — orqa fondagi qo'llar 2 ta o'rinni egallab, asosiy
        // foydalanuvchining qo'llari umuman topilmay qolmasligi uchun. Keyin
        // o'lchami bo'yicha saralanib, faqat 2 ta eng yaqini ishlatiladi.
        // minDetectionConfidence 0.6 — uzoqdagi noaniq qo'llarni kamaytiradi.
        hands.setOptions({maxNumHands:4,modelComplexity:1,minDetectionConfidence:0.6,minTrackingConfidence:0.5});
        hands.onResults(onResults);
        handsRef.current=hands;
      } catch(e) { if(!cancelled) setState(s=>({...s,status:'error',error:'Hands: '+e.message})); return; }
      if (cancelled) return;

      const loop=async()=>{
        if(cancelled)return;
        try{const v=videoRef.current;if(v?.readyState>=2&&v.videoWidth>0)await handsRef.current.send({image:v});}catch(e){log.warn(e.message);}
        rafRef.current=requestAnimationFrame(loop);
      };
      rafRef.current=requestAnimationFrame(loop);
      log.info('HAND TRACKING ACTIVE');
    }
    init().catch(e=>{if(!cancelled)setState(s=>({...s,status:'error',error:e.message}));});
    return()=>{
      cancelled=true; mountedRef.current=false;
      if(rafRef.current)cancelAnimationFrame(rafRef.current);
      handsRef.current?.close?.().catch(()=>{});
      handsRef.current=null;
      streamRef.current?.getTracks().forEach(t=>t.stop());
      streamRef.current=null;
      // Video oxirgi kadrda qotib qolmasin — qora ekran ko'rinadi
      if (videoRef?.current) videoRef.current.srcObject=null;
    };
  },[videoRef,onResults,enabled]);

  return state;
}

function loadMediaPipe(){
  return new Promise((resolve,reject)=>{
    if(window.__mp_loaded&&typeof window.Hands==='function'){resolve();return;}
    const load=src=>new Promise((res,rej)=>{
      if(document.querySelector(`script[src="${src}"]`)){res();return;}
      const s=document.createElement('script');
      s.src=src;s.async=false;s.crossOrigin='anonymous';
      s.onload=()=>res();s.onerror=()=>rej(new Error('Failed: '+src));
      document.head.appendChild(s);
    });
    // Asosiy CDN ishlamasa unpkg ga o'tadi (hackathon wifi himoyasi)
    const tryBase=B=>load(`${B}/hands@0.4.1675469240/hands.js`)
      .then(()=>load(`${B}/camera_utils@0.3.1675466862/camera_utils.js`))
      .then(()=>{window.__mp_base=B;window.__mp_loaded=true;});
    tryBase('https://cdn.jsdelivr.net/npm/@mediapipe')
      .catch(()=>tryBase('https://unpkg.com/@mediapipe'))
      .then(resolve)
      .catch(reject);
  });
}