import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import Reveal, { SectionHead } from './Reveal'
import { VIDEOS } from '../config'

export default function DemoVideo() {
  const { t } = useTranslation()
  const [active, setActive] = useState(VIDEOS[0])
  const picked = useRef(false) // foydalanuvchi tanlamaguncha video o'zi boshlanmaydi
  const ref = useRef(null)

  useEffect(() => {
    if (picked.current) ref.current?.play().catch(() => {})
  }, [active])

  const pick = (k) => {
    picked.current = true
    if (k === active) ref.current?.play().catch(() => {})
    else setActive(k)
  }
  const next = () => {
    const i = VIDEOS.indexOf(active)
    if (i < VIDEOS.length - 1) pick(VIDEOS[i + 1])
  }

  return (
    <section id="demo" className="py-20 sm:py-24">
      <div className="container-x">
        <SectionHead eyebrow={t('demo.badge')} title={t('demo.title')} subtitle={t('demo.subtitle')} />
        <Reveal delay={0.1}>
          <div className="glass mt-12 grid gap-3 p-3 lg:grid-cols-[1fr_19rem]">
            <div className="min-w-0">
              <video
                key={active} ref={ref} src={`/video/${active}.mp4`} poster={`/video/${active}.jpg`}
                controls muted playsInline preload="metadata" onEnded={next}
                className="aspect-video w-full rounded-2xl bg-ink-950" aria-label={t(`demo.items.${active}.title`)}
              />
              <p className="muted px-3 pb-2 pt-4 text-sm leading-relaxed">{t(`demo.items.${active}.desc`)}</p>
            </div>
            <ul className="no-scrollbar flex min-w-0 gap-2 overflow-x-auto p-1 lg:flex-col lg:overflow-visible">
              {VIDEOS.map((k) => (
                <li key={k} className="w-44 shrink-0 lg:w-auto">
                  <button
                    type="button" onClick={() => pick(k)} aria-pressed={k === active}
                    className={`flex h-full w-full flex-col gap-2 rounded-2xl border p-2 text-left transition lg:flex-row lg:items-center lg:gap-3 ${
                      k === active
                        ? 'border-primary-600 bg-white/70 dark:border-primary-400 dark:bg-white/[0.12]'
                        : 'border-transparent hover:bg-white/50 dark:hover:bg-white/[0.07]'
                    }`}
                  >
                    <img src={`/video/${k}.jpg`} alt="" loading="lazy" className="aspect-video w-full rounded-xl object-cover lg:w-24" />
                    <span className="text-sm font-bold leading-snug text-slate-900 dark:text-white">{t(`demo.items.${k}.title`)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
