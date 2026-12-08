import React, { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Bot, Loader2, Send, ShieldAlert } from 'lucide-react';
import { BackendStatusPill } from '../../components/BackendStatusPill';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { apiClient } from '../../services/apiClient';
import type { AssessmentResult } from '../../types';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  followUp?: string;
  source?: 'rule_based_v3' | 'gemini' | 'rule_based_fallback';
}

const QUICK_PROMPTS = [
  'Someone called urgently asking for OTP to stop my bank KYC block.',
  'A buyer sent a QR code saying I should scan it to receive ₹5,000.',
  'What is the difference between scam exposure and completed fraud?',
  'Customer care asked me to install AnyDesk for a refund.',
];

export const SafetyAssistantPage: React.FC = () => {
  const location = useLocation();
  const { getIdToken } = useAuth();
  const { language, languageOption } = useLanguage();

  const initialAssessment = (
    location.state as { latestAssessment?: AssessmentResult } | null
  )?.latestAssessment;

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      content: initialAssessment
        ? `I reviewed your latest assessment (${initialAssessment.risk_decision} · Scam Exposure ${(initialAssessment.scam_exposure_probability * 100).toFixed(1)}% · Transaction Fraud ${(initialAssessment.transaction_fraud_probability * 100).toFixed(1)}%). Ask me why this was flagged or what safe step to take next.`
        : `Hello! I am the Hunter's Shield Rule-Based Safety Assistant (${languageOption.nativeName}). Describe any suspicious call, message, QR code, or payment request — never share your real UPI PIN, OTP, or password.`,
      followUp:
        initialAssessment?.follow_up_question ||
        'Did someone contact you unexpectedly and ask you to act urgently?',
    },
  ]);

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    try {
      const token = await getIdToken();
      const res = await apiClient.chatAssistant(
        {
          message: trimmed,
          language,
          latest_assessment: initialAssessment ?? null,
          history: historyPayload,
        },
        token,
      );
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          followUp: res.follow_up_question,
          source: res.source,
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach the Safety Assistant endpoint. Is FastAPI running?',
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="hs-kicker">Module D · V3 Hybrid Safety Assistant</div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-[#10284b] tracking-tight mt-1 mb-1">
            Safety Assistant
          </h1>
          <p className="text-xs md:text-sm text-[#61738a] m-0">
            Active language: <strong>{languageOption.nativeName}</strong> · Gemini AI explanations
            paired with deterministic V3 safety rules.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <BackendStatusPill />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800">
            <ShieldAlert className="w-3.5 h-3.5" />
            Never enter UPI PIN, OTP, or passwords
          </span>
        </div>
      </header>

      <div className="hs-card-surface p-4 md:p-5 flex flex-col gap-4">
        {/* Quick Prompts */}
        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendMessage(q)}
              className="text-left text-[11px] font-semibold text-[#1769d2] bg-[#eaf2ff] hover:bg-[#dcebff] px-3 py-1.5 rounded-full transition"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Message Feed */}
        <div className="space-y-3 min-h-[240px] max-h-[calc(100dvh-340px)] overflow-y-auto pr-1">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#1769d2] text-white'
                    : 'bg-white border border-[#e5ebf2] text-[#17263c]'
                }`}
              >
                {msg.role === 'assistant' && (
                  <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold uppercase tracking-wider text-[#159768] mb-1">
                    <span className="inline-flex items-center gap-1.5">
                      <Bot className="w-3.5 h-3.5" />
                      <span>Hunter&apos;s Shield Assistant</span>
                    </span>
                    {msg.source && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[9px] font-bold normal-case tracking-normal ${
                          msg.source === 'gemini'
                            ? 'bg-blue-50 text-[#1769d2] border border-blue-200'
                            : 'bg-slate-100 text-[#475569] border border-slate-200'
                        }`}
                      >
                        {msg.source === 'gemini' ? 'Gemini AI' : 'V3 Rules'}
                      </span>
                    )}
                  </div>
                )}
                <pre className="whitespace-pre-wrap font-sans m-0">{msg.content}</pre>
                {msg.followUp && (
                  <div className="mt-2 pt-2 border-t border-[#eef2f6] text-[11px] text-[#183b68]">
                    <strong>Follow-up:</strong> {msg.followUp}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            {error}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe a suspicious call, QR code, or payment request..."
            className="flex-1 h-11 rounded-xl border border-[#dfe6ee] bg-white px-3.5 text-xs outline-none focus:border-[#1769d2]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="hs-btn-primary py-2.5 px-4 text-xs inline-flex items-center gap-1.5"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};
