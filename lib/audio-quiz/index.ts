/**
 * Audio quiz: a unit's questions as recorded audio (Rosa asks, Leo answers),
 * made to be listened to hands-free.
 *
 * Pilot: Unit 12, the 20 Focus questions, English and Spanish.
 *
 * The recordings live in the private `lesson-content` bucket, next to the
 * lessons:
 *   u12/quiz/manifest_en.json   u12/quiz/manifest_es.json
 *   u12/quiz/en/<question id>.mp3   u12/quiz/es/<question id>.mp3
 *
 * Each MP3 is one question: the question and its options, five seconds of
 * silence to think, then the answer and the explanation. The silence is part
 * of the recording, not a timer in the page, because a phone with its screen
 * locked pauses timers but keeps playing audio.
 *
 * The manifest stores, for every recording, a hash of the exact text that was
 * recorded. See lib/audio-quiz/storage.ts for how that keeps the audio from
 * ever disagreeing with the question on screen.
 */

/** Units that may have an audio quiz. Whether one is actually there is decided
 *  by the manifest in the bucket, so adding a unit here before its audio is
 *  uploaded shows nothing. */
export const AUDIO_QUIZ_UNITS: number[] = [12]

export interface AudioQuizManifestItem {
  /** questions.id */
  id: string
  /** sha256 of the recorded text — see audioQuizHash */
  hash: string
  /** path under u<N>/quiz/ */
  file: string
  /** length of the recording */
  seconds: number
  /** second at which the answer starts (after the thinking pause) */
  answer_at: number
}

export interface AudioQuizManifest {
  version: 1
  unit: number
  lang: 'en' | 'es'
  pause_seconds: number
  items: AudioQuizManifestItem[]
}

export interface AudioQuizItem {
  id: string
  legacyId: number
  question: string
  options: [string, string, string, string]
  correct: 'A' | 'B' | 'C' | 'D'
  explanation: string
  url: string
  seconds: number
  answerAt: number
  pauseSeconds: number
}

export interface AudioQuizTrack {
  items: AudioQuizItem[]
  /** Recordings left out because their question changed since it was recorded. */
  outdated: number
}
