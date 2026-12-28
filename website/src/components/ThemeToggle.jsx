import { Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useTheme } from '../context/ThemeContext'

export default function ThemeToggle() {
  const { t } = useTranslation()
  const { theme, toggle } = useTheme()
  const isDark = theme === 'dark'
  const label = t(isDark ? 'nav.toLight' : 'nav.toDark')
  return (
    <button type="button" onClick={toggle} aria-label={label} title={label} className="icon-btn">
      {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  )
}
