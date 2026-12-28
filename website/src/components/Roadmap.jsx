import { useTranslation } from 'react-i18next'
import Reveal, { SectionHead } from './Reveal'

export default function Roadmap() {
  const { t } = useTranslation()
  return (
    <section id="roadmap" className="py-14 sm:py-20">
      <div className="container-x">
        <SectionHead eyebrow={t('roadmap.badge')} title={t('roadmap.title')} subtitle={t('roadmap.subtitle')} />
        <Reveal delay={0.1}>
          <ol className="glass mt-10 grid gap-3 p-3 sm:grid-cols-2 sm:gap-4 sm:p-6 lg:grid-cols-4">
            {t('roadmap.steps', { returnObjects: true }).map((s, i) => (
              <li key={i} className="glass-inset p-6">
                <span className="pill-active grid h-9 w-9 place-items-center rounded-full font-semibold" aria-hidden="true">{i + 1}</span>
                <h3 className="title mt-5">{s.title}</h3>
                <p className="muted mt-2 text-[0.95rem] leading-relaxed">{s.desc}</p>
              </li>
            ))}
          </ol>
        </Reveal>
      </div>
    </section>
  )
}
