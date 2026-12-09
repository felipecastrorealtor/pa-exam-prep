import { notFound, redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { LESSONS } from '@/lib/lessons'
import { loadLesson } from '@/lib/lessons/storage'
import LessonView from '@/components/lesson/LessonView'

export const dynamic = 'force-dynamic'

interface Props {
  params: { unitId: string }
  searchParams: { tab?: string; s?: string; lang?: string }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Unit ${params.unitId} — Lesson (beta)` }
}

export default async function LessonPage({ params, searchParams }: Props) {
  const unitId = parseInt(params.unitId, 10)
  const lesson = LESSONS[unitId]
  if (isNaN(unitId) || !lesson) notFound()

  // The protected layout already checked the session and the subscription;
  // this is the same guard every study page keeps.
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: profile }, { data: unit }] = await Promise.all([
    supabase.from('profiles').select('preferred_lang').eq('id', user.id).single(),
    supabase.from('units').select('id, title_en, title_es, enabled').eq('id', unitId).single(),
  ])
  if (!unit || !unit.enabled) notFound()

  const preferred = (profile?.preferred_lang as 'en' | 'es') ?? 'en'
  const lang = searchParams.lang === 'en' || searchParams.lang === 'es' ? searchParams.lang : preferred
  const tab = searchParams.tab === 'listen' ? 'listen' : 'read'
  const section = searchParams.s && lesson.sections.some((x) => x.id === searchParams.s) ? searchParams.s : null

  const [en, es] = await Promise.all([loadLesson(unitId, 'en'), loadLesson(unitId, 'es')])

  return (
    <LessonView
      unitId={unitId}
      titleEn={unit.title_en}
      titleEs={unit.title_es}
      initialLang={lang}
      initialTab={tab}
      initialSection={section}
      sections={lesson.sections}
      content={{ en, es }}
    />
  )
}
