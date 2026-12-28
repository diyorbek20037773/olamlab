import { useTranslation } from 'react-i18next'
import { Boxes, Hand, Layers, FlaskConical, Atom, Orbit, Bot, Mic, Columns2, ListChecks, Presentation, Feather } from 'lucide-react'
import Reveal, { SectionHead } from './Reveal'

const GROUPS = [
  { key: 'explore', color: 'text-primary-600 dark:text-primary-400', items: [['models', Boxes], ['hands', Hand], ['explode', Layers]] },
  { key: 'science', color: 'text-success-600 dark:text-success-400', items: [['bench', FlaskConical], ['molecules', Atom], ['space', Orbit]] },
  { key: 'ai', color: 'text-purple-600 dark:text-purple-400', items: [['tutor', Bot], ['voice', Mic], ['compare', Columns2]] },
  { key: 'classroom', color: 'text-rose-600 dark:text-rose-400', items: [['quiz', ListChecks], ['lessons', Presentation], ['light', Feather]] },
]

export default function Features() {
  const { t } = useTranslation()
  return (
    <section id="features" className="py-20 sm:py-24">
      <div className="container-x">
        <SectionHead eyebrow={t('features.badge')} title={t('features.title')} subtitle={t('features.subtitle')} />
        <div className="mt-12 space-y-12">
          {GROUPS.map((g) => (
            <div key={g.key}>
              <Reveal>
                <h3 className="heading text-xl sm:text-2xl">{t(`features.groups.${g.key}.title`)}</h3>
              </Reveal>
              <div className="mt-5 grid gap-5 md:grid-cols-3">
                {g.items.map(([k, Icon], i) => (
                  <Reveal key={k} delay={i * 0.07} className="h-full">
                    <div className="glass h-full p-7">
                      <Icon className={`h-7 w-7 ${g.color}`} aria-hidden="true" />
                      <h4 className="mt-5 text-lg font-bold text-slate-900 dark:text-white">{t(`features.groups.${g.key}.items.${k}.title`)}</h4>
                      <p className="muted mt-2 text-sm leading-relaxed">{t(`features.groups.${g.key}.items.${k}.desc`)}</p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
