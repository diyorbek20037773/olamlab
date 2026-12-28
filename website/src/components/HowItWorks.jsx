import { useTranslation } from 'react-i18next'
import { Hand, MonitorPlay, MessageCircle } from 'lucide-react'
import Reveal, { SectionHead } from './Reveal'

const ICONS = [MonitorPlay, Hand, MessageCircle]
const GESTURES = ['🤏', '✊', '🙌']

export default function HowItWorks() {
  const { t } = useTranslation()
  return (
    <section id="how" className="py-20 sm:py-24">
      <div className="container-x">
        <SectionHead eyebrow={t('how.badge')} title={t('how.title')} subtitle={t('how.subtitle')} />
        <ol className="mt-12 grid gap-5 md:grid-cols-3">
          {t('how.steps', { returnObjects: true }).map((s, i) => {
            const Icon = ICONS[i]
            return (
              <li key={i}>
                <Reveal delay={i * 0.1} className="h-full">
                  <div className="glass h-full p-7">
                    <div className="flex items-center justify-between">
                      <Icon className="h-7 w-7 text-primary-600 dark:text-primary-400" aria-hidden="true" />
                      <span className="font-display text-2xl font-bold text-slate-500 dark:text-slate-400" aria-hidden="true">{i + 1}</span>
                    </div>
                    <h3 className="mt-5 text-lg font-bold text-slate-900 dark:text-white">{s.title}</h3>
                    <p className="muted mt-2 text-sm leading-relaxed">{s.desc}</p>
                  </div>
                </Reveal>
              </li>
            )
          })}
        </ol>
        <Reveal delay={0.1}>
          <div className="glass mt-5 p-7">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">{t('how.gesturesTitle')}</h3>
            <ul className="mt-5 grid gap-6 md:grid-cols-3">
              {t('how.gestures', { returnObjects: true }).map((g, i) => (
                <li key={i} className="flex gap-4">
                  <span className="text-3xl leading-none" aria-hidden="true">{GESTURES[i]}</span>
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">{g.title}</p>
                    <p className="muted mt-1 text-sm leading-relaxed">{g.desc}</p>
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
