import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Loader2, ShieldCheck, Sparkles } from 'lucide-react';
import { AssessmentResultCard } from '../../components/AssessmentResultCard';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiClient } from '../../services/apiClient';
import { saveAssessmentRecord } from '../../services/firestoreService';
import type { AssessmentResult, SamplePreset, TransactionFeaturesInput } from '../../types';

const INITIAL_FEATURES: TransactionFeaturesInput = {
  amount_inr: 1200,
  transaction_hour: 14,
  transaction_day_of_week: 2,
  amount_ratio: 1.1,
  device_changed: 0,
  location_changed: 0,
  unusual_hour: 0,
  recipient_known: 1,
  previous_transaction_count: 10,
  minutes_since_previous: 1440,
  customer_history_count: 10,
  customer_prior_avg_amount: 1100,
  customer_prior_max_amount: 3500,
  recipient_prior_tx_count: 5,
  recipient_prior_unique_senders: 2,
  recipient_prior_total_inflow: 4500,
  recipient_prior_unique_sender_ratio: 0.4,
  user_reported_urgency: 0,
  call_or_message_reported: 0,
  identity_verified_independently: 1,
  remote_access_requested: 0,
  pin_or_otp_requested: 0,
  qr_claims_receive_money: 0,
  independent_contact_verification: 1,
};

export const FraudDetectionPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, getIdToken } = useAuth();
  const { language } = useLanguage();

  const prefillAmount = (location.state as { prefillAmount?: number } | null)?.prefillAmount;

  const [recipientLabel, setRecipientLabel] = useState('merchant-demo@upi');
  const [features, setFeatures] = useState<TransactionFeaturesInput>(() => ({
    ...INITIAL_FEATURES,
    amount_inr: prefillAmount ?? INITIAL_FEATURES.amount_inr,
  }));
  const [presets, setPresets] = useState<SamplePreset[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AssessmentResult | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await getIdToken();
        const data = await apiClient.getSamplePresets(token);
        if (active) setPresets(data.presets);
      } catch {
        // Non-fatal if backend is starting up
      }
    })();
    return () => {
      active = false;
    };
  }, [getIdToken]);

  const updateNum = (field: keyof TransactionFeaturesInput, value: string) => {
    const num = Number(value);
    setFeatures((prev) => ({
      ...prev,
      [field]: Number.isFinite(num) ? num : 0,
    }));
  };

  const toggleFlag = (field: keyof TransactionFeaturesInput) => {
    setFeatures((prev) => ({
      ...prev,
      [field]: prev[field] ? 0 : 1,
    }));
  };

  const applyPreset = (preset: SamplePreset) => {
    setFeatures(preset.features);
    setRecipientLabel(preset.category);
    setResult(null);
    setError(null);
  };

  const handleAssess = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const token = await getIdToken();
      const res = await apiClient.assessTransactionFraud(
        { features, recipient_label: recipientLabel.trim() || undefined, language },
        token,
      );
      setResult(res);

      if (user && !user.isDemoUser) {
        saveAssessmentRecord(
          user.uid,
          res,
          `Transaction Fraud Check: ${recipientLabel || 'Payment'} (₹${features.amount_inr})`,
        ).catch(() => undefined);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach FastAPI backend to score transaction.',
      );
    } finally {
      setLoading(false);
    }
  };

  const flagItems: Array<{ key: keyof TransactionFeaturesInput; label: string }> = [
    { key: 'recipient_known', label: 'Known recipient' },
    { key: 'device_changed', label: 'New / changed device' },
    { key: 'location_changed', label: 'Location changed' },
    { key: 'unusual_hour', label: 'Unusual transaction hour' },
    { key: 'user_reported_urgency', label: 'Urgency / pressure' },
    { key: 'call_or_message_reported', label: 'Call or message involved' },
    { key: 'pin_or_otp_requested', label: 'PIN or OTP requested' },
    { key: 'remote_access_requested', label: 'Remote access requested' },
    { key: 'qr_claims_receive_money', label: 'QR claims to receive money' },
    { key: 'independent_contact_verification', label: 'Verified via official channel' },
  ];

  return (
    <div className="space-y-6">
      <header>
        <div className="hs-kicker">Model 2 · Transaction Fraud Assessment (V3)</div>
        <h1 className="text-2xl md:text-3xl font-extrabold text-[#10284b] tracking-tight mt-1 mb-1.5">
          Assess Transaction Fraud Risk Before Paying
        </h1>
        <p className="text-xs md:text-sm text-[#61738a] max-w-2xl m-0">
          Evaluates all 24 ordered V3 features to return <strong>ALLOW</strong>,{' '}
          <strong>VERIFY</strong>, or <strong>BLOCK RECOMMENDATION</strong>. Prototype advisory only
          — Hunter&apos;s Shield cannot block payments inside external UPI apps.
        </p>
      </header>

      {/* Quick Synthetic Presets */}
      {presets.length > 0 && (
        <section className="hs-card-surface p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-[#10284b] mb-2.5">
            <Sparkles className="w-4 h-4 text-[#f28a32]" />
            <span>Load Synthetic V3 Test Scenarios</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {presets.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className="text-left rounded-xl border border-[#e5ebf2] bg-white p-3 hover:border-[#1769d2] transition"
              >
                <span className="inline-block text-[10px] font-bold text-[#1769d2] mb-1">
                  {p.category}
                </span>
                <strong className="block text-xs text-[#10284b]">{p.label}</strong>
                <span className="block text-[11px] text-[#718096] mt-1">{p.description}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-5 items-start">
        <form onSubmit={handleAssess} className="hs-card-surface p-5 md:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#394a60] mb-1.5">
                Recipient Label (Demo)
              </label>
              <input
                type="text"
                value={recipientLabel}
                onChange={(e) => setRecipientLabel(e.target.value)}
                className="w-full h-10 rounded-xl border border-[#dfe6ee] bg-white px-3 text-xs outline-none focus:border-[#1769d2]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#394a60] mb-1.5">
                Amount (INR)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={features.amount_inr}
                onChange={(e) => updateNum('amount_inr', e.target.value)}
                className="w-full h-10 rounded-xl border border-[#dfe6ee] bg-white px-3 text-xs outline-none focus:border-[#1769d2]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#394a60] mb-1.5">
                Amount Ratio (vs. user average)
              </label>
              <input
                type="number"
                min="0"
                step="0.1"
                value={features.amount_ratio}
                onChange={(e) => updateNum('amount_ratio', e.target.value)}
                className="w-full h-10 rounded-xl border border-[#dfe6ee] bg-white px-3 text-xs outline-none focus:border-[#1769d2]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#394a60] mb-1.5">
                Transaction Hour (0–23)
              </label>
              <input
                type="number"
                min="0"
                max="23"
                value={features.transaction_hour}
                onChange={(e) => updateNum('transaction_hour', e.target.value)}
                className="w-full h-10 rounded-xl border border-[#dfe6ee] bg-white px-3 text-xs outline-none focus:border-[#1769d2]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#394a60] mb-1.5">
                Recipient Prior Unique Senders
              </label>
              <input
                type="number"
                min="0"
                value={features.recipient_prior_unique_senders}
                onChange={(e) => updateNum('recipient_prior_unique_senders', e.target.value)}
                className="w-full h-10 rounded-xl border border-[#dfe6ee] bg-white px-3 text-xs outline-none focus:border-[#1769d2]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#394a60] mb-1.5">
                Unique Sender Ratio (0.0–1.0)
              </label>
              <input
                type="number"
                min="0"
                max="1"
                step="0.01"
                value={features.recipient_prior_unique_sender_ratio}
                onChange={(e) => updateNum('recipient_prior_unique_sender_ratio', e.target.value)}
                className="w-full h-10 rounded-xl border border-[#dfe6ee] bg-white px-3 text-xs outline-none focus:border-[#1769d2]"
              />
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold text-[#10284b] mb-2">
              Behavioural &amp; Scam-Signal Flags
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {flagItems.map((flag) => (
                <label
                  key={flag.key}
                  className="flex items-center gap-2.5 rounded-xl border border-[#e5ebf2] bg-white px-3 py-2 text-xs cursor-pointer hover:border-[#b8d2ef]"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(features[flag.key])}
                    onChange={() => toggleFlag(flag.key)}
                    className="accent-[#1769d2]"
                  />
                  <span className="text-[#263951]">{flag.label}</span>
                </label>
              ))}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 text-red-600 flex-none mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="hs-btn-primary w-full flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Running V3 Fraud Assessment...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Assess Transaction Fraud Risk</span>
              </>
            )}
          </button>
        </form>

        <div>
          {result ? (
            <AssessmentResultCard
              result={result}
              onAskAssistant={() =>
                navigate('/assistant', {
                  state: { latestAssessment: result },
                })
              }
            />
          ) : (
            <div className="hs-card-surface p-6 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#eaf7f0] text-[#159768] grid place-items-center mx-auto">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-[#10284b] m-0">
                Transaction Fraud Evaluation Ready
              </h3>
              <p className="text-xs text-[#718096] leading-relaxed m-0">
                Choose a synthetic scenario above or adjust transaction details, then click{' '}
                <strong>Assess Transaction Fraud Risk</strong> to inspect the V3 recommendation.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
