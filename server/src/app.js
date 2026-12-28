import http from 'node:http';
import { CHAT_PROVIDERS, UpstreamError, chat, synthesize, transcribe } from './providers.js';
import { WindowCounter, clientKeyResolver } from './limits.js';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const HEALTH_PER_MIN = 300;
const MAX_JSON_BYTES = 128 * 1024;
const MAX_AUDIO_BYTES = 4 * 1024 * 1024;
const MAX_MESSAGES = 12;
const MAX_MESSAGE_CHARS = 12_000;
const MAX_TOTAL_CHARS = 32_000;
const MAX_TTS_CHARS = 1000;
const AUDIO_TYPES = new Set(['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/wav', 'audio/mpeg']);

class ApiError extends Error {
  constructor(status, code, message, headers = {}) {
    super(message);
    Object.assign(this, { status, code, headers });
  }
}
const badRequest = (message) => new ApiError(400, 'bad_request', message);

const contentType = (req) => (req.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();

async function readBody(req, maxBytes) {
  const tooLarge = () => new ApiError(413, 'too_large', "So'rov hajmi juda katta");
  if (Number(req.headers['content-length']) > maxBytes) throw tooLarge();
  const chunks = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > maxBytes) throw tooLarge();
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

// Javob berishdan oldin tananing qolganini tashlab yuboramiz: aks holda mijoz
// xato javobni emas, uzilgan ulanishni ko'radi.
async function drain(req) {
  let size = 0;
  try {
    for await (const chunk of req.iterator({ destroyOnReturn: false })) {
      size += chunk.length;
      if (size > 2 * MAX_AUDIO_BYTES) return;
    }
  } catch { /* mijoz ketib qoldi */ }
}

async function readJSON(req) {
  if (contentType(req) !== 'application/json')
    throw new ApiError(415, 'unsupported_type', 'Content-Type: application/json kerak');
  const raw = (await readBody(req, MAX_JSON_BYTES)).toString('utf8');
  let body;
  try { body = JSON.parse(raw); } catch { throw badRequest("JSON noto'g'ri"); }
  if (body === null || typeof body !== 'object' || Array.isArray(body)) throw badRequest('JSON obyekt kerak');
  return body;
}

function parseChat(body, maxTokensCap) {
  const { provider, messages, maxTokens = maxTokensCap, temperature = 0.6 } = body;
  if (provider != null && !CHAT_PROVIDERS.some((p) => p.id === provider)) throw badRequest("Noma'lum provider");
  if (!Array.isArray(messages) || !messages.length || messages.length > MAX_MESSAGES)
    throw badRequest(`messages: 1–${MAX_MESSAGES} ta xabar bo'lishi kerak`);
  let total = 0;
  const clean = messages.map((m) => {
    if (!['system', 'user', 'assistant'].includes(m?.role)) throw badRequest("Xabar roli noto'g'ri");
    if (typeof m.content !== 'string' || !m.content.trim()) throw badRequest("Xabar matni bo'sh");
    if (m.content.length > MAX_MESSAGE_CHARS) throw badRequest('Xabar juda uzun');
    total += m.content.length;
    return { role: m.role, content: m.content };
  });
  if (total > MAX_TOTAL_CHARS) throw badRequest('Suhbat juda uzun');
  if (clean.at(-1).role !== 'user') throw badRequest("Oxirgi xabar 'user' bo'lishi kerak");
  if (!Number.isInteger(maxTokens) || maxTokens < 1) throw badRequest("maxTokens noto'g'ri");
  if (typeof temperature !== 'number' || !(temperature >= 0 && temperature <= 1.5))
    throw badRequest("temperature noto'g'ri");
  return { provider, messages: clean, maxTokens: Math.min(maxTokens, maxTokensCap), temperature };
}

function upstreamFailure(failures) {
  return failures.some((f) => f.status === 429)
    ? new ApiError(503, 'quota', 'AI limiti tugadi')
    : new ApiError(502, 'upstream_failed', 'AI hozir javob bera olmadi');
}

export function createApp(config, { fetch = globalThis.fetch, log = () => {}, now = Date.now } = {}) {
  const { keys } = config;
  const clientKey = clientKeyResolver(config.trustedProxies);
  const healthPerMinute = new WindowCounter(HEALTH_PER_MIN, MINUTE, now);
  const perMinute = new WindowCounter(config.perMinute, MINUTE, now);
  const perDay = new WindowCounter(config.perDay, DAY, now);
  const wholeServer = new WindowCounter(config.dailyLimit, DAY, now);
  let running = 0;

  function take(counter, key, code, message) {
    if (!counter.take(key))
      throw new ApiError(429, code, message, { 'Retry-After': String(counter.retryAfter()) });
  }

  function requireKey(configured) {
    if (!configured) throw new ApiError(503, 'not_configured', 'AI ulanmagan');
  }

  // Kunlik hisob faqat to'g'ri so'rovlar uchun, provayderga ketishdan oldin.
  async function callAI({ res, client, entry }, job) {
    if (running >= config.maxConcurrent)
      throw new ApiError(503, 'busy', "Server band, birozdan so'ng urinib ko'ring");
    take(perDay, client, 'daily_limit', 'Kunlik AI limiti tugadi');
    take(wholeServer, 'all', 'daily_limit', 'Kunlik AI limiti tugadi');
    // Foydalanuvchi sahifani yopsa, provayderga so'rov ham to'xtaydi.
    const gone = new AbortController();
    const onClose = () => gone.abort();
    res.once('close', onClose);
    running++;
    try {
      return await job({ fetch, keys, signal: gone.signal });
    } catch (e) {
      if (!(e instanceof UpstreamError)) throw e;
      entry.failures = [{ provider: 'gemini', reason: e.reason, status: e.status }];
      throw upstreamFailure(entry.failures);
    } finally {
      running--;
      res.off('close', onClose);
    }
  }

  const routes = {
    'GET /api/health': async () => ({
      ok: true,
      providers: Object.fromEntries(Object.entries(keys).map(([name, key]) => [name, Boolean(key)])),
    }),

    'POST /api/ai/chat': async (c) => {
      requireKey(Object.values(keys).some(Boolean));
      const request = parseChat(await readJSON(c.req), config.maxTokens);
      const { text, provider, failures } = await callAI(c, (ctx) => chat(ctx, request));
      if (failures.length) c.entry.failures = failures;
      if (!text) throw upstreamFailure(failures);
      c.entry.provider = provider;
      return { text, provider };
    },

    'POST /api/ai/stt': async (c) => {
      requireKey(keys.gemini);
      const type = contentType(c.req);
      if (!AUDIO_TYPES.has(type)) throw new ApiError(415, 'unsupported_type', "Audio turi qo'llanmaydi");
      const audio = await readBody(c.req, MAX_AUDIO_BYTES);
      if (!audio.length) throw badRequest("Audio bo'sh");
      return { text: await callAI(c, (ctx) => transcribe(ctx, audio, type)) };
    },

    'POST /api/ai/tts': async (c) => {
      requireKey(keys.gemini);
      const { text } = await readJSON(c.req);
      if (typeof text !== 'string' || !text.trim()) throw badRequest("Matn bo'sh");
      if (text.length > MAX_TTS_CHARS) throw badRequest('Matn juda uzun');
      return callAI(c, (ctx) => synthesize(ctx, text.trim()));
    },
  };

  function send(res, status, body, headers = {}) {
    if (res.destroyed) return;
    const audio = Buffer.isBuffer(body);
    const payload = audio ? body : Buffer.from(JSON.stringify(body));
    res.writeHead(status, {
      'Content-Type': audio ? 'audio/wav' : 'application/json; charset=utf-8',
      'Content-Length': payload.length,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...headers,
    });
    res.end(payload);
  }

  const server = http.createServer(async (req, res) => {
    const started = performance.now();
    const path = req.url.split('?')[0];
    const name = `${req.method} ${path}`;
    const route = Object.hasOwn(routes, name) ? routes[name] : null;
    // Logda IP, savol yoki javob matni YO'Q (foydalanuvchilar orasida bolalar bor).
    const entry = { route: route ? name : 'unknown' };
    try {
      if (!route) {
        const known = Object.keys(routes).some((r) => r.endsWith(` ${path}`));
        throw known ? new ApiError(405, 'method_not_allowed', "Bu usul qo'llanmaydi")
          : new ApiError(404, 'not_found', "Bunday yo'l yo'q");
      }
      const client = clientKey(req);
      take(req.method === 'GET' ? healthPerMinute : perMinute, client,
        'rate_limited', "Juda ko'p so'rov. Bir daqiqa kuting");
      const body = await route({ req, res, client, entry });
      entry.status = 200;
      send(res, 200, body);
    } catch (e) {
      const err = e instanceof ApiError ? e : new ApiError(500, 'internal', 'Serverda xato');
      entry.status = err.status;
      entry.code = err.code;
      if (err !== e) entry.error = e?.code ?? e?.name; // xabar matni emas: unda savol bo'lishi mumkin
      await drain(req);
      const headers = req.complete ? err.headers : { ...err.headers, Connection: 'close' };
      send(res, err.status, { error: { code: err.code, message: err.message } }, headers);
    }
    if (entry.route !== 'GET /api/health') log({ ...entry, ms: Math.round(performance.now() - started) });
  });
  server.headersTimeout = 10_000;
  server.requestTimeout = 30_000;
  return server;
}
