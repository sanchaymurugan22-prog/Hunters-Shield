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
import { BarChart3, Loader2, WifiOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../services/apiClient';
import type { AnalystOverviewResponse } from '../../types';

/**
 * Verified static V3 synthetic benchmark snapshot from
 * Hunters Shield ML System/reports/model_evaluation_v3.json and scenario_outcomes_v3.csv.
 * Used only as a read-only display fallback when the FastAPI backend is offline.
 */
const OFFLINE_V3_BENCHMARK_SNAPSHOT: AnalystOverviewResponse = {
  prototype_notice:
    'All statistics, scenario outcomes, and model evaluation metrics below come from the synthetic V3 prototype dataset (50,000 simulated transactions) and do not represent real-world production fraud rates.',
  dataset_summary: {
    total_synthetic_transactions: 50000,
    scam_attempts: 4220,
    scam_attempt_rate_percent: 8.44,
    successful_fraud: 2214,
    fraud_rate_percent: 4.43,
    prevented_or_unsuccessful_attempts: 2006,
  },
  model_evaluation: {
    scam_exposure: {
      selected_model: 'logistic_regression',
      threshold: 0.9,
      precision: 0.8811,
      recall: 0.785,
      roc_auc: 0.9749,
    },
    transaction_fraud: {
      selected_model: 'logistic_regression',
      threshold: 0.82,
      precision: 0.5126,
      recall: 0.8494,
      roc_auc: 0.9773,
    },
  },
  risk_distribution: [
    { name: 'Normal / Allow (Synthetic)', count: 45780, color: '#159768' },
    { name: 'Scam Attempt - Unsuccessful', count: 2006, color: '#f28a32' },
    { name: 'Successful Fraud (Synthetic)', count: 2214, color: '#dc2626' },
  ],
  scenario_outcomes: [
    { attempt_scenario: 'account_takeover', attempts: 361, successful_fraud: 215, failed_attempts: 146, success_rate_percent: 59.56 },
    { attempt_scenario: 'collect_request_scam', attempts: 328, successful_fraud: 174, failed_attempts: 154, success_rate_percent: 53.05 },
    { attempt_scenario: 'electricity_bill_scam', attempts: 372, successful_fraud: 172, failed_attempts: 200, success_rate_percent: 46.24 },
    { attempt_scenario: 'fake_customer_care', attempts: 402, successful_fraud: 235, failed_attempts: 167, success_rate_percent: 58.46 },
    { attempt_scenario: 'impersonation_scam', attempts: 360, successful_fraud: 202, failed_attempts: 158, success_rate_percent: 56.11 },
    { attempt_scenario: 'investment_scam', attempts: 315, successful_fraud: 130, failed_attempts: 185, success_rate_percent: 41.27 },
    { attempt_scenario: 'job_scam', attempts: 335, successful_fraud: 135, failed_attempts: 200, success_rate_percent: 40.3 },
    { attempt_scenario: 'kyc_update_scam', attempts: 336, successful_fraud: 214, failed_attempts: 122, success_rate_percent: 63.69 },
    { attempt_scenario: 'parcel_customs_scam', attempts: 348, successful_fraud: 167, failed_attempts: 181, success_rate_percent: 47.99 },
    { attempt_scenario: 'qr_code_scam', attempts: 356, successful_fraud: 193, failed_attempts: 163, success_rate_percent: 54.21 },
    { attempt_scenario: 'remote_access_scam', attempts: 347, successful_fraud: 225, failed_attempts: 122, success_rate_percent: 64.84 },
    { attempt_scenario: 'task_scam', attempts: 360, successful_fraud: 152, failed_attempts: 208, success_rate_percent: 42.22 },
  ],
  trend_series: [
    { period: 'Week 1 (Demo)', safe: 11240, scam_attempts: 1020, fraud_flagged: 540 },
    { period: 'Week 2 (Demo)', safe: 11480, scam_attempts: 1065, fraud_flagged: 555 },
    { period: 'Week 3 (Demo)', safe: 11520, scam_attempts: 1045, fraud_flagged: 560 },
    { period: 'Week 4 (Demo)', safe: 11540, scam_attempts: 1090, fraud_flagged: 559 },
  ],
};

const SCENARIO_LABELS: Record<string, string> = {
  account_takeover: 'Account Takeover',
  collect_request_scam: 'Collect Request',
  electricity_bill_scam: 'Electricity Bill',
  fake_customer_care: 'Fake Support',
  impersonation_scam: 'Impersonation',
  investment_scam: 'Investment',
  job_scam: 'Job Offer',
  kyc_update_scam: 'KYC Update',
  parcel_customs_scam: 'Parcel / Customs',
  qr_code_scam: 'QR Code Scam',
  remote_access_scam: 'Remote Access',
  task_scam: 'Task Scam',
};

function formatScenarioLabel(slug: string): string {
  return (
    SCENARIO_LABELS[slug] ||
    slug
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (ch) => ch.toUpperCase())
  );
}

function formatModelLabel(raw: unknown): string {
  const name = String(raw || '').toLowerCase();
  if (!name || name === 'logistic_regression') {
    return 'Statistical Risk Engine';
  }
  return name.replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export const AnalystDashboardPage: React.FC = () => {
  const { getIdToken } = useAuth();
  const [data, setData] = useState<AnalystOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [offlineFallbackNote, setOfflineFallbackNote] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await getIdToken();
        const overview = await apiClient.getAnalystOverview(token);
        if (active) {
          setData(overview);
          setOfflineFallbackNote(null);
        }
      } catch (err) {
        if (active) {
          setData(OFFLINE_V3_BENCHMARK_SNAPSHOT);
          setOfflineFallbackNote(
            err instanceof Error
              ? `${err.message} Showing static V3 synthetic benchmark snapshot.`
              : 'Live FastAPI backend offline — showing static V3 synthetic benchmark snapshot.',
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

  if (loading || !data) {
    return (
      <div className="hs-card-surface p-10 flex items-center justify-center gap-3 text-sm text-[#61738a]">
        <Loader2 className="w-5 h-5 animate-spin text-[#1769d2]" />
        <span>Loading V3 synthetic analytics...</span>
      </div>
    );
  }

  const scamEval = data.model_evaluation.scam_exposure as Record<string, number | string>;
  const fraudEval = data.model_evaluation.transaction_fraud as Record<string, number | string>;
  const chartScenarios = data.scenario_outcomes.map((item) => ({
    ...item,
    display_scenario: formatScenarioLabel(item.attempt_scenario),
  }));

  return (
    <div className="space-y-5">
      <header className="text-center max-w-2xl mx-auto space-y-2">
        <h1 className="text-2xl md:text-[30px] font-extrabold text-[#10284b] tracking-tight m-0">
          Fraud &amp; Scam Exposure Analytics
        </h1>
        {offlineFallbackNote && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-[11px] text-blue-900 flex items-start gap-2 text-left">
            <WifiOff className="w-4 h-4 text-blue-600 flex-none mt-0.5" />
            <span>{offlineFallbackNote}</span>
          </div>
        )}
      </header>

      {/* Top KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="hs-card-surface p-4">
          <small className="text-[10px] font-bold uppercase text-[#718096]">
            Simulated Transactions
          </small>
          <div className="text-2xl font-extrabold font-mono tabular-nums text-[#10284b] mt-1">
            {data.dataset_summary.total_synthetic_transactions.toLocaleString()}
          </div>
          <span className="text-[10px] text-[#8b98a8]">V3 test dataset records</span>
        </div>

        <div className="hs-card-surface p-4">
          <small className="text-[10px] font-bold uppercase text-[#718096]">Scam Attempts</small>
          <div className="text-2xl font-extrabold font-mono tabular-nums text-[#f28a32] mt-1">
            {data.dataset_summary.scam_attempts.toLocaleString()}
          </div>
          <span className="text-[10px] text-[#8b98a8]">
            {data.dataset_summary.scam_attempt_rate_percent}% of test cases
          </span>
        </div>

        <div className="hs-card-surface p-4">
          <small className="text-[10px] font-bold uppercase text-[#718096]">
            Completed Fraud (Test Data)
          </small>
          <div className="text-2xl font-extrabold font-mono tabular-nums text-red-600 mt-1">
            {data.dataset_summary.successful_fraud.toLocaleString()}
          </div>
          <span className="text-[10px] text-[#8b98a8]">
            {data.dataset_summary.fraud_rate_percent}% of test cases
          </span>
        </div>

        <div className="hs-card-surface p-4">
          <small className="text-[10px] font-bold uppercase text-[#718096]">
            Stopped / Avoided Scams
          </small>
          <div className="text-2xl font-extrabold font-mono tabular-nums text-[#159768] mt-1">
            {data.dataset_summary.prevented_or_unsuccessful_attempts.toLocaleString()}
          </div>
          <span className="text-[10px] text-[#8b98a8]">Scam attempts before payment</span>
        </div>
      </section>

      {/* Charts Row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <article className="hs-card-surface p-5">
          <h3 className="text-sm font-bold text-[#10284b] mb-3 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#1769d2]" />
            <span>Scam Types &amp; Outcomes (Test Data)</span>
          </h3>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartScenarios}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5ebf2" />
                <XAxis
                  dataKey="display_scenario"
                  tick={{ fontSize: 10 }}
                  angle={-25}
                  textAnchor="end"
                  height={65}
                />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="successful_fraud" name="Money Lost (Test)" fill="#dc2626" radius={[4, 4, 0, 0]} />
                <Bar dataKey="failed_attempts" name="Stopped Attempts" fill="#f28a32" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="hs-card-surface p-5">
          <h3 className="text-sm font-bold text-[#10284b] mb-3">
            Risk Breakdown &amp; Weekly Demo Trend
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <div className="h-[220px]">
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
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.trend_series}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5ebf2" />
                  <XAxis dataKey="period" tick={{ fontSize: 9 }} />
                  <YAxis tick={{ fontSize: 9 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="scam_attempts" name="Scam Attempts" stroke="#f28a32" strokeWidth={2} />
                  <Line type="monotone" dataKey="fraud_flagged" name="High-Risk Flagged" stroke="#dc2626" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </article>
      </section>

      {/* V3 Model Evaluation Metrics */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
          { title: 'Scam Warning Detector (V3)', m: scamEval },
          { title: 'Payment Fraud Detector (V3)', m: fraudEval },
        ].map((card) => (
          <div key={card.title} className="hs-card-surface p-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#10284b] m-0">{card.title}</h3>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#eaf2ff] text-[#1769d2]">
                {formatModelLabel(card.m.selected_model)}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-center">
              <div className="rounded-lg bg-white border border-[#e5ebf2] p-2.5">
                <small className="block text-[9.5px] font-semibold text-[#64748b]">Alert Cutoff</small>
                <strong className="text-sm font-mono text-[#10284b]">
                  {Math.round(Number(card.m.threshold || 0) * 100)}%
                </strong>
              </div>
              <div className="rounded-lg bg-white border border-[#e5ebf2] p-2.5">
                <small className="block text-[9.5px] font-semibold text-[#64748b]">Correct Alerts</small>
                <strong className="text-sm font-mono text-[#10284b]">
                  {(Number(card.m.precision || 0) * 100).toFixed(1)}%
                </strong>
              </div>
              <div className="rounded-lg bg-white border border-[#e5ebf2] p-2.5">
                <small className="block text-[9.5px] font-semibold text-[#64748b]">Threats Caught</small>
                <strong className="text-sm font-mono text-[#10284b]">
                  {(Number(card.m.recall || 0) * 100).toFixed(1)}%
                </strong>
              </div>
              <div className="rounded-lg bg-white border border-[#e5ebf2] p-2.5">
                <small className="block text-[9.5px] font-semibold text-[#64748b]">Overall Score</small>
                <strong className="text-sm font-mono text-[#10284b]">
                  {(Number(card.m.roc_auc || 0) * 100).toFixed(1)}%
                </strong>
              </div>
            </div>
            <p className="text-[10px] text-[#8b98a8] m-0 pt-1">
              Measured on simulated test history only — not proof of live bank accuracy.
            </p>
          </div>
        ))}
      </section>

      <p className="text-center text-[10px] leading-[1.6] text-[#8594a7] pt-1 pb-2 m-0">
        {data.prototype_notice.replace(/\bbelow\b/i, 'above')}
      </p>
    </div>
  );
};
