import { motion } from 'framer-motion'

// Ekranga kirganda bir marta paydo bo'ladi
export default function Reveal({ children, delay = 0, y = 24, className = '' }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

export function SectionHead({ eyebrow, title, subtitle }) {
  return (
    <Reveal className="mx-auto max-w-3xl text-center">
      <span className="eyebrow">{eyebrow}</span>
      <h2 className="heading mt-5 text-2xl leading-tight sm:text-3xl md:text-4xl">{title}</h2>
      <p className="muted mx-auto mt-4 max-w-2xl text-base leading-relaxed sm:text-lg">{subtitle}</p>
    </Reveal>
  )
}
