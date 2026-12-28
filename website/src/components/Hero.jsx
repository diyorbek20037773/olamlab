import { useTranslation } from 'react-i18next'
import { motion, useReducedMotion } from 'framer-motion'
import { FlaskConical, Play } from 'lucide-react'
import { labUrl } from '../config'

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
}
const SCALE = [
  { key: 'ribosome', v: ['2 × 10', '−8', ' m'] },
  { key: 'cell', v: ['2 × 10', '−5', ' m'] },
  { key: 'human', v: ['1.7 m'] },
  { key: 'solar', v: ['9 × 10', '12', ' m'] },
]

export default function Hero() {
  const { t, i18n } = useTranslation()
  const reduce = useReducedMotion()
  return (
    <section id="top" className="relative">
      <div className="container-x grid min-h-screen items-center gap-12 pb-16 pt-28 lg:grid-cols-[1fr_1.05fr]">
        <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.09 } } }} className="min-w-0 text-center lg:text-left">
          <motion.span variants={item} className="chip">{t('hero.badge')}</motion.span>
          <motion.h1 variants={item} className="heading mt-6 text-[2.6rem] leading-[1.08] sm:text-6xl xl:text-[4.25rem]">
            {t('hero.title')} <span className="inline-block">{t('hero.titleAccent')}</span>
          </motion.h1>
          <motion.p variants={item} className="muted mx-auto mt-6 max-w-xl text-base leading-relaxed sm:text-lg lg:mx-0">
            {t('hero.subtitle')}
          </motion.p>
          <motion.div variants={item} className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <a href={labUrl({ lang: i18n.language })} className="btn-primary"><FlaskConical className="h-5 w-5" aria-hidden="true" />{t('hero.cta')}</a>
            <a href="#demo" className="btn-ghost"><Play className="h-5 w-5" aria-hidden="true" />{t('hero.ctaVideo')}</a>
          </motion.div>
          <motion.dl variants={item} className="mt-10 grid grid-cols-2 gap-x-2 gap-y-5 text-left sm:grid-cols-4">
            {SCALE.map((s) => (
              <div key={s.key} className="flex flex-col">
                <dt className="order-2 mt-0.5 text-sm text-ink-2">{t(`hero.scale.${s.key}`)}</dt>
                <dd className="whitespace-nowrap text-base font-semibold tabular-nums text-ink">
                  <span className="mb-2.5 block h-1 rounded-full bg-accent" />{s.v[0]}{s.v[1] && <sup className="text-[0.7em]">{s.v[1]}</sup>}{s.v[2]}
                </dd>
              </div>
            ))}
          </motion.dl>
        </motion.div>

        {/* Mahsulotning o'zi: labdan yozilgan klip */}
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} className="glass min-w-0 p-3">
          <video
            className="aspect-video w-full rounded-inner bg-screen object-cover"
            src="/video/cell.mp4" poster="/video/cell.jpg"
            autoPlay={!reduce} muted loop playsInline preload="metadata" aria-label={t('demo.items.cell.title')}
          />
          <p className="muted px-3 pb-1.5 pt-3 text-sm font-semibold">{t('hero.caption')}</p>
        </motion.div>
      </div>
    </section>
  )
}
