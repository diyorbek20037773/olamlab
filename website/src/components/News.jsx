import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Send } from 'lucide-react'
import Reveal, { SectionHead } from './Reveal'
import { EVENT_DATES, NEWS } from '../config'
import { useTelegramPosts } from '../lib/telegram'

const UZ_MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr']
const thumb = (on) => `block w-full overflow-hidden rounded-xl border-2 transition ${on ? 'border-accent' : 'border-transparent opacity-75 hover:opacity-100'}`

function Post({ post }) {
  const { t } = useTranslation()
  const [i, setI] = useState(0)
  const { photos } = post
  const photo = photos[i] ?? photos[0]

  return (
    <article className={`glass grid gap-6 p-3 sm:p-4 lg:gap-8 ${photo ? 'lg:grid-cols-[1.15fr_1fr]' : ''}`}>
      {photo && (
        <div className="min-w-0">
          <img src={photo.src} alt={photo.alt} loading="lazy" className="aspect-[4/3] w-full rounded-inner object-cover" />
          {photos.length > 1 && (
            <ul className="mt-3 grid grid-cols-5 gap-2">
              {photos.map((p, n) => (
                <li key={p.src}>
                  <button type="button" onClick={() => setI(n)} aria-pressed={n === i} aria-label={p.alt} className={thumb(n === i)}>
                    <img src={p.src} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <div className="min-w-0 px-3 pb-4 lg:py-6 lg:pr-6">
        <time dateTime={post.date} className="chip">{post.dateLabel}</time>
        <div lang={post.lang}>
          <h3 className="heading mt-5 break-words text-2xl leading-snug sm:text-[1.75rem]">{post.title}</h3>
          <div className={`mt-4 ${post.url ? 'space-y-2' : 'space-y-4'}`}>
            {post.body.map((p, n) => <p key={n} className="muted break-words leading-relaxed">{p}</p>)}
          </div>
        </div>
        {post.url && (
          <a href={post.url} target="_blank" rel="noopener noreferrer" className="btn-ghost mt-6"><Send className="h-5 w-5" aria-hidden="true" />{t('news.open')}</a>
        )}
      </div>
    </article>
  )
}

export default function News() {
  const { t, i18n } = useTranslation()
  const label = (d) => {
    const [y, m, day] = d.split('-').map(Number)
    // Chrome o'zbekcha oy nomini bilmaydi («M08»)
    if (i18n.language.startsWith('uz')) return `${y}-yil ${day}-${UZ_MONTHS[m - 1]}`
    return new Date(d).toLocaleDateString(i18n.language, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  }

  const own = NEWS.map((n) => {
    const base = `news.posts.${n.key}`
    return {
      id: n.key,
      date: n.date,
      dateLabel: t(`${base}.date`),
      title: t(`${base}.title`),
      body: t(`${base}.body`, { returnObjects: true }),
      photos: t(`${base}.photos`, { returnObjects: true }).map((alt, i) => ({ src: `/news/${n.key}/${i + 1}.jpg`, alt })),
    }
  })
  // Kanal postlari o'zbekcha asl matni bilan chiqadi
  const channel = useTelegramPosts().map((p) => {
    const date = EVENT_DATES[p.key] ?? p.time.toISOString().slice(0, 10)
    return { ...p, date, dateLabel: label(date), lang: 'uz', photos: p.photos.map((src, i) => ({ src, alt: `${p.title}, ${i + 1}` })) }
  })
  const posts = [...own, ...channel].sort((a, b) => b.date.localeCompare(a.date))

  return (
    <section id="news" className="py-14 sm:py-20">
      <div className="container-x">
        <SectionHead eyebrow={t('news.badge')} title={t('news.title')} subtitle={t('news.subtitle')} />
        <div className="mt-10 space-y-6">
          {posts.map((p) => <Reveal key={p.id} delay={0.1}><Post post={p} /></Reveal>)}
        </div>
      </div>
    </section>
  )
}
