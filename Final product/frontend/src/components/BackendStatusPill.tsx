import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, WifiOff } from 'lucide-react';
import { API_BASE, apiClient } from '../services/apiClient';

type PillState = 'checking' | 'waking' | 'online' | 'offline';

const RETRY_DELAYS_MS = [4000, 8000, 12000, 16000];
const MAX_WAKE_WINDOW_MS = 45000;
const WAKING_HINT_DELAY_MS = 3000;

export const BackendStatusPill: React.FC = () => {
  const [state, setState] = useState<PillState>('checking');
  const [retryCycle, setRetryCycle] = useState(0);

  useEffect(() => {
    let active = true;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let wakingHintTimer: ReturnType<typeof setTimeout> | undefined;
    const startedAt = Date.now();

    setState('checking');
    wakingHintTimer = setTimeout(() => {
      if (active) {
        setState((prev) => (prev === 'checking' ? 'waking' : prev));
      }
    }, WAKING_HINT_DELAY_MS);

    const scheduleRetryOrOffline = (attempt: number) => {
      const elapsed = Date.now() - startedAt;
      if (attempt >= RETRY_DELAYS_MS.length || elapsed >= MAX_WAKE_WINDOW_MS) {
        if (wakingHintTimer !== undefined) clearTimeout(wakingHintTimer);
        if (active) setState('offline');
        return;
      }

      const remaining = MAX_WAKE_WINDOW_MS - elapsed;
      const delay = Math.min(RETRY_DELAYS_MS[attempt], remaining);
      if (active) setState('waking');
      retryTimer = setTimeout(() => {
        if (active) void checkHealth(attempt + 1);
      }, delay);
    };

    const checkHealth = async (attempt: number) => {
      try {
        const res = await apiClient.getHealth();
        if (!active) return;
        if (res.models_loaded === true) {
          if (wakingHintTimer !== undefined) clearTimeout(wakingHintTimer);
          setState('online');
          return;
        }
        scheduleRetryOrOffline(attempt);
      } catch {
        if (!active) return;
        scheduleRetryOrOffline(attempt);
      }
    };

    void checkHealth(0);

    return () => {
      active = false;
      if (retryTimer !== undefined) clearTimeout(retryTimer);
      if (wakingHintTimer !== undefined) clearTimeout(wakingHintTimer);
    };
  }, [retryCycle]);

  if (state === 'checking') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e2e8f0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#64748b] whitespace-nowrap">
        <Loader2 className="w-3 h-3 animate-spin text-[#1769d2]" />
        <span>V3 Engine</span>
      </span>
    );
  }

  if (state === 'waking') {
    return (
      <span
        title={`Waking ML backend at ${API_BASE} (Render Free cold starts can take up to ~45s).`}
        className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50/90 px-2.5 py-1 text-[11px] font-semibold text-[#1769d2] whitespace-nowrap"
      >
        <Loader2 className="w-3 h-3 animate-spin text-[#1769d2]" />
        <span>Waking V3 ML...</span>
      </span>
    );
  }

  if (state === 'online') {
    return (
      <span
        title={`Connected to ${API_BASE}`}
        className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/90 px-2.5 py-1 text-[11px] font-bold text-emerald-800 whitespace-nowrap"
      >
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
        <span>V3 ML Online</span>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setRetryCycle((c) => c + 1)}
      aria-label="V3 ML Offline. Click to retry connection."
      title={`Unable to reach ML backend at ${API_BASE}. Click to retry.`}
      className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50/90 hover:bg-amber-100/90 transition px-2.5 py-1 text-[11px] font-bold text-amber-800 whitespace-nowrap cursor-pointer"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-600" />
      <span>V3 ML Offline</span>
    </button>
  );
};
