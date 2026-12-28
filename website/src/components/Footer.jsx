import { useTranslation } from 'react-i18next'
import { FlaskConical, Mail, Phone, Send } from 'lucide-react'
import Reveal from './Reveal'
import Logo from './Logo'
import { CONTACTS, CREDITS, SOCIALS, labUrl } from '../config'

export default function Footer() {
  const { t, i18n } = useTranslation()
  const link = 'inline-flex min-h-[44px] min-w-0 items-center gap-2 break-all rounded-lg font-semibold text-slate-800 hover:text-primary-700 dark:text-slate-100 dark:hover:text-primary-300'
  return (
    <footer id="contact" className="pt-10">
      <div className="container-x">
        <Reveal>
          <div className="glass grid gap-8 p-7 sm:p-10 md:grid-cols-2 md:items-center">
            <div>
              <h2 className="heading text-2xl sm:text-3xl">{t('footer.title')}</h2>
              <p className="muted mt-3 leading-relaxed">{t('footer.subtitle')}</p>
              <a href={labUrl({ lang: i18n.language })} className="btn-primary mt-6"><FlaskConical className="h-5 w-5" aria-hidden="true" />{t('hero.cta')}</a>
            </div>
            <div className="glass-inset min-w-0 p-6">
              <h3 className="font-bold text-slate-900 dark:text-white">{t('footer.contact')}</h3>
              <div className="mt-2 flex flex-col">
                <a href={`mailto:${CONTACTS.email}`} className={link}><Mail className="h-5 w-5 shrink-0" aria-hidden="true" />{CONTACTS.email}</a>
                {CONTACTS.phones.map((p) => (
                  <a key={p} href={`tel:${p.replace(/\s/g, '')}`} className={link}><Phone className="h-5 w-5 shrink-0" aria-hidden="true" />{p}</a>
                ))}
                {SOCIALS.map((x) => (
                  <a key={x.url} href={x.url} target="_blank" rel="noopener noreferrer" className={link}><Send className="h-5 w-5 shrink-0" aria-hidden="true" />{x.name}: {x.label}</a>
                ))}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
      <div className="mt-12 border-t border-white/60 bg-white/50 backdrop-blur-xl dark:border-white/10 dark:bg-ink-950/50">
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
