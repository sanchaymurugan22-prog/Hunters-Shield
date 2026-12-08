import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Cell, Pie, PieChart, Tooltip } from 'recharts';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Droplets,
  Eye,
  EyeOff,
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
import shieldHeroImg from '../../assets/shield-hero-3d.jpg';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { saveDemoTransactionActivity } from '../../services/firestoreService';

interface DemoModalState {
  title: string;
  category: string;
  description: string;
  defaultAmount: string;
}

const OVERVIEW_DATA = [
  { name: 'Payments completed', value: 80, color: '#1769d2' },
  { name: 'Safe checks', value: 22, color: '#159768' },
  { name: 'Scam warnings', value: 11, color: '#f28a32' },
  { name: 'Other activity', value: 15, color: '#cbd5e1' },
];

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { languageOption } = useLanguage();
  const [showBalance, setShowBalance] = useState(true);
  const [demoModal, setDemoModal] = useState<DemoModalState | null>(null);
  const [demoAmount, setDemoAmount] = useState('500');
  const [demoRecipient, setDemoRecipient] = useState('demo-merchant@upi');
  const [demoLoggedNote, setDemoLoggedNote] = useState<string | null>(null);

  const openDemoFlow = (
    title: string,
    category: string,
    description: string,
    defaultAmount = '500',
  ) => {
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
      sub: 'Mobile UPI',
      icon: Phone,
      tone: 'bg-gradient-to-br from-[#eef5ff] to-[#d9eaff] text-[#1769d2] border border-[#c8defd]',
      desc: 'Simulated mobile-number UPI transfer flow (prototype only).',
    },
    {
      label: 'Pay to Bank',
      sub: 'IFSC / Acc',
      icon: Building2,
      tone: 'bg-gradient-to-br from-[#eaf9f2] to-[#d5f3e4] text-[#159768] border border-[#bde9d3]',
      desc: 'Simulated bank IFSC/account transfer preview (no bank rail connected).',
    },
    {
      label: 'Self Transfer',
      sub: 'Own accounts',
      icon: ArrowLeftRight,
      tone: 'bg-gradient-to-br from-[#f3f0ff] to-[#e5ddff] text-[#6d4ec7] border border-[#d6c9fd]',
      desc: 'Simulated own-account transfer preview.',
    },
    {
      label: 'Check Balance',
      sub: 'Demo preview',
      icon: IndianRupee,
      tone: 'bg-gradient-to-br from-[#fff5eb] to-[#ffe8d1] text-[#c76a14] border border-[#f8d7b8]',
      desc: 'Simulated balance check preview. No real bank balance is accessed.',
    },
  ];

  const billServices = [
    {
      title: 'Mobile recharge',
      subtitle: 'Prepaid & postpaid',
      icon: Smartphone,
      tone: 'bg-[#eef5ff] text-[#1769d2]',
    },
    {
      title: 'Credit card bill',
      subtitle: 'Pay your card bill',
      icon: CreditCard,
      tone: 'bg-[#f2efff] text-[#6d4ec7]',
    },
    {
      title: 'Insurance',
      subtitle: 'Premium payments',
      icon: HeartHandshake,
      tone: 'bg-[#eaf7f0] text-[#159768]',
    },
    {
      title: 'Electricity',
      subtitle: 'Pay utility bills',
      icon: Zap,
      tone: 'bg-[#fff4e8] text-[#c76a14]',
    },
    {
      title: 'DTH recharge',
      subtitle: 'TV subscriptions',
      icon: Tv,
      tone: 'bg-[#f2efff] text-[#6d4ec7]',
    },
    {
      title: 'Water bill',
      subtitle: 'Water services',
      icon: Droplets,
      tone: 'bg-[#eef5ff] text-[#1769d2]',
    },
    {
      title: 'Gas bill',
      subtitle: 'Piped gas & LPG',
      icon: Flame,
      tone: 'bg-[#fff4e8] text-[#c76a14]',
    },
    {
      title: 'More services',
      subtitle: 'Explore all payments',
      icon: Plus,
      tone: 'bg-[#eaf7f0] text-[#159768]',
    },
  ];

  return (
    <div className="space-y-6 hs-animate-enter">
      {/* Greeting Header */}
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-[10px] text-[#159768] font-black tracking-[1.8px] uppercase">
            Your everyday payments, with an extra layer of awareness
          </div>
          <h1 className="text-[24px] md:text-[28px] tracking-[-0.9px] text-[#0c2142] mt-1 mb-0.5 font-extrabold">
            {languageOption.greeting}, {user?.displayName || 'User'} ✦
          </h1>
          <p className="text-[12px] text-[#64748b] m-0">
            Language: <strong className="text-[#0c2142]">{languageOption.nativeName}</strong> ·
            All payment actions below are safe prototype simulations.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/transactions')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#dce6f2] bg-white px-3.5 py-2 text-[11.5px] font-bold text-[#0c2142] shadow-xs hover:border-[#1769d2] hover:text-[#1769d2] transition cursor-pointer"
        >
          <span>View Activity Log</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </header>

      {/* Bento Row 1: Scan & Pay 3D Hero + Account & Quick Transfers */}
      <section className="grid grid-cols-1 xl:grid-cols-[1.32fr_0.98fr] gap-4 items-stretch">
        {/* Left: Flagship Scan & Pay Hero Card */}
        <article className="relative overflow-hidden rounded-[22px] p-6 md:p-7 hs-scan-card-bg text-white flex items-center justify-between gap-5">
          <div
            aria-hidden="true"
            className="absolute w-[340px] h-[340px] border border-white/[0.12] rounded-full right-[50px] -top-[220px] shadow-[0_0_0_36px_rgba(255,255,255,0.03),0_0_0_76px_rgba(255,255,255,0.015)] pointer-events-none"
          />

          <div className="relative z-10 flex-1 min-w-0 max-w-[490px]">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/[0.14] border border-white/20 px-3 py-1 text-[9.5px] tracking-[1.6px] uppercase text-[#bcebd9] font-extrabold">
              <ShieldCheck className="w-3.5 h-3.5 text-[#55d39a]" />
              <span>Fast · Simple · Safety-aware</span>
            </div>

            <h2 className="text-[24px] md:text-[30px] tracking-[-0.8px] my-2.5 font-extrabold">
              Scan &amp; Pay
            </h2>

            <p className="text-[12px] md:text-[13px] text-[#dcebf9] leading-[1.65] m-0">
              Review QR payment details before continuing. Always verify the recipient and watch
              out for QR codes claiming to send you money.
            </p>

            <div className="flex flex-wrap gap-2.5 mt-5">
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
                className="border-0 rounded-[13px] bg-white text-[#0c2142] px-4 py-2.5 md:px-5 md:py-3 text-[11.5px] md:text-[12px] font-extrabold inline-flex items-center gap-2 shadow-[0_12px_24px_rgba(0,0,0,0.18)] hover:-translate-y-0.5 transition cursor-pointer"
              >
                <QrCode className="w-4 h-4 text-[#1769d2]" />
                <span>Scan any QR code</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/scam-detection')}
                className="rounded-[13px] border border-white/30 bg-white/10 backdrop-blur-sm text-white px-4 py-2.5 text-[11.5px] md:text-[12px] font-bold inline-flex items-center gap-2 hover:bg-white/20 transition cursor-pointer"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-[#ffad62]" />
                <span>Check suspicious QR / call</span>
              </button>
            </div>
          </div>

          {/* 3D Bespoke Shield Artwork + Scan Frame */}
          <div className="relative z-10 hidden sm:flex flex-col items-center gap-2 flex-none">
            <div className="relative w-[132px] h-[132px] lg:w-[152px] lg:h-[152px] rounded-[24px] overflow-hidden border border-white/25 shadow-[0_20px_40px_rgba(0,0,0,0.3)]">
              <img
                src={shieldHeroImg}
                alt="Hunter's Shield 3D security shield"
                className="w-full h-full object-cover"
              />
              <div className="hs-animate-scan absolute left-3 right-3 top-1/2 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#ffad62] to-transparent shadow-[0_0_12px_#ffad62]" />
            </div>
          </div>
        </article>

        {/* Right: Simulated Balance + Compact 2x2 Money Transfers */}
        <article className="hs-card-surface p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-[#eaf0f6]">
            <div className="flex items-center gap-3 min-w-0">
              <span className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#eef5ff] to-[#d8e8ff] text-[#1769d2] grid place-items-center flex-none">
                <Landmark className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <strong className="text-[12px] font-bold text-[#0c2142]">
                    Simulated Balance
                  </strong>
                  <span className="rounded-full bg-amber-100 text-amber-800 px-2 py-0.5 text-[9px] font-extrabold uppercase">
                    Demo
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="font-mono text-[18px] font-extrabold text-[#0c2142] tabular-nums">
                    {showBalance ? '₹42,850.00' : '₹••,•••.••'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowBalance((prev) => !prev)}
                    aria-label={showBalance ? 'Hide balance' : 'Show balance'}
                    className="text-[#64748b] hover:text-[#0c2142] cursor-pointer"
                  >
                    {showBalance ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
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
              className="border border-[#c5daef] bg-white rounded-xl px-3 py-2 text-[#1769d2] text-[10.5px] font-extrabold whitespace-nowrap hover:border-[#1769d2] hover:bg-[#f5f9ff] transition cursor-pointer"
            >
              Verify →
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-[12.5px] font-extrabold text-[#0c2142] m-0">Money transfers</h3>
              <small className="text-[10px] text-[#64748b]">Simulated flows</small>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {quickActions.map((act) => {
                const Icon = act.icon;
                return (
                  <button
                    key={act.label}
                    type="button"
                    onClick={() =>
                      openDemoFlow(`${act.label} (Demo)`, 'Transfer Simulation', act.desc)
                    }
                    className="flex items-center gap-2.5 rounded-xl border border-[#e2ebf5] bg-white px-3 py-2.5 text-left hover:border-[#9dc0ea] hover:-translate-y-0.5 hover:shadow-sm transition cursor-pointer"
                  >
                    <span
                      className={`h-9 w-9 rounded-xl grid place-items-center flex-none ${act.tone}`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="min-w-0">
                      <strong className="block text-[11px] font-bold text-[#0c2142] truncate">
                        {act.label}
                      </strong>
                      <small className="block text-[9.5px] text-[#64748b] truncate">
                        {act.sub}
                      </small>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </article>
      </section>

      {/* Bento Row 2: Your Overview (Recharts Donut + Safety at a Glance) */}
      <section className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-4">
        <article className="hs-card-surface p-5 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-[14px] text-[#0c2142] m-0 font-extrabold">
                Payment &amp; safety overview
              </h3>
              <small className="text-[10.5px] text-[#64748b]">
                Illustrative monthly activity breakdown
              </small>
            </div>
            <span className="border border-[#e2e8f0] rounded-lg px-2.5 py-1 text-[#64748b] bg-white text-[10px] font-semibold">
              Demo · This month
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 min-h-[180px]">
            <div className="relative w-[170px] h-[170px] flex-none">
              <PieChart width={170} height={170}>
                <Pie
                  data={OVERVIEW_DATA}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={76}
                  paddingAngle={3}
                  stroke="none"
                >
                  {OVERVIEW_DATA.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <strong className="font-mono text-[24px] font-extrabold text-[#0c2142] leading-none tabular-nums">
                  128
                </strong>
                <small className="text-[10px] font-semibold text-[#64748b] mt-1">
                  Demo checks
                </small>
              </div>
            </div>

            <div className="w-full max-w-[260px] grid gap-2.5">
              {OVERVIEW_DATA.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#eef2f6] bg-white px-3 py-2 text-[11px]"
                >
                  <span className="flex items-center gap-2 text-[#475569] font-medium truncate">
                    <i
                      className="h-2.5 w-2.5 rounded-[3px] flex-none"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate">{item.name}</span>
                  </span>
                  <b className="font-mono text-[#0c2142] text-[12px] font-bold tabular-nums">
                    {item.value}
                  </b>
                </div>
              ))}
            </div>
          </div>
        </article>

        <article className="hs-card-surface p-5 min-w-0 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-[14px] text-[#0c2142] m-0 font-extrabold">
                Safety at a glance
              </h3>
              <small className="text-[10.5px] text-[#64748b]">
                Real-time prototype risk intelligence
              </small>
            </div>
            <button
              type="button"
              onClick={() => navigate('/analyst')}
              className="border border-[#dce6f2] rounded-xl px-3 py-1.5 text-[#1769d2] font-bold bg-white text-[10.5px] hover:border-[#1769d2] transition cursor-pointer"
            >
              Open Analyst View →
            </button>
          </div>

          <div className="grid gap-2.5">
            <div className="flex items-center gap-3 rounded-xl border border-[#eef2f6] bg-white px-3.5 py-2.5">
              <span className="h-9 w-9 rounded-[11px] bg-[#eef5ff] text-[#1769d2] grid place-items-center flex-none">
                <CheckCircle2 className="w-4 h-4" />
              </span>
              <span className="flex-1 min-w-0">
                <strong className="block text-[11.5px] font-bold text-[#0c2142]">
                  Payments completed
                </strong>
                <small className="block text-[10px] text-[#64748b]">
                  Successful demo transactions
                </small>
              </span>
              <span className="text-right font-mono">
                <strong className="block text-[15px] font-extrabold text-[#0c2142] tabular-nums">
                  80
                </strong>
                <small className="text-[9px] font-sans text-[#8b98a8]">Demo</small>
              </span>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#eef2f6] bg-white px-3.5 py-2.5">
              <span className="h-9 w-9 rounded-[11px] bg-[#fff4e8] text-[#c76a14] grid place-items-center flex-none">
                <AlertTriangle className="w-4 h-4" />
              </span>
              <span className="flex-1 min-w-0">
                <strong className="block text-[11.5px] font-bold text-[#0c2142]">
                  Scam warnings
                </strong>
                <small className="block text-[10px] text-[#64748b]">
                  Suspicious activity flagged in demo
                </small>
              </span>
              <span className="text-right font-mono">
                <strong className="block text-[15px] font-extrabold text-[#0c2142] tabular-nums">
                  11
                </strong>
                <small className="text-[9px] font-sans text-[#8b98a8]">Reviewed</small>
              </span>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#d6e9df] bg-gradient-to-r from-[#f3fbf7] to-white px-3.5 py-2.5">
              <span className="h-9 w-9 rounded-[11px] bg-[#eaf9f2] text-[#159768] grid place-items-center flex-none">
                <Search className="w-4 h-4" />
              </span>
              <span className="flex-1 min-w-0">
                <strong className="block text-[11.5px] font-bold text-[#0c2142]">
                  V3 ML Safety Check
                </strong>
                <small className="block text-[10px] text-[#64748b]">
                  Evaluate a transaction with V3 models
                </small>
              </span>
              <button
                type="button"
                onClick={() => navigate('/fraud-detection')}
                className="rounded-xl bg-gradient-to-r from-[#0c2142] to-[#1769d2] text-white px-3.5 py-2 text-[11px] font-bold shadow-xs hover:-translate-y-0.5 transition cursor-pointer"
              >
                Run check
              </button>
            </div>
          </div>
        </article>
      </section>

      {/* Bento Row 3: Recharge & Bill Payments */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[14.5px] text-[#0c2142] m-0 tracking-[-0.2px] font-extrabold">
            Recharge &amp; bill payments
          </h3>
          <small className="text-[10.5px] text-[#64748b] font-medium">
            Everyday services (Simulated Demo)
          </small>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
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
                className="group border border-[#dce6f2] bg-white/95 rounded-[16px] px-3.5 py-3.5 flex items-center justify-between gap-2.5 text-left min-w-0 shadow-[0_6px_18px_-6px_rgba(16,40,75,0.05)] hover:border-[#9dc0ea] hover:-translate-y-0.5 hover:shadow-card transition cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-10 h-10 rounded-xl grid place-items-center flex-none ${svc.tone}`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="min-w-0">
                    <strong className="block text-[11.5px] font-bold text-[#0c2142] leading-[1.35] truncate">
                      {svc.title}
                    </strong>
                    <small className="block text-[9.5px] text-[#64748b] mt-0.5 truncate">
                      {svc.subtitle}
                    </small>
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-[#94a3b8] group-hover:text-[#1769d2] group-hover:translate-x-0.5 transition flex-none" />
              </button>
            );
          })}
        </div>
      </section>

      <p className="text-center text-[10px] leading-[1.6] text-[#8594a7] pt-1 pb-2 m-0">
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
