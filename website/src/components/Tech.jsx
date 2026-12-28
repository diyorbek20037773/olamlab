import { useTranslation } from 'react-i18next'
import Reveal, { SectionHead } from './Reveal'
import { TECH } from '../config'

export default function Tech() {
  const { t } = useTranslation()
  return (
    <section id="tech" className="py-14 sm:py-20">
      <div className="container-x">
        <SectionHead eyebrow={t('tech.badge')} title={t('tech.title')} subtitle={t('tech.subtitle')} />
        <Reveal delay={0.1}>
          <ul className="glass mt-10 flex flex-wrap gap-2.5 p-5 sm:p-7">
            {TECH.map((x) => <li key={x} className="glass-inset !rounded-full px-5 py-2.5 text-sm font-semibold text-ink">{x}</li>)}
          </ul>
        </Reveal>
      </div>
    </section>
  )
}
