import { useTranslation } from 'react-i18next'
import Reveal, { SectionHead } from './Reveal'

export default function Roadmap() {
  const { t } = useTranslation()
  return (
    <section id="roadmap" className="py-20 sm:py-24">
      <div className="container-x">
        <SectionHead eyebrow={t('roadmap.badge')} title={t('roadmap.title')} subtitle={t('roadmap.subtitle')} />
        <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {t('roadmap.steps', { returnObjects: true }).map((s, i) => (
            <li key={i}>
              <Reveal delay={i * 0.08} className="h-full">
                <div className="glass h-full p-6">
                  <div className="flex items-center gap-3" aria-hidden="true">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary-700 font-display text-sm font-bold text-white dark:bg-primary-400 dark:text-ink-950">{i + 1}</span>
                    <span className="h-px flex-1 bg-slate-900/15 dark:bg-white/20" />
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-slate-900 dark:text-white">{s.title}</h3>
                  <p className="muted mt-2 text-sm leading-relaxed">{s.desc}</p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
