// Reads an Arabic word aloud with the device's built-in speech synthesis (Web Speech API).
// Free and offline, but quality depends on the voices installed on the device.

export const isSpeechSupported = (): boolean => typeof window !== 'undefined' && 'speechSynthesis' in window

function findArabicVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices()
  return voices.find((voice) => voice.lang === 'ar-SA') ?? voices.find((voice) => voice.lang.startsWith('ar'))
}

/** Speaks `text`; returns false when the device has no Arabic voice. */
export function speakArabic(text: string): boolean {
  if (!isSpeechSupported()) return false
  const voice = findArabicVoice()
  // Some browsers list voices late; without one, setting lang still lets them pick an Arabic voice.
  if (!voice && window.speechSynthesis.getVoices().length > 0) return false

  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = voice?.lang ?? 'ar-SA'
  if (voice) utterance.voice = voice
  utterance.rate = 0.8 // a little slower than normal, to hear the vowels
  window.speechSynthesis.speak(utterance)
  return true
}
