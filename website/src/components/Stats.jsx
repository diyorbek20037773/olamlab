import { useTranslation } from 'react-i18next'
import { Boxes, MousePointerClick, FlaskConical, Atom, Zap, ListChecks, GraduationCap, Shapes } from 'lucide-react'
import Reveal, { SectionHead } from './Reveal'
import { STATS } from '../config'

const ITEMS = [
  ['modules', Boxes], ['subjects', Shapes], ['parts', MousePointerClick], ['experiments', FlaskConical],
  ['molecules', Atom], ['reactions', Zap], ['questions', ListChecks], ['lessons', GraduationCap],
]

export default function Stats() {
  const { t } = useTranslation()
  return (
    <section id="stats" className="py-14 sm:py-20">
      <div className="container-x">
        <SectionHead eyebrow={t('stats.badge')} title={t('stats.title')} subtitle={t('stats.subtitle')} />
        <Reveal delay={0.1}>
          <div className="glass mt-10 space-y-3 p-3 sm:space-y-4 sm:p-6">
            {[ITEMS.slice(0, 4), ITEMS.slice(4)].map((row, r) => (
              <div key={r} className="glass-inset grid grid-cols-2 gap-y-8 py-7 lg:grid-cols-4 lg:divide-x lg:divide-line">
                {row.map(([key, Icon]) => (
                  <div key={key} className="flex flex-col items-center px-3 text-center sm:px-5">
                    <span className="disc"><Icon className="h-5 w-5" aria-hidden="true" /></span>
                    <div className="mt-4 text-4xl font-bold tracking-[-0.03em] tabular-nums text-ink">{STATS[key]}</div>
                    <div className="mt-1.5 text-base font-semibold text-ink">{t(`stats.items.${key}.label`)}</div>
                    <div className="muted mt-1 text-sm leading-snug">{t(`stats.items.${key}.hint`)}</div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  )
}
