import React from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Info,
  ShieldCheck,
} from 'lucide-react';
import type { AssessmentResult } from '../types';

interface AssessmentResultCardProps {
  result: AssessmentResult;
  onAskAssistant?: () => void;
}

export const AssessmentResultCard: React.FC<AssessmentResultCardProps> = ({
  result,
  onAskAssistant,
}) => {
  const decisionConfig = {
    ALLOW: {
      label: 'ALLOW (Low Prototype Risk)',
      badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      panelClass: 'border-emerald-200 bg-emerald-50/70',
      icon: CheckCircle2,
      iconColor: 'text-emerald-600',
    },
    VERIFY: {
      label: 'VERIFY (Additional Check Recommended)',
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
      panelClass: 'border-amber-200 bg-amber-50/70',
      icon: AlertTriangle,
      iconColor: 'text-amber-600',
    },
    BLOCK_RECOMMENDATION: {
      label: 'BLOCK RECOMMENDATION (Prototype Warning)',
      badgeClass: 'bg-red-100 text-red-800 border-red-200',
      panelClass: 'border-red-200 bg-red-50/70',
      icon: AlertOctagon,
      iconColor: 'text-red-600',
    },
  }[result.risk_decision];

  const DecisionIcon = decisionConfig.icon;
  const exposurePct = (result.scam_exposure_probability * 100).toFixed(1);
  const fraudPct = (result.transaction_fraud_probability * 100).toFixed(1);

  return (
    <div className="hs-card-surface p-5 md:p-6 space-y-5 h-full flex flex-col justify-between">
      <div className={`rounded-2xl border p-4 flex items-start gap-3 ${decisionConfig.panelClass}`}>
        <DecisionIcon className={`w-6 h-6 flex-none mt-0.5 ${decisionConfig.iconColor}`} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span
              className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${decisionConfig.badgeClass}`}
            >
              {decisionConfig.label}
            </span>
            <span className="text-[11px] font-bold text-[#10284b]">
              Risk Level: {result.risk_level}
            </span>
          </div>
          <p className="text-xs text-[#263951] leading-relaxed m-0">
            {result.recommended_next_action}
          </p>
        </div>
      </div>

      {/* Dual Probability Gauges */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="rounded-2xl border border-[#e5ebf2] bg-white p-4 space-y-2.5">
          <div className="text-xs font-bold text-[#394a60]">Scam Exposure Score</div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl font-extrabold font-mono tabular-nums text-[#0c2142]">
              {exposurePct}%
            </span>
            <span className="text-[11px] font-semibold text-[#64748b] whitespace-nowrap">
              Threshold: {(result.scam_exposure_threshold * 100).toFixed(0)}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-[#eef2f6] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#1769d2] to-[#f28a32] transition-all"
              style={{ width: `${Math.min(100, result.scam_exposure_probability * 100)}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-[#e5ebf2] bg-white p-4 space-y-2.5">
          <div className="text-xs font-bold text-[#394a60]">Transaction Fraud Score</div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-2xl font-extrabold font-mono tabular-nums text-[#0c2142]">
              {fraudPct}%
            </span>
            <span className="text-[11px] font-semibold text-[#64748b] whitespace-nowrap">
              Threshold: {(result.transaction_fraud_threshold * 100).toFixed(0)}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-[#eef2f6] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#159768] to-[#dc2626] transition-all"
              style={{ width: `${Math.min(100, result.transaction_fraud_probability * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Evidence Considered */}
      <div>
        <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#10284b] mb-2.5">
          Evidence Considered
        </h4>
        <div className="grid gap-2">
          {result.evidence.map((item) => (
            <div
              key={`${item.signal}-${item.label}`}
              className="rounded-xl border border-[#e5ebf2] bg-white px-3.5 py-2.5 flex items-start gap-2.5"
            >
              <span
                className={`mt-1 w-2 h-2 rounded-full flex-none ${
                  item.severity === 'critical'
                    ? 'bg-red-500'
                    : item.severity === 'warning'
                      ? 'bg-[#f28a32]'
                      : 'bg-[#159768]'
                }`}
              />
              <div>
                <strong className="block text-xs text-[#10284b]">{item.label}</strong>
                <span className="text-[11px] text-[#61738a]">{item.detail}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Assistant Explanation & Follow-up */}
      <div className="rounded-xl border border-[#dce8f5] bg-[#f4f8ff] p-4 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[#10284b]">
          <ShieldCheck className="w-4 h-4 text-[#1769d2]" />
          <span>Rule-Based Safety Guidance</span>
        </div>
        <pre className="whitespace-pre-wrap font-sans text-[11px] leading-relaxed text-[#263951] m-0">
          {result.explanation}
        </pre>
        <div className="pt-2 border-t border-[#dce8f5] flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-2 text-xs text-[#183b68]">
            <HelpCircle className="w-4 h-4 text-[#1769d2] flex-none mt-0.5" />
            <span>
              <strong>Next check:</strong> {result.follow_up_question}
            </span>
          </div>
          {onAskAssistant && (
            <button
              type="button"
              onClick={onAskAssistant}
              className="text-[11px] font-bold text-[#1769d2] hover:underline"
            >
              Discuss in Safety Assistant →
            </button>
          )}
        </div>
      </div>

      {/* Distinction & Prototype Disclaimer */}
      <div className="rounded-xl border border-[#e5ebf2] bg-white/80 px-3.5 py-2.5 text-[11px] text-[#61738a] space-y-1">
        <div className="flex items-center gap-1.5 font-bold text-[#10284b]">
          <Info className="w-3.5 h-3.5 text-[#1769d2]" />
          <span>Scam Exposure vs. Completed Fraud</span>
        </div>
        <p className="m-0">{result.distinction_note}</p>
        <p className="m-0 text-[10px] text-[#8b98a8]">{result.synthetic_model_disclaimer}</p>
      </div>
    </div>
  );
};
