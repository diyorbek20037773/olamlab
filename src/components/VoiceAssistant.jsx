import { useEffect, useRef, useState } from 'react';
import { useAvailableProviders } from '../config/aiProviders';

const SANS = "'Manrope', system-ui, -apple-system, sans-serif";
const PANEL_BG = 'linear-gradient(180deg, rgba(9,15,46,0.985) 0%, rgba(3,6,28,0.985) 100%)';
const PANEL_BORDER = '1px solid rgba(126,158,226,0.22)';

const TEACH_BTNS = [
  { id:'explain', icon:'💡', label:'Soddaroq' },
  { id:'deeper',  icon:'🔬', label:'Chuqurroq' },
  { id:'example', icon:'🌍', label:'Misol' },
  { id:'compare', icon:'⚖️', label:'Taqqosla' },
  { id:'quiz',    icon:'📝', label:'Test' },
];

function MicIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="2" width="6" height="11" rx="3"/>
      <path d="M5 10a7 7 0 0 0 14 0"/>
      <line x1="12" y1="19" x2="12" y2="23"/>
      <line x1="8" y1="23" x2="16" y2="23"/>
    </svg>
  );
}
function StopIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <rect x="4" y="4" width="16" height="16" rx="2"/>
    </svg>
  );
}

export default function VoiceAssistant({
  isListening, isTranscribing, isWaitingConfirm, isLoading, isSpeaking,
  pendingTranscript, transcript, answer, history, error,
  onMicToggle, onStopSpeaking, onConfirm, onDiscard,
  providerId, onProviderChange, onSendText, onTeach, selectedPartName,
}) {
  const chatRef = useRef(null);
  const [chatOpen,  setChatOpen]  = useState(false);
  const [editText,  setEditText]  = useState('');
  const [typed,     setTyped]     = useState('');

  // Chat panelni avtomatik ochish
  useEffect(() => {
    if (isListening || isTranscribing || isWaitingConfirm || isLoading || isSpeaking) {
      setChatOpen(true);
    }
  }, [isListening, isTranscribing, isWaitingConfirm, isLoading, isSpeaking]);

  useEffect(() => {
    if (history.length > 0) setChatOpen(true);
  }, [history.length]);

  // Yangi pendingTranscript kelganda edit maydonini to'ldirish
  useEffect(() => {
    if (pendingTranscript) setEditText(pendingTranscript);
  }, [pendingTranscript]);

  // Scroll to bottom
  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [history, isLoading, isWaitingConfirm]);

  const handleConfirm = () => {
    const text = editText.trim();
    if (text) onConfirm(text);
  };

  const handleMicClick = (e) => {
    e.stopPropagation();
    setChatOpen(true);
    onMicToggle();
  };

  const handleSendTyped = (e) => {
    e?.preventDefault?.();
    const t = typed.trim();
    if (!t || isLoading) return;
    setTyped('');
    setChatOpen(true);
    onSendText?.(t);
  };

  const providers = useAvailableProviders();

  // Status text
  const statusText = isListening    ? '🔴 Tinglanmoqda...'
                   : isTranscribing ? '⚙️ Matn ajratilmoqda...'
                   : isWaitingConfirm ? '✏️ Tekshirib tasdiqlang'
                   : isLoading      ? '⏳ AI javob yozmoqda...'
                   : isSpeaking     ? '🔊 Gapirmoqda...'
                   : error          ? '⚠️ ' + error.slice(0, 28)
                   : '🎙 Bosing yoki savol yozing';

  const statusColor = isListening    ? '#ff8098'
                    : isTranscribing ? '#c48ce8'
                    : isWaitingConfirm ? '#f8c98c'
                    : isLoading      ? '#f8c98c'
                    : isSpeaking     ? '#5ad2f0'
                    : error          ? '#ffa8ba'
                    : 'rgba(255,255,255,0.32)';

  const hasActivity = isListening || isTranscribing || isWaitingConfirm || isLoading || isSpeaking;
  const unread      = !chatOpen && history.length > 0;

  return (
    <div style={{
      position:'fixed', bottom:16, right:16,
      width:310, zIndex:1000,
      display:'flex', flexDirection:'column', gap:0,
    }}>

      {/* Chat panel */}
      <div style={{
        maxHeight: chatOpen ? 620 : 0,
        opacity: chatOpen ? 1 : 0,
        overflow: 'hidden',
        transition: 'max-height 0.3s cubic-bezier(0.4,0,0.2,1), opacity 0.2s ease',
        pointerEvents: chatOpen ? 'auto' : 'none',
      }}>

        {/* Header */}
        <div style={{
          background:PANEL_BG,
          border:PANEL_BORDER,
          borderBottom:'none',
          borderRadius:'16px 16px 0 0',
          padding:'10px 13px',
          display:'flex', alignItems:'center', justifyContent:'space-between',
        }}>
          <div style={{ display:'flex', alignItems:'center', gap:6, minWidth:0, flex:1 }}>
            <div style={{
              width:6, height:6, borderRadius:'50%', flexShrink:0,
              background: hasActivity ? '#ff8098' : '#5ad2f0',
              animation: hasActivity ? 'blink 1s infinite' : 'none',
            }}/>
            <span style={{ fontSize:10, fontFamily:'monospace', color:'#6fd6ff', letterSpacing:'1.5px', fontWeight:600, flexShrink:0 }}>AI USTOZ</span>
            {/* Model tanlash — bepul modellar */}
            {providers.length > 0 && (
              <select
                value={providerId || providers[0].id}
                onChange={e => onProviderChange?.(e.target.value)}
                title="AI modelni tanlang"
                style={{
                  marginLeft:'auto', maxWidth:150,
                  background:'rgba(90,210,240,0.08)', border:'1px solid rgba(90,210,240,0.25)',
                  borderRadius:3, color:'#7dd3fc', fontSize:9.5, fontFamily:'monospace',
                  padding:'2px 4px', cursor:'pointer', outline:'none',
                }}
              >
                {providers.map(p => (
                  <option key={p.id} value={p.id} style={{ background:'#04122a', color:'#cfe8ff' }}>
                    {p.label} · {p.badge}
                  </option>
                ))}
              </select>
            )}
          </div>
          <button onClick={() => setChatOpen(false)} style={{ background:'transparent', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'50%', width:20, height:20, color:'rgba(255,255,255,0.4)', cursor:'pointer', fontSize:10, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, marginLeft:6 }}>✕</button>
        </div>

        {/* Messages */}
        <div ref={chatRef} style={{
          minHeight:80, maxHeight:320,
          overflowY:'auto',
          background:PANEL_BG,
          borderLeft:PANEL_BORDER,
          borderRight:PANEL_BORDER,
          padding:'11px 13px',
          display:'flex', flexDirection:'column', gap:11,
          scrollbarWidth:'none',
        }}>

          {/* Bo'sh holat */}
          {history.length === 0 && !isListening && !isTranscribing && !isWaitingConfirm && !isLoading && (
            <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'14px 4px', gap:8 }}>
              <div style={{ fontSize:22, opacity:0.35 }}>🧑‍🏫</div>
              <span style={{ fontSize:11, color:'rgba(255,255,255,0.32)', fontFamily:'monospace', textAlign:'center', lineHeight:1.6 }}>
                Savolingizni <b style={{color:'rgba(90,210,240,0.6)'}}>yozing</b> yoki 🎙 bosing.<br/>
                {selectedPartName
                  ? <>Tanlangan: <b style={{color:'#f8c98c'}}>{selectedPartName}</b></>
                  : "Model qismini tanlang — o'sha haqida so'raysiz"}
              </span>
            </div>
          )}

          {/* Yozilayotgan indikator */}
          {isListening && (
            <div style={{
              background:'rgba(255,68,68,0.07)',
              border:'1px solid rgba(255,68,68,0.25)',
              borderRadius:3, padding:'10px 14px',
              display:'flex', alignItems:'center', gap:10,
            }}>
              <span style={{ fontSize:10, color:'rgba(255,100,100,0.7)', fontFamily:'monospace', flexShrink:0 }}>REC</span>
              <div style={{ display:'flex', alignItems:'center', gap:3 }}>
                {[0,1,2,3,4].map(i => (
                  <div key={i} style={{ width:3, background:'#ff8098', borderRadius:2, animation:`voiceWave 0.7s ${i*0.1}s ease-in-out infinite` }}/>
                ))}
              </div>
            </div>
          )}

          {/* STT jarayoni */}
          {isTranscribing && (
            <div style={{ background:'rgba(169,98,221,0.07)', border:'1px solid rgba(169,98,221,0.25)', borderRadius:3, padding:'10px 14px', display:'flex', alignItems:'center', gap:8 }}>
              <div style={{ width:14, height:14, border:'2px solid #c48ce8', borderTopColor:'transparent', borderRadius:'50%', animation:'spin 0.8s linear infinite', flexShrink:0 }}/>
              <span style={{ fontSize:11, color:'rgba(169,98,221,0.8)', fontFamily:'monospace' }}>Matn ajratilmoqda...</span>
            </div>
          )}

          {/* ── TASDIQLASH PANELI ── */}
          {isWaitingConfirm && (
            <div style={{
              background:'rgba(248,201,140,0.05)',
              border:'1px solid rgba(248,201,140,0.3)',
              borderRadius:3,
              padding:'12px',
              display:'flex', flexDirection:'column', gap:8,
            }}>
              <div style={{ fontSize:9, color:'rgba(248,201,140,0.6)', fontFamily:'monospace', letterSpacing:'1px' }}>
                MATN TEKSHIRING → TASDIQLANG
              </div>

              {/* Tahrirlash maydoni */}
              <textarea
                value={editText}
                onChange={e => setEditText(e.target.value)}
                rows={3}
                style={{
                  width:'100%',
                  background:'rgba(255,255,255,0.04)',
                  border:'1px solid rgba(248,201,140,0.2)',
                  borderRadius:3,
                  padding:'8px 10px',
                  color:'#fde68a',
                  fontSize:13,
                  fontFamily:"'Segoe UI', sans-serif",
                  lineHeight:1.5,
                  resize:'vertical',
                  outline:'none',
                  boxSizing:'border-box',
                }}
                placeholder="Matnni tahrirlashingiz mumkin..."
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleConfirm(); }
                  if (e.key === 'Escape') onDiscard();
                }}
              />

              {/* Tugmalar */}
              <div style={{ display:'flex', gap:6 }}>
                <button
                  onClick={handleConfirm}
                  disabled={!editText.trim()}
                  style={{
                    flex:1,
                    background: editText.trim() ? 'rgba(34,197,94,0.15)' : 'rgba(255,255,255,0.05)',
                    border:`1px solid ${editText.trim() ? 'rgba(34,197,94,0.5)' : 'rgba(255,255,255,0.1)'}`,
                    borderRadius:3, padding:'7px 0',
                    color: editText.trim() ? '#4ade80' : 'rgba(255,255,255,0.2)',
                    fontSize:11, fontFamily:'monospace', cursor: editText.trim() ? 'pointer' : 'not-allowed',
                    transition:'all 0.15s',
                  }}
                >
                  ✓ Yuborish
                </button>
                <button
                  onClick={onDiscard}
                  style={{
                    flex:1,
                    background:'rgba(255,128,152,0.1)',
                    border:'1px solid rgba(255,128,152,0.3)',
                    borderRadius:3, padding:'7px 0',
                    color:'#f87171', fontSize:11, fontFamily:'monospace', cursor:'pointer',
                    transition:'all 0.15s',
                  }}
                >
                  ✕ Bekor
                </button>
              </div>

              <div style={{ fontSize:9, color:'rgba(255,255,255,0.2)', fontFamily:'monospace', textAlign:'center' }}>
                Enter → yuborish · Esc → bekor
              </div>
            </div>
          )}

          {/* History */}
          {history.map((msg, i) => (
            <div key={i} style={{ display:'flex', flexDirection:'column', alignItems: msg.role==='user' ? 'flex-end' : 'flex-start' }}>
              <span style={{ fontSize:8.5, color:'rgba(147,168,212,0.4)', marginBottom:4, fontFamily:'monospace', letterSpacing:'0.09em' }}>
                {msg.role==='user' ? 'SIZ' : `AI USTOZ${msg.provider ? ' · ' + msg.provider : ''}`}
              </span>
              <div style={{
                maxWidth:'94%',
                background: msg.role==='user' ? 'rgba(0,150,220,0.16)' : 'rgba(255,255,255,0.055)',
                border:`1px solid ${msg.role==='user' ? 'rgba(77,147,218,0.28)' : 'rgba(126,158,226,0.13)'}`,
                borderRadius: msg.role==='user' ? '12px 12px 3px 12px' : '12px 12px 12px 3px',
                padding:'9px 12px',
                fontSize:12.5, lineHeight:1.75,
                color: msg.role==='user' ? '#a8e0ff' : 'rgba(226,238,252,0.94)',
                fontFamily:SANS,
                whiteSpace:'pre-wrap', wordBreak:'break-word',
              }}>
                {msg.text}
              </div>
            </div>
          ))}

          {/* Loading dots */}
          {isLoading && (
            <div style={{ display:'flex', gap:5, padding:'4px 2px', alignItems:'center' }}>
              <span style={{ fontSize:9, color:'rgba(255,255,255,0.3)', fontFamily:'monospace' }}>AI</span>
              {[0,1,2].map(i => (
                <div key={i} style={{ width:6, height:6, borderRadius:'50%', background:'#5ad2f0', animation:`bounce 0.9s ${i*0.2}s ease-in-out infinite`, opacity:0.7 }}/>
              ))}
            </div>
          )}
        </div>

        {/* ── O'qituvchi tugmalari — bir bosishda chuqurroq dars ── */}
        <div style={{
          background:PANEL_BG,
          borderLeft:PANEL_BORDER, borderRight:PANEL_BORDER,
          borderTop:'1px solid rgba(126,158,226,0.1)',
          padding:'9px 11px 6px',
          display:'flex', flexWrap:'wrap', gap:5,
        }}>
          {TEACH_BTNS.map(b => (
            <button key={b.id}
              onClick={() => { setChatOpen(true); onTeach?.(b.id); }}
              disabled={isLoading}
              title={`AI dan: ${b.label}`}
              style={{
                flex:'1 1 auto',
                background:'rgba(255,255,255,0.045)',
                border:'1px solid rgba(126,158,226,0.16)',
                borderRadius:3, padding:'6px 8px',
                color: isLoading ? 'rgba(255,255,255,0.22)' : 'rgba(195,211,242,0.88)',
                fontSize:10.5, fontFamily:SANS, fontWeight:500, whiteSpace:'nowrap',
                cursor: isLoading ? 'not-allowed' : 'pointer', transition:'all 0.15s',
              }}
              onMouseOver={e => { if (!isLoading) { e.currentTarget.style.background='rgba(77,147,218,0.16)'; e.currentTarget.style.borderColor='rgba(77,147,218,0.4)'; } }}
              onMouseOut={e => { e.currentTarget.style.background='rgba(255,255,255,0.045)'; e.currentTarget.style.borderColor='rgba(126,158,226,0.16)'; }}
            >
              {b.icon} {b.label}
            </button>
          ))}
        </div>

        {/* ── Matn kiritish — mikrofonsiz savol berish ── */}
        <form onSubmit={handleSendTyped} style={{
          background:PANEL_BG,
          borderLeft:PANEL_BORDER, borderRight:PANEL_BORDER, borderBottom:PANEL_BORDER,
          borderRadius:'0 0 16px 16px',
          padding:'7px 11px 12px',
          display:'flex', gap:7, alignItems:'center',
        }}>
          <input
            value={typed}
            onChange={e => setTyped(e.target.value)}
            placeholder="Savolingizni yozing…"
            style={{
              flex:1, minWidth:0,
              background:'rgba(255,255,255,0.06)',
              border:'1px solid rgba(126,158,226,0.18)',
              borderRadius:3, padding:'10px 12px',
              color:'#eaf3ff', fontSize:12.5, fontFamily:SANS,
              outline:'none', transition:'border-color .15s',
            }}
            onFocus={e => e.currentTarget.style.borderColor='rgba(77,147,218,0.55)'}
            onBlur={e => e.currentTarget.style.borderColor='rgba(126,158,226,0.18)'}
          />
          <button type="submit" disabled={!typed.trim() || isLoading}
            style={{
              flexShrink:0, width:38, height:38, borderRadius:3,
              background: typed.trim() && !isLoading ? 'rgba(77,147,218,0.18)' : 'rgba(255,255,255,0.045)',
              border:`1px solid ${typed.trim() && !isLoading ? 'rgba(77,147,218,0.5)' : 'rgba(126,158,226,0.12)'}`,
              color: typed.trim() && !isLoading ? '#5ad2f0' : 'rgba(255,255,255,0.2)',
              cursor: typed.trim() && !isLoading ? 'pointer' : 'not-allowed',
              fontSize:15, transition:'all 0.15s',
            }}
          >➤</button>
        </form>
      </div>

      {/* Controls bar */}
      <div style={{
        display:'flex', alignItems:'center', gap:10,
        marginTop: chatOpen ? 8 : 0,
        background:PANEL_BG,
        border:`1px solid ${hasActivity ? 'rgba(77,147,218,0.42)' : 'rgba(126,158,226,0.22)'}`,
        borderRadius:3,
        padding:'10px 14px',
        boxShadow:'0 14px 34px rgba(0,0,0,0.42)',
        transition:'border-color 0.2s',
      }}>

        {/* Mic button */}
        <button
          onClick={handleMicClick}
          onPointerDown={e=>e.stopPropagation()}
          style={{
            width:46, height:46, borderRadius:'50%', flexShrink:0,
            border: isListening ? '2px solid #ff8098' : '2px solid rgba(90,210,240,0.45)',
            background: isListening ? 'rgba(255,68,68,0.12)' : 'rgba(90,210,240,0.06)',
            color: isListening ? '#ff8098' : '#5ad2f0',
            cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center',
            transition:'all 0.2s', zIndex:1001, pointerEvents:'auto',
            animation: isListening ? 'pulseRing 1.4s ease-out infinite' : 'none',
          }}
        >
          {(isTranscribing || isLoading)
            ? <div style={{ width:18, height:18, border:'2px solid #5ad2f0', borderTopColor:'transparent', borderRadius:'50%', animation:'spin 0.8s linear infinite' }}/>
            : isListening ? <StopIcon/> : <MicIcon/>
          }
        </button>

        {/* Status */}
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ fontSize:11.5, color:statusColor, fontFamily:SANS, fontWeight:500, marginBottom:2, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
            {statusText}
          </div>
          {isSpeaking && (
            <div style={{ display:'flex', alignItems:'center', gap:2, height:14 }}>
              {[3,5,8,5,3].map((h,i) => (
                <div key={i} style={{ width:3, height:h, borderRadius:2, background:'#5ad2f0', animation:`wave ${0.4+i*0.1}s ease-in-out infinite alternate` }}/>
              ))}
            </div>
          )}
        </div>

        {/* Stop tugmasi — gapirayotganda YOKI yuklanayotganda */}
        {(isSpeaking || isLoading) && (
          <button
            onClick={onStopSpeaking}
            title="To'xtatish"
            style={{
              width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
              border: `2px solid ${isSpeaking ? '#ff8098' : 'rgba(255,165,0,0.5)'}`,
              background: isSpeaking ? 'rgba(255,68,68,0.15)' : 'rgba(255,165,0,0.08)',
              color: isSpeaking ? '#ff8098' : '#f8c98c',
              cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 16, transition: 'all 0.2s',
              boxShadow: isSpeaking ? '0 0 10px rgba(255,68,68,0.3)' : 'none',
            }}
          >
            ⏹
          </button>
        )}

        {/* Chat toggle */}
        <button
          onClick={() => setChatOpen(o => !o)}
          style={{
            width:30, height:30, borderRadius:'50%', flexShrink:0,
            border: chatOpen
              ? '1px solid rgba(90,210,240,0.5)'
              : unread ? '1px solid rgba(248,201,140,0.6)' : '1px solid rgba(255,255,255,0.1)',
            background: chatOpen ? 'rgba(90,210,240,0.1)' : 'transparent',
            color: chatOpen ? '#5ad2f0' : unread ? '#f8c98c' : 'rgba(255,255,255,0.3)',
            cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:14, transition:'all 0.2s', position:'relative',
          }}
        >
          💬
          {unread && (
            <span style={{ position:'absolute', top:2, right:2, width:7, height:7, borderRadius:'50%', background:'#f8c98c', border:'1px solid rgba(7,12,38,0.9)' }}/>
          )}
        </button>
      </div>

      <style>{`
        @keyframes pulseRing { 0%{box-shadow:0 0 0 0 rgba(255,68,68,0.5)} 70%{box-shadow:0 0 0 14px rgba(255,68,68,0)} 100%{box-shadow:0 0 0 0 rgba(255,68,68,0)} }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.3} }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes bounce { 0%,100%{transform:translateY(0);opacity:0.5} 50%{transform:translateY(-4px);opacity:1} }
        @keyframes wave { from{transform:scaleY(0.4)} to{transform:scaleY(1.2)} }
        @keyframes voiceWave { 0%,100%{height:4px} 50%{height:16px} }
      `}</style>
    </div>
  );
}