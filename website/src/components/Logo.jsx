export default function Logo() {
  return (
    <a href="#top" className="flex min-h-[44px] items-center gap-2.5 rounded-full">
      <span className="grid h-11 w-11 place-items-center rounded-inner bg-accent-soft"><svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <ellipse cx="16" cy="16" rx="14.2" ry="6.4" className="stroke-accent" strokeWidth="1.5" transform="rotate(-28 16 16)" />
        <ellipse cx="16" cy="16" rx="10.4" ry="4.4" className="stroke-accent" strokeWidth="1.5" transform="rotate(22 16 16)" />
        <circle cx="16" cy="16" r="4.1" className="fill-accent" />
      </svg></span>
      <span className="text-xl font-bold tracking-[-0.03em] text-ink">OlamLab</span>
    </a>
  )
}
