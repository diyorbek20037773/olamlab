export default function Logo() {
  return (
    <a href="#top" className="flex min-h-[44px] items-center gap-2.5 rounded-xl">
      <svg width="34" height="34" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <ellipse cx="16" cy="16" rx="14.2" ry="6.4" className="stroke-rose-500 dark:stroke-rose-400" strokeWidth="1.5" transform="rotate(-28 16 16)" />
        <ellipse cx="16" cy="16" rx="10.4" ry="4.4" className="stroke-purple-600 dark:stroke-purple-400" strokeWidth="1.5" transform="rotate(22 16 16)" />
        <circle cx="16" cy="16" r="4.1" className="fill-primary-600 dark:fill-primary-400" />
      </svg>
      <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white">OlamLab</span>
    </a>
  )
}
