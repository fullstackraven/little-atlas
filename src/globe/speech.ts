export function say(name: string | null) {
  try {
    const synth = window.speechSynthesis
    if (!synth) return
    synth.cancel()
    if (!name) return
    const phrase = new SpeechSynthesisUtterance(name)
    phrase.lang = 'en-US'
    phrase.rate = 0.95
    const voice = synth
      .getVoices()
      .find((v) => v.localService && v.lang.startsWith('en'))
    if (voice) phrase.voice = voice
    synth.speak(phrase)
  } catch {
    /* Speech is optional, including when a browser requires user activation. */
  }
}
