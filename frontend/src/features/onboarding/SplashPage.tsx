import { ArrowRight } from 'lucide-react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { homeFor, useSession } from '../session/session'

/** The first thing people see: the shield on the dark night sky, and one way forward. */
export function SplashPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const session = useSession()
  const next = homeFor(session)

  // Someone already signed in sees the splash briefly, then their Home, like any banking app.
  useEffect(() => {
    if (next !== '/') return
    const timer = setTimeout(() => void navigate('/', { replace: true }), 1200)
    return () => clearTimeout(timer)
  }, [next, navigate])
  return (
    <main
      id="main"
      className="bg-mesh-dark relative flex min-h-dvh flex-col items-center justify-between overflow-hidden px-8 pt-18 pb-12 text-white"
    >
      <span aria-hidden className="rosette absolute top-1/2 left-1/2 size-[560px] -translate-x-1/2 -translate-y-[58%] animate-[spin_240s_linear_infinite] opacity-[0.22] motion-reduce:animate-none" />
      <span className="h-6" />
      <div className="rise relative flex flex-col items-center gap-6">
        <div className="animate-[hs-glow_3s_ease-in-out_infinite] rounded-[36px] bg-[conic-gradient(from_210deg,#ff9933,#ffffff,#138808,#1d4ed8,#6d28d9,#ff9933)] p-[3px]">
          <div className="flex size-28 items-center justify-center rounded-[33px] bg-[radial-gradient(80%_80%_at_30%_20%,#3b6bf0_0%,#1d4ed8_40%,#4c1d95_100%)]">
            <svg width="64" height="64" viewBox="0 0 48 48" fill="none" aria-hidden>
              <path d="M24 4 L40 10 V22 C40 32 33 40 24 44 C15 40 8 32 8 22 V10 Z" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
              <circle cx="24" cy="23" r="6.5" stroke="#fff" strokeWidth="3" />
              <path d="M24 11.5v5M24 29.5v5M12.5 23h5M30.5 23h5" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
        </div>
        <h1 className="m-0 bg-[linear-gradient(180deg,#fff_0%,#ffe2a8_100%)] bg-clip-text text-center text-[40px] font-extrabold text-transparent">
          {t('app.name')}
        </h1>
        <span aria-hidden className="bg-tricolour -mt-2.5 h-1 w-18 rounded-sm" />
        <p className="m-0 max-w-[260px] text-center text-base leading-6 text-[#c7d2fe]">{t('app.tagline')}</p>
      </div>
      <div className="relative flex flex-col items-center gap-5">
        <div aria-hidden className="flex gap-2">
          <span className="h-2 w-5.5 rounded-full bg-[#ff9933]" />
          <span className="size-2 rounded-full bg-white" />
          <span className="size-2 rounded-full bg-[#16b65c]" />
        </div>
        <Link
          to={next}
          autoFocus
          className="inline-flex items-center gap-2 rounded-full border border-white/18 bg-white/8 px-7 py-3.5 text-[15px] font-bold text-white no-underline backdrop-blur-md hover:bg-white/14"
        >
          {t('splash.continue')}
          <ArrowRight size={18} aria-hidden />
        </Link>
        <p className="m-0 text-xs text-[#8f9bc4]">{t('splash.footer')}</p>
      </div>
    </main>
  )
}
