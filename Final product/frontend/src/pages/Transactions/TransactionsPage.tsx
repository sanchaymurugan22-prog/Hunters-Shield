import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Loader2, Receipt, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { fetchRecentUserActivity } from '../../services/firestoreService';
import type { DemoActivityLog } from '../../types';

const FALLBACK_DEMO_ACTIVITY: DemoActivityLog[] = [
  {
    id: 'demo-1',
    title: 'Sample Payment Check (₹147.85)',
    category: 'fraud_check',
    riskDecision: 'ALLOW',
    amountInr: 147.85,
    createdAt: new Date().toISOString(),
    note: 'Illustrative demo activity · Known recipient',
  },
  {
    id: 'demo-2',
    title: 'KYC Call Warning Check',
    category: 'scam_check',
    riskDecision: 'VERIFY',
    createdAt: new Date().toISOString(),
    note: 'Illustrative demo activity · Urgency signal flagged',
  },
];

export const TransactionsPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [logs, setLogs] = useState<DemoActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      if (user && !user.isDemoUser) {
        try {
          const items = await fetchRecentUserActivity(user.uid);
          if (active) {
            setLogs(items.length > 0 ? items : FALLBACK_DEMO_ACTIVITY);
            setLoading(false);
            return;
          }
        } catch {
          // Fall back cleanly if Firestore rules/indexes are not deployed yet
        }
      }
      if (active) {
        setLogs(FALLBACK_DEMO_ACTIVITY);
        setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user]);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="hs-kicker">Activity &amp; Simulated Payment Log</div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#10284b] tracking-tight mt-1 mb-1">
            Recent Safety Checks &amp; Demo Activity
          </h1>
          <p className="text-xs md:text-sm text-[#61738a] m-0">
            Displays your recent V3 assessments and simulated payment previews (no real UPI ledger
            access).
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/fraud-detection')}
          className="hs-btn-primary py-2.5 px-4 text-xs inline-flex items-center gap-1.5"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>New Transaction Check</span>
        </button>
      </header>

      <section className="hs-card-surface p-5">
        {loading ? (
          <div className="py-8 flex items-center justify-center gap-2 text-xs text-[#718096]">
            <Loader2 className="w-4 h-4 animate-spin text-[#1769d2]" />
            <span>Loading recent activity...</span>
          </div>
        ) : (
          <div className="divide-y divide-[#eef2f6]">
            {logs.map((item) => (
              <div key={item.id} className="py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-[#edf4ff] text-[#1769d2] grid place-items-center flex-none">
                    <Receipt className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <strong className="block text-xs text-[#10284b] truncate">{item.title}</strong>
                    <span className="block text-[11px] text-[#718096] truncate">{item.note}</span>
                  </div>
                </div>
                <div className="text-right flex-none">
                  {item.riskDecision && (
                    <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#f4f7fb] text-[#10284b]">
                      {item.riskDecision}
                    </span>
                  )}
                  <div className="text-[10px] text-[#8b98a8] mt-1 flex items-center justify-end gap-1">
                    <Clock className="w-3 h-3" />
                    <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
