export const VOICE_EVENT = 'hunter-voice'

/** Opens Hunter Voice: the bar on Home (phone) and the button in the menu (laptop) use this. */
export const openVoice = () => window.dispatchEvent(new Event(VOICE_EVENT))
