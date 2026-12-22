/**
 * Audio quiz: a unit's questions as recorded audio (Rosa asks, Leo answers),
 * made to be listened to hands-free.
 *
 * Each unit's quiz is its Focus questions, in English and Spanish. Unit 12 was
 * the pilot.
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

/** At the root of the bucket: `{ "units": [1, 2, 12] }` — the units whose
 *  audio quiz is fully uploaded. The generator adds a unit to it as the last
 *  step of an upload, so a new unit shows up in the app with no code change. */
export const AUDIO_QUIZ_INDEX = 'quiz-index.json'

/** Units that had an audio quiz before the index file existed. Only used when
 *  the index cannot be read. */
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
