import { U12_QUESTION_SECTIONS } from './u12-question-sections'

/**
 * Lessons (read + listen) per unit. Beta: only Unit 12 has one so far.
 *
 * The lesson text and the audio live in the private Supabase Storage bucket
 * `lesson-content`, never in this repository, so paid content is only served
 * to signed-in students (see lib/lessons/storage.ts).
 */

export interface LessonSection {
  id: string
  titleEn: string
  titleEs: string
}

export interface LessonUnit {
  unitId: number
  sections: LessonSection[]
  /** question id → section id */
  questionSections: Record<string, string>
}

export const LESSON_BUCKET = 'lesson-content'

export const LESSONS: Record<number, LessonUnit> = {
  12: {
    unitId: 12,
    sections: [
      { id: '12.1', titleEn: 'The Commission',                     titleEs: 'La Comisión' },
      { id: '12.2', titleEn: 'When you need a license',            titleEs: 'Cuándo se necesita licencia' },
      { id: '12.3', titleEn: 'The ten license types',              titleEs: 'Los diez tipos de licencia' },
      { id: '12.4', titleEn: 'Getting and keeping the license',    titleEs: 'Obtener y mantener la licencia' },
      { id: '12.5', titleEn: 'Broker and salesperson',             titleEs: 'Broker y salesperson' },
      { id: '12.6', titleEn: 'Escrow',                             titleEs: 'Escrow (cuenta de plica)' },
      { id: '12.7', titleEn: 'Consumer Notice and advertising',    titleEs: 'Consumer Notice y publicidad' },
      { id: '12.8', titleEn: 'Discipline and the Recovery Fund',   titleEs: 'Disciplina y Recovery Fund' },
    ],
    questionSections: U12_QUESTION_SECTIONS,
  },
}

export function hasLesson(unitId: number | null | undefined): boolean {
  return unitId != null && Boolean(LESSONS[unitId])
}

/** The lesson section a question points to, if its unit has a lesson. */
export function lessonSectionFor(questionId: string): { unitId: number; sectionId: string } | null {
  for (const lesson of Object.values(LESSONS)) {
    const sectionId = lesson.questionSections[questionId]
    if (sectionId) return { unitId: lesson.unitId, sectionId }
  }
  return null
}

/** Anchor id used for a section heading in the lesson text, e.g. "12.6" → "s-12-6". */
export function sectionAnchor(sectionId: string): string {
  return `s-${sectionId.replace(/\./g, '-')}`
}
