import { useTranslation } from 'react-i18next'
import { BookOpen, Glasses, TriangleAlert } from 'lucide-react'
import Reveal, { SectionHead } from './Reveal'

const ICONS = [BookOpen, Glasses, TriangleAlert]

export default function Problem() {
  const { t } = useTranslation()
  return (
    <section id="problem" className="py-14 sm:py-20">
      <div className="container-x">
        <SectionHead eyebrow={t('problem.badge')} title={t('problem.title')} subtitle={t('problem.subtitle')} />
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {t('problem.items', { returnObjects: true }).map((p, i) => {
            const Icon = ICONS[i]
            return (
              <Reveal key={i} delay={i * 0.08} className="h-full">
                <div className="glass h-full p-7">
                  <span className="disc"><Icon className="h-5 w-5" aria-hidden="true" /></span>
                  <h3 className="mt-5 title">{p.title}</h3>
                  <p className="muted mt-2 text-[0.95rem] leading-relaxed">{p.desc}</p>
                </div>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
