import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { useEffect, useState } from 'react'
import { getFirebase } from '../../lib/firebase'
import { REPORTED_UPI, UPI_REGISTRY } from '../../lib/sample'
import { getSession } from '../session/session'

/**
 * Things shared between people: the Shared Scam List, family links and alerts, and evidence fingerprints.
 * Cloud accounts use Firestore (guarded by firebase/firestore.rules); the device demo keeps them in this browser.
 */
const cloud = () => {
  const s = getSession()
  const fb = getFirebase()
  return s.mode === 'cloud' && s.uid && fb ? { db: fb.db, uid: s.uid } : null
}

const local = {
  get<T>(key: string, fallback: T): T {
    try {
      return (JSON.parse(localStorage.getItem(key) ?? 'null') as T) ?? fallback
    } catch {
      return fallback
    }
  },
  set(key: string, value: unknown) {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* storage blocked */
    }
    window.dispatchEvent(new Event(LOCAL_EVENT))
  },
}

const LOCAL_EVENT = 'hs-local-change'

/** Device-mode value that re-reads whenever this tab changes it. */
function useLocal<T>(key: string, fallback: T): T {
  const [value, setValue] = useState<T>(() => local.get(key, fallback))
  useEffect(() => {
    const update = () => setValue(local.get(key, fallback))
    window.addEventListener(LOCAL_EVENT, update)
    return () => window.removeEventListener(LOCAL_EVENT, update)
    // fallback is a fresh literal each render; the key decides what is read
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  return value
}

// ---------- Shared Scam List ----------

export type ReportType = 'phone' | 'upi' | 'link' | 'qr' | 'app'
export type ReportKind = 'police' | 'bank' | 'care' | 'job' | 'other'

export interface ListedScam {
  key: string
  shown: string
  type: ReportType
  kind: ReportKind
  count: number
}

/** The same scammer typed different ways (spaces, +91, capitals, https://) gets one key. */
export function reportKey(type: ReportType, value: string) {
  let v = value.trim().toLowerCase()
  if (type === 'phone') v = v.replace(/[^\d]/g, '').replace(/^(91|0)(?=\d{10}$)/, '')
  if (type === 'link') v = v.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '')
  return `${type}-${v.replace(/[^a-z0-9@._-]/g, '_')}`.slice(0, 120)
}

export class AlreadyReported extends Error {}

/** What kind of identifier the person typed in "also used". */
export const guessType = (value: string): ReportType => {
  const v = value.trim()
  if (/^[+\d][\d\s-]{7,}$/.test(v)) return 'phone'
  if (/^[\w.-]+@[a-z]+$/i.test(v)) return 'upi'
  return /\.[a-z]{2,}(\/|$)/i.test(v) ? 'link' : 'app'
}

/** Two identifiers used by the same scammer. They carry no trace of who reported them. */
export interface ScamLink {
  a: string
  b: string
}

export async function linkScammers(a: string, b: string) {
  const [x, y] = [a.trim().slice(0, 120), b.trim().slice(0, 120)].sort()
  if (!x || !y || x === y) return
  const c = cloud()
  // One document per pair, so the same pair reported twice stays one line on the map.
  if (c) await setDoc(doc(c.db, 'scamLinks', `${reportKey(guessType(x), x)}__${reportKey(guessType(y), y)}`), { a: x, b: y, at: new Date().toISOString() })
  else local.set('hs.links', [{ a: x, b: y }, ...local.get<ScamLink[]>('hs.links', [])])
}

export function useScamLinks(): ScamLink[] | null {
  const [list, setList] = useState<ScamLink[] | null>(null)
  const device = useLocal<ScamLink[]>('hs.links', [])
  useEffect(() => {
    const c = cloud()
    if (!c) return
    return onSnapshot(
      query(collection(c.db, 'scamLinks'), orderBy('at', 'desc'), limit(200)),
      (snap) => setList(snap.docs.map((d) => ({ a: d.data().a as string, b: d.data().b as string }))),
      () => setList([]),
    )
  }, [])
  return cloud() ? list : device
}

export async function reportScam(type: ReportType, value: string, kind: ReportKind) {
  const key = reportKey(type, value)
  const c = cloud()
  if (c) {
    const reportRef = doc(c.db, 'reports', `${c.uid}_${key}`)
    if ((await getDoc(reportRef).catch(() => null))?.exists()) throw new AlreadyReported()
    const listRef = doc(c.db, 'scamList', key)
    const listed = await getDoc(listRef)
    const batch = writeBatch(c.db)
    batch.set(reportRef, { key, type, kind, at: new Date().toISOString() })
    if (listed.exists()) batch.update(listRef, { count: increment(1), lastAt: new Date().toISOString() })
    else batch.set(listRef, { shown: value.trim().slice(0, 120), type, kind, count: 1, lastAt: new Date().toISOString() })
    try {
      await batch.commit()
    } catch (e) {
      if ((e as { code?: string }).code === 'permission-denied') throw new AlreadyReported()
      throw e
    }
    return
  }
  const mine = local.get<ListedScam[]>('hs.reports', [])
  if (mine.some((r) => r.key === key)) throw new AlreadyReported()
  local.set('hs.reports', [{ key, shown: value.trim(), type, kind, count: 1 }, ...mine])
}

/** The most reported scammers, live. */
export function useScamList(size = 6): ListedScam[] | null {
  const [list, setList] = useState<ListedScam[] | null>(null)
  const device = useLocal<ListedScam[]>('hs.reports', [])
  useEffect(() => {
    const c = cloud()
    if (!c) return
    return onSnapshot(
      query(collection(c.db, 'scamList'), orderBy('count', 'desc'), limit(size)),
      (snap) => setList(snap.docs.map((d) => ({ key: d.id, ...(d.data() as Omit<ListedScam, 'key'>) }))),
      () => setList([]),
    )
  }, [size])
  return cloud() ? list : device
}

/** How many people reported this UPI ID, for the Shield Score. */
export async function reportsFor(type: ReportType, value: string): Promise<number> {
  const key = reportKey(type, value)
  const c = cloud()
  if (!c) return local.get<ListedScam[]>('hs.reports', []).filter((r) => r.key === key).length
  const snap = await getDoc(doc(c.db, 'scamList', key)).catch(() => null)
  return snap?.exists() ? (snap.data().count as number) : 0
}

/** From this many different people the app calls it a scam, for everyone. Below it: "reported, not confirmed". */
export const SCAM_FROM = 5

export interface ReportInfo {
  count: number
  kind?: ReportKind
}

/** Reports that ship with the app, so the warning also works for the practice scammers and with no connection. */
const known = (upi: string) => Math.max(REPORTED_UPI[upi] ?? 0, UPI_REGISTRY[upi]?.reports ?? 0)

/**
 * How many people reported this receiver, live: when someone else sends a report, everybody's screen changes.
 * A payment to a mobile number also looks at reports about that number.
 */
export function useReports(upiId: string): ReportInfo {
  const upi = upiId.trim().toLowerCase()
  const phone = /^\d{10}(?=@)/.exec(upi)?.[0]
  const keys = upi ? [reportKey('upi', upi), ...(phone ? [reportKey('phone', phone)] : [])] : []
  const joined = keys.join('|')
  const [live, setLive] = useState<Record<string, ReportInfo>>({})
  const mine = useLocal<ListedScam[]>('hs.reports', [])
  useEffect(() => {
    const c = cloud()
    if (!c || !joined) return
    const stops = joined.split('|').map((key) =>
      onSnapshot(
        doc(c.db, 'scamList', key),
        (snap) => setLive((l) => ({ ...l, [key]: snap.exists() ? { count: snap.data().count as number, kind: snap.data().kind as ReportKind } : { count: 0 } })),
        () => {},
      ),
    )
    return () => stops.forEach((s) => s())
  }, [joined])
  const found = keys.map((key) => (cloud() ? live[key] : mine.find((r) => r.key === key))).filter((x): x is ReportInfo => !!x && x.count > 0)
  return { count: found.reduce((n, r) => n + r.count, known(upi)), kind: found[0]?.kind ?? (known(upi) && OFFICIAL_NAME.test(upi) ? 'police' : undefined) }
}
const OFFICIAL_NAME = /rbi|police|cbi|customs/

// ---------- Evidence fingerprints ----------

export interface EvidenceItem {
  id: string
  name: string
  hash: string
  caseId: string
  at: string
  anchor?: { tx: string; network: string; root: string; url?: string | null; leaves?: string[] }
}

export function useEvidence(): EvidenceItem[] {
  const [items, setItems] = useState<EvidenceItem[]>([])
  const device = useLocal<EvidenceItem[]>('hs.evidence', [])
  useEffect(() => {
    const c = cloud()
    if (!c) return
    return onSnapshot(
      query(collection(c.db, 'evidence', c.uid, 'items'), orderBy('at', 'desc'), limit(100)),
      (snap) => setItems(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EvidenceItem, 'id'>) }))),
      () => setItems([]),
    )
  }, [])
  return cloud() ? items : device
}

export async function saveEvidence(items: Omit<EvidenceItem, 'id'>[]): Promise<EvidenceItem[]> {
  const c = cloud()
  const saved = items.map((i) => ({ ...i, id: `e-${i.hash.slice(2, 14)}-${Date.now().toString(36)}` }))
  if (c) {
    const batch = writeBatch(c.db)
    for (const item of saved) {
      const { id, ...data } = item
      if (!data.anchor) delete data.anchor
      batch.set(doc(c.db, 'evidence', c.uid, 'items', id), data)
    }
    await batch.commit()
  } else {
    local.set('hs.evidence', [...saved, ...local.get<EvidenceItem[]>('hs.evidence', [])])
  }
  return saved
}

export async function saveAnchor(ids: string[], anchor: NonNullable<EvidenceItem['anchor']>) {
  const c = cloud()
  if (c) {
    await Promise.all(ids.map((id) => updateDoc(doc(c.db, 'evidence', c.uid, 'items', id), { anchor })))
    return
  }
  local.set(
    'hs.evidence',
    local.get<EvidenceItem[]>('hs.evidence', []).map((i) => (ids.includes(i.id) ? { ...i, anchor } : i)),
  )
}

// ---------- Family ----------

export interface FamilyLink {
  id: string
  from: string
  to: string
  fromName: string
  toName: string
}

export interface FamilyAlert {
  id: string
  from: string
  to: string
  fromName: string
  type: 'scamStopped' | 'held' | 'warned'
  amountPaise: number
  payee: string
  at: string
  status: 'open' | 'held' | 'approved' | 'stopped'
}

const inviteCode = () => {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => abc[b % abc.length]).join('')
}

/** Makes an invite for a family member to start protecting me. Returns the link to share. */
export async function createInvite(name: string): Promise<string> {
  const code = inviteCode()
  const c = cloud()
  if (c) await setDoc(doc(c.db, 'invites', code), { from: c.uid, name, createdAt: serverTimestamp() })
  return `${window.location.origin}/join/${code}`
}

export type JoinResult = 'joined' | 'notFound' | 'self' | 'needAccount'

/** Called by the family member who opened the invite link. */
export async function acceptInvite(code: string, myName: string): Promise<JoinResult> {
  const c = cloud()
  if (!c) return 'needAccount'
  const invite = await getDoc(doc(c.db, 'invites', code)).catch(() => null)
  if (!invite?.exists()) return 'notFound'
  const from = invite.data().from as string
  if (from === c.uid) return 'self'
  await setDoc(doc(c.db, 'links', `${from}_${c.uid}`), {
    from,
    to: c.uid,
    fromName: invite.data().name as string,
    toName: myName,
    invite: code,
    createdAt: serverTimestamp(),
  })
  return 'joined'
}

/** My links: people who protect me (I am `from`) and people I protect (I am `to`). */
export function useFamily() {
  const [links, setLinks] = useState<{ guardians: FamilyLink[]; protecting: FamilyLink[] } | null>(null)
  useEffect(() => {
    const c = cloud()
    if (!c) return
    let guardians: FamilyLink[] = []
    let protecting: FamilyLink[] = []
    const push = () => setLinks({ guardians, protecting })
    const a = onSnapshot(query(collection(c.db, 'links'), where('from', '==', c.uid)), (s) => {
      guardians = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FamilyLink, 'id'>) }))
      push()
    })
    const b = onSnapshot(query(collection(c.db, 'links'), where('to', '==', c.uid)), (s) => {
      protecting = s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FamilyLink, 'id'>) }))
      push()
    })
    return () => {
      a()
      b()
    }
  }, [])
  return links
}

export async function removeLink(id: string) {
  const c = cloud()
  if (c) await deleteDoc(doc(c.db, 'links', id))
}

/** Tells every guardian about a stopped scam or a payment waiting for their OK. */
export async function alertFamily(type: FamilyAlert['type'], amount: number, payee: string, guardians: string[], fromName: string) {
  const c = cloud()
  if (!c || !guardians.length) return []
  const at = new Date().toISOString()
  const ids: string[] = []
  await Promise.all(
    guardians.map(async (to) => {
      const ref = doc(collection(c.db, 'alerts'))
      ids.push(ref.id)
      await setDoc(ref, { from: c.uid, to, fromName, type, amountPaise: Math.round(amount * 100), payee: payee.slice(0, 80), at, status: type === 'held' ? 'held' : 'open' })
    }),
  )
  return ids
}

/** Alerts sent to me as a guardian, newest first, live. */
export function useAlertsForMe(): FamilyAlert[] {
  const [alerts, setAlerts] = useState<FamilyAlert[]>([])
  useEffect(() => {
    const c = cloud()
    if (!c) return
    return onSnapshot(
      query(collection(c.db, 'alerts'), where('to', '==', c.uid), orderBy('at', 'desc'), limit(20)),
      (snap) => setAlerts(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FamilyAlert, 'id'>) }))),
      () => setAlerts([]),
    )
  }, [])
  return alerts
}

export async function answerAlert(id: string, status: 'approved' | 'stopped') {
  const c = cloud()
  if (c) await updateDoc(doc(c.db, 'alerts', id), { status, answeredAt: new Date().toISOString() })
}

/** True when this person has a cloud account (family links need one). */
export const hasCloudAccount = () => cloud() !== null
