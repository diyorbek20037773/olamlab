// import { useEffect, useRef } from 'react';
// import { createLogger } from '../utils/logger';
// const log = createLogger('HAND');

// const CONN = [
//   [0,1],[1,2],[2,3],[3,4],
//   [0,5],[5,6],[6,7],[7,8],
//   [0,9],[9,10],[10,11],[11,12],
//   [0,13],[13,14],[14,15],[15,16],
//   [0,17],[17,18],[18,19],[19,20],
//   [5,9],[9,13],[13,17],
// ];
// const TIP = new Set([4,8,12,16,20]);
// const GESTURE_ICON = { ROTATE:'✋ Aylantirish', ZOOM:'↔️ Zoom', SELECT:'☝️ Tanlash', PINCH:'🤏 Pinch', GRAB:'✊ Ushlab', THUMBS_UP:'👍', IDLE:'' };

// export default function CameraFeed({ videoRef, landmarks, gesture, confidence, pinchNorm, isTracking, handsCount, fps, error, status }) {
//   const canvasRef = useRef(null);

//   useEffect(() => {
//     const canvas = canvasRef.current;
//     if (!canvas) return;
//     const ctx = canvas.getContext('2d');
//     const W = canvas.width, H = canvas.height;
//     ctx.clearRect(0, 0, W, H);
//     if (!landmarks?.length) return;

//     ctx.save();
//     ctx.scale(-1, 1);
//     ctx.translate(-W, 0);

//     landmarks.forEach((hand, hi) => {
//       if (!hand?.length) return;
//       const color = hi === 0 ? 'rgba(90,210,240,0.8)' : 'rgba(0,255,136,0.8)';
//       ctx.strokeStyle = color; ctx.lineWidth = 1.8;
//       CONN.forEach(([a, b]) => {
//         if (!hand[a] || !hand[b]) return;
//         ctx.beginPath();
//         ctx.moveTo(hand[a].x * W, hand[a].y * H);
//         ctx.lineTo(hand[b].x * W, hand[b].y * H);
//         ctx.stroke();
//       });
//       hand.forEach((pt, i) => {
//         if (!pt) return;
//         ctx.beginPath();
//         ctx.arc(pt.x * W, pt.y * H, TIP.has(i) ? 5 : 3, 0, Math.PI * 2);
//         ctx.fillStyle = TIP.has(i) ? '#ff4757' : (hi === 0 ? '#5ad2f0' : '#5ce0a8');
//         ctx.fill();
//       });
//     });

//     // Draw pinch line (thumb tip ↔ index tip)
//     if (landmarks[0]?.length >= 9) {
//       const h = landmarks[0];
//       const isPinching = pinchNorm < 0.4;
//       ctx.strokeStyle = isPinching ? '#ff8098' : 'rgba(255,255,255,0.25)';
//       ctx.lineWidth = isPinching ? 2 : 1;
//       ctx.setLineDash([3, 3]);
//       ctx.beginPath();
//       ctx.moveTo(h[4].x * W, h[4].y * H);
//       ctx.lineTo(h[8].x * W, h[8].y * H);
//       ctx.stroke();
//       ctx.setLineDash([]);
//     }

//     ctx.restore();
//   }, [landmarks, pinchNorm]);

//   const statusColors = { idle:'#444', loading:'#f8c98c', active:'#5ce0a8', error:'#ff8098' };
//   const statusLabels = { idle:'TAYYOR', loading:'YUKLANMOQDA', active:'ACTIVE', error:'XATO' };
//   const sc = statusColors[status] || '#444';
//   const sl = statusLabels[status] || status;

//   return (
//     <div style={{
//       position: 'fixed', top: 16, right: 16,
//       width: 240, height: 190,
//       borderRadius:3, overflow: 'hidden',
//       border: `1px solid ${error ? '#ff8098' : 'rgba(90,210,240,0.5)'}`,
//       boxShadow: `0 0 16px ${error ? 'rgba(255,68,68,0.15)' : 'rgba(90,210,240,0.1)'}`,
//       background: '#000', zIndex: 100,
//     }}>

//       {/* Label */}
//       <div style={{ position:'absolute', top:8, left:8, zIndex:10, background:'rgba(0,0,0,0.7)', padding:'2px 8px', borderRadius:5, fontSize:9, fontFamily:'monospace', letterSpacing:'0.1em', color:'#5ad2f0', fontWeight:700 }}>
//         HAND TRACKING
//       </div>

//       {/* FPS */}
//       {fps > 0 && (
//         <div style={{ position:'absolute', top:8, right:8, zIndex:10, background:'rgba(0,0,0,0.7)', padding:'2px 7px', borderRadius:5, fontSize:9, fontFamily:'monospace', color:'rgba(255,255,255,0.4)' }}>
//           {fps} FPS
//         </div>
//       )}

//       {/* Hands count */}
//       {handsCount > 0 && (
//         <div style={{ position:'absolute', top:30, left:8, zIndex:10, background:'rgba(90,210,240,0.12)', border:'1px solid rgba(90,210,240,0.35)', padding:'2px 7px', borderRadius:5, fontSize:9, fontFamily:'monospace', color:'#5ad2f0' }}>
//           ✋×{handsCount} {confidence > 0 ? `${Math.round(confidence*100)}%` : ''}
//         </div>
//       )}

//       {/* Pinch meter */}
//       {isTracking && (
//         <div style={{ position:'absolute', top:8, left:'50%', transform:'translateX(-50%)', zIndex:10, width:60 }}>
//           <div style={{ fontSize:8, fontFamily:'monospace', color:'rgba(255,255,255,0.3)', textAlign:'center', marginBottom:2 }}>PINCH</div>
//           <div style={{ width:'100%', height:4, background:'rgba(255,255,255,0.1)', borderRadius:2 }}>
//             <div style={{ width: `${(1-pinchNorm)*100}%`, height:'100%', background: pinchNorm < 0.3 ? '#ff8098' : '#5ad2f0', borderRadius:2, transition:'width 0.1s' }} />
//           </div>
//         </div>
//       )}

//       {/* Video */}
//       <video ref={videoRef} autoPlay muted playsInline
//         style={{ width:'100%', height:'100%', objectFit:'cover', transform:'scaleX(-1)' }}
//       />

//       {/* Canvas overlay */}
//       <canvas ref={canvasRef} width={240} height={190}
//         style={{ position:'absolute', top:0, left:0, width:'100%', height:'100%', pointerEvents:'none' }}
//       />

//       {/* Status bar */}
//       <div style={{
//         position:'absolute', bottom:0, left:0, right:0,
//         background:'rgba(0,0,0,0.82)', padding:'4px 8px',
//         display:'flex', alignItems:'center', gap:6,
//         fontSize:10, fontFamily:'monospace',
//       }}>
//         <span style={{ width:7, height:7, borderRadius:'50%', flexShrink:0, background:sc, boxShadow: status==='active'?`0 0 6px ${sc}`:'none' }} />
//         <span style={{ color:sc, fontWeight:600 }}>{sl}</span>
//         {gesture && gesture !== 'IDLE' && (
//           <span style={{ color:'#f8c98c', marginLeft:4 }}>{GESTURE_ICON[gesture] || gesture}</span>
//         )}
//         {error && <span style={{ color:'#ffa8ba', fontSize:9 }} title={error}>⚠ {error.slice(0,20)}</span>}
//       </div>

//       <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}`}</style>
//     </div>
//   );
// }

import { useEffect, useRef } from 'react';
import { createLogger } from '../utils/logger';
const log = createLogger('HAND');

const CONN = [
  [0,1],[1,2],[2,3],[3,4],
  [0,5],[5,6],[6,7],[7,8],
  [0,9],[9,10],[10,11],[11,12],
  [0,13],[13,14],[14,15],[15,16],
  [0,17],[17,18],[18,19],[19,20],
  [5,9],[9,13],[13,17],
];
const TIP = new Set([4,8,12,16,20]);
const GESTURE_ICON = {
  OPEN_PALM:'🖐 Tayyor',
  PINCH_SELECT:'🤏 Tanlash / Aylantirish',
  EXPLODE_TOGGLE:'✊→🖐 Ajratish',
  ZOOM:'🙌 Zoom',
  IDLE:'',
};

export default function CameraFeed({ videoRef, landmarks, gesture, confidence, pinchNorm, isTracking, handsCount, fps, error, status, tooFar, camOn = true, onToggleCamera }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    if (!landmarks?.length) return;

    ctx.save();
    ctx.scale(-1, 1);
    ctx.translate(-W, 0);

    landmarks.forEach((hand, hi) => {
      if (!hand?.length) return;
      const color = hi === 0 ? 'rgba(90,210,240,0.8)' : 'rgba(0,255,136,0.8)';
      ctx.strokeStyle = color; ctx.lineWidth = 1.8;
      CONN.forEach(([a, b]) => {
        if (!hand[a] || !hand[b]) return;
        ctx.beginPath();
        ctx.moveTo(hand[a].x * W, hand[a].y * H);
        ctx.lineTo(hand[b].x * W, hand[b].y * H);
        ctx.stroke();
      });
      hand.forEach((pt, i) => {
        if (!pt) return;
        ctx.beginPath();
        ctx.arc(pt.x * W, pt.y * H, TIP.has(i) ? 5 : 3, 0, Math.PI * 2);
        ctx.fillStyle = TIP.has(i) ? '#ff4757' : (hi === 0 ? '#5ad2f0' : '#5ce0a8');
        ctx.fill();
      });
    });

    // Draw pinch line (thumb tip ↔ index tip)
    if (landmarks[0]?.length >= 9) {
      const h = landmarks[0];
      const isPinching = pinchNorm < 0.4;
      ctx.strokeStyle = isPinching ? '#ff8098' : 'rgba(255,255,255,0.25)';
      ctx.lineWidth = isPinching ? 2 : 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(h[4].x * W, h[4].y * H);
      ctx.lineTo(h[8].x * W, h[8].y * H);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }, [landmarks, pinchNorm]);

  const statusColors = { idle:'#444', loading:'#f8c98c', active:'#5ce0a8', error:'#ff8098', off:'#8a8a8a' };
  const statusLabels = { idle:'TAYYOR', loading:'YUKLANMOQDA', active:'ACTIVE', error:'XATO', off:"O'CHIQ" };
  const sc = statusColors[status] || '#444';
  const sl = statusLabels[status] || status;

  return (
    <div style={{
      position: 'fixed', top: 16, right: 16,
      width: 240, height: 180,
      borderRadius:3, overflow: 'hidden',
      border: `1px solid ${error ? '#ff8098' : 'rgba(90,210,240,0.5)'}`,
      boxShadow: `0 0 16px ${error ? 'rgba(255,68,68,0.15)' : 'rgba(90,210,240,0.1)'}`,
      background: '#000', zIndex: 100,
    }}>

      {/* Label */}
      <div style={{ position:'absolute', top:8, left:8, zIndex:10, background:'rgba(0,0,0,0.7)', padding:'2px 8px', borderRadius:5, fontSize:9, fontFamily:'monospace', letterSpacing:'0.1em', color:'#5ad2f0', fontWeight:700 }}>
        HAND TRACKING
      </div>

      {/* Kamera yoqish/o'chirish */}
      {onToggleCamera && (
        <button
          onClick={onToggleCamera}
          title={camOn ? "Kamerani o'chirish (C)" : "Kamerani yoqish (C)"}
          style={{
            position:'absolute', top:6, right: fps > 0 ? 52 : 6, zIndex:11,
            width:22, height:22, borderRadius:3,
            background: camOn ? 'rgba(0,0,0,0.7)' : 'rgba(255,68,68,0.25)',
            border: `1px solid ${camOn ? 'rgba(255,255,255,0.2)' : 'rgba(255,110,110,0.6)'}`,
            color: camOn ? 'rgba(255,255,255,0.75)' : '#ff9d9d',
            fontSize:11, cursor:'pointer', display:'flex',
            alignItems:'center', justifyContent:'center', padding:0,
            transition:'background 0.15s, border-color 0.15s, color 0.15s',
          }}
        >
          {camOn ? '⏻' : '▶'}
        </button>
      )}

      {/* FPS */}
      {fps > 0 && (
        <div style={{ position:'absolute', top:8, right:8, zIndex:10, background:'rgba(0,0,0,0.7)', padding:'2px 7px', borderRadius:5, fontSize:9, fontFamily:'monospace', color:'rgba(255,255,255,0.4)' }}>
          {fps} FPS
        </div>
      )}

      {/* Hands count */}
      {handsCount > 0 && (
        <div style={{ position:'absolute', top:30, left:8, zIndex:10, background:'rgba(90,210,240,0.12)', border:'1px solid rgba(90,210,240,0.35)', padding:'2px 7px', borderRadius:5, fontSize:9, fontFamily:'monospace', color:'#5ad2f0' }}>
          ✋×{handsCount} {confidence > 0 ? `${Math.round(confidence*100)}%` : ''}
        </div>
      )}

      {/* Pinch meter */}
      {isTracking && (
        <div style={{ position:'absolute', top:8, left:'50%', transform:'translateX(-50%)', zIndex:10, width:60 }}>
          <div style={{ fontSize:8, fontFamily:'monospace', color:'rgba(255,255,255,0.3)', textAlign:'center', marginBottom:2 }}>PINCH</div>
          <div style={{ width:'100%', height:4, background:'rgba(255,255,255,0.1)', borderRadius:2, overflow:'hidden' }}>
            {/* transform:scaleX — har kadrda `width` o'zgarishi layout'ni qayta
                hisoblatardi; qo'l kuzatish va three.js bilan birga ishlaganda
                bu keraksiz yuk edi. scaleX faqat kompozitsiya bosqichida. */}
            <div style={{
              width:'100%', height:'100%', borderRadius:2,
              background: pinchNorm < 0.3 ? '#ff8098' : '#5ad2f0',
              transform: `scaleX(${Math.max(0, Math.min(1, 1 - pinchNorm))})`,
              transformOrigin: 'left center',
              transition: 'transform 0.1s linear, background 0.15s',
            }} />
          </div>
        </div>
      )}

      {/* Video */}
      <video ref={videoRef} autoPlay muted playsInline
        style={{ width:'100%', height:'100%', objectFit:'cover', transform:'scaleX(-1)' }}
      />

      {/* Canvas overlay */}
      <canvas ref={canvasRef} width={240} height={180}
        style={{ position:'absolute', top:0, left:0, width:'100%', height:'100%', pointerEvents:'none' }}
      />

      {/* Kamera o'chirilgan holat */}
      {status === 'off' && (
        <div
          onClick={onToggleCamera}
          style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column',
            alignItems:'center', justifyContent:'center', gap:7,
            background:'rgba(6,10,18,0.92)', cursor: onToggleCamera ? 'pointer' : 'default' }}
        >
          <div style={{ fontSize:24, opacity:0.5 }}>📷</div>
          <div style={{ fontSize:10, fontFamily:'monospace', color:'rgba(255,255,255,0.55)', textAlign:'center', lineHeight:1.6 }}>
            Kamera o'chiq<br/>
            <span style={{ color:'rgba(90,210,240,0.8)' }}>yoqish uchun bosing · [C]</span>
          </div>
        </div>
      )}

      {/* Qo'l ko'rinmayotganda / juda uzoqda bo'lganda maslahat */}
      {status === 'active' && !isTracking && (
        <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', pointerEvents:'none' }}>
          <div style={{
            background: tooFar ? 'rgba(255,165,0,0.22)' : 'rgba(0,0,0,0.5)',
            border: tooFar ? '1px solid rgba(255,165,0,0.5)' : '1px solid transparent',
            borderRadius:3, padding:'4px 10px', fontSize:10, fontFamily:'monospace',
            color: tooFar ? '#ffc766' : 'rgba(255,255,255,0.8)', textAlign:'center',
          }}>
            {tooFar ? "👋 Qo'lingizni kameraga yaqinroq tuting" : "✋ Qo'lingizni ko'rsating"}
          </div>
        </div>
      )}

      {/* Status bar */}
      <div style={{
        position:'absolute', bottom:0, left:0, right:0,
        background:'rgba(0,0,0,0.82)', padding:'4px 8px',
        display:'flex', alignItems:'center', gap:6,
        fontSize:10, fontFamily:'monospace',
      }}>
        <span style={{ width:7, height:7, borderRadius:'50%', flexShrink:0, background:sc, boxShadow: status==='active'?`0 0 6px ${sc}`:'none' }} />
        <span style={{ color:sc, fontWeight:600 }}>{sl}</span>
        {gesture && gesture !== 'IDLE' && (
          <span style={{ color:'#f8c98c', marginLeft:4 }}>{GESTURE_ICON[gesture] || gesture}</span>
        )}
        {error && <span style={{ color:'#ffa8ba', fontSize:9 }} title={error}>⚠ {error.slice(0,20)}</span>}
      </div>

      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}`}</style>
    </div>
  );
}