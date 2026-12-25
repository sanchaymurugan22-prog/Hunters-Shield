import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { isAndroidApp, liveCall, NO_CALL, type LiveCall } from '../../lib/native'
import { savePayment, type PaymentDraft } from './draft'

/** Watches for a call while someone pays. The Android app can see calls; on the website this always says "none". */
export function useLiveCall(): LiveCall {
  const [call, setCall] = useState<LiveCall>(NO_CALL)
  useEffect(() => {
    if (!isAndroidApp()) return
    let live = true
    const look = () =>
      void liveCall().then((c) => {
        if (live) setCall((old) => (old.kind === c.kind && old.held === c.held ? old : c))
      })
    look()
    const timer = setInterval(look, 1000)
    return () => {
      live = false
      clearInterval(timer)
    }
  }, [])
  return call
}

/** A call that is not on hold: the caller can hear and talk. */
export const isTalking = (c: LiveCall) => c.kind !== 'none' && !c.held

/** The PIN screen looks again: a scammer may call back after the check. */
export function useCallAtPin(draft: PaymentDraft | null, busy = false) {
  const navigate = useNavigate()
  const talking = isTalking(useLiveCall())
  useEffect(() => {
    if (!talking || busy || !draft || draft.callOk) return
    savePayment({ ...draft, cleared: false, onCall: true, check: draft.check ?? 'light' })
    void navigate('/pay/guardian', { replace: true })
  }, [talking, busy, draft, navigate])
}

/**
 * Website only: a hint that a call is on. During a call Android gives the microphone to the call and every other
 * app hears complete silence (all zeros), which a working microphone never gives. Looked at only when the person
 * already allowed the microphone, for under a second, and nothing is kept.
 */
export async function microphone(): Promise<'taken' | 'free' | 'unknown'> {
  if (isAndroidApp() || import.meta.env.MODE === 'test') return 'unknown'
  let stream: MediaStream | undefined
  let audio: AudioContext | undefined
  try {
    const allowed = await navigator.permissions.query({ name: 'microphone' as PermissionName })
    if (allowed.state !== 'granted') return 'unknown'
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
    audio = new AudioContext()
    await audio.resume()
    const meter = audio.createAnalyser()
    audio.createMediaStreamSource(stream).connect(meter)
    const samples = new Float32Array(meter.fftSize)
    // The first moments can be empty on any phone, so look several times.
    for (let i = 0; i < 6; i++) {
      await new Promise((r) => setTimeout(r, 130))
      meter.getFloatTimeDomainData(samples)
      if (samples.some((s) => s !== 0)) return 'free'
    }
    return audio.state === 'running' ? 'taken' : 'unknown'
  } catch {
    return 'unknown'
  } finally {
    stream?.getTracks().forEach((t) => t.stop())
    void audio?.close().catch(() => {})
  }
}
