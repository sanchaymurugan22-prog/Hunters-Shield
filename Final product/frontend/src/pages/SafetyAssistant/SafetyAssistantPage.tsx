import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Bot, Loader2, Send, Sparkles } from 'lucide-react';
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
  const { language } = useLanguage();

  const initialAssessment = (
    location.state as { latestAssessment?: AssessmentResult } | null
  )?.latestAssessment;

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      content: initialAssessment
        ? `I reviewed your latest assessment (${initialAssessment.risk_decision} · Scam Exposure ${(initialAssessment.scam_exposure_probability * 100).toFixed(1)}% · Transaction Fraud ${(initialAssessment.transaction_fraud_probability * 100).toFixed(1)}%). Ask me why this was flagged or what safe step to take next.`
        : "Hi! I'm your Hunter's Shield Safety Assistant. Ask me about any suspicious call, message, QR code, or payment request, and I'll walk you through the warning signs and safe next steps.",
      followUp:
        initialAssessment?.follow_up_question ||
        'Did someone contact you unexpectedly or pressure you to act urgently?',
    },
  ]);

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView?.({ behavior: 'smooth' });
  }, [messages.length, sending]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };
    const historyPayload = messages
      .filter((m) => m.id !== 'welcome')
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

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
          : 'Could not reach the Safety Assistant endpoint. Please try again in a moment.',
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <header className="text-center max-w-2xl mx-auto">
        <h1 className="text-2xl md:text-[30px] font-extrabold text-[#10284b] tracking-tight m-0">
          Safety Assistant
        </h1>
      </header>

      <div className="hs-card-surface p-4 md:p-6 flex flex-col gap-4 max-w-4xl mx-auto w-full">
        {/* Quick Prompts */}
        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendMessage(q)}
              disabled={sending}
              className="text-left text-[11px] font-semibold text-[#1769d2] bg-[#eaf2ff] hover:bg-[#dcebff] disabled:opacity-60 px-3 py-1.5 rounded-full transition cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Message Feed */}
        <div className="space-y-3.5 min-h-[300px] max-h-[calc(100dvh-310px)] overflow-y-auto pr-1">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-[12.5px] leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#1769d2] text-white rounded-br-sm shadow-xs'
                    : 'bg-white border border-[#e5ebf2] text-[#17263c] rounded-bl-sm shadow-[0_4px_14px_rgba(16,40,75,0.04)]'
                }`}
              >
                {msg.role === 'assistant' && (
                  <div className="flex items-center justify-between gap-3 text-[10px] font-extrabold uppercase tracking-wider text-[#159768] mb-1.5">
                    <span className="inline-flex items-center gap-1.5">
                      <Bot className="w-3.5 h-3.5" />
                      <span>Hunter&apos;s Shield Assistant</span>
                    </span>
                    {msg.source && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold normal-case tracking-normal ${
                          msg.source === 'gemini'
                            ? 'bg-blue-50 text-[#1769d2] border border-blue-200'
                            : 'bg-slate-100 text-[#475569] border border-slate-200'
                        }`}
                      >
                        {msg.source === 'gemini' && <Sparkles className="w-2.5 h-2.5" />}
                        {msg.source === 'gemini' ? 'Gemini AI' : 'V3 Safety'}
                      </span>
                    )}
                  </div>
                )}

                <div className="space-y-2">
                  {msg.content
                    .split(/\n{2,}/)
                    .map((para) => para.trim())
                    .filter(Boolean)
                    .map((para, idx) => (
                      <p key={idx} className="m-0 whitespace-pre-line">
                        {para}
                      </p>
                    ))}
                </div>

                {msg.followUp && (
                  <div className="mt-2.5 pt-2.5 border-t border-[#eef2f6] text-[11.5px] text-[#183b68]">
                    <strong>Follow-up:</strong> {msg.followUp}
                  </div>
                )}
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex justify-start">
              <div className="rounded-2xl rounded-bl-sm bg-white border border-[#e5ebf2] px-4 py-3 text-xs text-[#64748b] inline-flex items-center gap-2 shadow-xs">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1769d2]" />
                <span>Thinking...</span>
              </div>
            </div>
          )}

          <div ref={feedEndRef} />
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
          className="flex gap-2.5 pt-1"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a safety question or describe what happened..."
            className="flex-1 h-11 rounded-xl border border-[#dfe6ee] bg-white px-3.5 text-xs outline-none focus:border-[#1769d2]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="hs-btn-primary py-2.5 px-5 text-xs inline-flex items-center gap-1.5"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};
