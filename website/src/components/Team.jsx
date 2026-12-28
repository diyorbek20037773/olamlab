import { useTranslation } from 'react-i18next'
import Reveal, { SectionHead } from './Reveal'
import { TEAM } from '../config'
import { useTelegramLinks } from '../lib/telegram'

// lucide-react'da brend ikonkalari yo'q, LinkedIn belgisi inline SVG
const LinkedInIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
    <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
  </svg>
)

export default function Team() {
  const { t } = useTranslation()
  const links = useTelegramLinks()
  const team = TEAM.map((m) => ({ ...m, linkedin: m.linkedin ?? links[m.id] }))
  return (
    <section id="team" className="py-14 sm:py-20">
      <div className="container-x">
        <SectionHead eyebrow={t('team.badge')} title={t('team.title')} subtitle={t('team.subtitle')} />
        <ul className="mt-10 grid gap-5 md:grid-cols-3">
          {team.map((m, i) => (
            <li key={m.name}>
              <Reveal delay={i * 0.08} className="h-full">
                <div className="glass flex h-full flex-col items-center p-6 text-center">
                  <img src={m.photo} alt={m.name} width="176" height="176" loading="lazy" className="h-44 w-44 rounded-full object-cover" />
                  <h3 className="mt-5 title">{m.name}</h3>
                  <p className="chip mt-3">{t(`team.roles.${m.roleKey}`)}</p>
                  <p className="muted mt-3 text-sm">{t('team.experience', { years: m.years })}</p>
                  {m.linkedin && (
                    <a href={m.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`${m.name}, LinkedIn`} className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 text-sm font-semibold text-accent transition hover:bg-accent-soft">
                      <LinkedInIcon className="h-4 w-4" />LinkedIn
                    </a>
                  )}
                </div>
              </Reveal>
            </li>
          ))}
        </ul>
        <Reveal delay={0.1}>
          <div className="glass mt-5 flex items-center gap-5 p-5">
            <img src="/team/pinnacle.jpg" alt="" loading="lazy" className="h-20 w-20 rounded-inner" />
            <div>
              <p className="font-semibold text-ink">Pinnacle</p>
              <p className="muted mt-1 text-sm leading-relaxed">{t('team.pinnacle')}</p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
