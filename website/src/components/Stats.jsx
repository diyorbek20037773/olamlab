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
    <section id="stats" className="py-20 sm:py-24">
      <div className="container-x">
        <SectionHead eyebrow={t('stats.badge')} title={t('stats.title')} subtitle={t('stats.subtitle')} />
        <div className="mt-12 grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
          {ITEMS.map(([key, Icon], i) => (
            <Reveal key={key} delay={(i % 4) * 0.06} className="h-full">
              <div className="glass h-full p-5 sm:p-6">
                <Icon className="h-6 w-6 text-primary-600 dark:text-primary-400" aria-hidden="true" />
                <div className="heading mt-4 text-3xl tabular-nums sm:text-4xl">{STATS[key]}</div>
                <div className="mt-2 text-sm font-bold text-slate-800 dark:text-slate-100">{t(`stats.items.${key}.label`)}</div>
                <div className="muted mt-1 text-xs leading-relaxed">{t(`stats.items.${key}.hint`)}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
