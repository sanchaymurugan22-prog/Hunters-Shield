import { Camera, CircleAlert, Image, QrCode, ScanLine, Upload, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { Button, Card, PageHeader } from '../../components/ui'
import { cn } from '../../lib/cn'
import { useIsLaptop } from '../../lib/useMediaQuery'
import { parseUpiQr, qrCheckLink, qrDetector, SAMPLE_QR } from './qr'

type CameraState = 'off' | 'starting' | 'on' | 'blocked' | 'unavailable'

/**
 * Camera preview and QR reading. Every code found goes to the QR Check screen first:
 * nothing is ever paid straight from a scan.
 */
function useQrScanner(onCode: (text: string) => void) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [state, setState] = useState<CameraState>('off')
  const [canRead] = useState(() => qrDetector() !== null)

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }, [])

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) return setState('unavailable')
    setState('starting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play().catch(() => {})
      }
      setState('on')
    } catch (e) {
      setState((e as DOMException).name === 'NotAllowedError' ? 'blocked' : 'unavailable')
    }
  }, [])

  // Look for a code a few times a second while the camera is on.
  useEffect(() => {
    const detector = qrDetector()
    if (state !== 'on' || !detector) return
    let busy = false
    const timer = setInterval(async () => {
      const video = videoRef.current
      if (busy || !video || video.readyState < 2) return
      busy = true
      try {
        const [hit] = await detector.detect(video)
        if (hit) onCode(hit.rawValue)
      } catch {
        /* keep trying */
      }
      busy = false
    }, 300)
    return () => clearInterval(timer)
  }, [state, onCode])

  useEffect(() => stop, [stop])
  return { videoRef, state, start, canRead }
}

function Frame({ videoRef, state, dark }: { videoRef: RefObject<HTMLVideoElement | null>; state: CameraState; dark: boolean }) {
  return (
    <div className={cn('relative aspect-square w-full overflow-hidden rounded-[28px]', dark ? 'bg-white/5' : 'bg-navy-900')}>
      <video ref={videoRef} muted playsInline className={cn('size-full object-cover', state === 'on' ? 'opacity-100' : 'opacity-0')} />
      {state !== 'on' ? (
        <span aria-hidden className="absolute inset-0 flex items-center justify-center text-white/30">
          <QrCode size={96} strokeWidth={1.2} />
        </span>
      ) : (
        <span aria-hidden className="absolute inset-x-6 top-1/2 h-0.5 animate-pulse bg-[#34d399] shadow-[0_0_16px_#34d399]" />
      )}
      {(['top-4 left-4 border-t-4 border-l-4 rounded-tl-2xl', 'top-4 right-4 border-t-4 border-r-4 rounded-tr-2xl', 'bottom-4 left-4 border-b-4 border-l-4 rounded-bl-2xl', 'bottom-4 right-4 border-b-4 border-r-4 rounded-br-2xl'] as const).map(
        (pos) => (
          <span key={pos} aria-hidden className={cn('absolute size-12 border-[#ff9933]', pos)} />
        ),
      )}
    </div>
  )
}

function CameraMessage({ state, onStart, onDark }: { state: CameraState; onStart: () => void; onDark: boolean }) {
  const { t } = useTranslation()
  if (state === 'on') return null
  if (state === 'blocked' || state === 'unavailable')
    return (
      <p role="alert" className={cn('m-0 text-center text-sm', onDark ? 'text-[#fecaca]' : 'text-danger-600')}>
        {t(state === 'blocked' ? 'scan.blocked' : 'scan.noCamera')}
      </p>
    )
  return (
    <Button onClick={onStart} disabled={state === 'starting'} icon={<Camera size={18} aria-hidden />} variant={onDark ? 'secondary' : 'primary'}>
      {t(state === 'starting' ? 'scan.starting' : 'scan.turnOn')}
    </Button>
  )
}

export function ScanQrPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const laptop = useIsLaptop()
  const fileRef = useRef<HTMLInputElement>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)

  const onCode = useCallback(
    (text: string) => {
      const qr = parseUpiQr(text)
      if (qr) void navigate(qrCheckLink(qr))
      else setNotice(t('scan.notUpi'))
    },
    [navigate, t],
  )
  const { videoRef, state, start, canRead } = useQrScanner(onCode)

  const readImage = async (file: File | undefined) => {
    if (!file) return
    const detector = qrDetector()
    if (!detector) return setNotice(t('scan.noReader'))
    try {
      const [hit] = await detector.detect(await createImageBitmap(file))
      if (hit) onCode(hit.rawValue)
      else setNotice(t('scan.noCodeInImage'))
    } catch {
      setNotice(t('scan.noCodeInImage'))
    }
  }
  const onFile = (e: ChangeEvent<HTMLInputElement>) => void readImage(e.target.files?.[0])

  const sample = (
    <button type="button" onClick={() => onCode(SAMPLE_QR)} className="cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold text-inherit underline">
      {t('scan.trySample')}
    </button>
  )
  const fileInput = <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />

  if (!laptop) {
    // Phone: the full-screen camera view from the design.
    return (
      <div className="bg-mesh-dark fixed inset-0 z-40 flex flex-col overflow-y-auto px-6 pt-5 pb-8 text-white">
        <header className="flex items-center gap-3">
          <Link to="/" aria-label={t('common.close')} className="inline-flex size-11 items-center justify-center rounded-[14px] border border-white/15 bg-white/8 text-white">
            <X size={22} aria-hidden />
          </Link>
          <h1 className="m-0 flex-1 text-xl font-extrabold">{t('scan.title')}</h1>
          <ScanLine size={22} aria-hidden className="text-[#ff9933]" />
        </header>
        <div className="flex flex-1 flex-col items-center justify-center gap-5 py-6">
          <div className="w-full max-w-[300px]">
            <Frame videoRef={videoRef} state={state} dark />
          </div>
          <p className="m-0 text-center text-[15px] text-[#c7d2fe]">{t('scan.hold')}</p>
          <CameraMessage state={state} onStart={() => void start()} onDark />
          {notice ? (
            <p role="status" className="m-0 text-center text-sm text-[#ffd29a]">
              {notice}
            </p>
          ) : null}
          {!canRead ? <p className="m-0 text-center text-[13px] text-[#a9b3d6]">{sample}</p> : null}
        </div>
        <p className="m-0 flex gap-2.5 rounded-2xl border border-white/15 bg-white/8 px-4 py-3 text-[13px] leading-[19px] text-[#e6eaff]">
          <CircleAlert size={18} aria-hidden className="mt-0.5 shrink-0 text-[#ff9933]" />
          <span>
            {t('scan.ruleStart')} <strong>{t('scan.ruleSends')}</strong> {t('scan.ruleEnd')}
          </span>
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Button variant="secondary" icon={<Image size={18} aria-hidden />} onClick={() => fileRef.current?.click()}>
            {t('scan.gallery')}
          </Button>
          <Link to="/receive" className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/8 font-bold text-white no-underline">
            <QrCode size={18} aria-hidden />
            {t('scan.myQr')}
          </Link>
        </div>
        {fileInput}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('scan.laptopTitle')} crumbs={[{ label: t('nav.home'), to: '/' }]} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(300px,0.8fr)]">
        <div className="grid gap-6 xl:grid-cols-2">
          <Card padding="lg" className="flex flex-col items-center gap-4">
            <h2 className="m-0 self-start text-base font-extrabold">{t('scan.laptopCamera')}</h2>
            <div className="w-full max-w-[340px]">
              <Frame videoRef={videoRef} state={state} dark={false} />
            </div>
            <p className="m-0 text-center text-sm text-ink-muted">{t('scan.hold')}</p>
            <CameraMessage state={state} onStart={() => void start()} onDark={false} />
          </Card>
          <Card padding="lg" className="flex flex-col gap-4">
            <h2 className="m-0 text-base font-extrabold">{t('scan.upload')}</h2>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault()
                setDragging(true)
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragging(false)
                void readImage(e.dataTransfer.files[0])
              }}
              className={cn(
                'flex flex-1 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-8 text-center text-sm text-ink-muted transition',
                dragging ? 'border-blue-600 bg-blue-100' : 'border-[#c5ccda] bg-surface-soft hover:border-blue-500',
              )}
            >
              <Upload size={32} aria-hidden className="text-blue-600" />
              {t('scan.drop')}
            </button>
            {fileInput}
            {notice ? (
              <p role="status" className="m-0 text-sm font-semibold text-caution-700">
                {notice}
              </p>
            ) : null}
            {!canRead ? <p className="m-0 text-[13px] text-ink-muted">{sample}</p> : null}
          </Card>
        </div>
        <aside className="flex flex-col gap-6">
          <Card className="flex flex-col gap-3">
            <h2 className="m-0 text-base font-extrabold">{t('scan.looksFor')}</h2>
            <ul className="m-0 flex list-none flex-col gap-3 p-0 text-sm">
              {(['name', 'amount', 'links', 'reported'] as const).map((k) => (
                <li key={k} className="flex gap-2.5">
                  <CircleAlert size={18} aria-hidden className="mt-0.5 shrink-0 text-caution-600" />
                  {t(`scan.check.${k}`)}
                </li>
              ))}
            </ul>
          </Card>
          <p className="m-0 flex gap-2.5 rounded-2xl border border-[rgb(242_96_12/0.25)] bg-caution-100 p-4 text-sm leading-[21px]">
            <CircleAlert size={20} aria-hidden className="mt-0.5 shrink-0 text-caution-600" />
            <span>
              <strong>{t('scan.remember')}</strong> {t('scan.ruleStart')} <strong>{t('scan.ruleSends')}</strong> {t('scan.ruleEnd')}
            </span>
          </p>
        </aside>
      </div>
    </div>
  )
}
