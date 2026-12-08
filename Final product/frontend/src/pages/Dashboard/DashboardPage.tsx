import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Bell,
  Building2,
  CheckCircle2,
  CreditCard,
  Droplets,
  Flame,
  HeartHandshake,
  IndianRupee,
  Landmark,
  Phone,
  Plus,
  QrCode,
  Search,
  ShieldCheck,
  Smartphone,
  Tv,
  X,
  Zap,
} from 'lucide-react';
import { BackendStatusPill } from '../../components/BackendStatusPill';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { saveDemoTransactionActivity } from '../../services/firestoreService';

interface DemoModalState {
  title: string;
  category: string;
  description: string;
  defaultAmount: string;
}

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { languageOption } = useLanguage();
  const [demoModal, setDemoModal] = useState<DemoModalState | null>(null);
  const [demoAmount, setDemoAmount] = useState('500');
  const [demoRecipient, setDemoRecipient] = useState('demo-merchant@upi');
  const [demoLoggedNote, setDemoLoggedNote] = useState<string | null>(null);

  const initials = (user?.displayName || user?.email || 'U').trim().charAt(0).toUpperCase();

  const openDemoFlow = (title: string, category: string, description: string, defaultAmount = '500') => {
    setDemoLoggedNote(null);
    setDemoAmount(defaultAmount);
    setDemoModal({ title, category, description, defaultAmount });
  };

  const handleSimulateAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!demoModal) return;
    const numericAmount = Number(demoAmount) || 0;
    const note = `Simulated ${demoModal.title} for ₹${numericAmount.toLocaleString('en-IN')} (${demoRecipient}). No real money was transferred.`;
    setDemoLoggedNote(note);

    if (user && !user.isDemoUser) {
      await saveDemoTransactionActivity(user.uid, demoModal.title, numericAmount, note).catch(
        () => undefined,
      );
    }
  };

  const quickActions = [
    {
      label: 'Pay to Number',
      icon: Phone,
      tone: 'bg-gradient-to-br from-[#eef5ff] to-[#d9eaff] text-[#1769d2] border border-[#c8defd]',
      desc: 'Simulated mobile-number UPI transfer flow (prototype only).',
    },
    {
      label: 'Pay to Bank',
      icon: Building2,
      tone: 'bg-gradient-to-br from-[#eaf9f2] to-[#d5f3e4] text-[#159768] border border-[#bde9d3]',
      desc: 'Simulated bank IFSC/account transfer preview (no bank rail connected).',
    },
    {
      label: 'Self Transfer',
      icon: ArrowLeftRight,
      tone: 'bg-gradient-to-br from-[#f3f0ff] to-[#e5ddff] text-[#6d4ec7] border border-[#d6c9fd]',
      desc: 'Simulated own-account transfer preview.',
    },
    {
      label: 'Check Balance',
      icon: IndianRupee,
      tone: 'bg-gradient-to-br from-[#fff5eb] to-[#ffe8d1] text-[#c76a14] border border-[#f8d7b8]',
      desc: 'Simulated balance check preview. No real bank balance is accessed.',
    },
  ];

  const billServices = [
    { title: 'Mobile recharge', subtitle: 'Prepaid & postpaid', icon: Smartphone, tone: 'bg-[#eef5ff] text-[#1769d2]' },
    { title: 'Credit card bill', subtitle: 'Pay your card bill', icon: CreditCard, tone: 'bg-[#f2efff] text-[#6d4ec7]' },
    { title: 'Insurance', subtitle: 'Premium payments', icon: HeartHandshake, tone: 'bg-[#eaf7f0] text-[#159768]' },
    { title: 'Electricity', subtitle: 'Pay utility bills', icon: Zap, tone: 'bg-[#fff4e8] text-[#c76a14]' },
    { title: 'DTH recharge', subtitle: 'TV subscriptions', icon: Tv, tone: 'bg-[#f2efff] text-[#6d4ec7]' },
    { title: 'Water bill', subtitle: 'Water services', icon: Droplets, tone: 'bg-[#eef5ff] text-[#1769d2]' },
    { title: 'Gas bill', subtitle: 'Piped gas & LPG', icon: Flame, tone: 'bg-[#fff4e8] text-[#c76a14]' },
    { title: 'More services', subtitle: 'Explore all payments', icon: Plus, tone: 'bg-[#eaf7f0] text-[#159768]' },
  ];

  return (
    <div className="space-y-0 hs-animate-enter">
      {/* Topbar */}
      <header className="flex flex-wrap items-center justify-between gap-4 mb-[18px] md:mb-[24px]">
        <div>
          <div className="text-[9.5px] text-[#159768] font-black tracking-[1.8px] uppercase">
            Your everyday payments, with an extra layer of awareness
          </div>
          <h1 className="text-[23px] md:text-[28px] tracking-[-0.9px] text-[#0c2142] mt-1.5 mb-1 font-extrabold">
            {languageOption.greeting}, {user?.displayName || 'User'} ✦
          </h1>
          <p className="text-[11px] md:text-[12px] text-[#64748b] m-0">
            What would you like to check today? · Language:{' '}
            <strong className="text-[#0c2142]">{languageOption.nativeName}</strong>
          </p>
        </div>

        <div className="hidden md:flex items-center gap-2.5">
          <BackendStatusPill />
          <button
            type="button"
            onClick={() => navigate('/scam-detection')}
            aria-label="Check scam exposure alerts"
            title="Scam Exposure Check"
            className="h-[40px] w-[40px] rounded-xl border border-[#dce6f2] bg-white text-[#53667e] shadow-[0_4px_12px_rgba(16,40,75,0.05)] relative grid place-items-center hover:border-[#9dc0ea] transition"
          >
            <Bell className="w-4 h-4" />
            <i className="absolute right-2 top-[8px] w-1.5 h-1.5 rounded-full bg-[#f28a32]" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/settings')}
            aria-label="Profile and settings"
            title="Profile & Settings"
            className="h-[40px] w-[40px] rounded-xl border border-[#dce6f2] bg-gradient-to-br from-[#0c2142] to-[#1769d2] text-white font-extrabold text-xs shadow-[0_6px_16px_rgba(16,40,75,0.16)] grid place-items-center hover:-translate-y-0.5 transition"
          >
            {initials}
          </button>
        </div>
      </header>

      {/* Flagship Holographic Scan & Pay Hero Card */}
      <section className="relative overflow-hidden rounded-[20px] md:rounded-[24px] px-[20px] py-6 md:px-[30px] md:py-7 hs-scan-card-bg text-white">
        <div
          aria-hidden="true"
          className="absolute w-[320px] h-[320px] border border-white/[0.14] rounded-full right-[60px] -top-[215px] shadow-[0_0_0_34px_rgba(255,255,255,0.03),0_0_0_72px_rgba(255,255,255,0.018)] pointer-events-none"
        />
        <div className="relative z-10 flex items-center justify-between gap-5">
          <div className="max-w-[560px]">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/[0.12] border border-white/20 px-3 py-1 text-[9.5px] tracking-[1.6px] uppercase text-[#bcebd9] font-extrabold">
              <ShieldCheck className="w-3.5 h-3.5 text-[#55d39a]" />
              <span>Fast · Simple · Safety-aware</span>
            </div>
            <h2 className="text-[22px] md:text-[28px] tracking-[-0.8px] my-2.5 font-extrabold">
              Scan &amp; Pay
            </h2>
            <p className="text-[11px] md:text-[12.5px] text-[#dcebf9] leading-[1.65] m-0 max-w-[460px]">
              Review QR payment details before continuing. Always verify the recipient and watch
              out for QR codes claiming to send you money.
            </p>
            <div className="flex flex-wrap gap-2.5 mt-4">
              <button
                type="button"
                onClick={() =>
                  openDemoFlow(
                    'Scan & Pay (Demo)',
                    'QR Payment Simulation',
                    'Simulated QR review. Always confirm you are paying (not receiving) when scanning a QR code.',
                    '250',
                  )
                }
                className="border-0 rounded-[13px] bg-white text-[#0c2142] px-4 py-2.5 md:px-5 md:py-3 text-[11px] md:text-[12px] font-extrabold inline-flex items-center gap-2 shadow-[0_12px_24px_rgba(0,0,0,0.16)] hover:-translate-y-0.5 transition cursor-pointer"
              >
                <QrCode className="w-4 h-4 text-[#1769d2]" />
                <span>Scan any QR code</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/scam-detection')}
                className="rounded-[13px] border border-white/30 bg-white/10 backdrop-blur-sm text-white px-4 py-2.5 text-[11px] md:text-[12px] font-bold inline-flex items-center gap-2 hover:bg-white/20 transition cursor-pointer"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-[#ffad62]" />
                <span>Check suspicious QR / call</span>
              </button>
            </div>
          </div>

          {/* Animated Glassmorphic QR Visual */}
          <div
            aria-hidden="true"
            className="relative w-[84px] h-[84px] md:w-[122px] md:h-[122px] flex-none rounded-[20px] md:rounded-[24px] bg-white/[0.14] border border-white/[0.26] grid place-items-center backdrop-blur-md rotate-2 shadow-[0_18px_36px_rgba(0,0,0,0.2)] overflow-hidden"
          >
            <QrCode className="w-12 h-12 md:w-16 md:h-16 text-white/95" />
            <div className="hs-animate-scan absolute left-3 right-3 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#ffad62] to-transparent shadow-[0_0_12px_#ffad62]" />
          </div>
        </div>
      </section>

      {/* Quick Payment Actions */}
      <div className="flex items-center justify-between mt-[24px] mb-[13px]">
        <h3 className="text-[14.5px] text-[#0c2142] m-0 tracking-[-0.2px] font-extrabold">
          Money transfers
        </h3>
        <small className="text-[10px] text-[#64748b] font-medium">Simulated payment flows</small>
      </div>

      <section className="grid grid-cols-2 min-[380px]:grid-cols-4 gap-2.5 md:gap-3.5">
        {quickActions.map((act) => {
          const Icon = act.icon;
          return (
            <button
              key={act.label}
              type="button"
              onClick={() => openDemoFlow(`${act.label} (Demo)`, 'Transfer Simulation', act.desc)}
              className="min-w-0 border border-[#dce6f2] rounded-[16px] md:rounded-[18px] bg-white/95 px-2 py-3.5 md:px-3 md:py-4 flex flex-col items-center gap-2.5 shadow-[0_8px_20px_-6px_rgba(16,40,75,0.06)] hover:-translate-y-1 hover:border-[#9dc0ea] hover:shadow-card transition cursor-pointer"
            >
              <span
                className={`h-[42px] w-[42px] md:h-[46px] md:w-[46px] rounded-[14px] grid place-items-center ${act.tone}`}
              >
                <Icon className="w-[19px] h-[19px] md:w-5 md:h-5" />
              </span>
              <strong className="text-[10px] md:text-[11px] font-bold text-[#1e324b] text-center leading-[1.35]">
                {act.label}
              </strong>
            </button>
          );
        })}
      </section>

      {/* Bank Balance Strip */}
      <section className="mt-3.5 px-4 py-3.5 md:px-5 md:py-4 border border-[#d6e4f5] rounded-[16px] bg-gradient-to-r from-[#f2f7ff] via-white to-[#eefaf4] flex items-center justify-between gap-4 shadow-[0_6px_18px_-6px_rgba(16,40,75,0.05)]">
        <div className="flex items-center gap-3">
          <span className="h-[40px] w-[40px] rounded-xl bg-gradient-to-br from-[#e7f0ff] to-[#d6e7ff] text-[#1769d2] grid place-items-center flex-none">
            <Landmark className="w-[19px] h-[19px]" />
          </span>
          <div>
            <strong className="block text-[11.5px] md:text-[12.5px] font-bold text-[#0c2142]">
              Bank account balance (Demo)
            </strong>
            <small className="block text-[10px] text-[#64748b] mt-[2px]">
              Preview simulated balance check — no live bank connection
            </small>
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            openDemoFlow(
              'Balance Check (Demo)',
              'Simulated Balance Preview',
              'Simulated balance preview: ₹42,850.00 (illustrative demo only — no real bank account is connected).',
              '0',
            )
          }
          className="border border-[#c5daef] bg-white rounded-[11px] px-3 md:px-4 py-2 text-[#1769d2] text-[10.5px] md:text-[11px] font-extrabold whitespace-nowrap shadow-xs hover:border-[#1769d2] hover:bg-[#f5f9ff] transition cursor-pointer"
        >
          Check balance →
        </button>
      </section>

      {/* Your Overview */}
      <div className="flex items-center justify-between mt-[26px] mb-[13px]">
        <h3 className="text-[14.5px] text-[#0c2142] m-0 tracking-[-0.2px] font-extrabold">
          Your overview
        </h3>
        <button
          type="button"
          onClick={() => navigate('/transactions')}
          className="text-[11px] font-bold text-[#1769d2] hover:underline cursor-pointer"
        >
          View activity log →
        </button>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-3.5 md:gap-4">
        <article className="hs-card-surface p-4 md:p-5 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[13.5px] text-[#0c2142] m-0 font-bold">
              Payment &amp; safety overview
            </h3>
            <span className="border border-[#e2e8f0] rounded-lg px-2.5 py-1 text-[#64748b] bg-white text-[10px] font-semibold">
              Demo · This month
            </span>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-5 md:gap-7 justify-center min-h-[164px]">
            <div
              className="w-[136px] h-[136px] md:w-[154px] md:h-[154px] rounded-full grid place-items-center relative flex-none shadow-[0_10px_26px_rgba(23,105,210,0.12)]"
              style={{
                background:
                  'conic-gradient(#1769d2 0 62%, #159768 62% 79%, #f28a32 79% 88%, #e7edf5 88% 100%)',
              }}
            >
              <div className="absolute inset-[14px] md:inset-[16px] rounded-full bg-white shadow-inner" />
              <div className="relative text-center font-mono">
                <strong className="block text-[22px] md:text-[26px] font-extrabold text-[#0c2142] tracking-[-1px] tabular-nums">
                  128
                </strong>
                <small className="text-[9.5px] font-sans font-semibold text-[#64748b]">
                  Demo checks
                </small>
              </div>
            </div>

            <div className="grid gap-3 min-w-[165px]">
              <div className="flex items-center gap-2.5 text-[10.5px] text-[#475569] whitespace-nowrap">
                <i className="h-2.5 w-2.5 rounded-[3px] bg-[#1769d2] flex-none" />
                <span>Payments completed</span>
                <b className="ml-auto font-mono text-[#0c2142] text-[11px] tabular-nums">80</b>
              </div>
              <div className="flex items-center gap-2.5 text-[10.5px] text-[#475569] whitespace-nowrap">
                <i className="h-2.5 w-2.5 rounded-[3px] bg-[#159768] flex-none" />
                <span>Safe checks</span>
                <b className="ml-auto font-mono text-[#0c2142] text-[11px] tabular-nums">22</b>
              </div>
              <div className="flex items-center gap-2.5 text-[10.5px] text-[#475569] whitespace-nowrap">
                <i className="h-2.5 w-2.5 rounded-[3px] bg-[#f28a32] flex-none" />
                <span>Scam warnings</span>
                <b className="ml-auto font-mono text-[#0c2142] text-[11px] tabular-nums">11</b>
              </div>
              <div className="flex items-center gap-2.5 text-[10.5px] text-[#475569] whitespace-nowrap">
                <i className="h-2.5 w-2.5 rounded-[3px] bg-[#e2e8f0] flex-none" />
                <span>Other activity</span>
                <b className="ml-auto font-mono text-[#0c2142] text-[11px] tabular-nums">15</b>
              </div>
            </div>
          </div>
        </article>

        <article className="hs-card-surface p-4 md:p-5 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-[13.5px] text-[#0c2142] m-0 font-bold">Safety at a glance</h3>
            <button
              type="button"
              onClick={() => navigate('/analyst')}
              className="border border-[#dce6f2] rounded-lg px-2.5 py-1 text-[#1769d2] font-bold bg-white text-[10px] hover:border-[#1769d2] transition cursor-pointer"
            >
              Open Analyst View →
            </button>
          </div>

          <div className="grid gap-2.5">
            <div className="flex items-center gap-3 py-2.5 border-b border-[#eef2f6]">
              <span className="h-9 w-9 rounded-[11px] bg-[#eef5ff] text-[#1769d2] grid place-items-center flex-none">
                <CheckCircle2 className="w-4 h-4" />
              </span>
              <span className="flex-1">
                <strong className="block text-[11px] font-bold text-[#1e324b]">
                  Payments completed
                </strong>
                <small className="block text-[9.5px] text-[#64748b] mt-[2px]">
                  Successful demo transactions
                </small>
              </span>
              <span className="text-right font-mono">
                <strong className="block text-[14px] font-bold text-[#0c2142] tabular-nums">
                  80
                </strong>
                <small className="text-[8.5px] font-sans text-[#8b98a8]">Demo</small>
              </span>
            </div>

            <div className="flex items-center gap-3 py-2.5 border-b border-[#eef2f6]">
              <span className="h-9 w-9 rounded-[11px] bg-[#fff4e8] text-[#c76a14] grid place-items-center flex-none">
                <AlertTriangle className="w-4 h-4" />
              </span>
              <span className="flex-1">
                <strong className="block text-[11px] font-bold text-[#1e324b]">
                  Scam warnings
                </strong>
                <small className="block text-[9.5px] text-[#64748b] mt-[2px]">
                  Suspicious activity flagged in demo
                </small>
              </span>
              <span className="text-right font-mono">
                <strong className="block text-[14px] font-bold text-[#0c2142] tabular-nums">
                  11
                </strong>
                <small className="text-[8.5px] font-sans text-[#8b98a8]">Reviewed</small>
              </span>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <span className="h-9 w-9 rounded-[11px] bg-[#eaf9f2] text-[#159768] grid place-items-center flex-none">
                <Search className="w-4 h-4" />
              </span>
              <span className="flex-1">
                <strong className="block text-[11px] font-bold text-[#1e324b]">
                  V3 ML Safety Check
                </strong>
                <small className="block text-[9.5px] text-[#64748b] mt-[2px]">
                  Assess a scenario with our V3 models
                </small>
              </span>
              <button
                type="button"
                onClick={() => navigate('/fraud-detection')}
                className="rounded-xl bg-gradient-to-r from-[#0c2142] to-[#1769d2] text-white px-3 py-1.5 text-[10.5px] font-bold shadow-xs hover:-translate-y-0.5 transition cursor-pointer"
              >
                Run check
              </button>
            </div>
          </div>
        </article>
      </section>

      {/* Recharge & Bill Payments */}
      <div className="flex items-center justify-between mt-[26px] mb-[13px]">
        <h3 className="text-[14.5px] text-[#0c2142] m-0 tracking-[-0.2px] font-extrabold">
          Recharge &amp; bill payments
        </h3>
        <small className="text-[10px] text-[#64748b] font-medium">Everyday services (Demo)</small>
      </div>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 md:gap-3">
        {billServices.map((svc) => {
          const Icon = svc.icon;
          return (
            <button
              key={svc.title}
              type="button"
              onClick={() =>
                openDemoFlow(
                  `${svc.title} (Demo)`,
                  'Bill Payment Simulation',
                  `${svc.title} is a prototype preview. Live BBPS utility payment requires an authorised payment provider.`,
                  '499',
                )
              }
              className="border border-[#dce6f2] bg-white/95 rounded-[15px] px-3 py-3 md:px-3.5 md:py-3.5 flex items-center gap-3 text-left min-w-0 shadow-[0_6px_16px_-6px_rgba(16,40,75,0.04)] hover:border-[#9dc0ea] hover:-translate-y-0.5 hover:shadow-card transition cursor-pointer"
            >
              <span
                className={`w-9 h-9 md:w-10 md:h-10 rounded-[12px] grid place-items-center flex-none ${svc.tone}`}
              >
                <Icon className="w-4 h-4" />
              </span>
              <span className="min-w-0">
                <strong className="block text-[10.5px] md:text-[11.5px] font-bold text-[#1e324b] leading-[1.35] truncate">
                  {svc.title}
                </strong>
                <small className="block text-[9px] text-[#64748b] mt-[2px] truncate">
                  {svc.subtitle}
                </small>
              </span>
            </button>
          );
        })}
      </section>

      <p className="text-center text-[9px] md:text-[10px] leading-[1.6] text-[#8594a7] mt-5 mx-2.5 mb-0">
        Payment actions in this prototype are non-functional demonstrations. No money is
        transferred, no QR is scanned, and no bank balance is accessed. Live payment services
        require authorised payment-provider integration and appropriate security controls.
      </p>

      {/* Interactive Simulated Payment / Action Modal */}
      {demoModal && (
        <div
          className="fixed inset-0 z-50 bg-[#0c2142]/50 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#e2ebf5] shadow-hs p-6">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 mb-1.5">
                  Prototype Simulation Only
                </span>
                <h3 id="demo-modal-title" className="text-lg font-extrabold text-[#0c2142] m-0">
                  {demoModal.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDemoModal(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[#718096] hover:bg-[#f4f7fb]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#61738a] leading-relaxed mb-4">{demoModal.description}</p>

            <form onSubmit={handleSimulateAction} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-[#394a60] mb-1">
                  Demo Recipient / Reference
                </label>
                <input
                  type="text"
                  value={demoRecipient}
                  onChange={(e) => setDemoRecipient(e.target.value)}
                  className="w-full h-10 rounded-xl border border-[#dfe6ee] px-3 text-xs outline-none focus:border-[#1769d2]"
                />
              </div>

              {demoModal.defaultAmount !== '0' && (
                <div>
                  <label className="block text-[11px] font-bold text-[#394a60] mb-1">
                    Simulated Amount (INR)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100000"
                    value={demoAmount}
                    onChange={(e) => setDemoAmount(e.target.value)}
                    className="w-full h-10 rounded-xl border border-[#dfe6ee] px-3 text-xs outline-none focus:border-[#1769d2]"
                  />
                </div>
              )}

              {demoLoggedNote && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                  {demoLoggedNote}
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-2">
                <button type="submit" className="hs-btn-primary py-2.5 px-4 text-xs flex-1">
                  Run Demo Preview
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDemoModal(null);
                    navigate('/fraud-detection', {
                      state: { prefillAmount: Number(demoAmount) || 500 },
                    });
                  }}
                  className="rounded-xl border border-[#d8e3ef] bg-white text-[#10284b] py-2.5 px-3.5 text-xs font-bold hover:bg-[#f4f7fb]"
                >
                  Check Fraud Risk (V3 ML) →
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
