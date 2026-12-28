import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'framer-motion'
import { useTheme } from '../context/ThemeContext'

// Qotirilgan fon: shisha kartalar ortida rang bo'lmasa, shisha ko'rinmaydi.
// Qorong'i temada koinot videosi, yorug' temada rangli tuman.
export default function Backdrop() {
  const { theme } = useTheme()
  const reduce = useReducedMotion()
  const ref = useRef(null)
  const dark = theme === 'dark'

  useEffect(() => {
    const v = ref.current
    if (!v) return
    v.muted = true // React `muted` atributini ishonchli qo'ymaydi, usiz avtoijro bloklanadi
    v.play?.().catch(() => {})
  }, [dark, reduce])

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      {dark ? (
        <>
          <img src="/olamlab-bg.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
          {!reduce && (
            <video ref={ref} className="absolute inset-0 h-full w-full object-cover" autoPlay muted loop playsInline preload="auto">
              <source src="/olamlab-bg.mp4" type="video/mp4" />
            </video>
          )}
          <div className="absolute inset-0 bg-ink-950/75" />
        </>
      ) : (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `radial-gradient(48% 52% at 12% 12%, rgba(90,210,240,.55), transparent 70%),
              radial-gradient(44% 50% at 88% 18%, rgba(123,120,232,.42), transparent 70%),
              radial-gradient(50% 50% at 78% 88%, rgba(232,120,174,.36), transparent 70%),
              radial-gradient(42% 44% at 18% 86%, rgba(248,201,140,.42), transparent 70%)`,
          }}
        />
      )}
    </div>
  )
}
