import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, WifiOff } from 'lucide-react';
import { API_BASE, apiClient } from '../services/apiClient';

export const BackendStatusPill: React.FC = () => {
  const [state, setState] = useState<'checking' | 'online' | 'offline'>('checking');

  useEffect(() => {
    let active = true;
    apiClient
      .getHealth()
      .then((res) => {
        if (active) setState(res.models_loaded ? 'online' : 'offline');
      })
      .catch(() => {
        if (active) setState('offline');
      });
    return () => {
      active = false;
    };
  }, []);

  if (state === 'checking') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e2e8f0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#64748b]">
        <Loader2 className="w-3 h-3 animate-spin text-[#1769d2]" />
        <span>V3 Engine</span>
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
    <span
      title={`FastAPI server not reachable at ${API_BASE}. Start local backend or connect Render URL.`}
      className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50/90 px-2.5 py-1 text-[11px] font-bold text-amber-800 whitespace-nowrap"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-600" />
      <span>V3 ML Offline</span>
    </span>
  );
};
