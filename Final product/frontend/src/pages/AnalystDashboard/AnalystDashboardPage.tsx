import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, BarChart3, Info, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../services/apiClient';
import type { AnalystOverviewResponse } from '../../types';

export const AnalystDashboardPage: React.FC = () => {
  const { getIdToken } = useAuth();
  const [data, setData] = useState<AnalystOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await getIdToken();
        const overview = await apiClient.getAnalystOverview(token);
        if (active) setData(overview);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not load analyst overview from FastAPI.',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [getIdToken]);

  if (loading) {
    return (
      <div className="hs-card-surface p-10 flex items-center justify-center gap-3 text-sm text-[#61738a]">
        <Loader2 className="w-5 h-5 animate-spin text-[#1769d2]" />
        <span>Loading V3 synthetic analytics...</span>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-xs text-red-800 flex items-start gap-2.5">
        <AlertCircle className="w-5 h-5 text-red-600 flex-none" />
        <div>
          <strong className="block mb-1">Analyst data unavailable</strong>
          <span>{error || 'Unknown error'}</span>
        </div>
      </div>
    );
  }

  const scamEval = data.model_evaluation.scam_exposure as Record<string, number | string>;
  const fraudEval = data.model_evaluation.transaction_fraud as Record<string, number | string>;

  return (
    <div className="space-y-6">
      <header>
        <div className="hs-kicker">Module E · Fraud Analyst Overview</div>
        <h1 className="text-2xl md:text-3xl font-extrabold text-[#10284b] tracking-tight mt-1 mb-1.5">
          Fraud &amp; Scam Exposure Analytics
        </h1>
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 flex items-start gap-2">
          <Info className="w-4 h-4 text-amber-600 flex-none mt-0.5" />
          <span>{data.prototype_notice}</span>
        </div>
      </header>

      {/* Top KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="hs-card-surface p-4">
          <small className="text-[10px] font-bold uppercase text-[#718096]">
            Synthetic Transactions
          </small>
          <div className="text-2xl font-extrabold text-[#10284b] mt-1">
            {data.dataset_summary.total_synthetic_transactions.toLocaleString()}
          </div>
          <span className="text-[10px] text-[#8b98a8]">V3 dual-target dataset</span>
        </div>

        <div className="hs-card-surface p-4">
          <small className="text-[10px] font-bold uppercase text-[#718096]">Scam Attempts</small>
          <div className="text-2xl font-extrabold text-[#f28a32] mt-1">
            {data.dataset_summary.scam_attempts.toLocaleString()}
          </div>
          <span className="text-[10px] text-[#8b98a8]">
            {data.dataset_summary.scam_attempt_rate_percent}% synthetic rate
          </span>
        </div>

        <div className="hs-card-surface p-4">
          <small className="text-[10px] font-bold uppercase text-[#718096]">
            Successful Fraud (Synthetic)
          </small>
          <div className="text-2xl font-extrabold text-red-600 mt-1">
            {data.dataset_summary.successful_fraud.toLocaleString()}
          </div>
          <span className="text-[10px] text-[#8b98a8]">
            {data.dataset_summary.fraud_rate_percent}% synthetic rate
          </span>
        </div>

        <div className="hs-card-surface p-4">
          <small className="text-[10px] font-bold uppercase text-[#718096]">
            Unsuccessful / Blocked Attempts
          </small>
          <div className="text-2xl font-extrabold text-[#159768] mt-1">
            {data.dataset_summary.prevented_or_unsuccessful_attempts.toLocaleString()}
          </div>
          <span className="text-[10px] text-[#8b98a8]">Scam attempts without payout</span>
        </div>
      </section>

      {/* Charts Row 1 */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <article className="hs-card-surface p-5">
          <h3 className="text-sm font-bold text-[#10284b] mb-3 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#1769d2]" />
            <span>Scam Category Outcomes (Synthetic V3)</span>
          </h3>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.scenario_outcomes}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5ebf2" />
                <XAxis
                  dataKey="attempt_scenario"
                  tick={{ fontSize: 10 }}
                  angle={-25}
                  textAnchor="end"
                  height={65}
                />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="successful_fraud" name="Successful Fraud" fill="#dc2626" radius={[4, 4, 0, 0]} />
                <Bar dataKey="failed_attempts" name="Failed Attempts" fill="#f28a32" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="hs-card-surface p-5">
          <h3 className="text-sm font-bold text-[#10284b] mb-3">
            Risk Distribution &amp; Weekly Demo Trend
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <div className="h-[230px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.risk_distribution}
                    dataKey="count"
                    nameKey="name"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={3}
                  >
                    {data.risk_distribution.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="h-[230px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.trend_series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5ebf2" />
                  <XAxis dataKey="period" tick={{ fontSize: 9 }} />
                  <YAxis tick={{ fontSize: 9 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="scam_attempts" name="Scam Attempts" stroke="#f28a32" strokeWidth={2} />
                  <Line type="monotone" dataKey="fraud_flagged" name="Fraud Flagged" stroke="#dc2626" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </article>
      </section>

      {/* V3 Model Evaluation Metrics */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          { title: 'Model 1: Scam Exposure (V3)', m: scamEval },
          { title: 'Model 2: Transaction Fraud (V3)', m: fraudEval },
        ].map((card) => (
          <div key={card.title} className="hs-card-surface p-5 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#10284b] m-0">{card.title}</h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#eaf2ff] text-[#1769d2]">
                {String(card.m.selected_model || 'logistic_regression')}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2 pt-2 text-center">
              <div className="rounded-lg bg-white border border-[#e5ebf2] p-2">
                <small className="block text-[9px] text-[#718096]">Threshold</small>
                <strong className="text-sm text-[#10284b]">
                  {Number(card.m.threshold || 0).toFixed(2)}
                </strong>
              </div>
              <div className="rounded-lg bg-white border border-[#e5ebf2] p-2">
                <small className="block text-[9px] text-[#718096]">Precision</small>
                <strong className="text-sm text-[#10284b]">
                  {Number(card.m.precision || 0).toFixed(3)}
                </strong>
              </div>
              <div className="rounded-lg bg-white border border-[#e5ebf2] p-2">
                <small className="block text-[9px] text-[#718096]">Recall</small>
                <strong className="text-sm text-[#10284b]">
                  {Number(card.m.recall || 0).toFixed(3)}
                </strong>
              </div>
              <div className="rounded-lg bg-white border border-[#e5ebf2] p-2">
                <small className="block text-[9px] text-[#718096]">ROC-AUC</small>
                <strong className="text-sm text-[#10284b]">
                  {Number(card.m.roc_auc || 0).toFixed(3)}
                </strong>
              </div>
            </div>
            <p className="text-[10px] text-[#8b98a8] m-0 pt-1">
              Synthetic chronological test split only — not proof of production fraud accuracy.
            </p>
          </div>
        ))}
      </section>
    </div>
  );
};
