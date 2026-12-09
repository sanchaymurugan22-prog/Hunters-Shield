import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Loader2, ShieldCheck, Sparkles } from 'lucide-react';
import shieldHeroImg from '../../assets/shield-hero-3d.jpg';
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

const LOCAL_SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'routine_known_contact',
    label: 'Routine Known-Contact Payment (Sample Row HS2_0025585)',
    category: 'Normal / Low Risk',
    description:
      'Low-amount payment (₹147.85) to a known recipient with independent verification and zero scam signals.',
    features: {
      ...INITIAL_FEATURES,
      amount_inr: 147.85,
      transaction_hour: 22,
      transaction_day_of_week: 4,
      amount_ratio: 0.4,
      unusual_hour: 1,
      previous_transaction_count: 15,
      minutes_since_previous: 1853,
      customer_history_count: 15,
      customer_prior_avg_amount: 538.83,
      customer_prior_max_amount: 1492.57,
      recipient_prior_tx_count: 9,
      recipient_prior_unique_senders: 3,
      recipient_prior_total_inflow: 1511.31,
      recipient_prior_unique_sender_ratio: 0.33,
    },
  },
  {
    id: 'scam_exposure_kyc_call',
    label: 'Urgent KYC / OTP & Remote-Access Call (Scam Exposure)',
    category: 'Scam Attempt Exposure',
    description:
      'Caller claims bank KYC will be blocked today, urges immediate action, and requests remote access + OTP.',
    features: {
      ...INITIAL_FEATURES,
      amount_inr: 9500,
      transaction_hour: 23,
      amount_ratio: 4.2,
      unusual_hour: 1,
      recipient_known: 0,
      minutes_since_previous: 15,
      recipient_prior_tx_count: 14,
      recipient_prior_unique_senders: 12,
      recipient_prior_total_inflow: 82000,
      recipient_prior_unique_sender_ratio: 0.86,
      user_reported_urgency: 1,
      call_or_message_reported: 1,
      identity_verified_independently: 0,
      remote_access_requested: 1,
      pin_or_otp_requested: 1,
      independent_contact_verification: 0,
    },
  },
  {
    id: 'high_risk_qr_mule_transfer',
    label: 'High-Value Unfamiliar QR Receive-Money Claim',
    category: 'High Fraud Risk',
    description:
      'Large unusual-hour transfer after new device login to an unfamiliar recipient with high unique-sender inflow.',
    features: {
      ...INITIAL_FEATURES,
      amount_inr: 48000,
      transaction_hour: 1,
      transaction_day_of_week: 6,
      amount_ratio: 12.0,
      device_changed: 1,
      location_changed: 1,
      unusual_hour: 1,
      recipient_known: 0,
      minutes_since_previous: 4,
      recipient_prior_tx_count: 26,
      recipient_prior_unique_senders: 24,
      recipient_prior_total_inflow: 295000,
      recipient_prior_unique_sender_ratio: 0.92,
      user_reported_urgency: 1,
      call_or_message_reported: 1,
      identity_verified_independently: 0,
      pin_or_otp_requested: 1,
      qr_claims_receive_money: 1,
      independent_contact_verification: 0,
    },
  },
];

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
  const [presets, setPresets] = useState<SamplePreset[]>(LOCAL_SAMPLE_PRESETS);
  const [activePresetId, setActivePresetId] = useState<string | null>(null);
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
    setActivePresetId(null);
    setFeatures((prev) => ({
      ...prev,
      [field]: Number.isFinite(num) ? num : 0,
    }));
  };

  const toggleFlag = (field: keyof TransactionFeaturesInput) => {
    setActivePresetId(null);
    setFeatures((prev) => ({
      ...prev,
      [field]: prev[field] ? 0 : 1,
    }));
  };

  const applyPreset = (preset: SamplePreset) => {
    setActivePresetId(preset.id);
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

  const flagItems: Array<{
    key: keyof TransactionFeaturesInput;
    label: string;
    safe?: boolean;
  }> = [
    { key: 'recipient_known', label: 'I know this receiver', safe: true },
    { key: 'device_changed', label: 'Using a new or changed phone' },
    { key: 'location_changed', label: 'Paying from a new location' },
    { key: 'unusual_hour', label: 'Odd or late-night hour' },
    { key: 'user_reported_urgency', label: 'Pressured to pay urgently' },
    { key: 'call_or_message_reported', label: 'Unexpected call or message' },
    { key: 'pin_or_otp_requested', label: 'Asked for UPI PIN or OTP' },
    { key: 'remote_access_requested', label: 'Asked for screen-sharing app' },
    { key: 'qr_claims_receive_money', label: 'QR code meant to send money' },
    { key: 'independent_contact_verification', label: 'Confirmed via official app/bank', safe: true },
  ];

  return (
    <div className="space-y-6">
      <header className="text-center max-w-2xl mx-auto">
        <h1 className="text-2xl md:text-[30px] font-extrabold text-[#10284b] tracking-tight mt-0 mb-2">
          Assess Transaction Fraud Risk Before Paying
        </h1>
        <p className="text-xs md:text-sm text-[#61738a] leading-relaxed m-0">
          Checks 24 payment and safety signals to recommend <strong>ALLOW</strong>,{' '}
          <strong>VERIFY</strong>, or <strong>BLOCK RECOMMENDATION</strong>. Advisory preview only
          — Hunter&apos;s Shield cannot stop payments inside external UPI apps.
        </p>
      </header>

      {/* Quick Synthetic Presets */}
      {presets.length > 0 && (
        <section className="hs-card-surface p-4 md:p-5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#10284b] mb-3">
            <Sparkles className="w-4 h-4 text-[#f28a32]" />
            <span>Try Sample Test Scenarios</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-stretch">
            {presets.map((p) => {
              const selected = activePresetId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className={`flex flex-col items-start justify-start h-full text-left rounded-xl border p-3.5 transition cursor-pointer ${
                    selected
                      ? 'border-[#1769d2] bg-[#f3f8ff] shadow-xs'
                      : 'border-[#e5ebf2] bg-white hover:border-[#9dc0ea]'
                  }`}
                >
                  <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-[#1769d2] mb-1.5">
                    {p.category}
                  </span>
                  <strong className="block text-xs text-[#10284b] leading-snug">{p.label}</strong>
                  <span className="block text-[11px] text-[#718096] mt-1.5 leading-relaxed">
                    {p.description}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <form
          onSubmit={handleAssess}
          className="hs-card-surface p-5 md:p-6 flex flex-col justify-between gap-5"
        >
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#e8eff7]">
              <h2 className="text-sm font-bold text-[#10284b] m-0">Payment Details</h2>
              <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#eaf2ff] text-[#1769d2] flex-none">
                24 Safety Signals
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-bold text-[#394a60] mb-1.5">
                  Receiver Name or UPI ID (Demo)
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
                  Payment Amount (₹ INR)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={features.amount_inr}
                  onChange={(e) => updateNum('amount_inr', e.target.value)}
                  className="w-full h-10 rounded-xl border border-[#dfe6ee] bg-white px-3 text-xs font-mono tabular-nums outline-none focus:border-[#1769d2]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#394a60] mb-1.5">
                  Size vs. Your Usual Spending
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={features.amount_ratio}
                  onChange={(e) => updateNum('amount_ratio', e.target.value)}
                  className="w-full h-10 rounded-xl border border-[#dfe6ee] bg-white px-3 text-xs font-mono tabular-nums outline-none focus:border-[#1769d2]"
                />
                <small className="block text-[10px] text-[#718096] mt-1">
                  1.0 = your usual amount, 3.0 = 3× higher
                </small>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#394a60] mb-1.5">
                  Time of Payment (Hour, 0–23)
                </label>
                <input
                  type="number"
                  min="0"
                  max="23"
                  value={features.transaction_hour}
                  onChange={(e) => updateNum('transaction_hour', e.target.value)}
                  className="w-full h-10 rounded-xl border border-[#dfe6ee] bg-white px-3 text-xs font-mono tabular-nums outline-none focus:border-[#1769d2]"
                />
                <small className="block text-[10px] text-[#718096] mt-1">
                  24-hour clock (e.g., 14 = 2 PM, 23 = 11 PM)
                </small>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#394a60] mb-1.5">
                  Different People Paying Receiver
                </label>
                <input
                  type="number"
                  min="0"
                  value={features.recipient_prior_unique_senders}
                  onChange={(e) => updateNum('recipient_prior_unique_senders', e.target.value)}
                  className="w-full h-10 rounded-xl border border-[#dfe6ee] bg-white px-3 text-xs font-mono tabular-nums outline-none focus:border-[#1769d2]"
                />
                <small className="block text-[10px] text-[#718096] mt-1">
                  How many distinct senders paid them before
                </small>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#394a60] mb-1.5">
                  New Senders Share (0.0–1.0)
                </label>
                <input
                  type="number"
                  min="0"
                  max="1"
                  step="any"
                  value={features.recipient_prior_unique_sender_ratio}
                  onChange={(e) => updateNum('recipient_prior_unique_sender_ratio', e.target.value)}
                  className="w-full h-10 rounded-xl border border-[#dfe6ee] bg-white px-3 text-xs font-mono tabular-nums outline-none focus:border-[#1769d2]"
                />
                <small className="block text-[10px] text-[#718096] mt-1">
                  Higher = mostly one-time unfamiliar senders
                </small>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold text-[#10284b] mb-2.5">
                Warning Signs &amp; Safety Checks
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {flagItems.map((flag) => {
                  const checked = Boolean(features[flag.key]);
                  return (
                    <label
                      key={flag.key}
                      className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 min-h-[46px] text-xs cursor-pointer transition ${
                        checked
                          ? flag.safe
                            ? 'border-[#159768]/50 bg-[#f4fbf8]'
                            : 'border-[#f28a32]/60 bg-[#fffaf5]'
                          : 'border-[#e5ebf2] bg-white hover:border-[#b8d2ef]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleFlag(flag.key)}
                        className={`w-4 h-4 flex-none ${
                          flag.safe ? 'accent-[#159768]' : 'accent-[#1769d2]'
                        }`}
                      />
                      <span className="text-[#263951] font-medium leading-snug">{flag.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-1">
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
          </div>
        </form>

        <div className="flex flex-col">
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
            <div className="hs-card-surface p-8 h-full flex flex-col items-center justify-center text-center space-y-5">
              <div className="w-44 h-44 mx-auto rounded-3xl overflow-hidden border border-[#1a3a68] shadow-[0_20px_42px_-10px_rgba(12,33,66,0.32)]">
                <img
                  src={shieldHeroImg}
                  alt="3D fraud evaluation shield"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-[#0c2142] m-0">
                  Transaction Fraud Evaluation Ready
                </h3>
                <p className="text-xs text-[#64748b] leading-relaxed mt-2 mb-0 max-w-sm mx-auto">
                  Pick a sample scenario above or fill in the payment details, then click{' '}
                  <strong>Assess Transaction Fraud Risk</strong> to see the safety recommendation.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <span className="rounded-full bg-[#eaf9f2] px-3 py-1 text-[10.5px] font-bold text-[#159768]">
                  ALLOW
                </span>
                <span className="rounded-full bg-amber-100 px-3 py-1 text-[10.5px] font-bold text-amber-800">
                  VERIFY
                </span>
                <span className="rounded-full bg-red-100 px-3 py-1 text-[10.5px] font-bold text-red-700">
                  BLOCK RECOMMENDATION
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
