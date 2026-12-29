// Rasmlar website/brand/make_logo.py bilan yasaladi. Qorong'i temada yozuv oq bo'ladi.
export default function Logo() {
  return (
    <a href="#top" aria-label="OlamLab" className="flex min-h-[44px] shrink-0 items-center rounded-full pl-1">
      <img src="/logo-light.webp" alt="" width="768" height="160" className="h-7 w-auto dark:hidden sm:h-9" />
      <img src="/logo-dark.webp" alt="" width="768" height="160" className="hidden h-7 w-auto dark:block sm:h-9" />
    </a>
  )
}
