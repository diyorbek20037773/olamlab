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
  const [current, setCurrent] = useState(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  // Ekran o'rtasidan o'tayotgan bo'lim menyuda ajratiladi
  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => setCurrent((c) => (e.isIntersecting ? e.target.id : c === e.target.id ? null : c))),
      { rootMargin: '-45% 0px -55% 0px' },
    )
    SECTIONS.forEach((s) => { const el = document.getElementById(s); if (el) io.observe(el) })
    return () => io.disconnect()
  }, [])

  return (
    <header className="fixed inset-x-0 top-3 z-50">
      <div className="container-x !px-3 sm:!px-8">
        <nav className="glass-nav flex h-[4.25rem] items-center justify-between gap-2 px-3">
          <Logo />
          <div className="glass-inset hidden items-center !rounded-full p-1 xl:flex">
            {SECTIONS.map((s) => (
              <a
                key={s} href={`#${s}`} aria-current={current === s ? 'true' : undefined}
                className={`flex h-11 items-center whitespace-nowrap rounded-full px-3 text-[0.9rem] font-semibold transition-colors ${
                  current === s ? 'pill-active' : 'text-ink hover:bg-accent-soft'
                }`}
              >
                {t(`nav.${s}`)}
              </a>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <LangSwitcher />
            <ThemeToggle />
            <a href={labUrl({ lang: i18n.language })} className="btn-primary hidden !min-h-[44px] whitespace-nowrap !px-5 !py-2 text-[0.9rem] sm:inline-flex">
              {t('nav.cta')}
            </a>
            <button onClick={() => setOpen((v) => !v)} className="icon-btn xl:hidden" aria-label={t('nav.menu')} aria-expanded={open}>
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </nav>
        {open && (
          <div className="mt-2 flex max-h-[calc(100dvh-6.5rem)] flex-col gap-1 overflow-y-auto glass-float rounded-[1.75rem] p-3 xl:hidden">
            {SECTIONS.map((s) => (
              <a key={s} href={`#${s}`} onClick={() => setOpen(false)} className="shrink-0 rounded-full px-4 py-3 text-lg font-semibold text-ink hover:bg-accent-soft">
                {t(`nav.${s}`)}
              </a>
            ))}
            <a href={labUrl({ lang: i18n.language })} className="btn-primary mt-2 shrink-0">{t('nav.cta')}</a>
          </div>
        )}
      </div>
    </header>
  )
}
