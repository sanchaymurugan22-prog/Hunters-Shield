import { BellRing, Languages, Play, ShieldCheck, Users } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ShieldLogo } from '../../components/ShieldLogo'
import { ButtonLink, IconTile } from '../../components/ui'
import { LanguageSwitcher } from '../../components/shell/LanguageSwitcher'
import { SUPPORTED_LANGUAGES } from '../../i18n'
import { LANGUAGE_NAMES } from '../../i18n/languageNames'
import { useIsLaptop } from '../../lib/useMediaQuery'

const CHECKS = [
  { key: 'safe', dot: 'bg-safe', box: 'bg-safe-100 text-safe-700' },
  { key: 'check', dot: 'bg-caution', box: 'bg-caution-100 text-[#8a4006]' },
  { key: 'scam', dot: 'bg-danger', box: 'bg-danger-100 text-[#8e1c1c]' },
] as const

const POINTS = [
  { key: 'stop', icon: ShieldCheck },
  { key: 'language', icon: Languages },
  { key: 'family', icon: BellRing },
] as const

/** Phone: an illustrated welcome with the three things the app does. */
function PhoneWelcome() {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="bg-mesh-dark relative isolate flex h-[400px] items-center justify-center overflow-hidden rounded-b-[36px]">
        <span aria-hidden className="rosette absolute -top-16 -left-24 -z-10 size-[460px] opacity-[0.16]" />
        <div className="absolute top-4 right-4">
          <LanguageSwitcher onDark />
        </div>
        <div aria-hidden className="card rise relative flex w-[280px] flex-col gap-3 p-4.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-ink-muted">{t('welcome.checking')}</span>
            <span className="font-bold text-blue-600">0.2 s</span>
          </div>
          {CHECKS.map((c) => (
            <div key={c.key} className={`flex items-center gap-2.5 rounded-[14px] px-3 py-2.5 ${c.box}`}>
              <span className={`size-2.5 rounded-full ${c.dot}`} />
              <span className="text-[13px] font-semibold">{t(`welcome.example.${c.key}`)}</span>
            </div>
          ))}
        </div>
        <span className="bg-brand absolute right-13 bottom-9 flex size-14 items-center justify-center rounded-[18px] text-white">
          <ShieldCheck size={28} aria-hidden />
        </span>
      </div>
      <main id="main" className="flex flex-1 flex-col gap-5 px-6 pt-7 pb-8">
        <h1 className="m-0 text-[26px] leading-8 font-extrabold">{t('welcome.title')}</h1>
        <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
          {POINTS.map(({ key, icon: Icon }) => (
            <li key={key} className="flex items-center gap-3 text-[15px] leading-[21px]">
              <IconTile size="sm" className="size-8 rounded-[10px]">
                <Icon size={18} />
              </IconTile>
              {t(`welcome.point.${key}`)}
            </li>
          ))}
        </ul>
        <div className="flex-1" />
        <ButtonLink to="/signup" size="lg" block>
          {t('welcome.create')}
        </ButtonLink>
        <Link to="/login" className="p-1 text-center text-[15px] font-semibold text-blue-600 no-underline">
          {t('welcome.haveAccount')}
        </Link>
      </main>
    </div>
  )
}

const FEATURES = ['before', 'learns', 'family', 'proof'] as const

/** Laptop: the full landing page from the design. */
function LaptopLanding() {
  const { t } = useTranslation()
  return (
    <div className="bg-mesh-dark relative isolate min-h-dvh overflow-hidden px-12 pt-7 pb-14 text-white">
      <span aria-hidden className="rosette absolute top-24 -right-40 -z-10 size-[760px] opacity-[0.1]" />
      <div className="mx-auto flex max-w-[1240px] flex-col gap-14">
        <nav aria-label={t('welcome.landing.nav')} className="flex flex-wrap items-center gap-7">
          <span className="flex flex-1 items-center gap-3">
            <ShieldLogo size={40} />
            <span className="font-display text-xl font-extrabold">{t('app.name')}</span>
          </span>
          <a href="#how" className="text-[15px] font-semibold text-[#c7d2fe] no-underline hover:text-white">
            {t('welcome.landing.how')}
          </a>
          <Link to="/school" className="text-[15px] font-semibold text-[#c7d2fe] no-underline hover:text-white">
            {t('nav.scamSchool')}
          </Link>
          <Link to="/bank" className="text-[15px] font-semibold text-[#c7d2fe] no-underline hover:text-white">
            {t('welcome.landing.banks')}
          </Link>
          <LanguageSwitcher onDark />
          <Link to="/login" className="text-[15px] font-bold text-white no-underline">
            {t('welcome.landing.login')}
          </Link>
          <ButtonLink to="/signup">{t('welcome.landing.start')}</ButtonLink>
        </nav>

        <main id="main" className="flex flex-wrap items-center gap-12">
          <div className="rise flex flex-[1_1_520px] flex-col gap-6">
            <span className="self-start rounded-full bg-[rgb(126_226_176/0.14)] px-3.5 py-2 text-sm font-bold text-[#7ee2b0]">
              {t('welcome.landing.badge')}
            </span>
            <h1 className="m-0 text-6xl leading-[66px] font-extrabold tracking-[-1.8px]">
              {t('welcome.landing.titleStart')}{' '}
              <span className="bg-[linear-gradient(90deg,#ff9933_0%,#ffd29a_50%,#34d399_100%)] bg-clip-text text-transparent">
                {t('welcome.landing.titleHighlight')}
              </span>{' '}
              {t('welcome.landing.titleEnd')}
            </h1>
            <p className="m-0 max-w-[560px] text-[19px] leading-[30px] text-[#c7d2fe]">{t('welcome.landing.body')}</p>
            <div className="flex flex-wrap gap-3.5">
              <ButtonLink to="/signup" size="lg">
                {t('welcome.landing.startFree')}
              </ButtonLink>
              <ButtonLink to="/demo" size="lg" variant="ghost" className="bg-white/10 text-white hover:bg-white/16" icon={<Play size={18} aria-hidden />}>
                {t('welcome.landing.watch')}
              </ButtonLink>
            </div>
            <span className="text-sm text-[#8a9ad6]">
              {SUPPORTED_LANGUAGES.filter((c) => c !== 'en').map((c) => LANGUAGE_NAMES[c]).join(' · ')} · English
            </span>
          </div>

          <div aria-hidden className="flex flex-[1_1_420px] justify-center">
            <div className="relative h-[480px] w-[420px] max-w-full">
              <div className="absolute top-0 left-0 flex w-[300px] flex-col gap-3.5 rounded-[28px] border border-white/90 bg-white p-6 text-ink shadow-[0_30px_60px_rgb(0_0_0/0.35)]">
                <span className="text-[13px] font-extrabold tracking-wide text-ink-muted">{t('welcome.landing.scoreLabel')}</span>
                <div className="flex items-center gap-4">
                  <span className="flex size-19 items-center justify-center rounded-full border-8 border-danger-600 text-2xl font-extrabold text-danger-600">
                    94
                  </span>
                  <span className="flex flex-col gap-0.5">
                    <span className="text-lg font-extrabold text-danger-600">{t('welcome.landing.redTitle')}</span>
                    <span className="text-[13.5px] text-ink-muted">{t('welcome.landing.redBody')}</span>
                  </span>
                </div>
                <ul className="m-0 flex list-disc flex-col gap-2 pl-4 text-[13.5px]">
                  <li>{t('welcome.landing.reason1')}</li>
                  <li>{t('welcome.landing.reason2')}</li>
                  <li>{t('welcome.landing.reason3')}</li>
                </ul>
              </div>
              <div className="bg-safe absolute top-[250px] right-0 flex w-[300px] flex-col gap-2 rounded-3xl p-5 shadow-[0_30px_60px_rgb(0_0_0/0.35)]">
                <span className="text-[13px] font-extrabold tracking-wide text-[#c9f2dc]">{t('welcome.landing.guardian')}</span>
                <span className="text-xl font-extrabold">{t('welcome.landing.savedTitle')}</span>
                <span className="text-sm text-[#e4f7ec]">{t('welcome.landing.savedBody')}</span>
              </div>
              <div className="absolute bottom-0 left-10 flex items-center gap-3 rounded-[18px] border border-white/18 bg-white/10 px-4.5 py-3.5 backdrop-blur-md">
                <Users size={20} />
                <span className="text-sm text-[#e6eaff]">{t('welcome.landing.voiceLine')}</span>
              </div>
            </div>
          </div>
        </main>

        <section id="how" aria-label={t('welcome.landing.how')} className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
          {FEATURES.map((key) => (
            <div key={key} className="flex flex-col gap-2 rounded-[22px] border border-white/10 bg-white/6 p-5.5">
              <h2 className="m-0 text-[17px] font-extrabold">{t(`welcome.landing.feature.${key}.title`)}</h2>
              <p className="m-0 text-[14.5px] leading-[22px] text-[#c7d2fe]">{t(`welcome.landing.feature.${key}.body`)}</p>
            </div>
          ))}
        </section>
      </div>
    </div>
  )
}

export function WelcomePage() {
  return useIsLaptop() ? <LaptopLanding /> : <PhoneWelcome />
}
