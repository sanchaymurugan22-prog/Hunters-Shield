import { appCheck } from './firebase';
import { getToken as getAppCheckToken } from 'firebase/app-check';
import type {
  AnalystOverviewResponse,
  AssessmentResult,
  AssistantChatRequest,
  AssistantChatResponse,
  SamplePreset,
  TransactionFeaturesInput,
} from '../types';

export const API_BASE = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1'
).replace(/\/+$/, '');

async function buildHeaders(idToken: string | null): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (idToken) {
    headers.Authorization = `Bearer ${idToken}`;
  }
  if (appCheck) {
    try {
      const tokenResult = await getAppCheckToken(appCheck, false);
      if (tokenResult?.token) {
        headers['X-Firebase-AppCheck'] = tokenResult.token;
      }
    } catch {
      // Allow local/dev fallback when App Check is optional
    }
  }
  return headers;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit,
  idToken: string | null,
): Promise<T> {
  const headers = await buildHeaders(idToken);
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: { ...headers, ...(options.headers as Record<string, string> | undefined) },
    });
  } catch {
    throw new Error(
      `ML backend is unreachable at ${API_BASE}. If hosted on Render Free, the service may be waking from a cold start (up to ~45s)—please wait a moment and try again.`,
    );
  }

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const payload = await res.json();
      if (typeof payload?.detail === 'string') {
        detail = payload.detail;
      } else if (Array.isArray(payload?.detail)) {
        detail = payload.detail.map((d: { msg?: string }) => d.msg || 'Validation error').join('; ');
      }
    } catch {
      // Keep default message
    }
    throw new Error(detail);
  }

  return (await res.json()) as T;
}

export const apiClient = {
  getHealth: () =>
    apiRequest<{ status: string; models_loaded: boolean }>('/health', { method: 'GET' }, null),

  assessScamExposure: (
    payload: {
      features: TransactionFeaturesInput;
      situation_notes?: string;
      language?: string;
    },
    idToken: string | null,
  ) =>
    apiRequest<AssessmentResult>(
      '/assessments/scam-exposure',
      { method: 'POST', body: JSON.stringify(payload) },
      idToken,
    ),

  assessTransactionFraud: (
    payload: {
      features: TransactionFeaturesInput;
      recipient_label?: string;
      language?: string;
    },
    idToken: string | null,
  ) =>
    apiRequest<AssessmentResult>(
      '/assessments/transaction-fraud',
      { method: 'POST', body: JSON.stringify(payload) },
      idToken,
    ),

  getSamplePresets: (idToken: string | null) =>
    apiRequest<{ presets: SamplePreset[] }>('/assessments/presets', { method: 'GET' }, idToken),

  chatAssistant: (payload: AssistantChatRequest, idToken: string | null) =>
    apiRequest<AssistantChatResponse>(
      '/assistant/chat',
      { method: 'POST', body: JSON.stringify(payload) },
      idToken,
    ),

  getAnalystOverview: (idToken: string | null) =>
    apiRequest<AnalystOverviewResponse>('/analytics/overview', { method: 'GET' }, idToken),
};
