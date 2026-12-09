'use client'

import { lessonSectionFor } from '@/lib/lessons'
import { track } from '@/lib/analytics'
import BetaBadge from '@/components/ui/BetaBadge'

/**
 * Under a missed question: open the lesson at the section that teaches it,
 * to read or to listen. Renders nothing for questions without a lesson.
 */
export default function LessonLinks({ questionId, lang }: { questionId: string; lang: 'en' | 'es' }) {
  const target = lessonSectionFor(questionId)
  if (!target) return null
  const { unitId, sectionId } = target
  const base = `/study/${unitId}/lesson?lang=${lang}&s=${encodeURIComponent(sectionId)}`

  const linkStyle: React.CSSProperties = {
    display: 'inline-flex', alignItems: 'center', gap: 4,
    fontSize: '0.78rem', fontWeight: 700, padding: '5px 10px', borderRadius: 999,
    border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)',
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', paddingTop: 2 }}>
      <a
        href={`${base}&tab=read`}
        style={linkStyle}
        onClick={() => track('lesson_link_clicked', { unit_id: unitId, section_id: sectionId, target: 'read' })}
      >
        📖 {lang === 'es' ? `Leer sección ${sectionId}` : `Read section ${sectionId}`}
      </a>
      <a
        href={`${base}&tab=listen`}
        style={linkStyle}
        onClick={() => track('lesson_link_clicked', { unit_id: unitId, section_id: sectionId, target: 'listen' })}
      >
        🎧 {lang === 'es' ? `Escuchar sección ${sectionId}` : `Listen to section ${sectionId}`}
      </a>
      <BetaBadge lang={lang} />
    </div>
  )
}
