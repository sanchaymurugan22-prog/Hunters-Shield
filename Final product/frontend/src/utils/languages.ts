import type { LanguageCode, LanguageOption } from '../types';

/**
 * Mandatory 10-language list in exact approved order:
 * 1. English, 2. Hindi, 3. Tamil, 4. Telugu, 5. Kannada,
 * 6. Malayalam, 7. Bengali, 8. Marathi, 9. Gujarati, 10. Punjabi
 */
export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  {
    code: 'en',
    nativeName: 'English',
    englishName: 'English',
    symbol: 'Aa',
    chooseHeading: 'Choose your language',
    greeting: 'Welcome back',
    safetyBanner: 'Never share your UPI PIN or OTP. Verify the recipient before approving a payment.',
  },
  {
    code: 'hi',
    nativeName: 'हिन्दी',
    englishName: 'Hindi',
    symbol: 'अ',
    chooseHeading: 'अपनी भाषा चुनें',
    greeting: 'नमस्ते',
    safetyBanner: 'अपना UPI PIN या OTP कभी साझा न करें। भुगतान से पहले प्राप्तकर्ता की जांच करें।',
  },
  {
    code: 'ta',
    nativeName: 'தமிழ்',
    englishName: 'Tamil',
    symbol: 'த',
    chooseHeading: 'உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்',
    greeting: 'வணக்கம்',
    safetyBanner: 'உங்கள் UPI PIN அல்லது OTP-ஐ யாருடனும் பகிராதீர்கள். பணம் அனுப்பும் முன் சரிபார்க்கவும்.',
  },
  {
    code: 'te',
    nativeName: 'తెలుగు',
    englishName: 'Telugu',
    symbol: 'తె',
    chooseHeading: 'మీ భాషను ఎంచుకోండి',
    greeting: 'నమస్కారం',
    safetyBanner: 'మీ UPI PIN లేదా OTP ఎవరితోనూ పంచుకోవద్దు. చెల్లింపు ముందు గ్రహీతను నిర్ధారించుకోండి.',
  },
  {
    code: 'kn',
    nativeName: 'ಕನ್ನಡ',
    englishName: 'Kannada',
    symbol: 'ಕ',
    chooseHeading: 'ನಿಮ್ಮ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    greeting: 'ನಮಸ್ಕಾರ',
    safetyBanner: 'ನಿಮ್ಮ UPI PIN ಅಥವಾ OTP ಅನ್ನು ಯಾರೊಂದಿಗೂ ಹಂಚಿಕೊಳ್ಳಬೇಡಿ. ಪಾವತಿಗೆ ಮುನ್ನ ಪರಿಶೀಲಿಸಿ.',
  },
  {
    code: 'ml',
    nativeName: 'മലയാളം',
    englishName: 'Malayalam',
    symbol: 'മ',
    chooseHeading: 'നിങ്ങളുടെ ഭാഷ തിരഞ്ഞെടുക്കുക',
    greeting: 'നമസ്കാരം',
    safetyBanner: 'നിങ്ങളുടെ UPI PIN അല്ലെങ്കിൽ OTP ആരുമായും പങ്കിടരുത്. പണം അയയ്ക്കുന്നതിന് മുമ്പ് പരിശോധിക്കുക.',
  },
  {
    code: 'bn',
    nativeName: 'বাংলা',
    englishName: 'Bengali',
    symbol: 'অ',
    chooseHeading: 'আপনার ভাষা বেছে নিন',
    greeting: 'নমস্কার',
    safetyBanner: 'আপনার UPI PIN বা OTP কখনো শেয়ার করবেন না। পেমেন্টের আগে প্রাপক যাচাই করুন।',
  },
  {
    code: 'mr',
    nativeName: 'मराठी',
    englishName: 'Marathi',
    symbol: 'म',
    chooseHeading: 'तुमची भाषा निवडा',
    greeting: 'नमस्कार',
    safetyBanner: 'तुमचा UPI PIN किंवा OTP कधीही शेअर करू नका. पेमेंटपूर्वी प्राप्तकर्त्याची खात्री करा.',
  },
  {
    code: 'gu',
    nativeName: 'ગુજરાતી',
    englishName: 'Gujarati',
    symbol: 'ગુ',
    chooseHeading: 'તમારી ભાષા પસંદ કરો',
    greeting: 'નમસ્તે',
    safetyBanner: 'તમારો UPI PIN કે OTP ક્યારેય શેર કરશો નહીં. ચુકવણી પહેલાં ચકાસણી કરો.',
  },
  {
    code: 'pa',
    nativeName: 'ਪੰਜਾਬੀ',
    englishName: 'Punjabi',
    symbol: 'ਪ',
    chooseHeading: 'ਆਪਣੀ ਭਾਸ਼ਾ ਚੁਣੋ',
    greeting: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ',
    safetyBanner: 'ਆਪਣਾ UPI PIN ਜਾਂ OTP ਕਦੇ ਸਾਂਝਾ ਨਾ ਕਰੋ। ਭੁਗਤਾਨ ਤੋਂ ਪਹਿਲਾਂ ਪ੍ਰਾਪਤਕਰਤਾ ਦੀ ਪੁਸ਼ਟੀ ਕਰੋ।',
  },
];

export function getLanguageOption(code: LanguageCode | string): LanguageOption {
  return (
    SUPPORTED_LANGUAGES.find(
      (item) => item.code === code || item.englishName.toLowerCase() === String(code).toLowerCase(),
    ) ?? SUPPORTED_LANGUAGES[0]
  );
}
