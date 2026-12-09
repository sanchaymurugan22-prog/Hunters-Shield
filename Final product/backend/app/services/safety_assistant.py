"""Rule-based V3 Safety Assistant service with clean provider boundary for future Gemini integration.

Currently uses deterministic V3 safety rules adapted from Hunters Shield ML System/src/safety_assistant_v3.py.
Gemini API calls are intentionally deferred in this development phase.
"""

from __future__ import annotations

from typing import Dict, Optional

LANGUAGE_OPENERS: Dict[str, str] = {
    "en": "Hunter's Shield Safety Assistant",
    "hi": "हंटर शील्ड सुरक्षा सहायक (Safety Assistant)",
    "ta": "ஹன்டர்ஸ் ஷீல்ட் பாதுகாப்பு உதவியாளர் (Safety Assistant)",
    "te": "హంటర్స్ షీల్డ్ భద్రతా సహాయకుడు (Safety Assistant)",
    "kn": "ಹಂಟರ್ಸ್ ಶೀಲ್ಡ್ ಸುರಕ್ಷತಾ ಸಹಾಯಕ (Safety Assistant)",
    "ml": "ഹണ്ടേഴ്സ് ഷീൽഡ് സുരക്ഷാ സഹായി (Safety Assistant)",
    "bn": "হান্টার্স শিল্ড নিরাপত্তা সহায়ক (Safety Assistant)",
    "mr": "हंटर्स शील्ड सुरक्षा सहाय्यक (Safety Assistant)",
    "gu": "હન્ટર્સ શીલ્ડ સુરક્ષા સહાયક (Safety Assistant)",
    "pa": "ਹੰਟਰਜ਼ ਸ਼ੀਲਡ ਸੁਰੱਖਿਆ ਸਹਾਇਕ (Safety Assistant)",
}

SAFETY_REMINDERS: Dict[str, str] = {
    "en": "Never share your UPI PIN, OTP, passwords, or remote-access permissions.",
    "hi": "अपना UPI PIN, OTP, पासवर्ड या स्क्रीन-शेयरिंग एक्सेस कभी साझा न करें।",
    "ta": "உங்கள் UPI PIN, OTP, கடவுச்சொல் அல்லது திரை பகிர்வு அனுமதியை யாருடனும் பகிராதீர்கள்.",
    "te": "మీ UPI PIN, OTP, పాస్‌వర్డ్ లేదా రిమోట్ యాక్సెస్ అనుమతులను ఎప్పుడూ పంచుకోవద్దు.",
    "kn": "ನಿಮ್ಮ UPI PIN, OTP, ಪಾಸ್‌ವರ್ಡ್ ಅಥವಾ ರಿಮೋಟ್ ಆಕ್ಸೆಸ್ ಅನುಮತಿಯನ್ನು ಯಾರಿಗೂ ನೀಡಬೇಡಿ.",
    "ml": "നിങ്ങളുടെ UPI PIN, OTP, പാസ്‌വേഡ്, റിമോട്ട് ആക്‌സസ് എന്നിവ ഒരിക്കലും പങ്കിടരുത്.",
    "bn": "কখনোই আপনার UPI PIN, OTP, পাসওয়ার্ড বা রিমোট-অ্যাক্সেস শেয়ার করবেন না।",
    "mr": "तुमचा UPI PIN, OTP, पासवर्ड किंवा रिमोट-अॅक्सेस कधीही शेअर करू नका.",
    "gu": "તમારો UPI PIN, OTP, પાસવર્ડ કે રિમોટ-એક્સેસ ક્યારેય શેર કરશો નહીં.",
    "pa": "ਆਪਣਾ UPI PIN, OTP, ਪਾਸਵਰਡ ਜਾਂ ਰਿਮੋਟ-ਐਕਸੈੱਸ ਕਦੇ ਸਾਂਝਾ ਨਾ ਕਰੋ।",
}

LANGUAGE_SUMMARIES: Dict[str, Dict[str, str]] = {
    "hi": {
        "BLOCK_RECOMMENDATION": "यह अनुरोध उच्च जोखिम दर्शाता है। कृपया भुगतान रोकें और आधिकारिक चैनल से पुष्टि करें।",
        "VERIFY": "संदिग्ध संकेत मिले हैं। आगे बढ़ने से पहले प्राप्तकर्ता और कारण की स्वतंत्र जांच करें।",
        "ALLOW": "इनपुट में कोई उच्च-जोखिम सीमा पार नहीं हुई, लेकिन हमेशा प्राप्तकर्ता का नाम और राशि जांचें।",
    },
    "ta": {
        "BLOCK_RECOMMENDATION": "இந்தக் கோரிக்கை அதிக ஆபத்தைக் காட்டுகிறது. பணம் அனுப்புவதை நிறுத்தி அதிகாரப்பூர்வ எண்ணில் சரிபார்க்கவும்.",
        "VERIFY": "சந்தேகத்திற்குரிய அறிகுறிகள் உள்ளன. தொடர்வதற்கு முன் தனிப்பட்ட முறையில் உறுதிப்படுத்தவும்.",
        "ALLOW": "அதிக ஆபத்து வரம்பு கடக்கப்படவில்லை; இருப்பினும் அனுப்பும் முன் பெயர் மற்றும் தொகையை சரிபார்க்கவும்.",
    },
}


class SafetyAssistantService:
    """Rule-based V3 assistant; future Gemini provider can implement the same interface."""

    def normalize_lang(self, lang: str) -> str:
        clean = (lang or "en").strip().lower()
        return clean if clean in LANGUAGE_OPENERS else "en"

    def explain_assessment(self, result: Dict[str, object], signals: Optional[Dict[str, int]] = None, language: str = "en") -> str:
        signals = signals or {}
        lang = self.normalize_lang(language)
        lines = [
            LANGUAGE_OPENERS[lang],
            f"Scam exposure estimate: {float(result['scam_exposure_probability']):.1%}",
            f"Transaction fraud estimate: {float(result['transaction_fraud_probability']):.1%}",
            f"Recommendation: {result['risk_decision']}",
        ]

        if lang in LANGUAGE_SUMMARIES and str(result["risk_decision"]) in LANGUAGE_SUMMARIES[lang]:
            lines.append(LANGUAGE_SUMMARIES[lang][str(result["risk_decision"])])

        if signals.get("pin_or_otp_requested"):
            lines.append(
                "A PIN or OTP request is a serious warning. Never share your UPI PIN or OTP with anyone."
            )
        if signals.get("remote_access_requested"):
            lines.append(
                "A request to install or use remote-access software is a serious warning. Do not grant access."
            )
        if signals.get("qr_claims_receive_money"):
            lines.append(
                "Scanning a QR code or entering a UPI PIN to receive money is not required. Stop and verify."
            )
        if signals.get("user_reported_urgency"):
            lines.append(
                "Pressure to act immediately is a warning sign. Pause before taking action."
            )
        if signals.get("call_or_message_reported"):
            lines.append(
                "Contact reported: independently contact the organisation using a trusted number or official app."
            )

        decision = str(result["risk_decision"])
        if decision == "BLOCK_RECOMMENDATION":
            lines.append(
                "Pause this payment. Verify the recipient and purpose through an independent trusted channel."
            )
        elif decision == "VERIFY":
            lines.append(
                "Do not proceed until you have independently verified the request and recipient."
            )
        else:
            lines.append(
                "No high-risk threshold was crossed in this model output. This does not guarantee safety."
            )

        lines.append(SAFETY_REMINDERS[lang])
        lines.append(
            "If money has already been lost in India, contact your bank/payment provider immediately and report via 1930 or cybercrime.gov.in."
        )
        lines.append(
            "This is an educational prototype, not a bank decision or a substitute for official support."
        )
        return "\n".join(lines)

    def ask_next_question(self, signals: Optional[Dict[str, int]] = None) -> str:
        signals = signals or {}
        if signals.get("pin_or_otp_requested"):
            return "Did anyone ask you to share an OTP or enter your UPI PIN to receive money? Do not share the actual code or PIN."
        if signals.get("remote_access_requested"):
            return "Did anyone ask you to install a screen-sharing or remote-access app?"
        if signals.get("qr_claims_receive_money"):
            return "Are you scanning a QR code because someone told you that scanning it will deposit money into your account?"
        if signals.get("call_or_message_reported"):
            return "Have you independently verified the caller using a trusted official contact channel?"
        return "Did someone contact you unexpectedly and ask you to transfer money, scan a QR code, or act urgently?"

    def recommended_next_action(self, decision: str) -> str:
        if decision == "BLOCK_RECOMMENDATION":
            return "Stop and do not approve the payment. Independently verify via your bank's official app or helpline (1930 in India if funds were already lost)."
        if decision == "VERIFY":
            return "Pause and verify the recipient's identity and purpose using a separate trusted phone number or official website before proceeding."
        return "Proceed carefully only if you know and trust the recipient. Always double-check the recipient name and amount on the confirmation screen."

    def respond_to_chat(
        self,
        message: str,
        language: str = "en",
        scam_signals: Optional[Dict[str, int]] = None,
        latest_assessment: Optional[Dict[str, object]] = None,
    ) -> Dict[str, str]:
        lang = self.normalize_lang(language)
        lower = message.lower()
        signals = dict(scam_signals or {})

        # Detect if user mentions sensitive keywords or asks about common scam patterns
        if any(tok in lower for tok in ("otp", "pin", "mpin", "password", "cvv")):
            signals["pin_or_otp_requested"] = 1
        if any(tok in lower for tok in ("anydesk", "teamviewer", "quicksupport", "screen share", "remote")):
            signals["remote_access_requested"] = 1
        if "qr" in lower or "scan" in lower:
            signals["qr_claims_receive_money"] = 1
        if any(tok in lower for tok in ("urgent", "immediately", "block", "kyc", "suspend", "arrest", "fine")):
            signals["user_reported_urgency"] = 1
        if any(tok in lower for tok in ("call", "sms", "whatsapp", "link", "message")):
            signals["call_or_message_reported"] = 1

        parts: list[str] = []

        if any(w in lower for w in ("my pin is", "my otp is", "password is")):
            parts.append(
                "Please don't share your real UPI PIN, OTP, or banking password here or with anyone."
            )

        if "difference" in lower or ("exposure" in lower and "fraud" in lower):
            parts.append(
                "Scam exposure is when someone tries to deceive or pressure you (for example, via a fake KYC call or receive-money QR), even before any money leaves your account. Transaction fraud is when an actual payment carries high risk of fraud."
            )

        if latest_assessment and "scam_exposure_probability" in latest_assessment:
            parts.append(self.explain_assessment(latest_assessment, signals=signals, language=lang))
        else:
            if signals.get("pin_or_otp_requested"):
                parts.append(
                    "Do not share that code or enter your UPI PIN — no legitimate bank, refund, or KYC update ever requires an OTP or PIN to send you money."
                )
            if signals.get("remote_access_requested"):
                parts.append(
                    "Never install screen-sharing apps like AnyDesk or TeamViewer for customer care or refunds, as scammers use them to take over your phone."
                )
            if signals.get("qr_claims_receive_money"):
                parts.append(
                    "Do not scan that QR code or approve the collect request — scanning a UPI QR code only sends money out of your account, never receives it."
                )
            if signals.get("user_reported_urgency") or signals.get("call_or_message_reported"):
                parts.append(
                    "Take a moment and verify independently through your bank's official app or the helpline printed on your card instead of trusting numbers from an unexpected call or SMS."
                )
            if not parts:
                parts.append(
                    "Tell me a bit more about what happened — for example, a suspicious call, urgent KYC link, QR code claiming to send money, or screen-sharing request — and I'll guide you on the warning signs and safe next steps."
                )

        follow_up = self.ask_next_question(signals)
        return {
            "reply": "\n\n".join(parts),
            "follow_up_question": follow_up,
            "source": "rule_based_v3",
            "language": lang,
            "safety_reminder": SAFETY_REMINDERS[lang],
            "gemini_status": "deferred_for_future_phase",
        }
