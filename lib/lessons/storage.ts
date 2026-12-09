import { createAdminClient } from '@/lib/supabase/server'
import { LESSON_BUCKET } from '@/lib/lessons'

/**
 * Reads a unit's lesson from the private `lesson-content` bucket.
 *
 * Layout of the bucket, per unit (u12 shown):
 *   u12/lesson_en.md   u12/lesson_es.md          lesson text (markdown)
 *   u12/full_en.mp3    u12/full_es.mp3           whole chapter, Rosa + Leo
 *   u12/flash_en.mp3   u12/flash_es.mp3          2-minute lightning review
 *   u12/sections_en.json u12/sections_es.json    start second of each section
 *
 * Only callers that already checked the student's session and access reach
 * this (the protected layout does both). Audio goes out as short-lived signed
 * URLs, so a copied link stops working after a couple of hours.
 */

const SIGNED_URL_SECONDS = 60 * 60 * 3

export interface AudioTrack {
  url: string
  sections: { id: string; start: number }[]
  duration: number | null
}

export interface LessonPayload {
  markdown: string | null
  full: AudioTrack | null
  flash: AudioTrack | null
}

export async function loadLesson(unitId: number, lang: 'en' | 'es'): Promise<LessonPayload> {
  const admin = await createAdminClient()
  const storage = admin.storage.from(LESSON_BUCKET)
  const dir = `u${unitId}`

  async function text(path: string): Promise<string | null> {
    const { data, error } = await storage.download(path)
    if (error || !data) return null
    return await data.text()
  }

  async function signed(path: string): Promise<string | null> {
    const { data, error } = await storage.createSignedUrl(path, SIGNED_URL_SECONDS)
    if (error || !data) return null
    return data.signedUrl
  }

  const [markdown, sectionsRaw, fullUrl, flashUrl] = await Promise.all([
    text(`${dir}/lesson_${lang}.md`),
    text(`${dir}/sections_${lang}.json`),
    signed(`${dir}/full_${lang}.mp3`),
    signed(`${dir}/flash_${lang}.mp3`),
  ])

  let sections: { id: string; start: number }[] = []
  let duration: number | null = null
  if (sectionsRaw) {
    try {
      const parsed = JSON.parse(sectionsRaw) as {
        duracao_total_segundos?: number
        secoes?: { id: string; inicio_segundos: number }[]
      }
      sections = (parsed.secoes ?? []).map((s) => ({ id: s.id, start: s.inicio_segundos }))
      duration = parsed.duracao_total_segundos ?? null
    } catch {
      sections = []
    }
  }

  return {
    markdown,
    full: fullUrl ? { url: fullUrl, sections, duration } : null,
    flash: flashUrl ? { url: flashUrl, sections: [], duration: null } : null,
  }
}
