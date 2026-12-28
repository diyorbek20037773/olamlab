import { BlockList, isIP } from 'node:net';

// Belgilangan oynadagi hisoblagich (xotirada; qayta ishga tushsa nollanadi).
export class WindowCounter {
  #window = -1;
  #counts = new Map();

  constructor(limit, windowMs, now) {
    this.limit = limit;
    this.windowMs = windowMs;
    this.now = now;
  }

  /** Joy bo'lsa sanaydi va true qaytaradi. */
  take(key) {
    const window = Math.floor(this.now() / this.windowMs);
    if (window !== this.#window) { this.#window = window; this.#counts.clear(); }
    const n = this.#counts.get(key) ?? 0;
    if (n >= this.limit) return false;
    this.#counts.set(key, n + 1);
    return true;
  }

  retryAfter() {
    return Math.ceil((this.windowMs - (this.now() % this.windowMs)) / 1000);
  }
}

const plain = (ip) => (ip ?? '').trim().replace(/^::ffff:(?=\d+\.)/i, '');

// IPv6 da bitta foydalanuvchi butun /64 ga ega, shuning uchun /64 bo'yicha sanaymiz.
function limitKey(ip) {
  if (isIP(ip) !== 6) return ip;
  const [head, tail] = ip.split('%')[0].split('::');
  const left = head ? head.split(':') : [];
  const right = tail ? tail.split(':') : [];
  const zeros = tail === undefined ? 0 : Math.max(0, 8 - left.length - right.length);
  return [...left, ...Array(zeros).fill('0'), ...right]
    .slice(0, 4).map((h) => parseInt(h, 16).toString(16)).join(':') + '::/64';
}

/** X-Forwarded-For faqat ulanish ishonchli proksidan kelganda o'qiladi. */
export function clientKeyResolver(trustedProxies) {
  const trusted = new BlockList();
  for (const entry of trustedProxies) {
    const [addr, prefix] = entry.split('/');
    const family = isIP(addr);
    if (!family) throw new Error(`TRUSTED_PROXIES noto'g'ri: ${entry}`);
    if (prefix === undefined) trusted.addAddress(addr, `ipv${family}`);
    else trusted.addSubnet(addr, Number(prefix), `ipv${family}`);
  }
  const isTrusted = (ip) => isIP(ip) !== 0 && trusted.check(ip, `ipv${isIP(ip)}`);

  return (req) => {
    let ip = plain(req.socket.remoteAddress);
    // O'ngdan chapga: oxirgi yozuvni bizning proksi qo'shgan, chapdagisini
    // mijoz o'zi yozib yuborishi mumkin.
    const hops = String(req.headers['x-forwarded-for'] ?? '').split(',').map(plain);
    while (isTrusted(ip) && hops.length) {
      const next = hops.pop();
      if (!isIP(next)) break;
      ip = next;
    }
    return limitKey(ip);
  };
}
