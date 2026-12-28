import { useTranslation } from 'react-i18next'
import { BookOpen, Glasses, TriangleAlert } from 'lucide-react'
import Reveal, { SectionHead } from './Reveal'

const ICONS = [BookOpen, Glasses, TriangleAlert]

export default function Problem() {
  const { t } = useTranslation()
  return (
    <section id="problem" className="py-20 sm:py-24">
      <div className="container-x">
        <SectionHead eyebrow={t('problem.badge')} title={t('problem.title')} subtitle={t('problem.subtitle')} />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {t('problem.items', { returnObjects: true }).map((p, i) => {
            const Icon = ICONS[i]
            return (
              <Reveal key={i} delay={i * 0.08} className="h-full">
                <div className="glass h-full p-7">
                  <Icon className="h-7 w-7 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                  <h3 className="mt-5 text-lg font-bold text-slate-900 dark:text-white">{p.title}</h3>
                  <p className="muted mt-2 text-sm leading-relaxed">{p.desc}</p>
                </div>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
