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
  Smartphone,
  Tv,
  X,
  Zap,
} from 'lucide-react';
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
      tone: 'bg-[#edf4ff] text-[#1769d2]',
      desc: 'Simulated mobile-number UPI transfer flow (prototype only).',
    },
    {
      label: 'Pay to Bank',
      icon: Building2,
      tone: 'bg-[#eaf7f0] text-[#159768]',
      desc: 'Simulated bank IFSC/account transfer preview (no bank rail connected).',
    },
    {
      label: 'Self Transfer',
      icon: ArrowLeftRight,
      tone: 'bg-[#f2efff] text-[#7256c9]',
      desc: 'Simulated own-account transfer preview.',
    },
    {
      label: 'Check Balance',
      icon: IndianRupee,
      tone: 'bg-[#fff3e8] text-[#d77a24]',
      desc: 'Simulated balance check preview. No real bank balance is accessed.',
    },
  ];

  const billServices = [
    { title: 'Mobile recharge', subtitle: 'Prepaid & postpaid', icon: Smartphone, tone: 'bg-[#edf4ff] text-[#1769d2]' },
    { title: 'Credit card bill', subtitle: 'Pay your card bill', icon: CreditCard, tone: 'bg-[#f2efff] text-[#7256c9]' },
    { title: 'Insurance', subtitle: 'Premium payments', icon: HeartHandshake, tone: 'bg-[#eaf7f0] text-[#159768]' },
    { title: 'Electricity', subtitle: 'Pay utility bills', icon: Zap, tone: 'bg-[#fff3e8] text-[#d77a24]' },
    { title: 'DTH recharge', subtitle: 'TV subscriptions', icon: Tv, tone: 'bg-[#f2efff] text-[#7256c9]' },
    { title: 'Water bill', subtitle: 'Water services', icon: Droplets, tone: 'bg-[#edf4ff] text-[#1769d2]' },
    { title: 'Gas bill', subtitle: 'Piped gas & LPG', icon: Flame, tone: 'bg-[#fff3e8] text-[#d77a24]' },
    { title: 'More services', subtitle: 'Explore all payments', icon: Plus, tone: 'bg-[#eaf7f0] text-[#159768]' },
  ];

  return (
    <div className="space-y-0">
      {/* Topbar matching Home screen.html */}
      <header className="flex items-center justify-between gap-4 mb-[17px] md:mb-[23px]">
        <div>
          <div className="text-[9px] text-[#159768] font-black tracking-[1.6px] uppercase">
            Your everyday payments, with an extra layer of awareness
          </div>
          <h1 className="text-[22px] md:text-[26px] tracking-[-0.9px] text-[#10284b] mt-1.5 mb-1 font-bold">
            {languageOption.greeting}, {user?.displayName || 'User'} ✦
          </h1>
          <p className="text-[10px] md:text-[11px] text-[#718096] m-0">
            What would you like to do today? · Language: {languageOption.nativeName}
          </p>
        </div>

        <div className="hidden md:flex gap-[9px]">
          <button
            type="button"
            onClick={() => navigate('/scam-detection')}
            aria-label="Check scam exposure alerts"
            title="Scam Exposure Check"
            className="h-[39px] w-[39px] rounded-xl border border-[#e5ebf2] bg-white text-[#53667e] shadow-[0_3px_10px_rgba(22,43,73,0.04)] relative grid place-items-center hover:border-[#b8d2ef] transition"
          >
            <Bell className="w-4 h-4" />
            <i className="absolute right-2 top-[7px] w-1.5 h-1.5 rounded-full bg-[#f28a32]" />
          </button>
          <button
            type="button"
            onClick={() => navigate('/settings')}
            aria-label="Profile and settings"
            title="Profile & Settings"
            className="h-[39px] w-[39px] rounded-xl border border-[#e5ebf2] bg-white text-[#10284b] font-bold text-xs shadow-[0_3px_10px_rgba(22,43,73,0.04)] grid place-items-center hover:border-[#b8d2ef] transition"
          >
            {initials}
          </button>
        </div>
      </header>

      {/* Scan & Pay Hero Card matching Home screen.html */}
      <section className="relative overflow-hidden rounded-[18px] md:rounded-[22px] px-[18px] py-5 md:px-[27px] md:py-6 hs-scan-card-bg text-white">
        <div
          aria-hidden="true"
          className="absolute w-[290px] h-[290px] border border-white/[0.16] rounded-full right-[70px] -top-[205px] shadow-[0_0_0_30px_rgba(255,255,255,0.035),0_0_0_64px_rgba(255,255,255,0.02)] pointer-events-none"
        />
        <div className="relative z-10 flex items-center justify-between gap-[18px]">
          <div className="max-w-[540px]">
            <div className="text-[9px] tracking-[1.7px] uppercase text-[#bcebd9] font-black">
              Fast · Simple · Safety-aware
            </div>
            <h2 className="text-[21px] md:text-[25px] tracking-[-0.7px] my-2 font-bold">
              Scan &amp; Pay
            </h2>
            <p className="text-[10px] md:text-[11px] text-[#d9e9f7] leading-[1.65] m-0 max-w-[440px]">
              Review QR payment details before continuing. Always verify the recipient and watch
              out for QR codes claiming to send you money.
            </p>
            <div className="flex flex-wrap gap-2.5 mt-[17px]">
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
                className="border-0 rounded-[13px] bg-white text-[#10284b] px-[13px] py-[11px] md:px-[18px] md:py-[13px] text-[10px] md:text-[11px] font-black inline-flex items-center gap-2.5 shadow-[0_8px_20px_rgba(0,0,0,0.12)] hover:-translate-y-0.5 transition"
              >
                <QrCode className="w-4 h-4 text-[#1769d2]" />
                <span>Scan any QR code</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/scam-detection')}
                className="rounded-[13px] border border-white/30 bg-white/10 text-white px-3.5 py-2.5 text-[10px] md:text-[11px] font-bold inline-flex items-center gap-1.5 hover:bg-white/20 transition"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-[#ffad62]" />
                <span>Check suspicious QR / call</span>
              </button>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="w-[75px] h-[75px] md:w-[112px] md:h-[112px] flex-none rounded-[17px] md:rounded-[22px] bg-white/[0.13] border border-white/[0.23] grid place-items-center backdrop-blur-sm rotate-2"
          >
            <QrCode className="w-11 h-11 md:w-16 md:h-16 text-white" />
          </div>
        </div>
      </section>

      {/* Quick Payment Actions matching Home screen.html */}
      <div className="flex items-center justify-between mt-[22px] md:mt-[25px] mb-[13px]">
        <h3 className="text-[14px] text-[#10284b] m-0 tracking-[-0.2px] font-bold">
          Money transfers
        </h3>
        <small className="text-[9px] text-[#8b98a8]">Simulated payment flows</small>
      </div>

      <section className="grid grid-cols-2 min-[380px]:grid-cols-4 gap-2 md:gap-3">
        {quickActions.map((act) => {
          const Icon = act.icon;
          return (
            <button
              key={act.label}
              type="button"
              onClick={() => openDemoFlow(`${act.label} (Demo)`, 'Transfer Simulation', act.desc)}
              className="min-w-0 border border-[#e0e8f2]/95 rounded-[13px] md:rounded-[16px] bg-gradient-to-br from-white to-[#fbfdff] px-1 py-3 md:px-2.5 md:pt-4 md:pb-3.5 flex flex-col items-center gap-[7px] md:gap-[9px] shadow-[0_5px_16px_rgba(22,43,73,0.035)] hover:-translate-y-0.5 hover:border-[#b8d2ef] hover:shadow-card transition"
            >
              <span
                className={`h-[37px] w-[37px] md:h-[43px] md:w-[43px] rounded-xl md:rounded-[14px] grid place-items-center ${act.tone}`}
              >
                <Icon className="w-[18px] h-[18px] md:w-5 md:h-5" />
              </span>
              <strong className="text-[9px] md:text-[10px] text-[#263951] text-center leading-[1.35]">
                {act.label}
              </strong>
            </button>
          );
        })}
      </section>

      {/* Bank Balance Strip matching Home screen.html */}
      <section className="mt-[11px] md:mt-[14px] px-[13px] py-3 md:px-[18px] md:py-[15px] border border-[#dce8f5] rounded-[15px] bg-gradient-to-r from-[#f4f8ff] via-white to-[#f1faf6] flex items-center justify-between gap-[15px]">
        <div className="flex items-center gap-2.5 md:gap-3">
          <span className="h-[37px] w-[37px] rounded-xl bg-[#e7f0ff] text-[#1769d2] grid place-items-center flex-none">
            <Landmark className="w-[18px] h-[18px]" />
          </span>
          <div>
            <strong className="block text-[10px] md:text-[11px] text-[#10284b]">
              Bank account balance (Demo)
            </strong>
            <small className="block text-[9px] text-[#8996a6] mt-[3px]">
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
          className="border border-[#cbdcf0] bg-white rounded-[10px] px-2.5 md:px-[13px] py-[9px] text-[#1769d2] text-[9px] md:text-[10px] font-extrabold whitespace-nowrap hover:border-[#1769d2] transition"
        >
          Check balance →
        </button>
      </section>

      {/* Your Overview matching Home screen.html */}
      <div className="flex items-center justify-between mt-[25px] mb-[13px]">
        <h3 className="text-[14px] text-[#10284b] m-0 tracking-[-0.2px] font-bold">
          Your overview
        </h3>
        <button
          type="button"
          onClick={() => navigate('/transactions')}
          className="text-[10px] font-bold text-[#1769d2] hover:underline"
        >
          View activity log →
        </button>
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-[11px] md:gap-[15px]">
        <article className="hs-card-surface p-[15px] md:p-[18px] min-w-0">
          <div className="flex items-center justify-between mb-[14px]">
            <h3 className="text-[13px] text-[#10284b] m-0 font-bold">
              Payment &amp; safety overview
            </h3>
            <span className="border border-[#e5ebf2] rounded-lg px-2 py-1.5 text-[#748398] bg-white text-[9px]">
              Demo · This month
            </span>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-[17px] md:gap-[22px] justify-center min-h-[158px]">
            <div
              className="w-[132px] h-[132px] md:w-[150px] md:h-[150px] rounded-full grid place-items-center relative flex-none"
              style={{
                background:
                  'conic-gradient(#1769d2 0 62%, #159768 62% 79%, #f28a32 79% 88%, #e7edf5 88% 100%)',
              }}
            >
              <div className="absolute inset-[13px] md:inset-[15px] rounded-full bg-white" />
              <div className="relative text-center">
                <strong className="block text-[21px] md:text-[24px] text-[#10284b] tracking-[-1px]">
                  128
                </strong>
                <small className="text-[9px] text-[#8a97a7]">Demo checks</small>
              </div>
            </div>

            <div className="grid gap-[11px]">
              <div className="flex items-center gap-2 text-[9px] text-[#69798d] whitespace-nowrap">
                <i className="h-2 w-2 rounded-[3px] bg-[#1769d2] flex-none" />
                <span>Payments completed</span>
                <b className="ml-auto text-[#10284b] text-[10px]">80</b>
              </div>
              <div className="flex items-center gap-2 text-[9px] text-[#69798d] whitespace-nowrap">
                <i className="h-2 w-2 rounded-[3px] bg-[#159768] flex-none" />
                <span>Safe checks</span>
                <b className="ml-auto text-[#10284b] text-[10px]">22</b>
              </div>
              <div className="flex items-center gap-2 text-[9px] text-[#69798d] whitespace-nowrap">
                <i className="h-2 w-2 rounded-[3px] bg-[#f28a32] flex-none" />
                <span>Scam warnings</span>
                <b className="ml-auto text-[#10284b] text-[10px]">11</b>
              </div>
              <div className="flex items-center gap-2 text-[9px] text-[#69798d] whitespace-nowrap">
                <i className="h-2 w-2 rounded-[3px] bg-[#e7edf5] flex-none" />
                <span>Other activity</span>
                <b className="ml-auto text-[#10284b] text-[10px]">15</b>
              </div>
            </div>
          </div>
        </article>

        <article className="hs-card-surface p-[15px] md:p-[18px] min-w-0">
          <div className="flex items-center justify-between mb-[14px]">
            <h3 className="text-[13px] text-[#10284b] m-0 font-bold">Safety at a glance</h3>
            <button
              type="button"
              onClick={() => navigate('/analyst')}
              className="border border-[#e5ebf2] rounded-lg px-2 py-1 text-[#1769d2] font-bold bg-white text-[9px] hover:border-[#1769d2]"
            >
              Open Analyst View →
            </button>
          </div>

          <div className="grid gap-2.5">
            <div className="flex items-center gap-2.5 py-2.5 border-b border-[#eef2f6]">
              <span className="h-8 w-8 rounded-[10px] bg-[#edf4ff] text-[#1769d2] grid place-items-center flex-none">
                <CheckCircle2 className="w-4 h-4" />
              </span>
              <span className="flex-1">
                <strong className="block text-[10px] text-[#304158]">Payments completed</strong>
                <small className="block text-[9px] text-[#8b98a8] mt-[3px]">
                  Successful demo transactions
                </small>
              </span>
              <span className="text-right">
                <strong className="block text-[13px] text-[#10284b]">80</strong>
                <small className="text-[8px] text-[#8b98a8]">Demo</small>
              </span>
            </div>

            <div className="flex items-center gap-2.5 py-2.5 border-b border-[#eef2f6]">
              <span className="h-8 w-8 rounded-[10px] bg-[#fff3e8] text-[#d77a24] grid place-items-center flex-none">
                <AlertTriangle className="w-4 h-4" />
              </span>
              <span className="flex-1">
                <strong className="block text-[10px] text-[#304158]">Scam warnings</strong>
                <small className="block text-[9px] text-[#8b98a8] mt-[3px]">
                  Suspicious activity flagged in demo
                </small>
              </span>
              <span className="text-right">
                <strong className="block text-[13px] text-[#10284b]">11</strong>
                <small className="text-[8px] text-[#8b98a8]">Reviewed</small>
              </span>
            </div>

            <div className="flex items-center gap-2.5 pt-2.5">
              <span className="h-8 w-8 rounded-[10px] bg-[#eaf7f0] text-[#159768] grid place-items-center flex-none">
                <Search className="w-4 h-4" />
              </span>
              <span className="flex-1">
                <strong className="block text-[10px] text-[#304158]">Safety checks</strong>
                <small className="block text-[9px] text-[#8b98a8] mt-[3px]">
                  Assess a real scenario with V3 ML
                </small>
              </span>
              <button
                type="button"
                onClick={() => navigate('/fraud-detection')}
                className="rounded-lg bg-[#1769d2] text-white px-2.5 py-1.5 text-[10px] font-bold hover:bg-[#1458b3] transition"
              >
                Run check
              </button>
            </div>
          </div>
        </article>
      </section>

      {/* Recharge & Bill Payments matching Home screen.html */}
      <div className="flex items-center justify-between mt-[25px] mb-[13px]">
        <h3 className="text-[14px] text-[#10284b] m-0 tracking-[-0.2px] font-bold">
          Recharge &amp; bill payments
        </h3>
        <small className="text-[9px] text-[#8b98a8]">Everyday services (Demo)</small>
      </div>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2 md:gap-[11px]">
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
              className="border border-[#e0e8f2]/95 bg-gradient-to-br from-white to-[#fbfdff] rounded-[14px] px-[9px] py-[11px] md:px-2.5 md:py-3.5 flex items-center gap-2 md:gap-2.5 text-left min-w-0 shadow-[0_4px_13px_rgba(22,43,73,0.025)] hover:border-[#b8d2ef] hover:-translate-y-0.5 transition"
            >
              <span
                className={`w-8 h-8 md:w-9 md:h-9 rounded-[11px] grid place-items-center flex-none ${svc.tone}`}
              >
                <Icon className="w-4 h-4" />
              </span>
              <span className="min-w-0">
                <strong className="block text-[9px] md:text-[10px] text-[#263951] leading-[1.35] truncate">
                  {svc.title}
                </strong>
                <small className="block text-[8px] text-[#8b98a8] mt-[3px] truncate">
                  {svc.subtitle}
                </small>
              </span>
            </button>
          );
        })}
      </section>

      <p className="text-center text-[8px] md:text-[9px] leading-[1.6] text-[#9aa5b3] mt-[17px] md:mt-[22px] mx-2.5 mb-0">
        Payment actions in this prototype are non-functional demonstrations. No money is
        transferred, no QR is scanned, and no bank balance is accessed. Live payment services
        require authorised payment-provider integration and appropriate security controls.
      </p>

      {/* Interactive Simulated Payment / Action Modal */}
      {demoModal && (
        <div
          className="fixed inset-0 z-50 bg-[#10284b]/45 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#e5ebf2] shadow-hs p-6">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 mb-1.5">
                  Prototype Simulation Only
                </span>
                <h3 id="demo-modal-title" className="text-lg font-bold text-[#10284b] m-0">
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
