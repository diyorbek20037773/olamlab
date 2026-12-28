import { useTranslation } from 'react-i18next'
import Reveal, { SectionHead } from './Reveal'
import { TECH } from '../config'

export default function Tech() {
  const { t } = useTranslation()
  return (
    <section id="tech" className="py-20 sm:py-24">
      <div className="container-x">
        <SectionHead eyebrow={t('tech.badge')} title={t('tech.title')} subtitle={t('tech.subtitle')} />
        <Reveal delay={0.1}>
          <ul className="mx-auto mt-10 flex max-w-4xl flex-wrap justify-center gap-3">
            {TECH.map((x) => <li key={x} className="glass !rounded-2xl px-5 py-3 text-sm font-bold text-slate-800 dark:text-slate-100">{x}</li>)}
          </ul>
        </Reveal>
      </div>
    </section>
  )
}
