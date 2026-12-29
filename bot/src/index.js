import fs from 'node:fs';
import path from 'node:path';
import { createTelegram } from './telegram.js';
import { createStore } from './store.js';
import { createBot } from './bot.js';

const root = path.resolve(import.meta.dirname, '..');
const log = (o) => console.log(JSON.stringify({ t: new Date().toISOString(), ...o }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const { BOT_TOKEN: token, CHANNEL: channel = '@OlamLab', DATA_DIR: dir = path.join(root, 'data') } = process.env;

let stop = false;
for (const s of ['SIGINT', 'SIGTERM']) {
  process.on(s, () => {
    if (stop) process.exit(0);
    stop = true;
    setTimeout(() => process.exit(0), 5000).unref();
  });
}

if (!token) {
  // Serverda konteyner qayta-qayta yonib-o'chmasligi uchun kutib turadi
  log({ msg: "BOT_TOKEN yo'q, bot o'chiq" });
  while (!stop) await sleep(1000);
  process.exit(0);
}

// Tayyor materiallar birinchi ishga tushishda qoralamaga ko'chiriladi
const seed = path.join(root, 'seed');
for (const key of fs.existsSync(seed) ? fs.readdirSync(seed) : []) {
  const to = path.join(dir, 'posts', key);
  if (!fs.existsSync(to)) fs.cpSync(path.join(seed, key), to, { recursive: true });
}

const tg = createTelegram(token);
const store = createStore(dir);
const bot = createBot({ tg, store, channel, log });

let ready = false;
while (!stop) {
  try {
    if (!ready) {
      const me = await bot.init();
      log({ msg: 'ishga tushdi', bot: me.username, readsAll: me.can_read_all_group_messages });
      ready = true;
      await bot.resume();
    }
    const updates = await tg.call('getUpdates', {
      offset: store.state.offset,
      timeout: 25,
      allowed_updates: ['message', 'channel_post', 'edited_channel_post', 'callback_query', 'my_chat_member'],
    }, { timeout: 40_000 });
    store.heartbeat(); // qalqon shu belgi to'xtasa botni qayta yoqadi
    if (updates.length) await bot.batch(updates);
    await bot.sendReports();
    await bot.remind();
  } catch (e) {
    log({ msg: 'xato', error: e.message });
    await sleep(e.code === 401 ? 60_000 : 5000);
  }
}
