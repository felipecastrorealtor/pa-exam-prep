import { notFound, redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { loadAudioQuiz } from '@/lib/audio-quiz/storage'
import AudioQuizPlayer from '@/components/audio-quiz/AudioQuizPlayer'

export const dynamic = 'force-dynamic'

interface Props {
  params: { unitId: string }
  searchParams: { lang?: string }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Unit ${params.unitId} — Audio quiz (beta)` }
}

export default async function AudioQuizPage({ params, searchParams }: Props) {
  const unitId = parseInt(params.unitId, 10)
  if (isNaN(unitId)) notFound()

  // The protected layout already checked the session and the subscription;
  // this is the same guard every study page keeps.
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: profile }, { data: unit }] = await Promise.all([
    supabase.from('profiles').select('preferred_lang').eq('id', user.id).single(),
    supabase.from('units').select('id, title_en, title_es, enabled').eq('id', unitId).single(),
  ])
  const u = unit as { title_en: string; title_es: string | null; enabled: boolean } | null
  if (!u || !u.enabled) notFound()

  const preferred = ((profile as { preferred_lang?: string } | null)?.preferred_lang as 'en' | 'es') ?? 'en'
  const lang = searchParams.lang === 'en' || searchParams.lang === 'es' ? searchParams.lang : preferred

  const [en, es] = await Promise.all([loadAudioQuiz(unitId, 'en'), loadAudioQuiz(unitId, 'es')])
  // No recordings for this unit (the manifest in the bucket is what decides).
  if (!en && !es) notFound()

  return (
    <AudioQuizPlayer
      unitId={unitId}
      titleEn={u.title_en}
      titleEs={u.title_es}
      initialLang={lang}
      tracks={{ en, es }}
    />
  )
}
