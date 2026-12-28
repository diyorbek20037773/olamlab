// Telegram Bot API. Token URL ichida bo'lgani uchun URL xato matniga hech qachon qo'shilmaydi.
export function createTelegram(token, { fetch: f = fetch, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  async function call(method, body = {}, { timeout = 30_000, retry = true } = {}) {
    const init = body instanceof FormData
      ? { body }
      : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) };
    let res;
    try {
      const r = await f(`https://api.telegram.org/bot${token}/${method}`, { method: 'POST', ...init, signal: AbortSignal.timeout(timeout) });
      res = await r.json();
    } catch (e) {
      throw new Error(`${method}: tarmoq xatosi (${e.name})`);
    }
    if (res.ok) return res.result;
    if (res.error_code === 429 && retry) {
      await sleep((res.parameters?.retry_after ?? 5) * 1000);
      return call(method, body, { timeout, retry: false });
    }
    throw Object.assign(new Error(`${method}: ${res.error_code} ${res.description}`), { code: res.error_code });
  }

  async function download(fileId) {
    const file = await call('getFile', { file_id: fileId });
    try {
      const res = await f(`https://api.telegram.org/file/bot${token}/${file.file_path}`, { signal: AbortSignal.timeout(60_000) });
      if (res.ok) return Buffer.from(await res.arrayBuffer());
    } catch { /* pastda umumiy xato */ }
    throw new Error('fayl yuklanmadi');
  }

  return { call, download };
}
