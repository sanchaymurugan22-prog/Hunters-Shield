export type LanguageCode =
  | 'en'
  | 'hi'
  | 'ta'
  | 'te'
  | 'kn'
  | 'ml'
  | 'bn'
  | 'mr'
  | 'gu'
  | 'pa';

export interface LanguageOption {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  symbol: string;
  chooseHeading: string;
  greeting: string;
  safetyBanner: string;
}

export interface UserSafetyPreferences {
  scamAlertsEnabled: boolean;
  highRiskWarnings: boolean;
  maskBalanceDefault: boolean;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phoneNumber?: string;
  language: LanguageCode;
  isDemoUser?: boolean;
}

export interface TransactionFeaturesInput {
  amount_inr: number;
  transaction_hour: number;
  transaction_day_of_week: number;
  amount_ratio: number;
  device_changed: number;
  location_changed: number;
  unusual_hour: number;
  recipient_known: number;
  previous_transaction_count: number;
  minutes_since_previous: number;
  customer_history_count: number;
  customer_prior_avg_amount: number;
  customer_prior_max_amount: number;
  recipient_prior_tx_count: number;
  recipient_prior_unique_senders: number;
  recipient_prior_total_inflow: number;
  recipient_prior_unique_sender_ratio: number;
  user_reported_urgency: number;
  call_or_message_reported: number;
  identity_verified_independently: number;
  remote_access_requested: number;
  pin_or_otp_requested: number;
  qr_claims_receive_money: number;
  independent_contact_verification: number;
}

export type RiskDecision = 'ALLOW' | 'VERIFY' | 'BLOCK_RECOMMENDATION';
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export interface EvidenceItem {
  signal: string;
  label: string;
  severity: 'info' | 'warning' | 'critical';
  detail: string;
}

export interface AssessmentResult {
  assessment_type: 'scam_exposure' | 'transaction_fraud';
  scam_exposure_probability: number;
  transaction_fraud_probability: number;
  scam_exposure_threshold: number;
  transaction_fraud_threshold: number;
  risk_decision: RiskDecision;
  risk_level: RiskLevel;
  evidence: EvidenceItem[];
  explanation: string;
  recommended_next_action: string;
  follow_up_question: string;
  distinction_note: string;
  prototype_only: boolean;
  synthetic_model_disclaimer: string;
}

export interface AssistantChatRequest {
  message: string;
  language: string;
  scam_signals?: Record<string, number>;
  latest_assessment?: Partial<AssessmentResult> | null;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface AssistantChatResponse {
  reply: string;
  follow_up_question: string;
  source: 'rule_based_v3' | 'gemini' | 'rule_based_fallback';
  language: string;
  safety_reminder: string;
  gemini_status?: string;
}

export interface AnalystOverviewResponse {
  prototype_notice: string;
  dataset_summary: {
    total_synthetic_transactions: number;
    scam_attempts: number;
    scam_attempt_rate_percent: number;
    successful_fraud: number;
    fraud_rate_percent: number;
    prevented_or_unsuccessful_attempts: number;
  };
  model_evaluation: {
    scam_exposure: Record<string, unknown>;
    transaction_fraud: Record<string, unknown>;
  };
  risk_distribution: Array<{ name: string; count: number; color: string }>;
  scenario_outcomes: Array<{
    attempt_scenario: string;
    attempts: number;
    successful_fraud: number;
    failed_attempts: number;
    success_rate_percent: number;
  }>;
  trend_series: Array<{
    period: string;
    safe: number;
    scam_attempts: number;
    fraud_flagged: number;
  }>;
}

export interface SamplePreset {
  id: string;
  label: string;
  category: string;
  description: string;
  features: TransactionFeaturesInput;
}

export interface DemoActivityLog {
  id: string;
  title: string;
  category: 'payment_demo' | 'scam_check' | 'fraud_check';
  riskDecision?: RiskDecision;
  amountInr?: number;
  createdAt: string;
  note: string;
}
