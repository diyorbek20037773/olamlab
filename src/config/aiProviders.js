// ═══════════════════════════════════════════════════════════════════════════
// AI — brauzer tomoni. Kalitlar bu yerda YO'Q: hamma so'rov /api/ai/* ga
// boradi, kalitlar va zaxira navbati server/src/providers.js da.
// ═══════════════════════════════════════════════════════════════════════════
// Qaysi provayder sozlanganini /api/health aytadi. Server bo'lmasa yoki
// kalit qo'yilmagan bo'lsa ro'yxat bo'sh bo'ladi va lab AI siz ishlaydi.
import { useSyncExternalStore } from 'react';

// `id` lar server/src/providers.js bilan, `service` esa /api/health bilan bir xil.
export const AI_PROVIDERS = [
  { id: 'gemini-flash',    service: 'gemini',     label: 'Gemini 3.5 Flash-Lite',   badge: 'TAVSIYA' },
  { id: 'groq-llama',      service: 'groq',       label: 'Groq · GPT-OSS 120B',     badge: 'TEZ' },
  { id: 'cerebras-llama',  service: 'cerebras',   label: 'Cerebras · GPT-OSS 120B', badge: 'ENG TEZ' },
  { id: 'openrouter-free', service: 'openrouter', label: 'OpenRouter',              badge: 'BEPUL' },
  { id: 'gemini-pro',      service: 'gemini',     label: 'Gemini 3.6 Flash',        badge: 'KUCHLI' },
];

// ── Holat: sozlangan provayderlar ───────────────────────────────────────────
let available = [];
let pending = null;
const listeners = new Set();

async function loadStatus() {
  let providers = {};
  try {
    const res = await fetch('/api/health', { signal: AbortSignal.timeout(8000) });
    // Statik xosting noma'lum yo'lga index.html qaytarishi mumkin — JSON emas.
    providers = (res.ok && (await res.json())?.providers) || {};
  } catch { /* server yo'q — AI siz ishlaymiz */ }
  available = AI_PROVIDERS.filter((p) => providers[p.service] === true);
  listeners.forEach((fn) => fn());
}

/** Holat aniqlanguncha kutadi. `recheck` — AI yo'q bo'lsa serverdan qayta so'raydi. */
export async function aiReady(recheck = false) {
  await pending;
  if (recheck && !available.length) await (pending = loadStatus());
}

pending = loadStatus();

export const availableProviders = () => available;

/** Ovozni matnga aylantirish va o'qib berish faqat Gemini orqali. */
export const voiceAvailable = () => available.some((p) => p.service === 'gemini');

const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const useAvailableProviders = () => useSyncExternalStore(subscribe, availableProviders);

// ── So'rovlar ───────────────────────────────────────────────────────────────
class AiError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

async function post(path, type, body, timeoutMs) {
  let res;
  try {
    res = await fetch(`/api/ai/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': type },
      body,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    throw new AiError(e.name === 'TimeoutError' ? 'timeout' : 'network', e.message);
  }
  if (res.ok) return res;
  const error = (await res.json().catch(() => null))?.error;
  throw new AiError(error?.code || 'server', error?.message || `HTTP ${res.status}`);
}

/** Limit tugaganmi (bizniki yoki provayderniki). */
export const isLimitError = (e) => ['quota', 'daily_limit', 'rate_limited'].includes(e?.code);

/** O'quvchiga ko'rsatiladigan xato matni. */
export function aiErrorText(e) {
  switch (e?.code) {
    case 'not_configured': return "AI ustoz hozir ulanmagan. 3D model va ta'riflar ishlayveradi.";
    case 'rate_limited':   return "Juda ko'p so'rov yuborildi. Bir daqiqa kutib, qayta urinib ko'ring.";
    case 'daily_limit':    return "AI ning bugungi limiti tugadi. Ertaga qayta urinib ko'ring.";
    case 'quota':          return "AI limiti tugadi. Birozdan so'ng qayta urinib ko'ring.";
    case 'network':        return "Serverga ulanib bo'lmadi. Internetni tekshirib, qayta urinib ko'ring.";
    case 'bad_request':
    case 'too_large':      return "Savol juda uzun. Qisqaroq qilib yozib ko'ring.";
    default:               return "AI hozir javob bera olmadi. Birozdan so'ng qayta urinib ko'ring.";
  }
}

/**
 * Savol yuboradi. `providerId` — birinchi sinaladigan model, ishlamasa server
 * o'zi keyingisiga o'tadi. {text, provider} qaytaradi.
 */
export async function askWithFallback(providerId, messages, { maxTokens = 2000, temperature = 0.6 } = {}) {
  if (!available.length) throw new AiError('not_configured', 'AI ulanmagan');
  const res = await post('chat', 'application/json',
    JSON.stringify({ provider: providerId || undefined, messages, maxTokens, temperature }), 95_000);
  const { text, provider } = await res.json();
  return { text, provider: AI_PROVIDERS.find((p) => p.id === provider) || AI_PROVIDERS[0] };
}

/** Audio → matn (nutq topilmasa bo'sh satr). */
export async function transcribeSpeech(blob) {
  const res = await post('stt', blob.type || 'audio/webm', blob, 65_000);
  return (await res.json()).text;
}

/** Matn → WAV blob. */
export async function synthesizeSpeech(text) {
  return (await post('tts', 'application/json', JSON.stringify({ text }), 65_000)).blob();
}
