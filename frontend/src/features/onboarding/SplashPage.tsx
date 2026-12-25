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

  // Someone who has used the app before sees the splash briefly, then Home (or the login screen after logging out).
  useEffect(() => {
    if (next !== '/' && next !== '/login') return
    const timer = setTimeout(() => void navigate(next, { replace: true }), 1200)
    return () => clearTimeout(timer)
  }, [next, navigate])
  return (
    <main
      id="main"
      className="bg-mesh-dark relative flex min-h-dvh flex-col items-center justify-between overflow-hidden px-8 pt-18 pb-12 text-white"
    >
      <span aria-hidden className="absolute top-1/2 left-1/2 size-[620px] -translate-x-1/2 -translate-y-[58%] opacity-[0.3]"><span className="rosette absolute inset-0 animate-[spin_120s_linear_infinite]" /></span>
      <span aria-hidden className="absolute top-1/2 left-1/2 size-[330px] -translate-x-1/2 -translate-y-[58%] opacity-[0.28]"><span className="rosette absolute inset-0 animate-[spin_90s_linear_infinite_reverse]" /></span>
      <span className="h-6" />
      <div className="relative flex flex-col items-center gap-6">
        <div className="pop">
        <div className="animate-[hs-glow_3s_ease-in-out_infinite] rounded-[36px] bg-[conic-gradient(from_210deg,#ff9933,#ffffff,#138808,#1d4ed8,#6d28d9,#ff9933)] p-[3px]">
          <div className="flex relative size-30 items-center justify-center overflow-hidden rounded-[33px] bg-[radial-gradient(80%_80%_at_30%_20%,#3b6bf0_0%,#1d4ed8_40%,#4c1d95_100%)]">
            <span aria-hidden className="absolute inset-x-0 top-0 h-1/2 bg-[linear-gradient(180deg,rgb(255_255_255/0.26)_0%,rgb(255_255_255/0)_100%)]" />
            <span aria-hidden className="sheen" />
            <svg className="relative" width="68" height="68" viewBox="0 0 48 48" fill="none" aria-hidden>
              <path d="M24 4 L40 10 V22 C40 32 33 40 24 44 C15 40 8 32 8 22 V10 Z" stroke="#fff" strokeWidth="3" strokeLinejoin="round" />
              <circle cx="24" cy="23" r="6.5" stroke="#fff" strokeWidth="3" />
              <path d="M24 11.5v5M24 29.5v5M12.5 23h5M30.5 23h5" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
            </svg>
          </div>
        </div>
        </div>
        <h1 className="rise m-0 pb-1 [animation-delay:180ms] bg-[linear-gradient(180deg,#fff_0%,#ffe2a8_100%)] bg-clip-text text-center text-[42px] font-extrabold text-transparent">
          {t('app.name')}
        </h1>
        <span aria-hidden className="edge-tricolour grow-x -mt-3 h-[3px] w-40 origin-center rounded-full [animation-delay:260ms]" />
        <p className="rise m-0 max-w-[280px] text-center text-[17px] leading-[26px] text-[#d3dbff] [animation-delay:300ms]">{t('app.tagline')}</p>
      </div>
      <div className="relative flex flex-col items-center gap-5">
        <Link
          to={next}
          autoFocus
          className="inline-flex items-center gap-2 press min-h-14 rounded-full border border-white/22 bg-white/12 px-9 text-base font-bold text-white no-underline shadow-[inset_0_1px_0_rgb(255_255_255/0.22)] hover:bg-white/18"
        >
          {t('splash.continue')}
          <ArrowRight size={19} aria-hidden className="animate-[hs-nudge_2.6s_ease-in-out_infinite]" />
        </Link>
        <p className="m-0 text-[13px] text-[#a9b4de]">{t('splash.footer')}</p>
      </div>
    </main>
  )
}
