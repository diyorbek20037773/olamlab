import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createBot, findLinks, serverReport, split, toHtml } from '../src/bot.js';
import { createStore } from '../src/store.js';
import { createTelegram } from '../src/telegram.js';
import { EVENTS, QUESTIONS } from '../src/content.js';

const GROUP = { id: -5, type: 'group' };
const CHANNEL = { id: -100, type: 'channel', username: 'OlamLab' };
const ADMIN = { id: 1, first_name: 'Admin' };
const USER = { id: 2, first_name: 'Azo' };

function setup(t, { fail } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'olamlab-bot-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const calls = [];
  let mid = 1000;
  let uid = 1;
  let clock = new Date('2026-12-29T06:00:00Z');
  const tg = {
    async call(method, body) {
      const b = body instanceof FormData ? Object.fromEntries(body) : body ?? {};
      calls.push({ method, ...b });
      const err = fail?.(method, b);
      if (err) throw err;
      const chat = b.chat_id === '@OlamLab' ? CHANNEL : GROUP;
      const msg = (x) => ({ message_id: ++mid, date: 1_798_500_000, chat, ...x });
      if (method === 'getMe') return { id: 9, username: 'olamlabbot' };
      if (method === 'getChatMember') return { status: b.user_id === 1 ? 'administrator' : 'left' };
      if (method === 'sendMessage') return msg({ text: b.text });
      if (method === 'sendPhoto') return msg({ caption: b.caption, photo: [{ file_id: 'ch' }] });
      if (method === 'editMessageCaption') return { ...msg({ caption: b.caption }), message_id: b.message_id };
      if (method === 'sendMediaGroup') return JSON.parse(b.media).map((m) => msg({ caption: m.caption, media_group_id: 'pub', photo: [{ file_id: 'ch' }] }));
      return true;
    },
    download: async (id) => Buffer.from(`rasm-${id}`),
  };
  const store = createStore(dir);
  const bot = createBot({ tg, store, channel: '@OlamLab', now: () => clock });
  const send = (...u) => bot.batch(u.map((x) => ({ update_id: uid++, ...x })));
  const msg = (x, from = USER) => ({ message: { message_id: ++mid, date: 1_798_500_000, chat: GROUP, from, ...x } });
  const photo = (id, x = {}) => ({ photo: [{ file_id: id, file_unique_id: id, file_size: 10 }], ...x });
  const texts = () => calls.filter((c) => c.method === 'sendMessage').map((c) => c.text);
  const askedId = (v) => ({ reply_to_message: { message_id: Number(Object.entries(store.state.asked).find(([, x]) => x === v)[0]) } });
  const press = (key, from = ADMIN) => {
    const data = calls.filter((c) => c.reply_markup).at(-1).reply_markup.inline_keyboard[0][0].callback_data;
    assert.ok(data.startsWith(`pub:${key}:`));
    return send({ callback_query: { id: 'q', from, data, message: { chat: GROUP } } });
  };
  const toChannel = () => calls.filter((c) => c.chat_id === '@OlamLab' && c.method.startsWith('send'));
  const start = async () => { await bot.init(); await send(msg({ text: 'salom' }, ADMIN)); };
  const fill = async (key) => { await send(msg({ text: `${key} matni`, ...askedId(`event:${key}`) }), msg(photo(key, askedId(`event:${key}`)))); };
  return { dir, store, bot, calls, send, msg, photo, texts, askedId, press, toChannel, start, fill, setNow: (d) => { clock = new Date(d); } };
}

test("begona guruhga ulanmaydi, kanal admini bor guruhga ulanadi", async (t) => {
  const s = setup(t);
  await s.bot.init();
  await s.send(s.msg({ text: 'salom' }, USER));
  assert.equal(s.store.state.group, null);
  assert.equal(s.texts().length, 0);
  await s.send(s.msg({ text: 'salom' }, ADMIN));
  assert.equal(s.store.state.group, GROUP.id);
  assert.equal(Object.values(s.store.state.asked).filter((v) => v.startsWith('event:')).length, EVENTS.length);
  // Ulangandan keyin boshqa guruh e'tiborsiz
  await s.send({ message: { message_id: 1, date: 1, chat: { id: -77, type: 'group' }, from: ADMIN, text: 'begona' } });
  assert.ok(!fs.readFileSync(path.join(s.dir, 'inbox.jsonl'), 'utf8').includes('begona'));
});

test('savolga javob saqlanadi va keyingi savol beriladi', async (t) => {
  const s = setup(t);
  await s.start();
  await s.send(s.msg({ text: 'Ha, shunday', ...s.askedId(`q:${QUESTIONS[0].id}`) }));
  assert.equal(s.store.state.answers[QUESTIONS[0].id][0].text, 'Ha, shunday');
  assert.ok(s.texts().at(-1).includes(QUESTIONS[1].text));
});

test("material yig'iladi: javob, hashtag, buyruq; albom to'liq tushadi, takror yo'q", async (t) => {
  const s = setup(t);
  await s.start();
  await s.fill('edtech');
  assert.equal(s.store.post('edtech').text, 'edtech matni');
  assert.equal(s.store.post('edtech').photos.length, 1);

  const alb = { media_group_id: 'A' };
  await s.send(s.msg(s.photo('a1', alb)), s.msg(s.photo('a2', { ...alb, caption: '#navoiy Birinchi joy' })), s.msg(s.photo('a3', alb)));
  assert.equal(s.store.post('navoiy').photos.length, 3);
  assert.equal(s.store.post('navoiy').text, 'Birinchi joy');

  const b1 = s.msg(s.photo('b1', { media_group_id: 'B' }));
  await s.send(b1, s.msg(s.photo('b2', { media_group_id: 'B', caption: 'Safar' })));
  await s.send(s.msg({ text: '/xitoy@olamlabbot', reply_to_message: b1.message }));
  assert.equal(s.store.post('xitoy').photos.length, 2);
  assert.equal(s.store.post('xitoy').text, 'Safar');
  await s.send(s.msg({ text: '/xitoy', reply_to_message: b1.message }));
  assert.equal(s.store.post('xitoy').photos.length, 2);
  // Boshqa botga yozilgan buyruqqa tegmaydi
  const n = s.texts().length;
  await s.send(s.msg({ text: '/hisobot@boshqabot' }));
  assert.equal(s.texts().length, n);
});

test('faqat admin chiqaradi, vaqt tartibi saqlanadi, ikki marta chiqmaydi, saytga tushadi', async (t) => {
  const s = setup(t);
  await s.start();
  await s.fill('navoiy');
  await s.send(s.msg({ text: '/qoralama navoiy' }));
  await s.press('navoiy');
  assert.equal(s.toChannel().length, 0, 'edtech hali chiqmagan');

  await s.fill('edtech');
  await s.send(s.msg({ text: '/qoralama edtech' }));
  await s.press('edtech', USER);
  assert.equal(s.toChannel().length, 0, 'admin emas');
  const data = s.calls.filter((c) => c.reply_markup).at(-1).reply_markup.inline_keyboard[0][0].callback_data;
  await s.press('edtech');
  assert.equal(s.toChannel().length, 1);
  await s.send({ callback_query: { id: 'q', from: ADMIN, data, message: { chat: GROUP } } });
  assert.equal(s.toChannel().length, 1, 'ikkinchi bosish');

  // Keyingi tayyor post qoralamasi o'zi ko'rsatiladi
  await s.press('navoiy');
  assert.equal(s.toChannel().length, 2);
  const feed = JSON.parse(fs.readFileSync(path.join(s.dir, 'public/feed.json'), 'utf8'));
  assert.deepEqual(feed.items.map((i) => i.key).sort(), ['edtech', 'navoiy']);
  for (const i of feed.items) for (const f of i.photos) assert.ok(fs.existsSync(path.join(s.dir, 'public', f)));
  // Telegram shu postni qaytarib yuborsa, takror qo'shilmaydi
  const own = feed.items[0];
  await s.send({ channel_post: { message_id: own.id, date: 1, chat: CHANNEL, text: 'x' } });
  assert.equal(s.store.feed.items.length, 2);
});

test("ko'rilgandan keyin o'zgargan qoralama chiqmaydi", async (t) => {
  const s = setup(t);
  await s.start();
  await s.fill('edtech');
  await s.send(s.msg({ text: '/qoralama edtech' }));
  const draft = Number(Object.keys(s.store.state.drafts).at(-1));
  await s.send(s.msg({ text: 'yangi matn', reply_to_message: { message_id: draft } }));
  assert.equal(s.store.post('edtech').text, 'yangi matn');
  await s.press('edtech');
  assert.equal(s.toChannel().length, 0);
});

test("aloqa uzilsa qayta yubormaydi, Telegram rad etsa qayta urinish mumkin", async (t) => {
  let err = new Error('tarmoq');
  const s = setup(t, { fail: (m, b) => (b.chat_id === '@OlamLab' && m === 'sendPhoto' ? err : null) });
  await s.start();
  await s.fill('edtech');
  await s.send(s.msg({ text: '/qoralama edtech' }));
  err = Object.assign(new Error('400'), { code: 400 });
  await s.press('edtech');
  assert.equal(s.store.post('edtech').published, null);
  err = new Error('tarmoq');
  await s.press('edtech');
  await s.press('edtech');
  assert.equal(s.toChannel().length, 2, 'uzilishdan keyin qayta yuborilmadi');
});

test("uzun matn albomdan keyin alohida ketadi, saytda bitta post", async (t) => {
  const s = setup(t);
  await s.start();
  const long = 'Uzun gap. '.repeat(500).trim();
  await s.send(s.msg({ text: long, ...s.askedId('event:edtech') }), s.msg(s.photo('1', s.askedId('event:edtech'))), s.msg(s.photo('2', s.askedId('event:edtech'))));
  await s.send(s.msg({ text: '/qoralama' }));
  await s.press('edtech');
  assert.deepEqual(s.toChannel().map((c) => c.method), ['sendMediaGroup', 'sendMessage', 'sendMessage']);
  assert.equal(s.store.feed.items.length, 1);
  assert.equal(s.store.feed.items[0].photos.length, 2);
  assert.ok(split(long).every((x) => x.length <= 4096));
});

test("kanaldagi post, tahrir, forward va o'chirish", async (t) => {
  const s = setup(t);
  await s.start();
  const post = (id, x) => ({ message_id: id, date: id, chat: CHANNEL, ...x });
  await s.send({ channel_post: post(10, s.photo('p', { media_group_id: 'g', caption: 'Eski' })) }, { channel_post: post(11, s.photo('q', { media_group_id: 'g' })) });
  assert.equal(s.store.feed.items.length, 1);
  assert.equal(s.store.feed.items[0].photos.length, 2);
  await s.send({ edited_channel_post: post(10, s.photo('p', { media_group_id: 'g', caption: 'Yangi' })) });
  assert.equal(s.store.feed.items[0].text, 'Yangi');
  await s.send({ channel_post: { ...post(5, { text: 'begona kanal' }), chat: { ...CHANNEL, username: 'boshqa' } } });
  await s.send(s.msg({ text: 'Ideaton', forward_origin: { type: 'channel', chat: CHANNEL, message_id: 2, date: 2 } }));
  assert.equal(s.store.feed.items.length, 2);
  assert.equal(s.store.feed.items[1].url, 'https://t.me/olamlab/2');
  await s.send(s.msg({ text: '/ochir https://t.me/OlamLab/11' }, USER));
  assert.equal(s.store.feed.items.length, 2);
  await s.send(s.msg({ text: '/ochir https://t.me/OlamLab/11' }, ADMIN));
  assert.equal(s.store.feed.items.length, 1);
  assert.equal(fs.readdirSync(path.join(s.dir, 'public/photos')).length, 0);
});

test("havola egasi: havoladan, qatordan, yuboruvchidan; noaniq bo'lsa taxmin qilinmaydi", async (t) => {
  assert.deepEqual(findLinks('https://www.linkedin.com/in/umid-niyozov?x=1'), [{ id: 'umidjon', url: 'https://www.linkedin.com/in/umid-niyozov' }]);
  assert.deepEqual(findLinks('Shahzoda: linkedin.com/in/abc\nDiyor: https://linkedin.com/in/zzz').map((x) => x.id), ['shahzoda', 'diyor']);
  assert.equal(findLinks('https://linkedin.com/in/abc', 'Шахзода')[0].id, 'shahzoda');
  assert.equal(findLinks('https://linkedin.com/in/abc', 'Diyorbek')[0].id, undefined);
  assert.deepEqual(findLinks('https://linkedin.com/company/olamlab https://youtube.com/@olamlab https://instagram.com/olamlab').map((x) => x.id), ['linkedin', 'youtube', 'instagram']);
  assert.deepEqual(findLinks('https://linkedin.com.evil.uz/in/umid https://youtube.com/watch?v=1 javascript:alert(1)'), []);
  const s = setup(t);
  await s.start();
  await s.send(s.msg({ text: 'https://youtube.com/@olamlab' }));
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(s.dir, 'public/links.json'), 'utf8')), { youtube: 'https://youtube.com/@olamlab' });
});

test("«/Grand Final» tushuniladi, botning o'z savoli materialga tushmaydi", async (t) => {
  const s = setup(t);
  await s.start();
  await s.send(s.msg({ text: '/EdTech', reply_to_message: { message_id: 5, from: { id: 9 }, text: 'bot savoli' } }));
  assert.equal(s.store.post('edtech').text, '');
  await s.send(s.msg({ text: '/Grand Final' }));
  assert.equal(s.store.post('grand_final').text, '');
  await s.send(s.msg({ text: '/Grand Final', reply_to_message: { message_id: 6, from: USER, text: 'Yakun matni' } }));
  assert.equal(s.store.post('grand_final').text, 'Yakun matni');
  await s.send(s.msg({ text: '/National AI Hakathon: Navoiy', reply_to_message: { message_id: 7, from: USER, text: 'Birinchi joy' } }));
  assert.equal(s.store.post('navoiy').text, 'Birinchi joy');
});

test("qayta ishga tushganda tayyor qoralama bir marta ko'rsatiladi", async (t) => {
  const s = setup(t);
  await s.start();
  await s.fill('edtech');
  const shown = () => s.calls.filter((c) => c.reply_markup).length;
  await s.bot.resume();
  await s.bot.resume();
  assert.equal(shown(), 1);
});

test('ish hisobotlari navbat bilan bir marta yuboriladi', async (t) => {
  const s = setup(t);
  await s.start();
  fs.mkdirSync(path.join(s.dir, 'outbox'));
  fs.writeFileSync(path.join(s.dir, 'outbox/2.txt'), 'ikkinchi');
  fs.writeFileSync(path.join(s.dir, 'outbox/1.txt'), 'birinchi');
  await s.bot.sendReports();
  await s.bot.sendReports();
  assert.deepEqual(s.texts().slice(-2), ['birinchi', 'ikkinchi']);
});

test('HTML hisobot: xato belgilansa oddiy matn bo\'lib boradi', async (t) => {
  const s = setup(t, { fail: (m, b) => (b.parse_mode && b.text.includes('buzuq') ? Object.assign(new Error('400'), { code: 400 }) : null) });
  await s.start();
  fs.mkdirSync(path.join(s.dir, 'outbox'));
  fs.writeFileSync(path.join(s.dir, 'outbox/1.html'), '<b>Hisobot</b>');
  fs.writeFileSync(path.join(s.dir, 'outbox/2.html'), '<b>buzuq');
  await s.bot.sendReports();
  const sent = s.calls.filter((c) => c.method === 'sendMessage');
  assert.equal(sent.at(-3).parse_mode, 'HTML');
  assert.equal(sent.at(-1).text, 'buzuq');
  assert.equal(s.store.outbox().length, 0);
});

test("a'zolar o'z savolida tag qilinadi, faylli javob ham qabul", async (t) => {
  const s = setup(t);
  fs.writeFileSync(path.join(s.dir, 'members.json'), JSON.stringify({ umidjon: '@umid', shahzoda: '@shah', diyor: '@diyor' }));
  await s.start();
  const asks = s.texts().filter((x) => x.startsWith('🔔'));
  assert.equal(asks.length, 3);
  assert.ok(asks[1].includes('@umid') && asks[1].includes('Umidjon LinkedIn') && !asks[1].includes('YouTube'));
  assert.ok(s.texts().at(-1).startsWith('❓ @shah @umid @diyor '));
  await s.send(s.msg({ document: { file_id: 'svg', file_name: 'logo.svg' }, ...s.askedId('q:logo') }));
  assert.equal(s.store.state.answers.logo[0].file, 'svg');
  assert.ok(s.texts().at(-1).includes('@shah @umid @diyor'));
  await s.send(s.msg(s.photo('l2', { caption: '#logo 2-variant' })));
  assert.equal(s.store.state.answers.logo[1].file, 'l2');
  // Yozgan a'zo keyin ID bo'yicha va xabariga javob qilib chaqiriladi
  const hi = s.msg({ text: 'salom' }, { id: 77, first_name: 'U', username: 'Umid' });
  await s.send(hi, s.msg({ text: '/otkaz youtube' }, ADMIN), s.msg({ text: '/savollar' }));
  const again = s.calls.filter((c) => c.text?.startsWith('🔔')).slice(-3);
  assert.ok(again[1].text.includes('tg://user?id=77'));
  assert.equal(again[1].reply_parameters.message_id, hi.message.message_id);
  assert.ok(!again[2].text.includes('YouTube') && again[2].text.includes('Instagram'));
});

test("shaxsiy LinkedIn kelgach qayta so'ralmaydi, a'zo o'z havolasini to'xtata oladi", async (t) => {
  const s = setup(t);
  fs.writeFileSync(path.join(s.dir, 'members.json'), JSON.stringify({ umidjon: '@umid', shahzoda: '@shah', diyor: '@diyor' }));
  await s.start();
  const diyor = { id: 78, first_name: 'Диёр', username: 'Diyor' };
  await s.send(s.msg({ text: 'https://www.linkedin.com/in/diyorbek-x/' }, diyor), s.msg({ text: '/savollar' }));
  const ask = s.texts().filter((x) => x.startsWith('🔔')).at(-1);
  assert.ok(ask.includes('Shaxsiy LinkedIn profilingiz olingan') && !ask.includes('Diyor LinkedIn'));
  assert.ok(ask.includes('OlamLab loyihasining LinkedIn sahifasi (shaxsiy profil emas)'));
  await s.send(s.msg({ text: '/otkaz linkedin' }, diyor), s.msg({ text: '/otkaz shahzoda' }, diyor), s.msg({ text: '/otkaz navoiy' }, diyor));
  assert.deepEqual(s.store.state.skipped, ['linkedin']);
});

test('qalin yozuv saqlanadi va kanalga HTML bo\'lib boradi, chiqqan post tahrirlanadi', async (t) => {
  assert.equal(toHtml('a <b\nqalin so\'z', [{ type: 'bold', offset: 2, length: 8 }]), 'a <b>&lt;b</b>\n<b>qalin</b> so\'z');
  assert.equal(toHtml('🏆 Zo\'r', [{ type: 'bold', offset: 3, length: 4 }]), '🏆 <b>Zo\'r</b>');
  const s = setup(t);
  await s.start();
  await s.send(s.msg({ text: 'Birinchi joy', entities: [{ type: 'bold', offset: 0, length: 8 }], ...s.askedId('event:edtech') }), s.msg(s.photo('1', s.askedId('event:edtech'))));
  await s.send(s.msg({ text: '/qoralama' }));
  await s.press('edtech');
  assert.equal(s.toChannel()[0].caption, '<b>Birinchi</b> joy');
  assert.equal(s.toChannel()[0].parse_mode, 'HTML');
  s.store.setText('edtech', '<b>Yangi</b>');
  fs.writeFileSync(path.join(s.dir, 'posts/edtech/edit'), '');
  await s.bot.sendReports();
  await s.bot.sendReports();
  const edits = s.calls.filter((c) => c.method === 'editMessageCaption');
  assert.equal(edits.length, 1);
  assert.equal(edits[0].message_id, s.store.feed.items[0].ids[0]);
  assert.equal(s.store.feed.items[0].text, '<b>Yangi</b>');
});

test("buyurtma postlar vaqt tartibida, bir marta chiqadi", async (t) => {
  const s = setup(t);
  await s.start();
  await s.fill('navoiy');
  await s.fill('edtech');
  for (const k of ['navoiy', 'edtech']) fs.writeFileSync(path.join(s.dir, 'posts', k, 'publish'), '');
  await s.bot.sendReports();
  await s.bot.sendReports();
  assert.deepEqual(s.toChannel().map((c) => c.caption), ['edtech matni', 'navoiy matni']);
});

test("tag qilib so'ralsa, sayt havolasi va holatni aytadi", async (t) => {
  const s = setup(t);
  await s.start();
  const q = s.msg({ text: '@olamlabbot \nSayt qani linkini tashlachi' });
  await s.send(q);
  const a = s.calls.filter((c) => c.method === 'sendMessage').at(-1);
  assert.ok(a.text.includes('OlamLab sayti'));
  assert.equal(a.reply_parameters.message_id, q.message.message_id);
  await s.send(s.msg({ text: '@olamlabbot hisobot' }));
  assert.ok(s.texts().at(-1).startsWith('📊'));
});

test('kunlik eslatma: birinchi kuni jim, keyin kuniga bitta, tunda jim', async (t) => {
  const s = setup(t);
  await s.start();
  const n = () => s.texts().filter((x) => x.startsWith('📊')).length;
  await s.bot.remind();
  assert.equal(n(), 0);
  s.setNow('2026-12-29T22:00:00Z'); // Toshkentda 03:00
  await s.bot.remind();
  assert.equal(n(), 0);
  s.setNow('2026-12-30T05:30:00Z');
  await s.bot.remind();
  await s.bot.remind();
  assert.equal(n(), 1);
});

test('token xato matniga tushmaydi, 429 da kutib qayta uradi', async () => {
  const down = createTelegram('SECRET', { fetch: async (u) => { throw new Error(u); } });
  await assert.rejects(down.call('getMe'), (e) => !e.message.includes('SECRET'));
  let n = 0;
  const waits = [];
  const busy = createTelegram('SECRET', {
    sleep: async (ms) => waits.push(ms),
    fetch: async () => Response.json(n++ ? { ok: true, result: 1 } : { ok: false, error_code: 429, parameters: { retry_after: 3 } }),
  });
  assert.equal(await busy.call('x'), 1);
  assert.deepEqual(waits, [3000]);
});

test('/server: holat, muammo va to\'xtagan kuzatuv', async (t) => {
  const s = setup(t);
  await s.start();
  const at = new Date('2026-12-29T06:00:00Z').getTime() / 1000;
  const data = {
    at, ok: { site: true, api: true, bot: true, mem: true, disk: true }, mem: 40, disk: 12, uptime: 99.95, days: 3,
    backup: { ok: true, at: at - 7200 }, audit: { at: at - 60, total: 12, passed: 11, problems: ['SSH: sinov'], banned: 4 },
  };
  fs.writeFileSync(path.join(s.dir, 'server.json'), JSON.stringify(data));
  await s.send(s.msg({ text: '/server' }));
  const text = s.texts().at(-1);
  for (const x of ['🟢 Sayt', '99.95%', '2 soat oldin, tiklab', '12 tekshiruvdan 11', '• SSH: sinov', 'manzillar: 4', 'Domen hali']) assert.ok(text.includes(x), x);
  assert.match(serverReport({ ...data, ok: { ...data.ok, api: false } }, at * 1000), /🔴 API/);
  assert.match(serverReport(data, (at + 3600) * 1000), /to'xtab qolgan/);
  assert.match(serverReport(null, 0), /yig'ilmagan/);
});
