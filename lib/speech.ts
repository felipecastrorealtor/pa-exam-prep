/**
 * Read-aloud with the device's own voice (the browser's Web Speech API).
 *
 * Nothing is generated, stored or downloaded: the phone or computer speaks the
 * text that is on screen. That is the point of this layer — it covers every
 * question in both languages for free and can never disagree with the text,
 * because it *is* the text. The trade-off is the voice: whatever the device
 * ships with, and it differs from one device to the next.
 *
 * Only one thing speaks at a time. Starting a second read-aloud stops the
 * first.
 */

export type SpeechLang = 'en' | 'es'

export interface SpeechSegment {
  text: string
  /** The language the *text* is in, which is not always the UI language: a
   *  question with no translation is shown, and must be read, in English. */
  lang: SpeechLang
}

/** Voice preference per language, best first. US Spanish before Spain's: the
 *  students are in Pennsylvania and the app's Spanish is Latin American. */
const PREFERRED: Record<SpeechLang, string[]> = {
  en: ['en-us', 'en-gb', 'en-au', 'en'],
  es: ['es-us', 'es-mx', 'es-419', 'es-es', 'es'],
}

/** What to send as the utterance language when no voice could be picked. */
const FALLBACK_TAG: Record<SpeechLang, string> = { en: 'en-US', es: 'es-US' }

/** Longest stretch handed to the engine at once. Chrome on desktop cuts off
 *  long utterances mid-sentence, so text is queued a sentence or two at a time. */
const MAX_CHUNK = 220

/** If the engine has not started speaking by then, treat it as unable to. */
const START_TIMEOUT_MS = 6000

export function speechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'
  )
}

/** Android reports `en_US`; everything else `en-US`. */
function tag(voice: SpeechSynthesisVoice): string {
  return voice.lang.replace('_', '-').toLowerCase()
}

export function pickVoice(
  voices: SpeechSynthesisVoice[],
  lang: SpeechLang,
): SpeechSynthesisVoice | null {
  for (const want of PREFERRED[lang]) {
    const matches = voices.filter((v) =>
      want.includes('-') ? tag(v) === want : tag(v).split('-')[0] === want,
    )
    if (matches.length) {
      // An on-device voice starts at once and works with no signal.
      return matches.find((v) => v.localService) ?? matches[0]
    }
  }
  return null
}

/**
 * Whether this device can read `lang` aloud.
 *   'yes'     — it has a voice for the language
 *   'no'      — it has voices, none for this language (a Spanish question read
 *               by an English voice is worse than no audio)
 *   'unknown' — the voice list is still empty; some Android browsers only fill
 *               it late. The engine is then left to choose by language tag.
 */
export function voiceAvailability(lang: SpeechLang): 'yes' | 'no' | 'unknown' {
  if (!speechSupported()) return 'no'
  const voices = window.speechSynthesis.getVoices()
  if (!voices.length) return 'unknown'
  return pickVoice(voices, lang) ? 'yes' : 'no'
}

/** Splits at sentence ends, then packs sentences back together up to MAX_CHUNK,
 *  so a cut only ever falls where a speaker would pause anyway. */
export function chunkText(text: string): string[] {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return []
  if (clean.length <= MAX_CHUNK) return [clean]

  // No lookbehind here on purpose — Safari before 16.4 cannot parse one.
  const sentences = clean.match(/[^.!?]+[.!?]+["')\]»”]*\s*|[^.!?]+$/g) ?? [clean]
  const chunks: string[] = []
  let current = ''
  for (const s of sentences) {
    if (current && (current + s).length > MAX_CHUNK) {
      chunks.push(current.trim())
      current = s
    } else {
      current += s
    }
  }
  if (current.trim()) chunks.push(current.trim())
  return chunks
}

interface SpeakHandlers {
  /** Finished, was stopped, or failed — the button should go back to idle. */
  onEnd: () => void
  /** The engine never started. Called before onEnd. */
  onUnavailable?: () => void
}

/** The read-aloud that is running now, if any. */
let active: { id: number; onEnd: () => void } | null = null
let nextId = 1
let startTimer: ReturnType<typeof setTimeout> | null = null
/** Chrome can garbage-collect an utterance that is still queued, and then its
 *  `end` event never fires. Holding the queue here keeps them alive. */
let queue: SpeechSynthesisUtterance[] = []

function clearStartTimer() {
  if (startTimer) { clearTimeout(startTimer); startTimer = null }
}

/** Stops whatever is being read. Safe to call when nothing is. */
export function stopSpeaking(): void {
  clearStartTimer()
  const was = active
  active = null
  queue = []
  if (speechSupported()) window.speechSynthesis.cancel()
  was?.onEnd()
}

/**
 * Reads the segments in order. Must be called from a tap or click: iOS refuses
 * to speak otherwise. Returns a function that stops this read-aloud (and does
 * nothing if another one has since taken over).
 */
export function speak(segments: SpeechSegment[], handlers: SpeakHandlers): () => void {
  if (!speechSupported()) {
    handlers.onUnavailable?.()
    handlers.onEnd()
    return () => {}
  }

  stopSpeaking()

  const synth = window.speechSynthesis
  const voices = synth.getVoices()
  const id = nextId++
  active = { id, onEnd: handlers.onEnd }

  const finish = () => {
    if (active?.id !== id) return
    clearStartTimer()
    active = null
    queue = []
    handlers.onEnd()
  }

  const utterances: SpeechSynthesisUtterance[] = []
  for (const segment of segments) {
    const voice = pickVoice(voices, segment.lang)
    for (const chunk of chunkText(segment.text)) {
      const u = new SpeechSynthesisUtterance(chunk)
      if (voice) {
        u.voice = voice
        u.lang = voice.lang.replace('_', '-')
      } else {
        u.lang = FALLBACK_TAG[segment.lang]
      }
      utterances.push(u)
    }
  }
  if (!utterances.length) { finish(); return () => {} }

  utterances[0].onstart = () => { if (active?.id === id) clearStartTimer() }
  utterances[utterances.length - 1].onend = finish
  for (const u of utterances) {
    // Fires for a real failure and also when we cancel; either way this run is over.
    u.onerror = finish
  }

  queue = utterances
  startTimer = setTimeout(() => {
    if (active?.id !== id) return
    handlers.onUnavailable?.()
    stopSpeaking()
  }, START_TIMEOUT_MS)

  for (const u of utterances) synth.speak(u)

  return () => { if (active?.id === id) stopSpeaking() }
}
