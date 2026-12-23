import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { LESSONS } from '@/lib/lessons'
import { availableAudioQuizUnits } from '@/lib/audio-quiz/storage'
import AudioHub, { type AudioHubUnit, type AudioTab } from '@/components/study/AudioHub'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Audio — lessons and audio quiz (beta)' }

interface Props {
  searchParams: { tab?: string }
}

/** One page for everything there is to listen to. The Study screen links here
 *  with a button per kind instead of listing every unit itself. */
export default async function AudioPage({ searchParams }: Props) {
  // The protected layout already checked the session and the subscription;
  // this is the same guard every study page keeps.
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: profile }, { data: rows }, quizUnits] = await Promise.all([
    supabase.from('profiles').select('preferred_lang').eq('id', user.id).single(),
    supabase.from('units').select('id, title_en, title_es, enabled, sort_order').eq('enabled', true).order('sort_order'),
    availableAudioQuizUnits().catch(() => [] as number[]),
  ])

  const lang = ((profile as { preferred_lang?: string } | null)?.preferred_lang as 'en' | 'es') ?? 'en'
  const units: AudioHubUnit[] = ((rows ?? []) as { id: number; title_en: string; title_es: string | null }[])
    .map((u) => ({
      id: u.id,
      title: (lang === 'es' ? u.title_es : u.title_en) ?? u.title_en,
      lessonSections: LESSONS[u.id]?.sections.length ?? null,
      hasQuiz: quizUnits.includes(u.id),
    }))
    .filter((u) => u.lessonSections !== null || u.hasQuiz)

  const initialTab: AudioTab = searchParams.tab === 'quiz' ? 'quiz' : 'lessons'
  return <AudioHub lang={lang} initialTab={initialTab} units={units} />
}
