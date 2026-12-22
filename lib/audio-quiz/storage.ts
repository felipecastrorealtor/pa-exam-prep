import { createHash } from 'crypto'
import { createAdminClient } from '@/lib/supabase/server'
import { LESSON_BUCKET } from '@/lib/lessons'
import {
  AUDIO_QUIZ_INDEX,
  AUDIO_QUIZ_UNITS,
  type AudioQuizItem,
  type AudioQuizManifest,
  type AudioQuizTrack,
} from '@/lib/audio-quiz'

const SIGNED_URL_SECONDS = 60 * 60 * 3

/**
 * The fingerprint of what was recorded: question, the four options, the
 * correct letter and the explanation, joined by a separator that cannot occur
 * in the text. scripts/audio-quiz/gerar_audio_quiz.py computes the same value
 * when it records — keep the two in step.
 */
export function audioQuizHash(fields: {
  question: string
  options: [string, string, string, string]
  correct: string
  explanation: string
}): string {
  const text = [fields.question, ...fields.options, fields.correct, fields.explanation].join('\u001f')
  return createHash('sha256').update(text, 'utf8').digest('hex')
}

async function readManifest(unitId: number, lang: 'en' | 'es'): Promise<AudioQuizManifest | null> {
  const admin = await createAdminClient()
  const { data, error } = await admin.storage
    .from(LESSON_BUCKET)
    .download(`u${unitId}/quiz/manifest_${lang}.json`)
  if (error || !data) return null
  try {
    const manifest = JSON.parse(await data.text()) as AudioQuizManifest
    return Array.isArray(manifest?.items) && manifest.items.length > 0 ? manifest : null
  } catch {
    return null
  }
}

/** Units whose audio quiz has been uploaded, for the Study screen. One small
 *  download per page view, however many units there are. */
export async function availableAudioQuizUnits(): Promise<number[]> {
  const admin = await createAdminClient()
  const { data } = await admin.storage.from(LESSON_BUCKET).download(AUDIO_QUIZ_INDEX)
  if (data) {
    try {
      const units = (JSON.parse(await data.text()) as { units?: unknown }).units
      if (Array.isArray(units)) {
        return units.filter((n): n is number => Number.isInteger(n)).sort((a, b) => a - b)
      }
    } catch {
      // Unreadable index: fall through to the units known before it existed.
    }
  }
  const found = await Promise.all(
    AUDIO_QUIZ_UNITS.map(async (id) =>
      (await readManifest(id, 'en')) || (await readManifest(id, 'es')) ? id : null,
    ),
  )
  return found.filter((id): id is number => id !== null)
}

/**
 * The audio quiz of a unit in one language, or null when there is none.
 *
 * A recording is only served while its question still reads exactly as it did
 * when it was recorded. Correct a question's text and its audio drops out of
 * the quiz until it is recorded again — the voice can never say one thing while
 * the screen shows another. Disabled questions drop out the same way.
 *
 * Only callers that already checked the student's session and access reach
 * this (the protected layout does both).
 */
export async function loadAudioQuiz(unitId: number, lang: 'en' | 'es'): Promise<AudioQuizTrack | null> {
  const manifest = await readManifest(unitId, lang)
  if (!manifest) return null

  const admin = await createAdminClient()
  const { data: rows } = await admin
    .from('questions')
    .select(`
      id, legacy_id, question_en, option_a_en, option_b_en, option_c_en, option_d_en,
      correct, explanation_en,
      question_translations ( question_es, option_a_es, option_b_es, option_c_es, option_d_es, explanation_es )
    `)
    .eq('unit_id', unitId)
    .eq('enabled', true)

  const current = new Map<string, Omit<AudioQuizItem, 'url' | 'seconds' | 'answerAt' | 'pauseSeconds'>>()
  // `as any[]`: the generated Database types do not resolve this select (the
  // same is true of every query in the app).
  for (const q of (rows ?? []) as any[]) {
    const raw = q.question_translations as unknown
    const t = (Array.isArray(raw) ? raw[0] : raw) as Record<string, string | null> | null
    const correct = q.correct as AudioQuizItem['correct']
    if (lang === 'en') {
      current.set(q.id, {
        id: q.id, legacyId: q.legacy_id, correct,
        question: q.question_en,
        options: [q.option_a_en, q.option_b_en, q.option_c_en, q.option_d_en],
        explanation: q.explanation_en ?? '',
      })
    } else if (t?.question_es && t.option_a_es && t.option_b_es && t.option_c_es && t.option_d_es) {
      current.set(q.id, {
        id: q.id, legacyId: q.legacy_id, correct,
        question: t.question_es,
        options: [t.option_a_es, t.option_b_es, t.option_c_es, t.option_d_es],
        explanation: t.explanation_es ?? '',
      })
    }
  }

  const fresh = manifest.items.flatMap((item) => {
    const q = current.get(item.id)
    return q && audioQuizHash(q) === item.hash ? [{ item, q }] : []
  })
  const outdated = manifest.items.length - fresh.length
  if (fresh.length === 0) return null

  const { data: signed } = await admin.storage
    .from(LESSON_BUCKET)
    .createSignedUrls(fresh.map(({ item }) => `u${unitId}/quiz/${item.file}`), SIGNED_URL_SECONDS)
  const urlByPath = new Map((signed ?? []).filter((s) => s.signedUrl && !s.error).map((s) => [s.path, s.signedUrl]))

  const items: AudioQuizItem[] = fresh.flatMap(({ item, q }) => {
    const url = urlByPath.get(`u${unitId}/quiz/${item.file}`)
    return url
      ? [{ ...q, url, seconds: item.seconds, answerAt: item.answer_at, pauseSeconds: manifest.pause_seconds }]
      : []
  })
  return items.length ? { items, outdated } : null
}
