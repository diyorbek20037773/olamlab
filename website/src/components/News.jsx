import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Reveal, { SectionHead } from './Reveal'
import { NEWS } from '../config'

function Post({ post }) {
  const { t } = useTranslation()
  const [i, setI] = useState(0)
  const base = `news.posts.${post.key}`
  const alts = t(`${base}.photos`, { returnObjects: true })
  const src = (n) => `/news/${post.key}/${n + 1}.jpg`

  return (
    <article className="glass grid gap-6 p-3 sm:p-4 lg:grid-cols-[1.15fr_1fr] lg:gap-8">
      <div className="min-w-0">
        <img src={src(i)} alt={alts[i]} loading="lazy" className="aspect-[4/3] w-full rounded-2xl object-cover" />
        <ul className="mt-3 grid grid-cols-5 gap-2">
          {alts.map((alt, n) => (
            <li key={n}>
              <button
                type="button" onClick={() => setI(n)} aria-pressed={n === i} aria-label={alt}
                className={`block w-full overflow-hidden rounded-xl border-2 transition ${n === i ? 'border-primary-600 dark:border-primary-400' : 'border-transparent opacity-75 hover:opacity-100'}`}
              >
                <img src={src(n)} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="px-3 pb-4 lg:py-6 lg:pr-6">
        <time dateTime={post.date} className="text-sm font-bold text-primary-700 dark:text-primary-300">{t(`${base}.date`)}</time>
        <h3 className="heading mt-3 text-xl leading-snug sm:text-2xl">{t(`${base}.title`)}</h3>
        {t(`${base}.body`, { returnObjects: true }).map((p, n) => <p key={n} className="muted mt-4 leading-relaxed">{p}</p>)}
      </div>
    </article>
  )
}

export default function News() {
  const { t } = useTranslation()
  return (
    <section id="news" className="py-20 sm:py-24">
      <div className="container-x">
        <SectionHead eyebrow={t('news.badge')} title={t('news.title')} subtitle={t('news.subtitle')} />
        <div className="mt-12 space-y-6">
          {NEWS.map((p) => <Reveal key={p.key} delay={0.1}><Post post={p} /></Reveal>)}
        </div>
      </div>
    </section>
  )
}
