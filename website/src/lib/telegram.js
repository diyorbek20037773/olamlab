import { useEffect, useState } from 'react'
import { NEWS } from '../config'

// Bot serverda yozadigan fayllar: /feed/feed.json (kanal postlari), /feed/links.json (havolalar).
// Fayl yo'q bo'lsa (kompyuterda, Vercel'da) sayt o'z ma'lumoti bilan ishlayveradi.
const cache = {}
function useFeedFile(name, empty) {
  const [data, setData] = useState(empty)
  useEffect(() => {
    let on = true
    cache[name] ??= fetch(`/feed/${name}`).then((r) => (r.ok ? r.json() : empty)).catch(() => empty)
    cache[name].then((d) => on && setData(d))
    return () => { on = false }
  }, [name]) // eslint-disable-line react-hooks/exhaustive-deps
  return data
}

const NONE = { items: [] }
const NO_LINKS = {}
const TAGS = /(^|\s)#[^\s#]+/g

// Saytda uch tilda yozilgan post (NEWS) kanaldan ikkinchi marta chiqmaydi
export function useTelegramPosts() {
  const { items } = useFeedFile('feed.json', NONE)
  return items
    .filter((p) => !NEWS.some((n) => n.key === p.key))
    .map((p) => {
      const [title = '', ...body] = p.text.replace(TAGS, '').split('\n').map((l) => l.trim()).filter(Boolean)
      return { ...p, title, body, photos: p.photos.map((f) => `/feed/${f}`), time: new Date(p.date * 1000) }
    })
}

export const useTelegramLinks = () => useFeedFile('links.json', NO_LINKS)
