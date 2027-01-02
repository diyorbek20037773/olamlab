import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { EVENTS, LINKS, PEOPLE, QUESTIONS, SITE, isProfile } from './content.js';

const MAX_PHOTOS = 10; // Telegram albomi chegarasi
const CAPTION = 1024;
const MESSAGE = 4096;
const ADMIN = ['creator', 'administrator'];
const COMMANDS = ['hisobot', 'server', 'qoralama', 'savollar', 'otkaz', 'ochir', 'start', 'yordam', 'help'];
const byKey = (k) => {
  const x = k?.toLowerCase();
  return EVENTS.find((e) => e.key === x || e.names.includes(x));
};
const tagOf = (text) => EVENTS.find((e) => new RegExp(`#${e.key}\\b`, 'i').test(text ?? ''));

// Matndagi havolalarni egasiga ajratadi: [{ id, url }]. Egasi noaniq profilda id bo'lmaydi.
export function findLinks(text, sender = '') {
  const out = [];
  for (const line of text.split('\n')) {
    for (const raw of line.match(/(?:https?:\/\/|(?:www\.)?(?:linkedin|youtube|instagram)\.com\/)[^\s<>"')]+/gi) ?? []) {
      let u;
      let url;
      try {
        u = new URL(/^https?:/i.test(raw) ? raw : `https://${raw}`);
        url = `https://${u.hostname}${decodeURI(u.pathname)}`.replace(/[.,;]+$/, '');
      } catch {
        continue;
      }
      if (isProfile(u)) {
        const own = [url, line.replace(raw, ''), sender].map((s) => LINKS.filter((l) => l.member?.test(s))).find((l) => l.length === 1);
        out.push({ id: own?.[0].id, url });
      } else {
        const l = LINKS.find((x) => x.match?.(u));
        if (l) out.push({ id: l.id, url });
      }
    }
  }
  return out;
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const TAG = { bold: 'b', italic: 'i', underline: 'u' };

// Post matni HTML ko'rinishida saqlanadi. Guruhda qalin yoki kursiv yozilgani yo'qolmaydi.
// Teglar qator ichida yopiladi: uzun matn qatorlar bo'yicha bo'linganda buzilmaydi.
export function toHtml(text, entities = []) {
  let at = 0;
  return text.split('\n').map((line) => {
    const start = at;
    at += line.length + 1;
    const marks = entities.filter((e) => TAG[e.type]).map((e) => ({
      tag: TAG[e.type], from: Math.max(0, e.offset - start), to: Math.min(line.length, e.offset + e.length - start),
    })).filter((m) => m.from < m.to);
    const cuts = [...new Set([0, line.length, ...marks.flatMap((m) => [m.from, m.to])])].sort((a, b) => a - b);
    return cuts.slice(1).map((to, i) => {
      const on = marks.filter((m) => m.from <= cuts[i] && m.to >= to).map((m) => m.tag);
      return on.map((t) => `<${t}>`).join('') + esc(line.slice(cuts[i], to)) + on.reverse().map((t) => `</${t}>`).join('');
    }).join('');
  }).join('\n');
}
const visible = (html) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

export function split(text, max = MESSAGE) {
  const out = [];
  let rest = text;
  while (rest.length > max) {
    let at = rest.lastIndexOf('\n', max);
    if (at < max / 2) at = rest.lastIndexOf(' ', max);
    if (at < 1) at = max;
    out.push(rest.slice(0, at).trim());
    rest = rest.slice(at).trim();
  }
  return rest ? [...out, rest] : out;
}

// Faqat JPG/PNG. HEIC'ni brauzerlarning ko'pi ko'rsatmaydi.
function photoOf(m) {
  if (m.photo?.length) {
    const f = m.photo.at(-1);
    return { id: f.file_id, uid: f.file_unique_id, ext: 'jpg', size: f.file_size };
  }
  const d = m.document;
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png' }[d?.mime_type];
  return ext ? { id: d.file_id, uid: d.file_unique_id, ext, size: d.file_size } : null;
}

const ago = (sec, t) => {
  const m = Math.max(0, Math.round(t / 60_000 - sec / 60));
  return m < 60 ? `${m} daqiqa oldin` : m < 2880 ? `${Math.round(m / 60)} soat oldin` : `${Math.round(m / 1440)} kun oldin`;
};

// /server javobi. Ma'lumotni serverdagi qalqon.py yig'adi
export function serverReport(s, t) {
  if (!s?.ok) return "Server holati hali yig'ilmagan.";
  if (t / 1000 - s.at > 600) return `⚠️ Kuzatuv to'xtab qolgan, oxirgi ma'lumot ${ago(s.at, t)}.`;
  const { ok, backup: b, audit: a } = s;
  const line = (good, text) => `${good ? '🟢' : '🔴'} ${text}`;
  return [
    '🖥 Server holati\n',
    line(ok.site, 'Sayt va laboratoriya'),
    line(ok.api, 'API'),
    line(ok.bot, 'Bot'),
    s.domain ? line(ok.domain, `Domen: ${s.domain}`) : "⚪️ Domen hali ulanmagan",
    line(ok.mem && ok.disk, `Xotira ${s.mem}%, disk ${s.disk}% band`),
    s.uptime === null ? '' : `📈 Oxirgi ${s.days} kunda ${s.uptime}% vaqt ishladi`,
    '',
    b?.at ? line(b.ok, `Zaxira: ${ago(b.at, t)}${b.ok ? ', tiklab tekshirildi' : ', oxirgi urinish xato'}`) : "🔴 Zaxira yo'q",
    a?.at ? line(!a.problems.length, `Xavfsizlik: ${a.total} tekshiruvdan ${a.passed} tasi joyida (${ago(a.at, t)})`) : "⚪️ Xavfsizlik hali tekshirilmagan",
    ...(a?.problems ?? []).map((p) => `   • ${p}`),
    a?.banned ? `🛡 Bloklangan hujumchi manzillar: ${a.banned}` : '',
  ].filter((x, i) => x || i === 7).join('\n');
}

export function createBot({ tg, store, channel, now = () => new Date(), log = () => {} }) {
  const { state, feed, links } = store;
  const channelName = channel.replace('@', '').toLowerCase();
  let me;
  let touched = new Set(); // albomning har bir rasmiga emas, postga bitta javob

  const say = (text, extra = {}) => tg.call('sendMessage', { chat_id: state.group, text, link_preview_options: { is_disabled: true }, ...extra });

  async function isAdmin(userId) {
    try {
      return ADMIN.includes((await tg.call('getChatMember', { chat_id: channel, user_id: userId })).status);
    } catch {
      return false;
    }
  }

  const status = (e) => {
    const p = store.post(e.key);
    if (p.published?.ids) return 'published';
    if (state.skipped.includes(e.key)) return 'skipped';
    if (p.published) return 'sending';
    return p.text && p.photos.length ? 'ready' : 'open';
  };
  const openQuestions = () => QUESTIONS.filter((q) => !state.answers[q.id]);

  // ---------- Savollar ----------
  async function askEvent(e) {
    const p = store.post(e.key);
    const need = [!p.text && 'matn', !p.photos.length && 'rasmlar'].filter(Boolean).join(' va ');
    const m = await say(`📌 ${e.title}: ${need} kerak. Shu xabarga javob qilib yuboring.`);
    state.asked[m.message_id] = `event:${e.key}`;
  }

  const tag = (who) => [who].flat().map((w) => store.members()[w]).filter(Boolean).join(' ');
  const missingLinks = () => LINKS.filter((l) => !links[l.id] && !state.skipped.includes(l.id));
  async function askLinks() {
    state.linksAsked = true;
    const of = (who, key) => [who].flat().includes(key);
    for (const [key, name] of Object.entries(PEOPLE)) {
      const need = [
        ...missingLinks().filter((l) => of(l.who ?? l.id, key)).map((l) => (l.member ? `${l.label} havolasi` : `${l.label} (shaxsiy profil emas). Hali ochilmagan bo'lsa, oching yoki «/otkaz ${l.id}» deb yozing`)),
        ...EVENTS.filter((e) => of(e.who, key) && status(e) === 'open').map((e) => `${e.title}: matn va rasm`),
        ...openQuestions().filter((q) => q.id === 'logo' && of(q.who, key)).map((q) => q.text),
      ];
      if (!need.length) continue;
      // Bildirishnoma aniq kelishi uchun: har kimga alohida xabar, ID bo'yicha tag, oxirgi xabariga javob
      const { id, last } = state.people?.[key] ?? {};
      const user = store.members()[key] ?? '';
      const head = `🔔 ${id ? `<a href="tg://user?id=${id}">${name}</a> ` : `<b>${name}</b> `}${user}`.trim();
      // Shaxsiy profil bilan loyiha sahifasi adashtirilmasin: olingani aytib qo'yiladi
      const have = links[key] ? '✅ Shaxsiy LinkedIn profilingiz olingan, qayta yuborish shart emas.\n\n' : '';
      await say(`${head}, sizdan kerak:\n\n${have}${need.map((x, i) => `${i + 1}. ${esc(x)}`).join('\n')}\n\nShu guruhga yuboring.`, {
        parse_mode: 'HTML', ...(last ? { reply_parameters: { message_id: last, allow_sending_without_reply: true } } : {}),
      });
    }
  }

  async function askNext() {
    const waiting = new Set(Object.values(state.asked));
    const open = openQuestions();
    if (!open.length || waiting.has(`q:${open[0].id}`)) return;
    const m = await say(`❓ ${tag(open[0].who)} ${open[0].text}\nShu xabarga javob qilib yozing.`);
    state.asked[m.message_id] = `q:${open[0].id}`;
  }

  function report() {
    const label = {
      published: '✅ chiqdi',
      sending: '⚠️ yuborish uzilgan, kanalni tekshiring',
      skipped: "➖ o'tkazib yuborildi",
      ready: '🟡 tayyor, tasdiq kutyapti',
    };
    const lines = EVENTS.map((e) => {
      const p = store.post(e.key);
      return `${e.title}: ${label[status(e)] ?? `🔴 ${p.text ? 'matn bor' : "matn yo'q"}, ${p.photos.length} ta rasm`}`;
    });
    const q = openQuestions();
    const need = [...missingLinks().map((l) => `• ${l.label}`), ...q.map((x) => `• ${x.text}`)];
    return `📊 Holat\n\n${lines.join('\n')}${need.length ? `\n\nKerak:\n${need.join('\n')}` : ''}`;
  }

  // ---------- Qoralama va kanal ----------
  const hash = (p) => crypto.createHash('sha256')
    .update(p.text)
    .update(p.photos.slice(0, MAX_PHOTOS).map((f) => `${path.basename(f)}:${fs.statSync(f).size}`).join())
    .digest('hex').slice(0, 12);

  async function sendPost(chat, p) {
    const photos = p.photos.slice(0, MAX_PHOTOS);
    const caption = visible(p.text).length <= CAPTION ? p.text : undefined;
    const blob = (f) => new Blob([fs.readFileSync(f)]);
    const form = new FormData();
    form.set('chat_id', String(chat));
    const sent = [];
    if (photos.length === 1) {
      form.set('photo', blob(photos[0]), 'photo.jpg');
      if (caption) {
        form.set('caption', caption);
        form.set('parse_mode', 'HTML');
      }
      sent.push(await tg.call('sendPhoto', form, { timeout: 120_000 }));
    } else {
      form.set('media', JSON.stringify(photos.map((_, i) => ({ type: 'photo', media: `attach://p${i}`, ...(i === 0 && caption ? { caption, parse_mode: 'HTML' } : {}) }))));
      photos.forEach((f, i) => form.set(`p${i}`, blob(f), `p${i}.jpg`));
      sent.push(...await tg.call('sendMediaGroup', form, { timeout: 120_000 }));
    }
    if (!caption) for (const part of split(p.text)) sent.push(await tg.call('sendMessage', { chat_id: chat, text: part, parse_mode: 'HTML' }));
    return sent;
  }

  async function preview(key) {
    const e = byKey(key);
    const p = store.post(key);
    if (status(e) === 'published') return say(`${e.title}: kanalda bor.`);
    if (!p.text || !p.photos.length) return askEvent(e);
    const sent = await sendPost(state.group, p);
    const extra = p.photos.length > MAX_PHOTOS ? ` ${p.photos.length} ta rasmdan dastlabki ${MAX_PHOTOS} tasi chiqadi.` : '';
    const m = await say(`👆 Qoralama: ${e.title}.${extra}\n\nMatnni almashtirish: shu xabarga javob qilib yangi matnni yuboring.\nRasm qo'shish: javob qilib rasm yuboring.\nTugmani faqat kanal adminlari bosa oladi.`, {
      reply_markup: { inline_keyboard: [[{ text: '✅ Kanal va saytga chiqarish', callback_data: `pub:${key}:${hash(p)}` }]] },
    });
    for (const id of [...sent.map((x) => x.message_id), m.message_id]) state.drafts[id] = key;
    state.shown = { ...state.shown, [key]: hash(p) };
  }

  async function publish(key, wanted, { showNext = true } = {}) {
    const e = byKey(key);
    const p = store.post(key);
    if (p.published) return 'Bu post allaqachon yuborilgan';
    if (!p.text || !p.photos.length) return "Matn yoki rasm yo'q";
    if (hash(p) !== wanted) return "Qoralama o'zgargan, /qoralama bilan qayta ko'ring";
    const before = EVENTS.slice(0, EVENTS.indexOf(e)).filter((x) => !['published', 'skipped'].includes(status(x)));
    if (before.length) return `Vaqt tartibi: avval ${before.map((x) => x.title).join(', ')}`;
    // Oldindan belgilanadi: aloqa uzilib qolsa ham post ikki marta chiqmaydi
    store.setPublished(key, { startedAt: now().toISOString() });
    let sent;
    try {
      sent = await sendPost(channel, p);
    } catch (err) {
      if (err.code) store.setPublished(key, null); // Telegram aniq rad etdi
      throw err;
    }
    store.setPublished(key, { ids: sent.map((m) => m.message_id), at: now().toISOString() });
    await toSite(sent, key);
    await say(`✅ Chiqdi: https://t.me/${channelName}/${sent[0].message_id}`);
    const next = EVENTS.find((x) => status(x) === 'ready');
    if (next && showNext) await preview(next.key);
    return 'Chiqdi';
  }

  // posts/<kalit>/edit fayli bo'lsa: chiqqan postning matni text.txt dagi bilan almashtiriladi.
  // Fayl ichida xabar raqamlari yozilgan bo'lsa, o'sha rasmlar kanaldan va saytdan olinadi
  async function editPublished() {
    for (const { key, drop } of store.edits()) {
      const { text, published } = store.post(key);
      if (published?.ids) {
        try {
          const m = await tg.call('editMessageCaption', { chat_id: channel, message_id: published.ids[0], caption: text, parse_mode: 'HTML' });
          await toSite([m], key);
          const extra = drop.filter((id) => published.ids.slice(1).includes(id));
          if (extra.length) {
            await tg.call('deleteMessages', { chat_id: channel, message_ids: extra });
            store.setPublished(key, { ...published, ids: published.ids.filter((id) => !extra.includes(id)) });
            const item = feed.items.find((i) => i.ids.includes(published.ids[0]));
            item.ids = item.ids.filter((id) => !extra.includes(id));
            item.photos = item.photos.filter((f) => !extra.some((id) => f === `photos/${id}.jpg`));
            store.saveFeed();
            extra.forEach((id) => store.removePublicPhoto(`${id}.jpg`));
          }
          log({ msg: 'post tahrirlandi', key, olindi: extra.length });
        } catch (e) {
          if (!e.code) throw e;
          log({ msg: 'post tahrirlanmadi', key, error: e.message });
        }
      }
      store.editDone(key);
    }
  }

  // ---------- Kanal → sayt ----------
  // Rasm kanaldagi nusxadan olinadi: Telegram uni qayta siqqan, asl fayldagi GPS saytga tushmaydi.
  async function toSite(messages, key) {
    let last;
    for (const m of messages) {
      const text = (m.text ?? m.caption ?? '').trim();
      const photo = m.photo?.at(-1);
      if (!text && !photo) continue;
      let item = feed.items.find((i) => i.ids.includes(m.message_id) || (m.media_group_id && i.group === m.media_group_id)) ?? (key && last);
      if (!item) {
        item = { id: m.message_id, ids: [], group: m.media_group_id, key, date: m.date, text: '', photos: [], url: `https://t.me/${channelName}/${m.message_id}` };
        feed.items.push(item);
      }
      last = item;
      const isNew = !item.ids.includes(m.message_id);
      if (isNew) item.ids.push(m.message_id);
      if (text) item.text = key && item.text && isNew ? `${item.text}\n\n${text}` : text;
      if (photo) {
        const rel = store.savePublicPhoto(m.message_id, await tg.download(photo.file_id));
        if (!item.photos.includes(rel)) item.photos.push(rel);
      }
    }
    store.saveFeed();
  }

  // ---------- Guruh ----------
  async function addTo(key, messages, { replace = false } = {}) {
    if (store.post(key).published) return say(`${byKey(key).title}: post allaqachon chiqqan.`);
    for (const m of messages) {
      const text = toHtml(m.text ?? m.caption ?? '', m.entities ?? m.caption_entities).replace(/^\/\w+(@\w+)?\s*/, '').replace(new RegExp(`#${key}\\b`, 'gi'), '').trim();
      if (text) {
        const old = store.post(key).text;
        if (replace || !old) store.setText(key, text);
        else if (!old.includes(text)) store.setText(key, `${old}\n\n${text}`);
      }
      const ph = photoOf(m);
      if (ph?.size > 10_000_000) await say('Rasm 10 MB dan katta. Fayl emas, oddiy rasm qilib yuboring.');
      else if (ph) store.addPhoto(key, ph.uid, await tg.download(ph.id), ph.ext);
      else if (m.document) await say(`«${m.document.file_name ?? 'fayl'}» JPG yoki PNG emas. Uni fayl emas, oddiy rasm qilib yuboring.`);
      touched.add(key);
    }
  }

  const albumOf = (m) => {
    if (!m.media_group_id) return [m];
    const rows = store.readInbox().filter((r) => r.album === m.media_group_id && r.raw).map((r) => r.raw);
    return rows.length ? rows : [m];
  };

  async function command(m, name, arg) {
    if (name === 'hisobot') return say(report());
    if (name === 'server') return say(serverReport(store.server(), now().getTime()));
    if (name === 'qoralama') {
      const key = byKey(arg)?.key ?? EVENTS.find((e) => status(e) === 'ready')?.key;
      return key ? preview(key) : say(`Tayyor qoralama yo'q.\n\n${report()}`);
    }
    if (name === 'savollar') {
      for (const e of EVENTS.filter((x) => status(x) === 'open')) await askEvent(e);
      await askLinks();
      for (const [id, v] of Object.entries(state.asked)) if (v.startsWith('q:')) delete state.asked[id];
      return askNext();
    }
    if (byKey(name)) {
      const { key } = byKey(name);
      const target = m.reply_to_message;
      // Botning o'z savoli material emas
      if (target?.from?.id === me.id) return say(`Bu mening xabarim. Rasm yoki matnning o'ziga javob qilib /${key} yozing.`);
      if (target) return addTo(key, albumOf(target));
      // «/Grand Final» deb yozilganda «Final» post matni emas
      const rest = (m.text ?? m.caption).replace(/^\/\S+\s*/, '');
      if (!photoOf(m) && rest.length < 20) return say(`Rasm yoki matnga javob qilib /${key} yozing.`);
      return addTo(key, [m]);
    }
    if (name === 'otkaz' || name === 'ochir') {
      // A'zo faqat o'zidan so'ralgan havolani to'xtata oladi, qolgani adminlar ishi
      const nick = `@${m.from?.username ?? ''}`.toLowerCase();
      const link = name === 'otkaz' && LINKS.find((l) => l.id === arg?.toLowerCase());
      const own = link && store.members()[link.who ?? link.id]?.toLowerCase() === nick;
      if (!own && !await isAdmin(m.from?.id)) return say('Bu buyruq faqat kanal adminlari uchun.');
      if (name === 'otkaz') {
        const e = byKey(arg) ?? LINKS.filter((l) => l.id === arg?.toLowerCase()).map((l) => ({ key: l.id, title: l.label }))[0];
        if (!e) return say(`Masalan: /otkaz ${EVENTS[0].key}`);
        if (!state.skipped.includes(e.key)) state.skipped.push(e.key);
        return say(`${e.title}: o'tkazib yuborildi.`);
      }
      const id = Number(arg?.match(/(\d+)\/?$/)?.[1]);
      const i = feed.items.findIndex((x) => x.ids.includes(id));
      if (i < 0) return say(`Masalan: /ochir https://t.me/${channelName}/12 (postni saytdan oladi)`);
      const [gone] = feed.items.splice(i, 1);
      store.saveFeed();
      gone.photos.forEach(store.removePublicPhoto);
      return say('Saytdan olindi. Kanaldagi post joyida.');
    }
    if (['start', 'yordam', 'help'].includes(name)) {
      return say(`Post uchun material va loyiha ma'lumotlarini yig'aman.\n\n/hisobot: nima bor, nima yetishmaydi\n/server: sayt, zaxira va xavfsizlik holati\n/savollar: savollarni qayta berish\n/qoralama: tayyor postni ko'rish va chiqarish\n\nGuruhdagi rasm yoki matnni postga biriktirish uchun unga javob qilib yozing:\n${EVENTS.map((e) => `/${e.key}: ${e.title}`).join('\n')}\n\nKanaldagi eski postni saytga qo'shish: uni shu guruhga ulashing (forward).\n\nGuruhdagi xabarlarni loyiha ishi uchun saqlayman.`);
    }
  }

  async function onGroup(m) {
    const origin = m.forward_origin;
    if (origin?.type === 'channel' && origin.chat.username?.toLowerCase() === channelName) {
      const before = feed.items.length;
      await toSite([{ ...m, message_id: origin.message_id, date: origin.date }]);
      if (feed.items.length > before) await say("Kanal posti saytga qo'shildi.");
      return;
    }
    const nick = m.from?.username?.toLowerCase();
    const person = nick && Object.entries(store.members()).find(([, u]) => u.slice(1).toLowerCase() === nick)?.[0];
    if (person) state.people = { ...state.people, [person]: { id: m.from.id, last: m.message_id } };

    const text = m.text ?? m.caption ?? '';
    const file = m.document ?? m.video ?? m.voice ?? m.audio;
    if (text || m.photo || file) {
      store.inbox({
        id: m.message_id,
        date: new Date(m.date * 1000).toISOString(),
        from: m.from?.first_name,
        text,
        reply_to: m.reply_to_message?.message_id,
        album: m.media_group_id,
        file: file && { name: file.file_name, type: file.mime_type, size: file.file_size },
        raw: photoOf(m) ? { message_id: m.message_id, caption: m.caption, caption_entities: m.caption_entities, photo: m.photo, document: m.document } : undefined,
      });
    }

    const cmd = text.match(/^\/(\w+)(?:@(\w+))?(?:\s+(\S+))?/);
    if (cmd) {
      if (cmd[2] && cmd[2].toLowerCase() !== me.username.toLowerCase()) return;
      const name = cmd[1].toLowerCase();
      // «/National AI Hakathon: Navoiy» kabi erkin yozilgani ham tushuniladi
      const loose = !COMMANDS.includes(name) && !byKey(name) && m.reply_to_message
        && EVENTS.find((e) => [e.key, ...e.names].some((n) => text.toLowerCase().includes(n)));
      return command(m, loose ? loose.key : name, cmd[3]);
    }

    // «@olamlabbot sayt linki qani?», «@olamlabbot hisobot»
    if (text.toLowerCase().includes(`@${me.username.toLowerCase()}`)) {
      const reply = { reply_parameters: { message_id: m.message_id } };
      if (/server|xavfsizlik|zaxira|backup/i.test(text)) return say(serverReport(store.server(), now().getTime()), reply);
      if (/hisobot|holat/i.test(text)) return say(report(), reply);
      if (/sayt|link|havola|kanal|github|lab\b/i.test(text)) {
        return say(`🌐 <a href="${SITE}">OlamLab sayti</a>\n🔬 <a href="${SITE}/lab/">3D laboratoriya</a>\n📢 <a href="https://t.me/${channelName}">Telegram kanal</a>`, { ...reply, parse_mode: 'HTML' });
      }
      return say('Yozib oldim. Nimalar qila olishim: /yordam', reply);
    }

    const found = findLinks(text, m.from?.first_name);
    if (found.length) {
      for (const f of found) if (f.id) links[f.id] = f.url;
      store.saveLinks();
      const left = missingLinks().map((l) => l.label);
      await say(`✔️ ${found.map((f) => LINKS.find((l) => l.id === f.id)?.label ?? `${f.url} kimniki? Ismi bilan qayta yuboring`).join(', ')}\n${left.length ? `Qoldi: ${left.join(', ')}` : 'Hamma havola bor.'}`);
      if (!m.photo && !m.document) return;
    }

    const reply = m.reply_to_message?.message_id;
    if (state.drafts[reply]) return addTo(state.drafts[reply], [m], { replace: true });
    // #logo kabi belgi: savolga javob qilinmasa ham javob hisoblanadi
    const tagged = QUESTIONS.find((q) => new RegExp(`#${q.id}\\b`, 'i').test(text));
    const asked = tagged ? `q:${tagged.id}` : state.asked[reply];
    if (asked?.startsWith('event:')) return addTo(asked.slice(6), [m]);
    if (asked?.startsWith('q:') && (text || m.photo || file)) {
      const id = asked.slice(2);
      const first = !state.answers[id];
      (state.answers[id] ??= []).push({ from: m.from?.first_name, text, file: photoOf(m)?.id ?? m.document?.file_id, at: now().toISOString() });
      if (first) {
        await say('✔️ Yozib oldim.', { reply_parameters: { message_id: m.message_id } });
        await askNext();
      }
      return;
    }

    // #navoiy kabi belgi. Albomda izoh faqat bitta rasmda bo'ladi, qolganlari o'shanga ergashadi
    const event = tagOf(text) ?? (m.media_group_id && tagOf(store.readInbox().find((r) => r.album === m.media_group_id && tagOf(r.text))?.text));
    if (event) return addTo(event.key, tagOf(text) ? albumOf(m).map((x) => (x.message_id === m.message_id ? m : x)) : [m]);
  }

  // Botni istalgan odam o'z guruhiga qo'shishi mumkin. Faqat kanal admini bor guruhga ulanadi.
  async function bind(chat, from) {
    if (!from || !await isAdmin(from.id)) return;
    state.group = chat.id;
    store.save();
    log({ msg: 'guruh ulandi' });
    await say("Salom! Men OlamLab yordamchisiman. Post, havola va loyiha ma'lumotlarini yig'aman. Guruhdagi xabarlarni shu ish uchun saqlayman. Buyruqlar: /yordam");
    for (const e of EVENTS.filter((x) => status(x) === 'open')) await askEvent(e);
    await askLinks();
    await askNext();
  }

  async function handle(u) {
    const post = u.channel_post ?? u.edited_channel_post;
    if (post) {
      if (post.chat.username?.toLowerCase() !== channelName) return;
      if (u.channel_post && feed.items.some((i) => i.ids.includes(post.message_id))) return; // o'zimiz chiqargan
      return toSite([post]);
    }
    if (u.callback_query) {
      const q = u.callback_query;
      const [, key, h] = q.data?.match(/^pub:(\w+):(\w+)$/) ?? [];
      if (!byKey(key) || q.message?.chat.id !== state.group) return;
      const answer = (text) => tg.call('answerCallbackQuery', { callback_query_id: q.id, text: text.slice(0, 190), show_alert: true }).catch(() => {});
      if (!await isAdmin(q.from.id)) return answer('Faqat kanal adminlari chiqara oladi');
      return answer(await publish(key, h));
    }
    const m = u.message ?? u.my_chat_member;
    if (!m || !['group', 'supergroup'].includes(m.chat.type)) return;
    if (m.migrate_to_chat_id) {
      if (m.chat.id === state.group) state.group = m.migrate_to_chat_id;
      return;
    }
    const removed = u.my_chat_member && !['member', ...ADMIN].includes(m.new_chat_member.status);
    if (!state.group && !removed) await bind(m.chat, m.from);
    if (u.message && m.chat.id === state.group) await onGroup(m);
  }

  return {
    async init() {
      me = await tg.call('getMe');
      return me;
    },

    // Ishga tushganda: navbatdagi tayyor post hali ko'rsatilmagan bo'lsa, guruhga chiqaradi
    async resume() {
      if (!state.group) return;
      const next = EVENTS.find((e) => !['published', 'skipped'].includes(status(e)));
      if (next && status(next) === 'ready' && state.shown?.[next.key] !== hash(store.post(next.key))) await preview(next.key);
      if (!state.linksAsked) await askLinks();
      await askNext();
      store.save();
    },

    async sendReports() {
      await editPublished();
      if (!state.group) return;
      const queue = store.takePublish();
      for (const { key } of EVENTS.filter((e) => queue.includes(e.key))) {
        const result = await publish(key, hash(store.post(key)), { showNext: false });
        log({ msg: 'buyurtma post', key, result });
      }
      for (const r of store.outbox()) {
        for (const part of split(r.text)) {
          try {
            await say(part, r.html ? { parse_mode: 'HTML' } : {});
          } catch (e) {
            // Belgilash xato bo'lsa, hisobot navbatda qolib ketmasin: oddiy matn bo'lib boradi
            if (e.code !== 400) throw e;
            await say(part.replace(/<[^>]+>/g, ''));
          }
        }
        r.done();
      }
    },

    async batch(updates) {
      touched = new Set();
      for (const u of updates) {
        try {
          await handle(u);
        } catch (e) {
          log({ msg: 'xato', error: e.message });
        }
        state.offset = u.update_id + 1;
        store.save();
      }
      for (const key of touched) {
        const p = store.post(key);
        const rest = p.text && p.photos.length ? `Ko'rish va chiqarish: /qoralama ${key}` : `Yana kerak: ${p.text ? 'rasm' : 'matn'}.`;
        await say(`✔️ ${byKey(key).title}: ${p.text ? 'matn bor' : "matn yo'q"}, ${p.photos.length} ta rasm. ${rest}`)
          .catch((e) => log({ msg: 'xato', error: e.message }));
      }
    },

    // Kuniga ko'pi bilan bitta eslatma, Toshkent vaqti bilan 10:00-20:00, faqat yetishmagan narsa bo'lsa
    async remind() {
      if (!state.group) return;
      const t = new Date(now().getTime() + 5 * 3600_000).toISOString();
      const day = t.slice(0, 10);
      const hour = Number(t.slice(11, 13));
      const firstDay = state.lastReminder === null;
      if (state.lastReminder === day || (!firstDay && (hour < 10 || hour >= 20))) return;
      state.lastReminder = day;
      store.save();
      if (!firstDay && (EVENTS.some((e) => ['open', 'ready'].includes(status(e))) || openQuestions().length || missingLinks().length)) {
        await say(report());
        await askLinks();
      }
    },
  };
}
