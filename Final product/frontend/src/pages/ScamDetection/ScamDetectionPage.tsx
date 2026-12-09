import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Loader2, Mic, MicOff, ShieldAlert } from 'lucide-react';
import scamGuardImg from '../../assets/scam-guard-3d.jpg';
import { AssessmentResultCard } from '../../components/AssessmentResultCard';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiClient } from '../../services/apiClient';
import { saveAssessmentRecord } from '../../services/firestoreService';
import type { AssessmentResult, TransactionFeaturesInput } from '../../types';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

const SPEECH_LOCALES: Record<string, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
  bn: 'bn-IN',
  mr: 'mr-IN',
  gu: 'gu-IN',
  pa: 'pa-IN',
};

const DEFAULT_SCAM_CONTEXT: TransactionFeaturesInput = {
  amount_inr: 5000,
  transaction_hour: 18,
  transaction_day_of_week: 3,
  amount_ratio: 2.5,
  device_changed: 0,
  location_changed: 0,
  unusual_hour: 0,
  recipient_known: 0,
  previous_transaction_count: 10,
  minutes_since_previous: 60,
  customer_history_count: 10,
  customer_prior_avg_amount: 2000,
  customer_prior_max_amount: 5000,
  recipient_prior_tx_count: 4,
  recipient_prior_unique_senders: 3,
  recipient_prior_total_inflow: 15000,
  recipient_prior_unique_sender_ratio: 0.75,
  user_reported_urgency: 1,
  call_or_message_reported: 1,
  identity_verified_independently: 0,
  remote_access_requested: 0,
  pin_or_otp_requested: 0,
  qr_claims_receive_money: 0,
  independent_contact_verification: 0,
};

export const ScamDetectionPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, getIdToken } = useAuth();
  const { language } = useLanguage();

  const [amountInr, setAmountInr] = useState('5000');
  const [notes, setNotes] = useState('');
  const [signals, setSignals] = useState({
    call_or_message_reported: true,
    user_reported_urgency: true,
    pin_or_otp_requested: false,
    remote_access_requested: false,
    qr_claims_receive_money: false,
    recipient_known: false,
    identity_verified_independently: false,
    independent_contact_verification: false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  const toggleVoiceInput = () => {
    setVoiceNote(null);
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Recognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceNote('Voice dictation is not supported in this browser. Please type your context.');
      return;
    }

    try {
      const recognition = new Recognition();
      recognition.lang = SPEECH_LOCALES[language] || 'en-IN';
      recognition.interimResults = false;
      recognition.continuous = false;

      recognition.onresult = (event) => {
        const spokenParts: string[] = [];
        for (let i = 0; i < event.results.length; i += 1) {
          const text = event.results[i]?.[0]?.transcript?.trim();
          if (text) spokenParts.push(text);
        }
        const spoken = spokenParts.join(' ').trim();
        if (spoken) {
          setNotes((prev) => {
            const combined = prev.trim() ? `${prev.trim()} ${spoken}` : spoken;
            return combined.slice(0, 500);
          });
        }
      };

      recognition.onerror = (evt) => {
        setListening(false);
        if (evt.error === 'not-allowed' || evt.error === 'service-not-allowed') {
          setVoiceNote('Microphone access was blocked. Allow microphone permission to dictate.');
        } else if (evt.error !== 'aborted') {
          setVoiceNote('Could not capture voice cleanly. Please try again or type.');
        }
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
      setVoiceNote('Could not start microphone dictation.');
    }
  };

  const toggleSignal = (key: keyof typeof signals) => {
    setSignals((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const amount = Math.max(0, Number(amountInr) || 0);
      const features: TransactionFeaturesInput = {
        ...DEFAULT_SCAM_CONTEXT,
        amount_inr: amount,
        amount_ratio: Number((amount / 2000).toFixed(2)),
        recipient_known: signals.recipient_known ? 1 : 0,
        call_or_message_reported: signals.call_or_message_reported ? 1 : 0,
        user_reported_urgency: signals.user_reported_urgency ? 1 : 0,
        pin_or_otp_requested: signals.pin_or_otp_requested ? 1 : 0,
        remote_access_requested: signals.remote_access_requested ? 1 : 0,
        qr_claims_receive_money: signals.qr_claims_receive_money ? 1 : 0,
        identity_verified_independently: signals.identity_verified_independently ? 1 : 0,
        independent_contact_verification: signals.independent_contact_verification ? 1 : 0,
      };

      const token = await getIdToken();
      const res = await apiClient.assessScamExposure(
        { features, situation_notes: notes.trim() || undefined, language },
        token,
      );
      setResult(res);

      if (user && !user.isDemoUser) {
        saveAssessmentRecord(user.uid, res, `Scam Exposure Check (₹${amount})`).catch(
          () => undefined,
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach FastAPI ML backend. Ensure the backend server is running.',
      );
    } finally {
      setLoading(false);
    }
  };

  const signalCheckboxes: Array<{
    key: keyof typeof signals;
    title: string;
    desc: string;
    warning?: boolean;
  }> = [
    {
      key: 'call_or_message_reported',
      title: 'Suspicious phone call, SMS, or WhatsApp message',
      desc: 'Someone contacted you unexpectedly about KYC, electricity, parcel, refund, or support.',
      warning: true,
    },
    {
      key: 'user_reported_urgency',
      title: 'Urgency, fear, or time pressure',
      desc: 'They say your account, SIM, or service will be blocked immediately unless you act now.',
      warning: true,
    },
    {
      key: 'pin_or_otp_requested',
      title: 'Asked for OTP or UPI PIN',
      desc: 'Requested an OTP code or asked you to enter your UPI PIN (never share PIN/OTP here).',
      warning: true,
    },
    {
      key: 'remote_access_requested',
      title: 'Asked to install screen-sharing / remote-access app',
      desc: 'Requested AnyDesk, TeamViewer, QuickSupport, or similar remote-control tools.',
      warning: true,
    },
    {
      key: 'qr_claims_receive_money',
      title: 'QR code or collect request claiming to receive money',
      desc: 'Told you to scan a QR code or approve a UPI request to get a refund or prize.',
      warning: true,
    },
    {
      key: 'recipient_known',
      title: 'I personally know this recipient',
      desc: 'You have transacted with or personally verified this exact person/merchant before.',
    },
    {
      key: 'independent_contact_verification',
      title: 'Independently contacted official support',
      desc: 'You verified via the official bank app or helpline number printed on your card.',
    },
    {
      key: 'identity_verified_independently',
      title: 'Identity verified through a separate channel',
      desc: 'Confirmed the request directly via a trusted phone call or in person.',
    },
  ];

  const warningSignals = signalCheckboxes.filter((item) => item.warning);
  const verificationSignals = signalCheckboxes.filter((item) => !item.warning);

  return (
    <div className="space-y-6">
      <header className="text-center max-w-2xl mx-auto">
        <h1 className="text-2xl md:text-[30px] font-extrabold text-[#10284b] tracking-tight mt-0 mb-2">
          Check a Suspicious Call, Message, or QR
        </h1>
        <p className="text-xs md:text-sm text-[#61738a] leading-relaxed m-0">
          Report user-observed warning signals to estimate scam exposure — even if you have not sent
          any money yet. Hunter&apos;s Shield never monitors your calls or SMS automatically.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        <form
          onSubmit={handleSubmit}
          className="hs-card-surface p-5 md:p-6 flex flex-col justify-between gap-5"
        >
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#e8eff7]">
              <h2 className="text-sm font-bold text-[#10284b] m-0">Reported Situation Signals</h2>
              <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#eaf2ff] text-[#1769d2] flex-none">
                24-Feature V3 Pipeline
              </span>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="scam-amount"
                  className="block text-xs font-bold text-[#394a60] mb-1.5"
                >
                  Requested / Discussed Amount (INR)
                </label>
                <input
                  id="scam-amount"
                  type="number"
                  min="0"
                  max="10000000"
                  value={amountInr}
                  onChange={(e) => setAmountInr(e.target.value)}
                  className="w-full h-11 rounded-xl border border-[#dfe6ee] bg-white px-3.5 text-sm outline-none focus:border-[#1769d2]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label htmlFor="scam-notes" className="block text-xs font-bold text-[#394a60]">
                    Brief Context (Optional — No PIN/OTP)
                  </label>
                  {listening && (
                    <span className="text-[10.5px] font-bold text-red-600 animate-pulse">
                      Listening...
                    </span>
                  )}
                </div>
                <div className="relative">
                  <textarea
                    id="scam-notes"
                    rows={3}
                    maxLength={500}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Describe what happened or tap the mic to speak (e.g. Caller asked me to scan a QR code for a refund)"
                    className="w-full rounded-xl border border-[#dfe6ee] bg-white px-3.5 py-2.5 pr-12 text-sm leading-relaxed outline-none focus:border-[#1769d2] resize-y min-h-[88px]"
                  />
                  <button
                    type="button"
                    onClick={toggleVoiceInput}
                    aria-label={listening ? 'Stop voice input' : 'Speak context using microphone'}
                    title={listening ? 'Stop listening' : 'Tap to speak instead of typing'}
                    className={`absolute right-2.5 top-2.5 h-9 w-9 rounded-xl border grid place-items-center transition cursor-pointer ${
                      listening
                        ? 'border-red-300 bg-red-50 text-red-600 shadow-xs'
                        : 'border-[#dce6f2] bg-[#f8fbff] text-[#1769d2] hover:bg-[#eaf2ff]'
                    }`}
                  >
                    {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </button>
                </div>
                {voiceNote && (
                  <p className="text-[11px] text-amber-700 mt-1 mb-0">{voiceNote}</p>
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#64748b]">
                Warning Signals Observed
              </div>
              <div className="grid gap-2.5">
                {warningSignals.map((item) => (
                  <label
                    key={item.key}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition ${
                      signals[item.key]
                        ? 'border-[#f28a32]/60 bg-[#fffaf5]'
                        : 'border-[#e5ebf2] bg-white hover:border-[#b8d2ef]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={signals[item.key]}
                      onChange={() => toggleSignal(item.key)}
                      className="mt-0.5 accent-[#1769d2] w-4 h-4 flex-none"
                    />
                    <div className="min-w-0">
                      <strong className="block text-xs text-[#10284b]">{item.title}</strong>
                      <span className="block text-[11px] text-[#718096] mt-0.5 leading-relaxed">
                        {item.desc}
                      </span>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#64748b]">
                Verification &amp; Trust Checks
              </div>
              <div className="grid gap-2.5">
                {verificationSignals.map((item) => (
                  <label
                    key={item.key}
                    className={`flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition ${
                      signals[item.key]
                        ? 'border-[#159768]/50 bg-[#f4fbf8]'
                        : 'border-[#e5ebf2] bg-white hover:border-[#b8d2ef]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={signals[item.key]}
                      onChange={() => toggleSignal(item.key)}
                      className="mt-0.5 accent-[#159768] w-4 h-4 flex-none"
                    />
                    <div className="min-w-0">
                      <strong className="block text-xs text-[#10284b]">{item.title}</strong>
                      <span className="block text-[11px] text-[#718096] mt-0.5 leading-relaxed">
                        {item.desc}
                      </span>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-2">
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
                  <span>Evaluating with V3 Scam Exposure Model...</span>
                </>
              ) : (
                <>
                  <ShieldAlert className="w-4 h-4" />
                  <span>Assess Scam Exposure</span>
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
                  state: { latestAssessment: result, signals },
                })
              }
            />
          ) : (
            <div className="hs-card-surface p-8 h-full flex flex-col items-center justify-center text-center space-y-5">
              <div className="w-44 h-44 mx-auto rounded-3xl overflow-hidden border border-[#dce6f2] shadow-[0_18px_40px_-10px_rgba(16,40,75,0.16)]">
                <img
                  src={scamGuardImg}
                  alt="3D glassmorphic scam protection shield"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-[#0c2142] m-0">
                  Ready for Scam Exposure Assessment
                </h3>
                <p className="text-xs text-[#64748b] leading-relaxed mt-2 mb-0 max-w-sm mx-auto">
                  Select the warning signs you experienced and click{' '}
                  <strong>Assess Scam Exposure</strong>. FastAPI will evaluate the 24-feature V3
                  Scam Exposure pipeline and explain the result.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <span className="rounded-full bg-[#eef5ff] px-3 py-1 text-[10.5px] font-bold text-[#1769d2]">
                  Threshold: 90%
                </span>
                <span className="rounded-full bg-[#eaf9f2] px-3 py-1 text-[10.5px] font-bold text-[#159768]">
                  Detects Unsuccessful Attempts
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
