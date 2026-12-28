import { useTranslation } from 'react-i18next'
import { motion, useReducedMotion } from 'framer-motion'
import { FlaskConical, Play } from 'lucide-react'
import { labUrl } from '../config'

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
}
const SCALE = [
  { key: 'ribosome', v: '2 × 10⁻⁸ m', c: 'bg-primary-500' },
  { key: 'cell', v: '2 × 10⁻⁵ m', c: 'bg-purple-500' },
  { key: 'human', v: '1.7 m', c: 'bg-rose-500' },
  { key: 'solar', v: '9 × 10¹² m', c: 'bg-gold-500' },
]

export default function Hero() {
  const { t, i18n } = useTranslation()
  const reduce = useReducedMotion()
  return (
    <section id="top" className="relative">
      <div className="container-x grid min-h-screen items-center gap-12 pb-16 pt-28 lg:grid-cols-[1fr_1.05fr]">
        <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.09 } } }} className="min-w-0 text-center lg:text-left">
          <motion.span variants={item} className="eyebrow">{t('hero.badge')}</motion.span>
          <motion.h1 variants={item} className="heading mt-6 text-[2rem] leading-[1.12] sm:text-5xl">
            {t('hero.title')} <span className="inline-block text-rose-600 dark:text-rose-400">{t('hero.titleAccent')}</span>
          </motion.h1>
          <motion.p variants={item} className="muted mx-auto mt-6 max-w-xl text-base leading-relaxed sm:text-lg lg:mx-0">
            {t('hero.subtitle')}
          </motion.p>
          <motion.div variants={item} className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <a href={labUrl({ lang: i18n.language })} className="btn-primary"><FlaskConical className="h-5 w-5" aria-hidden="true" />{t('hero.cta')}</a>
            <a href="#demo" className="btn-ghost"><Play className="h-5 w-5" aria-hidden="true" />{t('hero.ctaVideo')}</a>
          </motion.div>
          <motion.dl variants={item} className="mt-10 grid grid-cols-2 gap-x-5 gap-y-4 text-left sm:grid-cols-4">
            {SCALE.map((s) => (
              <div key={s.key} className="flex flex-col">
                <dt className="order-2 mt-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">{t(`hero.scale.${s.key}`)}</dt>
                <dd className="whitespace-nowrap text-sm font-extrabold tabular-nums text-slate-900 dark:text-white">
                  <span className={`mb-2 block h-0.5 ${s.c}`} />{s.v}
                </dd>
              </div>
            ))}
          </motion.dl>
        </motion.div>

        {/* Mahsulotning o'zi: labdan yozilgan klip */}
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} className="glass min-w-0 p-2.5">
          <video
            className="aspect-video w-full rounded-2xl bg-ink-900 object-cover"
            src="/video/cell.mp4" poster="/video/cell.jpg"
            autoPlay={!reduce} muted loop playsInline preload="metadata" aria-label={t('demo.items.cell.title')}
          />
          <p className="muted px-3 pb-1.5 pt-3 text-sm font-medium">{t('hero.caption')}</p>
        </motion.div>
      </div>
    </section>
  )
}
