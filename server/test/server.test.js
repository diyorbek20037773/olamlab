import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';

const SECRETS = {
  GEMINI_KEY: 'SECRET-gemini', GROQ_KEY: 'SECRET-groq',
  CEREBRAS_KEY: 'SECRET-cerebras', OPENROUTER_KEY: 'SECRET-openrouter',
};
const reply = (body, status = 200) => new Response(JSON.stringify(body), { status });
const geminiOk = (text) => reply({ candidates: [{ content: { parts: [{ text: 'ichki', thought: true }, { text }] } }] });
const openaiOk = (text) => reply({ choices: [{ message: { content: text } }] });
const ask = { messages: [{ role: 'system', content: 'Sen ustozsan' }, { role: 'user', content: 'MAXFIY-SAVOL' }] };

/** Server + soxta provayder. `upstream(url, init)` har so'rovga javob beradi. */
async function start(t, { env = SECRETS, upstream = () => geminiOk('javob'), now } = {}) {
  const calls = [];
  const logs = [];
  const server = createApp(loadConfig(env), {
    log: (e) => logs.push(e),
    now,
    fetch: async (url, init) => {
      calls.push({ url, headers: init.headers, body: JSON.parse(init.body), signal: init.signal });
      return upstream(url, init);
    },
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.closeAllConnections(); server.close(); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const request = async (path, init) => {
    const res = await fetch(base + path, init);
    const raw = Buffer.from(await res.arrayBuffer());
    let json;
    try { json = JSON.parse(raw); } catch { /* audio */ }
    return { status: res.status, headers: res.headers, raw, json };
  };
  const post = (path, body, headers = {}) => request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body),
  });
  return { calls, logs, request, post, base };
}

test('health: faqat boolean, kalit chiqmaydi', async (t) => {
  const s = await start(t, { env: { GROQ_KEY: 'SECRET-groq' } });
  const r = await s.request('/api/health');
  assert.equal(r.status, 200);
  assert.deepEqual(r.json, { ok: true, providers: { gemini: false, groq: true, cerebras: false, openrouter: false } });
});

test('chat: muvaffaqiyat, mulohaza tashlanadi, token chegarasi ishlaydi', async (t) => {
  const s = await start(t);
  const r = await s.post('/api/ai/chat', { ...ask, maxTokens: 999999 });
  assert.equal(r.status, 200);
  assert.deepEqual(r.json, { text: 'javob', provider: 'gemini-flash' });
  assert.equal(s.calls.length, 1);
  assert.equal(s.calls[0].body.generationConfig.maxOutputTokens, 2000 + 1024);
  assert.equal(s.calls[0].headers['x-goog-api-key'], 'SECRET-gemini');
  assert.ok(!s.calls[0].url.includes('SECRET'));
});

test("chat: tanlangan provayder birinchi, xato va bo'sh javobda keyingisi", async (t) => {
  const s = await start(t, { upstream: (url) => {
    if (url.includes('groq')) return reply({ error: { message: 'limit' } }, 429);
    if (url.includes('googleapis')) return geminiOk('');
    if (url.includes('cerebras')) throw new TypeError('fetch failed');
    return openaiOk('zaxira');
  } });
  const r = await s.post('/api/ai/chat', { ...ask, provider: 'groq-llama' });
  assert.deepEqual(r.json, { text: 'zaxira', provider: 'openrouter-free' });
  assert.deepEqual(s.calls.map((c) => new URL(c.url).host), [
    'api.groq.com', 'generativelanguage.googleapis.com', 'api.cerebras.ai', 'openrouter.ai']);
  assert.deepEqual(s.logs[0].failures.map((f) => f.reason), ['http', 'empty', 'network']);
});

test("chat: hammasi ishlamasa toza xato; kalit va savol javobda ham, logda ham yo'q", async (t) => {
  const s = await start(t, { upstream: (_url, init) =>
    reply({ error: { message: `bad key ${JSON.stringify(init.headers)} ${init.body}` } }, 401) });
  const r = await s.post('/api/ai/chat', ask);
  assert.equal(r.status, 502);
  assert.equal(r.json.error.code, 'upstream_failed');
  assert.equal(s.calls.length, 5);
  assert.equal(s.logs.length, 1);
  const out = r.raw.toString() + JSON.stringify([...r.headers]) + JSON.stringify(s.logs);
  assert.ok(!/SECRET|MAXFIY/.test(out), out);
});

test('chat: provayder limiti tugasa code=quota', async (t) => {
  const s = await start(t, { upstream: () => reply({}, 429) });
  const r = await s.post('/api/ai/chat', ask);
  assert.equal(r.status, 503);
  assert.equal(r.json.error.code, 'quota');
});

test("kalitsiz: hamma AI yo'li 503 va tashqariga so'rov ketmaydi", async (t) => {
  const s = await start(t, { env: {} });
  assert.deepEqual(Object.values((await s.request('/api/health')).json.providers), [false, false, false, false]);
  const cases = [['chat', ask, 'application/json'], ['tts', { text: 'a' }, 'application/json'], ['stt', 'xx', 'audio/webm']];
  for (const [path, body, type] of cases) {
    const r = await s.post(`/api/ai/${path}`, body, { 'Content-Type': type });
    assert.equal(r.status, 503);
    assert.equal(r.json.error.code, 'not_configured');
  }
  assert.equal(s.calls.length, 0);
});

test("chat: noto'g'ri kirish 400/415 beradi va provayderga yetmaydi", async (t) => {
  const s = await start(t);
  const user = (content) => ({ role: 'user', content });
  const bad = [
    '{', 'null', '[]', {}, { messages: [] }, { messages: 'x' }, { messages: [null] },
    { messages: [{ role: 'tool', content: 'x' }] }, { messages: [user('')] }, { messages: [user([{ text: 'x' }])] },
    { messages: [{ role: 'assistant', content: 'x' }] },
    { messages: Array(13).fill(user('x')) },
    { messages: [user('x'.repeat(12_001))] },
    { messages: Array(4).fill(user('x'.repeat(9000))) },
    { ...ask, provider: 'gpt-5' }, { ...ask, maxTokens: -1 }, { ...ask, maxTokens: '9' }, { ...ask, temperature: 9 },
  ];
  for (const body of bad) {
    const r = await s.post('/api/ai/chat', body);
    assert.equal(r.status, 400, JSON.stringify(body).slice(0, 80));
    assert.equal(r.json.error.code, 'bad_request');
  }
  assert.equal((await s.post('/api/ai/chat', ask, { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal((await s.request('/api/ai/chat')).status, 405);
  assert.equal((await s.request('/api/yoq')).status, 404);
  assert.equal((await s.request('/api/__proto__')).status, 404);
  assert.equal(s.calls.length, 0);
});

test('hajm: Content-Length bilan ham, oqim bilan ham 413', async (t) => {
  const s = await start(t);
  assert.equal((await s.post('/api/ai/chat', 'x'.repeat(200_000))).status, 413);
  const stream = new ReadableStream({
    start(c) {
      for (let i = 0; i < 10; i++) c.enqueue(new Uint8Array(20_000));
      c.close();
    },
  });
  const streamed = await s.request('/api/ai/chat', {
    method: 'POST', body: stream, duplex: 'half', headers: { 'Content-Type': 'application/json' } });
  assert.equal(streamed.status, 413);
  const audio = await s.post('/api/ai/stt', Buffer.alloc(4 * 1024 * 1024 + 1), { 'Content-Type': 'audio/webm' });
  assert.equal(audio.status, 413);
  assert.equal(s.calls.length, 0);
});

test("daqiqalik limit: IP bo'yicha, oyna o'tgach ochiladi", async (t) => {
  let time = 0;
  const s = await start(t, { env: { ...SECRETS, RATE_LIMIT_PER_MIN: '2' }, now: () => time });
  const from = (ip) => s.post('/api/ai/chat', ask, { 'X-Forwarded-For': ip });
  assert.equal((await from('1.1.1.1')).status, 200);
  assert.equal((await from('1.1.1.1')).status, 200);
  const r = await from('1.1.1.1');
  assert.equal(r.status, 429);
  assert.equal(r.json.error.code, 'rate_limited');
  assert.equal(r.headers.get('retry-after'), '60');
  assert.equal((await from('2.2.2.2')).status, 200);
  // Mijoz o'zi yozgan chapdagi manzil hisobga olinmaydi
  assert.equal((await from('9.9.9.9, 1.1.1.1')).status, 429);
  time = 60_000;
  assert.equal((await from('1.1.1.1')).status, 200);
});

test("IPv6: /64 bo'yicha bitta mijoz", async (t) => {
  const s = await start(t, { env: { ...SECRETS, RATE_LIMIT_PER_MIN: '1' } });
  const from = async (ip) => (await s.post('/api/ai/chat', ask, { 'X-Forwarded-For': ip })).status;
  assert.equal(await from('2001:db8:1:2::1'), 200);
  assert.equal(await from('2001:db8:1:2:ffff:1:2:3'), 429);
  assert.equal(await from('2001:db8:1:3::1'), 200);
});

test("ishonchsiz ulanishdan X-Forwarded-For o'qilmaydi", async (t) => {
  const s = await start(t, { env: { ...SECRETS, RATE_LIMIT_PER_MIN: '1', TRUSTED_PROXIES: '10.0.0.0/8' } });
  assert.equal((await s.post('/api/ai/chat', ask, { 'X-Forwarded-For': '1.1.1.1' })).status, 200);
  assert.equal((await s.post('/api/ai/chat', ask, { 'X-Forwarded-For': '2.2.2.2' })).status, 429);
});

test("kunlik limit: umumiy va IP bo'yicha; xato so'rov sanalmaydi", async (t) => {
  const s = await start(t, { env: { ...SECRETS, DAILY_LIMIT: '2', RATE_LIMIT_PER_DAY: '1' } });
  const from = (ip, body = ask) => s.post('/api/ai/chat', body, { 'X-Forwarded-For': ip });
  assert.equal((await from('1.1.1.1', {})).status, 400);
  assert.equal((await from('1.1.1.1')).status, 200);
  assert.equal((await from('1.1.1.1')).json.error.code, 'daily_limit');
  assert.equal((await from('2.2.2.2')).status, 200);
  const r = await from('3.3.3.3');
  assert.equal(r.status, 429);
  assert.equal(r.json.error.code, 'daily_limit');
  assert.equal(s.calls.length, 2);
});

test("bir vaqtdagi so'rovlar chegarasi; mijoz ketsa provayder so'rovi bekor bo'ladi", async (t) => {
  let onReached;
  let onAborted;
  const reached = new Promise((ok) => { onReached = ok; });
  const aborted = new Promise((ok) => { onAborted = ok; });
  const s = await start(t, {
    env: { GROQ_KEY: 'SECRET-groq', MAX_CONCURRENT: '1' },
    upstream: (_url, { signal }) => new Promise((_ok, fail) => {
      signal.addEventListener('abort', () => { fail(signal.reason); onAborted(true); });
      onReached();
    }),
  });
  const leave = new AbortController();
  const first = fetch(`${s.base}/api/ai/chat`, {
    method: 'POST', body: JSON.stringify(ask), signal: leave.signal,
    headers: { 'Content-Type': 'application/json' },
  }).catch(() => 'ketdi');
  await reached;
  assert.equal((await s.post('/api/ai/chat', ask)).json.error.code, 'busy');
  leave.abort();
  assert.equal(await first, 'ketdi');
  assert.equal(await aborted, true);
});

test("stt: audio matnga aylanadi, ko'rsatma aks-sadosi filtrlanadi", async (t) => {
  let text = 'yurak nima';
  const s = await start(t, { upstream: () => geminiOk(text) });
  const send = (type = 'audio/webm;codecs=opus') => s.post('/api/ai/stt', Buffer.from('ovoz'), { 'Content-Type': type });
  assert.deepEqual((await send()).json, { text: 'yurak nima' });
  assert.deepEqual(s.calls[0].body.contents[0].parts[0].inline_data,
    { mime_type: 'audio/webm', data: Buffer.from('ovoz').toString('base64') });
  text = 'Output only the spoken words';
  assert.deepEqual((await send()).json, { text: '' });
  assert.equal((await send('text/html')).status, 415);
  assert.equal((await s.post('/api/ai/stt', '', { 'Content-Type': 'audio/webm' })).status, 400);
});

test("tts: WAV o'zi o'tadi, xom PCM ga sarlavha qo'shiladi, xato toza", async (t) => {
  const audio = (data, mimeType) => reply({ candidates: [{ content: { parts: [
    { inlineData: { data: Buffer.from(data).toString('base64'), mimeType } }] } }] });
  let upstream = () => audio('RIFF-tayyor', 'audio/wav');
  const s = await start(t, { upstream: () => upstream() });
  const ready = await s.post('/api/ai/tts', { text: 'Salom' });
  assert.equal(ready.headers.get('content-type'), 'audio/wav');
  assert.equal(ready.raw.toString(), 'RIFF-tayyor');
  upstream = () => audio('abcd', 'audio/L16;rate=16000');
  const pcm = (await s.post('/api/ai/tts', { text: 'Salom' })).raw;
  assert.equal(pcm.length, 48);
  assert.equal(pcm.readUInt32LE(24), 16000);
  upstream = () => reply({ error: { message: 'SECRET-gemini' } }, 500);
  const fail = await s.post('/api/ai/tts', { text: 'Salom' });
  assert.equal(fail.status, 502);
  assert.ok(!fail.raw.includes('SECRET'));
  assert.equal((await s.post('/api/ai/tts', { text: 'x'.repeat(1001) })).status, 400);
  assert.equal((await s.post('/api/ai/tts', {})).status, 400);
});

test("sozlama: noto'g'ri qiymat ishga tushishni to'xtatadi", () => {
  assert.throws(() => loadConfig({ DAILY_LIMIT: '0' }), /DAILY_LIMIT/);
  assert.throws(() => createApp(loadConfig({ TRUSTED_PROXIES: 'caddy' })), /TRUSTED_PROXIES/);
});
