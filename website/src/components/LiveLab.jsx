import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ExternalLink, MonitorPlay } from 'lucide-react'
import Reveal, { SectionHead } from './Reveal'
import { MODELS, labUrl } from '../config'

export default function LiveLab() {
  const { t, i18n } = useTranslation()
  const [model, setModel] = useState('animal_cell')
  const [on, setOn] = useState(false) // og'ir 3D faqat so'ralganda yuklanadi
  const lang = i18n.language

  return (
    <section id="lab" className="py-20 sm:py-24">
      <div className="container-x">
        <SectionHead eyebrow={t('lab.badge')} title={t('lab.title')} subtitle={t('lab.subtitle')} />
        <Reveal delay={0.1}>
          <div className="glass mt-12 p-4 sm:p-6">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {MODELS.map((g) => (
                <fieldset key={g.subject} className="min-w-0">
                  <legend className="text-sm font-bold text-slate-900 dark:text-white">{t(`lab.subjects.${g.subject}`)}</legend>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {g.ids.map((id) => (
                      <button
                        key={id} type="button" onClick={() => setModel(id)} aria-pressed={model === id}
                        className={`min-h-[44px] rounded-xl border px-3 text-sm font-semibold transition ${
                          model === id
                            ? 'border-primary-700 bg-primary-700 text-white dark:border-primary-400 dark:bg-primary-400 dark:text-ink-950'
                            : 'border-white/80 bg-white/50 text-slate-700 hover:bg-white/80 dark:border-white/15 dark:bg-white/[0.06] dark:text-slate-200 dark:hover:bg-white/[0.14]'
                        }`}
                      >
                        {t(`lab.models.${id}`)}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>

            {/* Lab paneli keng ekran uchun: telefonda alohida sahifada ochiladi */}
            <div className="relative mt-6 hidden aspect-video overflow-hidden rounded-2xl bg-ink-950 lg:block">
              {on ? (
                <iframe key={`${model}-${lang}`} src={labUrl({ lang, model, embed: true })} title={`OlamLab: ${t(`lab.models.${model}`)}`} allow="camera; microphone; fullscreen" className="absolute inset-0 h-full w-full" />
              ) : (
                <>
                  <img src="/video/heart.jpg" alt="" className="h-full w-full object-cover opacity-50" />
                  <div className="absolute inset-0 grid place-items-center">
                    <button type="button" onClick={() => setOn(true)} className="btn-primary"><MonitorPlay className="h-5 w-5" aria-hidden="true" />{t('lab.start')}</button>
                  </div>
                </>
              )}
            </div>

            <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="muted max-w-2xl text-sm leading-relaxed">{t('lab.note')}</p>
              <a href={labUrl({ lang, model })} target="_blank" rel="noopener noreferrer" className="btn-ghost shrink-0">
                <ExternalLink className="h-4 w-4" aria-hidden="true" />{t('lab.open')}
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
