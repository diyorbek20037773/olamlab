import { useTranslation } from 'react-i18next'
import { Boxes, Hand, Layers, FlaskConical, Atom, Orbit, Bot, Mic, Columns2, ListChecks, Presentation, Feather } from 'lucide-react'
import Reveal, { SectionHead } from './Reveal'

const GROUPS = [
  { key: 'explore', items: [['models', Boxes], ['hands', Hand], ['explode', Layers]] },
  { key: 'science', items: [['bench', FlaskConical], ['molecules', Atom], ['space', Orbit]] },
  { key: 'ai', items: [['tutor', Bot], ['voice', Mic], ['compare', Columns2]] },
  { key: 'classroom', items: [['quiz', ListChecks], ['lessons', Presentation], ['light', Feather]] },
]

export default function Features() {
  const { t } = useTranslation()
  return (
    <section id="features" className="py-14 sm:py-20">
      <div className="container-x">
        <SectionHead eyebrow={t('features.badge')} title={t('features.title')} subtitle={t('features.subtitle')} />
        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          {GROUPS.map((g, i) => (
            <Reveal key={g.key} delay={(i % 2) * 0.08} className="h-full">
              <div className="glass flex h-full flex-col p-3 sm:p-6">
                <h3 className="heading px-3 pt-3 text-2xl sm:px-1 sm:pt-1">{t(`features.groups.${g.key}.title`)}</h3>
                <ul className="glass-inset mt-5 flex-1 space-y-6 p-5 sm:p-6">
                  {g.items.map(([k, Icon]) => (
                    <li key={k} className="flex gap-4">
                      <span className="disc"><Icon className="h-5 w-5" aria-hidden="true" /></span>
                      <div className="min-w-0">
                        <h4 className="title">{t(`features.groups.${g.key}.items.${k}.title`)}</h4>
                        <p className="muted mt-1 text-[0.95rem] leading-relaxed">{t(`features.groups.${g.key}.items.${k}.desc`)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
