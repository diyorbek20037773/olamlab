const DEFAULTS = {
  RATE_LIMIT_PER_MIN: 60,   // bitta IP, bir daqiqada (butun sinf bitta IP dan chiqishi mumkin)
  RATE_LIMIT_PER_DAY: 1500, // bitta IP, bir kunda
  DAILY_LIMIT: 5000,        // butun server, bir kunda
  MAX_TOKENS: 2000,         // bitta javob uchun yuqori chegara
  MAX_CONCURRENT: 30,       // bir vaqtda provayderga ketayotgan so'rovlar
};

function positiveInt(env, name) {
  const raw = (env[name] ?? '').trim();
  if (!raw) return DEFAULTS[name];
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1) throw new Error(`${name} musbat butun son bo'lishi kerak`);
  return n;
}

export function loadConfig(env) {
  const text = (name) => (env[name] ?? '').trim();
  return {
    port: Number(env.PORT) || 8080,
    // Faqat proksi orqali ochiladi. Konteyner ichida HOST=0.0.0.0 kerak.
    host: text('HOST') || '127.0.0.1',
    trustedProxies: (text('TRUSTED_PROXIES') || '127.0.0.1,::1')
      .split(',').map((s) => s.trim()).filter(Boolean),
    keys: {
      gemini: text('GEMINI_KEY'),
      groq: text('GROQ_KEY'),
      cerebras: text('CEREBRAS_KEY'),
      openrouter: text('OPENROUTER_KEY'),
    },
    perMinute: positiveInt(env, 'RATE_LIMIT_PER_MIN'),
    perDay: positiveInt(env, 'RATE_LIMIT_PER_DAY'),
    dailyLimit: positiveInt(env, 'DAILY_LIMIT'),
    maxTokens: positiveInt(env, 'MAX_TOKENS'),
    maxConcurrent: positiveInt(env, 'MAX_CONCURRENT'),
  };
}
