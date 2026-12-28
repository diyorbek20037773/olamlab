import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Menu, X } from 'lucide-react'
import Logo from './Logo'
import ThemeToggle from './ThemeToggle'
import LangSwitcher from './LangSwitcher'
import { labUrl } from '../config'

const SECTIONS = ['features', 'how', 'demo', 'lab', 'news', 'roadmap', 'team']

export default function Nav() {
  const { t, i18n } = useTranslation()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/60 bg-white/60 backdrop-blur-xl dark:border-white/10 dark:bg-ink-950/60">
      <nav className="container-x flex h-16 items-center justify-between gap-3">
        <Logo />
        <div className="hidden items-center gap-6 xl:flex">
          {SECTIONS.map((s) => (
            <a key={s} href={`#${s}`} className="whitespace-nowrap rounded text-sm font-semibold text-slate-700 transition hover:text-primary-700 dark:text-slate-200 dark:hover:text-primary-300">
              {t(`nav.${s}`)}
            </a>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <LangSwitcher />
          <ThemeToggle />
          <a href={labUrl({ lang: i18n.language })} className="btn-primary hidden whitespace-nowrap !px-5 !py-2 text-sm sm:inline-flex">
            {t('nav.cta')}
          </a>
          <button onClick={() => setOpen((v) => !v)} className="icon-btn xl:hidden" aria-label={t('nav.menu')} aria-expanded={open}>
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>
      {open && (
        <div className="border-t border-white/60 bg-white/95 dark:border-white/10 dark:bg-ink-950/95 xl:hidden">
          <div className="container-x flex flex-col gap-1 py-4">
            {SECTIONS.map((s) => (
              <a key={s} href={`#${s}`} onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 font-semibold text-slate-800 hover:bg-slate-900/5 dark:text-slate-100 dark:hover:bg-white/10">
                {t(`nav.${s}`)}
              </a>
            ))}
            <a href={labUrl({ lang: i18n.language })} className="btn-primary mt-2">{t('nav.cta')}</a>
          </div>
        </div>
      )}
    </header>
  )
}
