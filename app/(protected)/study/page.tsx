import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import StudyLauncher, { type UnitRow } from '@/components/study/StudyLauncher'
import { availableAudioQuizUnits } from '@/lib/audio-quiz/storage'
import { fetchAll } from '@/lib/supabase/fetchAll'

export const metadata: Metadata = { title: 'Study — PA Real Estate Prep' }
export const dynamic = 'force-dynamic'

export default async function StudyPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: profile }, { data: units }, { data: progress }] = await Promise.all([
    supabase.from('profiles').select('preferred_lang').eq('id', user.id).single(),
    supabase.from('units')
      .select('id, title_en, title_es, is_pa_specific, focus_enabled')
      .eq('enabled', true).order('sort_order'),
    supabase.from('user_progress').select('study_mode').eq('user_id', user.id).single(),
  ])

  const lang: 'en' | 'es' = (profile?.preferred_lang as 'en' | 'es') ?? 'en'

  // Two counts per unit, because the number a student needs depends on the
  // scope they study in: everything enabled, and of those, the ones an admin
  // marked essential. Focus mode shows the second.
  const { data: allQuestions } = await fetchAll(() => supabase
    .from('questions').select('id, unit_id, is_essential').eq('enabled', true).order('id'))

  const countByUnit: Record<number, number> = {}
  const essentialByUnit: Record<number, number> = {}
  for (const q of (allQuestions ?? []) as { unit_id: number; is_essential: boolean | null }[]) {
    countByUnit[q.unit_id] = (countByUnit[q.unit_id] ?? 0) + 1
    if (q.is_essential) essentialByUnit[q.unit_id] = (essentialByUnit[q.unit_id] ?? 0) + 1
  }

  // The student's own answers per unit
  const { data: attempts } = await fetchAll(() => supabase
    .from('question_attempts')
    .select('question_id, attempts, correct, questions!inner(unit_id, is_essential)')
    .eq('user_id', user.id)
    .order('question_id'))

  // One row per question the student has answered at least once. `attempts`
  // and `correct` count every answer, repeats included, so they measure
  // accuracy — not how many of the unit's questions have been covered.
  const statsByUnit: Record<number, { t: number; c: number; seen: number; seenEss: number }> = {}
  for (const a of (attempts ?? []) as any[]) {
    const uid = a.questions?.unit_id
    if (!uid) continue
    statsByUnit[uid] ??= { t: 0, c: 0, seen: 0, seenEss: 0 }
    statsByUnit[uid].t += a.attempts ?? 0
    statsByUnit[uid].c += a.correct ?? 0
    if ((a.attempts ?? 0) > 0) {
      statsByUnit[uid].seen += 1
      if (a.questions?.is_essential) statsByUnit[uid].seenEss += 1
    }
  }

  const rows: UnitRow[] = (units ?? []).map((u) => ({
    id:             u.id,
    titleEn:        u.title_en,
    titleEs:        u.title_es,
    isPa:           Boolean((u as any).is_pa_specific),
    // Defaults to true so the page still works before migration 011 is run.
    focusEnabled:   (u as { focus_enabled?: boolean | null }).focus_enabled ?? true,
    questionCount:  countByUnit[u.id] ?? 0,
    essentialCount: essentialByUnit[u.id] ?? 0,
    answered:       statsByUnit[u.id]?.t ?? 0,
    correct:        statsByUnit[u.id]?.c ?? 0,
    seen:           statsByUnit[u.id]?.seen ?? 0,
    seenEssential:  statsByUnit[u.id]?.seenEss ?? 0,
  }))

  // Only units whose recordings are actually in the bucket get the banner.
  const audioQuizUnits = await availableAudioQuizUnits().catch(() => [])

  return (
    <StudyLauncher
      units={rows}
      lang={lang}
      studyMode={((progress as any)?.study_mode as 'complete' | 'focus') ?? 'complete'}
      audioQuizUnits={audioQuizUnits}
    />
  )
}
