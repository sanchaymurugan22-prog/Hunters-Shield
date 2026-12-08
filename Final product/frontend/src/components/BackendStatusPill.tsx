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
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e5ebf2] bg-white px-3 py-1 text-[11px] font-semibold text-[#718096]">
        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1769d2]" />
        Checking V3 ML API...
      </span>
    );
  }

  if (state === 'online') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
        V3 ML Backend Online
      </span>
    );
  }

  return (
    <span
      title={`FastAPI server not reachable at ${API_BASE}`}
      className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-800"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-600" />
      V3 ML Backend Offline ({API_BASE})
    </span>
  );
};
