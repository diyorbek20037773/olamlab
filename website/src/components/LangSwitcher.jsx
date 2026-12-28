import { useState, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown, Globe } from 'lucide-react'

const LANGS = [
  { code: 'uz', label: "O'zbek" },
  { code: 'ru', label: 'Русский' },
  { code: 'en', label: 'English' },
]

export default function LangSwitcher() {
  const { t, i18n } = useTranslation()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const onClick = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const change = (code) => {
    i18n.changeLanguage(code)
    localStorage.setItem('lang', code)
    document.documentElement.lang = code
    setOpen(false)
  }
  const current = LANGS.find((l) => l.code === i18n.language) || LANGS[0]

  return (
    <div className="relative" ref={ref}>
      <button
        type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={`${t('nav.language')}: ${current.label}`}
        className="icon-btn !flex !w-auto items-center gap-1.5 px-3 text-sm font-bold"
      >
        <Globe className="hidden h-4 w-4 sm:block" aria-hidden="true" />
        {current.code.toUpperCase()}
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-36 overflow-hidden rounded-xl border border-white/80 bg-white shadow-xl dark:border-white/15 dark:bg-ink-800">
          {LANGS.map((l) => (
            <button
              key={l.code} type="button" onClick={() => change(l.code)} lang={l.code} aria-current={l.code === current.code}
              className={`flex min-h-[44px] w-full items-center px-4 text-sm font-semibold hover:bg-slate-900/5 dark:hover:bg-white/10 ${
                l.code === current.code ? 'text-primary-700 dark:text-primary-300' : 'text-slate-700 dark:text-slate-200'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
