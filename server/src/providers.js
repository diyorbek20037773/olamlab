// Provayderlar navbati. `id` lar src/config/aiProviders.js bilan bir xil.
// Model nomlari 2026-12 da provayder hujjatlari bo'yicha yangilangan:
// gemini-2.5-flash va Groq/Cerebras dagi llama-3.3-70b xizmatdan olingan.

const GEMINI = 'https://generativelanguage.googleapis.com/v1beta/models';
const CHAT_TIMEOUT_MS = 30_000;
const CHAIN_TIMEOUT_MS = 60_000; // shundan keyin yangi provayder boshlanmaydi
const AUDIO_TIMEOUT_MS = 60_000;
// "Mulohaza" tokenlari ham javob byudjetidan yeyiladi — ustiga joy qo'shamiz.
const THINKING_ROOM = 1024;

/** Provayder xatosi. Uning xabari saqlanmaydi: ichida kalit yoki savol bo'lishi mumkin. */
export class UpstreamError extends Error {
  constructor(reason, status) {
    super(reason);
    this.reason = reason; // 'http' | 'network' | 'timeout' | 'empty'
    this.status = status;
  }
}

async function postJSON(ctx, url, headers, body, timeoutMs) {
  const timeout = AbortSignal.timeout(timeoutMs);
  try {
    const res = await ctx.fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.any([ctx.signal, timeout]),
      redirect: 'error', // kalitli so'rov boshqa manzilga ketmasin
    });
    if (!res.ok) {
      await res.body?.cancel();
      throw new UpstreamError('http', res.status);
    }
    return await res.json();
  } catch (e) {
    if (e instanceof UpstreamError) throw e;
    throw new UpstreamError(timeout.aborted ? 'timeout' : 'network');
  }
}

const geminiPost = (ctx, model, body, timeoutMs) => postJSON(
  ctx, `${GEMINI}/${model}:generateContent`, { 'x-goog-api-key': ctx.keys.gemini }, body, timeoutMs);

function geminiText(data) {
  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  return parts.filter((p) => !p.thought).map((p) => p.text ?? '').join('').trim();
}

const geminiTextConfig = (maxTokens) => ({
  // temperature Gemini 3.x da eskirgan, yuborilmaydi.
  maxOutputTokens: maxTokens + THINKING_ROOM,
  thinkingConfig: { thinkingLevel: 'minimal' },
});

const geminiChat = (model) => async (ctx, { messages, maxTokens }) => {
  const system = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n');
  return geminiText(await geminiPost(ctx, model, {
    ...(system && { system_instruction: { parts: [{ text: system }] } }),
    contents: messages.filter((m) => m.role !== 'system').map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    })),
    generationConfig: geminiTextConfig(maxTokens),
  }, CHAT_TIMEOUT_MS));
};

const openaiChat = (url, key, model, extra) => async (ctx, { messages, maxTokens, temperature }) => {
  const data = await postJSON(ctx, url, { Authorization: `Bearer ${ctx.keys[key]}` }, {
    model, messages, temperature, max_completion_tokens: maxTokens + THINKING_ROOM, ...extra,
  }, CHAT_TIMEOUT_MS);
  const text = data?.choices?.[0]?.message?.content;
  return typeof text === 'string' ? text.trim() : '';
};

export const CHAT_PROVIDERS = [
  { id: 'gemini-flash', key: 'gemini', chat: geminiChat('gemini-3.5-flash-lite') },
  { id: 'groq-llama', key: 'groq',
    chat: openaiChat('https://api.groq.com/openai/v1/chat/completions', 'groq',
      'openai/gpt-oss-120b', { reasoning_effort: 'low', include_reasoning: false }) },
  { id: 'cerebras-llama', key: 'cerebras',
    chat: openaiChat('https://api.cerebras.ai/v1/chat/completions', 'cerebras',
      'gpt-oss-120b', { reasoning_effort: 'low', reasoning_format: 'hidden' }) },
  { id: 'openrouter-free', key: 'openrouter',
    chat: openaiChat('https://openrouter.ai/api/v1/chat/completions', 'openrouter',
      'openrouter/free', {}) },
  { id: 'gemini-pro', key: 'gemini', chat: geminiChat('gemini-3.6-flash') },
];

/** Tanlangan provayderdan boshlab navbat bilan so'raydi. */
export async function chat(ctx, { provider, ...request }) {
  const usable = CHAT_PROVIDERS.filter((p) => ctx.keys[p.key]);
  const chain = [
    ...usable.filter((p) => p.id === provider),
    ...usable.filter((p) => p.id !== provider),
  ];
  const deadline = Date.now() + CHAIN_TIMEOUT_MS;
  const failures = [];
  for (const p of chain) {
    if (ctx.signal.aborted || Date.now() > deadline) break;
    try {
      const text = await p.chat(ctx, request);
      if (!text) throw new UpstreamError('empty');
      return { text, provider: p.id, failures };
    } catch (e) {
      if (!(e instanceof UpstreamError)) throw e;
      failures.push({ provider: p.id, reason: e.reason, status: e.status });
    }
  }
  return { text: null, failures };
}

const STT_PROMPT =
  'You are a strict speech-to-text transcription service. ' +
  'Transcribe the audio VERBATIM in the SAME language that is actually spoken. ' +
  'NEVER translate. NEVER convert one language into another. ' +
  'Uzbek speech -> Uzbek in Latin script. ' +
  'Russian speech -> Russian in Cyrillic script. ' +
  'English speech -> English. ' +
  'If the speaker mixes languages, keep each word in its own original language. ' +
  'Output ONLY the transcribed words — no explanations, no translation, no extra text.';

// Jimlikda model ba'zan ko'rsatma matnining o'zini qaytaradi.
const STT_ECHO = [
  'audio yozuvni', "gapirilgan bo'lsa", 'faqat gapirilgan', 'transcribe this',
  'spoken words', 'no explanations', 'only the spoken', 'return only', 'hech qanday izoh',
];

/** Audio → matn. Nutq topilmasa bo'sh satr. */
export async function transcribe(ctx, audio, mimeType) {
  const text = geminiText(await geminiPost(ctx, 'gemini-3.5-flash-lite', {
    system_instruction: { parts: [{ text: STT_PROMPT }] },
    contents: [{ role: 'user', parts: [{ inline_data: { mime_type: mimeType, data: audio.toString('base64') } }] }],
    generationConfig: geminiTextConfig(500),
  }, AUDIO_TIMEOUT_MS));
  const lower = text.toLowerCase();
  return text.length < 2 || STT_ECHO.some((p) => lower.includes(p)) ? '' : text;
}

function pcmToWav(pcm, rate) {
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); // PCM, mono
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28);
  h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

/** Matn → WAV. */
export async function synthesize(ctx, text) {
  const data = await geminiPost(ctx, 'gemini-3.8-flash-lite-tts', {
    contents: [{ role: 'user', parts: [{ text, speech_metadata: { style: 'calm, friendly teacher' } }] }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: { voiceConfig: { voice: 'Kore' } },
    },
  }, AUDIO_TIMEOUT_MS);
  const inline = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
  if (!inline) throw new UpstreamError('empty');
  const bytes = Buffer.from(inline.data, 'base64');
  if (bytes.toString('latin1', 0, 4) === 'RIFF') return bytes;
  return pcmToWav(bytes, Number(/rate=(\d+)/.exec(inline.mimeType ?? '')?.[1]) || 24_000);
}
