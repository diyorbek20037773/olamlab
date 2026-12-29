import fs from 'node:fs';
import path from 'node:path';

const IMAGE = /\.(jpg|png)$/i;

// posts/<kalit>/text.txt va *.jpg : qoralama, qo'lda ham tahrirlash mumkin
// public/                         : saytga ko'rinadigan yagona papka
export function createStore(dir) {
  const p = (...a) => path.join(dir, ...a);
  for (const d of ['posts', 'public/photos']) fs.mkdirSync(p(d), { recursive: true });

  // Yozish yarmida uzilsa ham eski fayl butun qoladi
  const write = (file, data) => {
    fs.writeFileSync(`${file}.tmp`, data);
    fs.renameSync(`${file}.tmp`, file);
  };
  const json = (file, fallback) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : fallback);

  const state = { offset: 0, group: null, asked: {}, drafts: {}, answers: {}, skipped: [], lastReminder: null, ...json(p('state.json'), {}) };
  const feed = json(p('public/feed.json'), { items: [] });
  const links = json(p('public/links.json'), {});

  return {
    state,
    feed,
    links,
    saveLinks: () => write(p('public/links.json'), JSON.stringify(links)),
    save: () => write(p('state.json'), JSON.stringify(state, null, 1)),
    saveFeed() {
      feed.items.sort((a, b) => b.date - a.date);
      write(p('public/feed.json'), JSON.stringify(feed));
    },
    // outbox/*.txt va *.html: guruhga ish hisobotlari (deploy va agentlar yozadi). Yuborilgach o'chiriladi
    // Server holati: deploy/qalqon/qalqon.py har daqiqa yozadi
    server: () => json(p('server.json'), null),
    heartbeat: () => fs.writeFileSync(p('heartbeat'), ''),
    members: () => json(p('members.json'), {}),
    outbox: () => (fs.existsSync(p('outbox')) ? fs.readdirSync(p('outbox')).filter((f) => /\.(txt|html)$/.test(f)).sort().map((f) => ({ html: f.endsWith('.html'), text: fs.readFileSync(p('outbox', f), 'utf8').trim(), done: () => fs.rmSync(p('outbox', f)) })) : []),
    inbox: (row) => fs.appendFileSync(p('inbox.jsonl'), `${JSON.stringify(row)}\n`),
    readInbox: () => (fs.existsSync(p('inbox.jsonl'))
      ? fs.readFileSync(p('inbox.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))
      : []),
    savePublicPhoto(id, buf) {
      write(p('public/photos', `${id}.jpg`), buf);
      return `photos/${id}.jpg`;
    },
    removePublicPhoto: (rel) => fs.rmSync(p('public/photos', path.basename(rel)), { force: true }),

    post(key) {
      const d = p('posts', key);
      const text = path.join(d, 'text.txt');
      return {
        text: fs.existsSync(text) ? fs.readFileSync(text, 'utf8').trim() : '',
        photos: fs.existsSync(d) ? fs.readdirSync(d).filter((f) => IMAGE.test(f)).sort().map((f) => path.join(d, f)) : [],
        published: json(path.join(d, 'published.json'), null),
      };
    },
    setText(key, text) {
      fs.mkdirSync(p('posts', key), { recursive: true });
      write(p('posts', key, 'text.txt'), text);
    },
    // id: Telegram fayl belgisi, bitta rasm ikki marta qo'shilmaydi
    addPhoto(key, id, buf, ext) {
      const d = p('posts', key);
      fs.mkdirSync(d, { recursive: true });
      const files = fs.readdirSync(d).filter((f) => IMAGE.test(f));
      if (files.some((f) => f.includes(`_${id}.`) || fs.readFileSync(path.join(d, f)).equals(buf))) return;
      write(path.join(d, `${String(files.length + 1).padStart(2, '0')}_${id}.${ext}`), buf);
    },
    edits: () => fs.readdirSync(p('posts')).filter((k) => fs.existsSync(p('posts', k, 'edit'))).map((key) => ({ key, drop: fs.readFileSync(p('posts', key, 'edit'), 'utf8').split(/\s+/).filter(Boolean).map(Number) })),
    // posts/<kalit>/publish: loyiha egasi buyurgan postni tugmasiz chiqarish (faqat serverga kira oladigan odam yaratadi)
    takePublish: () => fs.readdirSync(p('posts')).filter((k) => {
      const f = p('posts', k, 'publish');
      if (!fs.existsSync(f)) return false;
      fs.rmSync(f);
      return true;
    }),
    editDone: (key) => fs.rmSync(p('posts', key, 'edit'), { force: true }),
    setPublished(key, value) {
      const f = p('posts', key, 'published.json');
      if (value) write(f, JSON.stringify(value));
      else fs.rmSync(f, { force: true });
    },
  };
}
