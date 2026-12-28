import { useTranslation } from 'react-i18next'
import { FlaskConical, Globe, Mail, Phone, Send } from 'lucide-react'
import Reveal from './Reveal'
import Logo from './Logo'
import { useTelegramLinks } from '../lib/telegram'
import { CONTACTS, CREDITS, SOCIALS, labUrl } from '../config'

export default function Footer() {
  const { t, i18n } = useTranslation()
  const links = useTelegramLinks()
  const collected = ['LinkedIn', 'YouTube', 'Instagram'].map((name) => ({ name, label: 'OlamLab', url: links[name.toLowerCase()] }))
  const socials = [...SOCIALS, ...collected.filter((x) => x.url)].map((x) => ({ ...x, Icon: x.name === 'Telegram' ? Send : Globe }))
  const link = 'inline-flex min-h-[44px] min-w-0 items-center gap-2 break-words text-[0.95rem] sm:text-base rounded-full font-semibold text-ink hover:text-accent'
  return (
    <footer id="contact" className="pt-10">
      <div className="container-x">
        <Reveal>
          <div className="glass grid gap-8 p-5 sm:p-10 md:grid-cols-2 md:items-center">
            <div>
              <h2 className="heading text-3xl sm:text-4xl">{t('footer.title')}</h2>
              <p className="muted mt-3 leading-relaxed">{t('footer.subtitle')}</p>
              <a href={labUrl({ lang: i18n.language })} className="btn-primary mt-6"><FlaskConical className="h-5 w-5" aria-hidden="true" />{t('hero.cta')}</a>
            </div>
            <div className="glass-inset min-w-0 p-5 sm:p-6">
              <h3 className="title">{t('footer.contact')}</h3>
              <div className="mt-2 flex flex-col">
                <a href={`mailto:${CONTACTS.email}`} className={link}><Mail className="h-5 w-5 shrink-0" aria-hidden="true" />{CONTACTS.email}</a>
                {CONTACTS.phones.map((p) => (
                  <a key={p} href={`tel:${p.replace(/\s/g, '')}`} className={link}><Phone className="h-5 w-5 shrink-0" aria-hidden="true" />{p}</a>
                ))}
                {socials.map((x) => (
                  <a key={x.url} href={x.url} target="_blank" rel="noopener noreferrer" className={link}><x.Icon className="h-5 w-5 shrink-0" aria-hidden="true" />{x.name}: {x.label}</a>
                ))}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
      <div className="mt-8">
        <div className="container-x flex flex-col gap-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between">
          <Logo />
          <p className="muted">© 2026 OlamLab, Pinnacle</p>
        </div>
        <div className="container-x muted pb-8 text-xs leading-relaxed">
          {t('footer.credits')}:{' '}
          {CREDITS.map((c, i) => (
            <span key={c.key}>
              {i > 0 && '; '}{t(`footer.models.${c.key}`)}, <a className="underline" href={c.url} target="_blank" rel="noopener noreferrer">{c.author}</a>
              {' '}(<a className="underline" href={c.license[1]} target="_blank" rel="noopener noreferrer">{c.license[0]}</a>)
            </span>
          ))}. {t('footer.changed')}
        </div>
      </div>
    </footer>
  )
}
