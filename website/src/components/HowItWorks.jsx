import { useTranslation } from 'react-i18next'
import { Hand, MonitorPlay, MessageCircle } from 'lucide-react'
import Reveal, { SectionHead } from './Reveal'

const ICONS = [MonitorPlay, Hand, MessageCircle]
const GESTURES = ['🤏', '✊', '🙌']

export default function HowItWorks() {
  const { t } = useTranslation()
  return (
    <section id="how" className="py-14 sm:py-20">
      <div className="container-x">
        <SectionHead eyebrow={t('how.badge')} title={t('how.title')} subtitle={t('how.subtitle')} />
        <Reveal delay={0.1}>
          <ol className="glass mt-10 grid gap-3 p-3 sm:gap-4 sm:p-6 md:grid-cols-3">
            {t('how.steps', { returnObjects: true }).map((s, i) => {
              const Icon = ICONS[i]
              return (
                <li key={i} className="glass-inset p-6">
                  <div className="flex items-center justify-between">
                    <span className="disc"><Icon className="h-5 w-5" aria-hidden="true" /></span>
                    <span className="pill-active grid h-8 w-8 place-items-center rounded-full text-sm font-semibold" aria-hidden="true">{i + 1}</span>
                  </div>
                  <h3 className="title mt-5">{s.title}</h3>
                  <p className="muted mt-2 text-[0.95rem] leading-relaxed">{s.desc}</p>
                </li>
              )
            })}
          </ol>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="glass mt-5 p-6 sm:p-8">
            <h3 className="title">{t('how.gesturesTitle')}</h3>
            <ul className="mt-5 grid gap-6 md:grid-cols-3">
              {t('how.gestures', { returnObjects: true }).map((g, i) => (
                <li key={i} className="flex gap-4">
                  <span className="text-3xl leading-none" aria-hidden="true">{GESTURES[i]}</span>
                  <div>
                    <p className="font-semibold text-ink">{g.title}</p>
                    <p className="muted mt-1 text-[0.95rem] leading-relaxed">{g.desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
