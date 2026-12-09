import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import type {
  AssessmentResult,
  DemoActivityLog,
  LanguageCode,
  UserSafetyPreferences,
} from '../types';

export async function saveUserProfile(
  uid: string,
  data: {
    email: string;
    displayName: string;
    language: LanguageCode;
    phoneNumber?: string;
    preferences?: UserSafetyPreferences;
  },
): Promise<void> {
  if (!db) return;
  const userPayload: Record<string, unknown> = {
    uid,
    email: data.email,
    displayName: data.displayName,
    updatedAt: serverTimestamp(),
  };
  if (data.phoneNumber !== undefined) {
    userPayload.phoneNumber = data.phoneNumber;
  }

  const prefPayload: Record<string, unknown> = {
    userId: uid,
    language: data.language,
    updatedAt: serverTimestamp(),
  };
  if (data.preferences) {
    prefPayload.scamAlertsEnabled = data.preferences.scamAlertsEnabled;
    prefPayload.highRiskWarnings = data.preferences.highRiskWarnings;
    prefPayload.maskBalanceDefault = data.preferences.maskBalanceDefault;
  }

  await Promise.all([
    setDoc(doc(db, 'users', uid), userPayload, { merge: true }),
    setDoc(doc(db, 'user_preferences', uid), prefPayload, { merge: true }),
  ]);
}

export async function fetchUserSettings(uid: string): Promise<{
  displayName?: string;
  phoneNumber?: string;
  preferences?: Partial<UserSafetyPreferences>;
}> {
  if (!db) return {};
  const [userSnap, prefSnap] = await Promise.all([
    getDoc(doc(db, 'users', uid)),
    getDoc(doc(db, 'user_preferences', uid)),
  ]);
  const userData = userSnap.exists() ? userSnap.data() : {};
  const prefData = prefSnap.exists() ? prefSnap.data() : {};
  return {
    displayName: typeof userData?.displayName === 'string' ? userData.displayName : undefined,
    phoneNumber: typeof userData?.phoneNumber === 'string' ? userData.phoneNumber : undefined,
    preferences: {
      scamAlertsEnabled:
        typeof prefData?.scamAlertsEnabled === 'boolean' ? prefData.scamAlertsEnabled : undefined,
      highRiskWarnings:
        typeof prefData?.highRiskWarnings === 'boolean' ? prefData.highRiskWarnings : undefined,
      maskBalanceDefault:
        typeof prefData?.maskBalanceDefault === 'boolean' ? prefData.maskBalanceDefault : undefined,
    },
  };
}

export async function fetchUserLanguage(uid: string): Promise<LanguageCode | null> {
  if (!db) return null;
  const prefSnap = await getDoc(doc(db, 'user_preferences', uid));
  if (prefSnap.exists()) {
    const lang = prefSnap.data()?.language;
    if (typeof lang === 'string') return lang as LanguageCode;
  }
  const userSnap = await getDoc(doc(db, 'users', uid));
  if (userSnap.exists()) {
    const lang = userSnap.data()?.language;
    if (typeof lang === 'string') return lang as LanguageCode;
  }
  return null;
}

export async function saveAssessmentRecord(
  uid: string,
  result: AssessmentResult,
  summaryLabel: string,
): Promise<void> {
  if (!db) return;
  const targetCollection =
    result.assessment_type === 'scam_exposure' ? 'scam_assessments' : 'fraud_assessments';

  await Promise.all([
    addDoc(collection(db, targetCollection), {
      userId: uid,
      assessmentType: result.assessment_type,
      scamExposureProbability: result.scam_exposure_probability,
      transactionFraudProbability: result.transaction_fraud_probability,
      riskDecision: result.risk_decision,
      riskLevel: result.risk_level,
      summaryLabel,
      prototypeOnly: true,
      createdAt: serverTimestamp(),
    }),
    addDoc(collection(db, 'user_activity'), {
      userId: uid,
      title: summaryLabel,
      category: result.assessment_type === 'scam_exposure' ? 'scam_check' : 'fraud_check',
      riskDecision: result.risk_decision,
      note: `Decision: ${result.risk_decision} (${result.risk_level})`,
      prototypeOnly: true,
      createdAt: serverTimestamp(),
    }),
  ]);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('hs:activity-updated'));
  }
}

export async function saveDemoTransactionActivity(
  uid: string,
  title: string,
  amountInr: number | undefined,
  note: string,
): Promise<void> {
  if (!db) return;
  await Promise.all([
    addDoc(collection(db, 'transaction_records'), {
      userId: uid,
      title,
      amountInr: amountInr ?? 0,
      status: 'SIMULATED_DEMO',
      note,
      prototypeOnly: true,
      createdAt: serverTimestamp(),
    }),
    addDoc(collection(db, 'user_activity'), {
      userId: uid,
      title,
      category: 'payment_demo',
      amountInr: amountInr ?? 0,
      note,
      prototypeOnly: true,
      createdAt: serverTimestamp(),
    }),
  ]);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('hs:activity-updated'));
  }
}

export async function fetchRecentUserActivity(uid: string): Promise<DemoActivityLog[]> {
  if (!db) return [];
  const q = query(
    collection(db, 'user_activity'),
    where('userId', '==', uid),
    orderBy('createdAt', 'desc'),
    limit(15),
  );
  const snaps = await getDocs(q);
  return snaps.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      title: String(data.title || 'Safety Activity'),
      category: (data.category as DemoActivityLog['category']) || 'payment_demo',
      riskDecision: data.riskDecision,
      amountInr: typeof data.amountInr === 'number' ? data.amountInr : undefined,
      createdAt: data.createdAt?.toDate?.()?.toISOString?.() ?? new Date().toISOString(),
      note: String(data.note || ''),
    };
  });
}
