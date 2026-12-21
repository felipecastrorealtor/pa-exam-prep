'use client'

import { useState } from 'react'
import Ollie, { OllieCard } from '@/components/ui/Ollie'
import { useRouter } from 'next/navigation'
import BetaBadge from '@/components/ui/BetaBadge'
import { LESSONS } from '@/lib/lessons'

export interface UnitRow {
  id: number
  titleEn: string
  titleEs: string | null
  isPa: boolean
  /** False = the admin took this unit out of Focus mode. */
  focusEnabled: boolean
  /** Every enabled question in the unit. */
  questionCount: number
  /** Of those, the ones marked essential — what Focus mode actually serves. */
  essentialCount: number
  /** Every answer given in the unit, repeats included. */
  answered: number
  /** Correct answers among `answered` — the two give accuracy. */
  correct: number
  /** Distinct questions of the unit answered at least once. */
  seen?: number
  /** Distinct essential questions answered at least once (Focus scope). */
  seenEssential?: number
}

interface Props {
  units: UnitRow[]
  lang: 'en' | 'es'
  studyMode: 'complete' | 'focus'
  /** Units whose audio quiz is uploaded and ready (see lib/audio-quiz). */
  audioQuizUnits?: number[]
}

const T = {
  quickTitle:  { en: 'Quick Practice',        es: 'Práctica Rápida' },
  weakToggle:  { en: 'Prioritise weak areas', es: 'Priorizar áreas débiles' },
  start:       { en: 'Start →',               es: 'Comenzar →' },

  unitTitle:   { en: 'Study by Unit',         es: 'Estudiar por Unidad' },
  allUnits:    { en: 'All units',             es: 'Todas las unidades' },
  adaptive:    { en: 'Adaptive (recommended)', es: 'Adaptativo (recomendado)' },
  onlyWeak:    { en: 'Weak questions only',   es: 'Solo preguntas débiles' },
  onlyNew:     { en: 'New questions only',    es: 'Solo preguntas nuevas' },
  randomOrder: { en: 'Random order',          es: 'Orden aleatorio' },
  studyUnit:   { en: 'Study this Unit →',     es: 'Estudiar esta Unidad →' },

  examTitle:   { en: 'Mock Exam',             es: 'Simulacro de Examen' },
  examBlurb:   {
    en: 'No feedback during the exam — just like the real thing. Full results at the end.',
    es: 'Sin feedback durante el examen — igual que el examen real. Resultados completos al finalizar.',
  },
  fullExam:    { en: 'Full exam (all units)', es: 'Examen completo (todas las unidades)' },
  startExam:   { en: 'Start Mock Exam',       es: 'Iniciar Simulacro' },

  unitsTitle:  { en: 'Study Units',           es: 'Unidades de Estudio' },
  ollieT:      { en: 'What are we studying today?', es: '¿Qué estudiamos hoy?' },
  ollieMsg:    { en: 'A quick round, one unit, or a full mock exam — your call.',
                 es: 'Una ronda rápida, una unidad o un simulacro completo: tú eliges.' },
  unit:        { en: 'Unit',                  es: 'Unidad' },
  questions:   { en: 'questions',             es: 'preguntas' },
  answeredOf:  { en: 'answered',              es: 'respondidas' },
  accuracy:    { en: 'correct',               es: 'de aciertos' },
  essentials:  { en: 'essentials',            es: 'esenciales' },

  scope:       { en: 'Scope',                 es: 'Alcance' },
  complete:    { en: 'Complete — every question', es: 'Completo — todas las preguntas' },
  focus:       { en: '★ Focus — essentials only', es: '★ Foco — solo esenciales' },
  change:      { en: 'Change',                es: 'Cambiar' },

  // Four states, four sentences. Saying "you are seeing the complete question
  // bank" while two units are being held back is the kind of small lie that
  // makes someone stop trusting the whole screen.
  essentialsOnly: {
    en: 'Showing only the questions marked essential.',
    es: 'Mostrando solo las preguntas marcadas como esenciales.',
  },
  essentialsMinus: {
    en: 'Showing only the questions marked essential, from the units Focus covers. {units} left out of Focus and not listed here.',
    es: 'Mostrando solo las preguntas marcadas como esenciales, de las unidades que cubre el Foco. {units} fuera del Foco y no se muestra{p} aquí.',
  },
  notMarkedYet: {
    en: 'No question is marked essential yet, so Focus is showing every question in the bank.',
    es: 'Todavía no hay preguntas marcadas como esenciales, así que el Foco está mostrando todas las preguntas del banco.',
  },
  notMarkedMinus: {
    en: 'No question is marked essential yet, so Focus is showing every question from the units it covers. {units} left out of Focus and not listed here.',
    es: 'Todavía no hay preguntas marcadas como esenciales, así que el Foco está mostrando todas las preguntas de las unidades que cubre. {units} fuera del Foco y no se muestra{p} aquí.',
  },
  unitOne:  { en: '1 unit is',   es: '1 unidad está' },
  unitMany: { en: '{n} units are', es: '{n} unidades están' },
}

export default function StudyLauncher({ units, lang, studyMode, audioQuizUnits = [] }: Props) {
  const router = useRouter()
  const isEs = lang === 'es'
  const t = (k: keyof typeof T) => T[k][lang]
  const unitName = (u: UnitRow) => (isEs ? u.titleEs : u.titleEn) ?? u.titleEn

  const inFocus = studyMode === 'focus'

  // Focus mode only means anything once questions are marked essential. Until
  // then the study screens fall back to the whole bank, and pretending
  // otherwise — an empty grid, zero counts — would be a lie about the content.
  const totalEssential = units.reduce((n, u) => n + u.essentialCount, 0)
  const focusActive    = inFocus && totalEssential > 0

  // What Focus actually serves. A unit the admin took out of Focus is gone from
  // this list whatever else is true — that decision does not depend on whether
  // anyone has marked a question essential yet. The essentials filter is the
  // second, separate condition, and it only applies once essentials exist.
  const visibleUnits = inFocus
    ? units.filter((u) => u.focusEnabled && (!focusActive || u.essentialCount > 0))
    : units

  const countOf = (u: UnitRow) => (focusActive ? u.essentialCount : u.questionCount)
  const hidden  = units.length - visibleUnits.length

  // The note has to match both facts at once: whether essentials exist, and
  // whether any unit is being held back. Getting either half wrong reads as a
  // contradiction on screen.
  const unitPhrase = hidden === 1
    ? t('unitOne')
    : t('unitMany').replace('{n}', String(hidden))

  const focusNote = !inFocus ? null
    : focusActive
      ? (hidden > 0
          ? { text: t('essentialsMinus').replace('{units}', unitPhrase).replace('{p}', hidden === 1 ? '' : 'n'), warn: false }
          : { text: t('essentialsOnly'), warn: false })
      : (hidden > 0
          ? { text: t('notMarkedMinus').replace('{units}', unitPhrase).replace('{p}', hidden === 1 ? '' : 'n'), warn: true }
          : { text: t('notMarkedYet'), warn: true })

  const [quickCount, setQuickCount] = useState(10)
  const [weakMode, setWeakMode]     = useState(false)
  const [unitSel, setUnitSel]       = useState('all')
  const [modeSel, setModeSel]       = useState('adaptive')
  const [examUnit, setExamUnit]     = useState('all')
  const [examCount, setExamCount]   = useState(30)

  const go = (path: string) => router.push(path)

  return (
    <div>
      {/* ── Professor Ollie ── */}
      <OllieCard pose="neutral" title={t('ollieT')} size={96} priority>{t('ollieMsg')}</OllieCard>

      {/* ── Quick practice ── */}
      <div className="card">
        <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
          </svg>
          {t('quickTitle')}
        </div>

        <div className="quick-options">
          {[10, 20, 30, 40, 50].map((n) => (
            <button
              key={n}
              onClick={() => setQuickCount(n)}
              className={`qcount-btn${quickCount === n ? ' active' : ''}`}
            >
              {n}
            </button>
          ))}
        </div>

        <div className="toggle-row">
          <span className="toggle-label">{t('weakToggle')}</span>
          <div
            role="switch"
            aria-checked={weakMode}
            tabIndex={0}
            onClick={() => setWeakMode((w) => !w)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setWeakMode((w) => !w) } }}
            className={`toggle-switch${weakMode ? ' on' : ''}`}
          >
            <div className="toggle-knob" />
          </div>
        </div>

        <button
          onClick={() => go(`/study/all?limit=${quickCount}&pick=${weakMode ? 'weak' : 'adaptive'}`)}
          className="btn btn-primary btn-full"
          style={{ marginTop: 10 }}
        >
          {t('start')}
        </button>
      </div>

      {/* ── Study by unit ── */}
      <div className="card">
        <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
          </svg>
          {t('unitTitle')}
        </div>

        <select className="select" value={unitSel} onChange={(e) => setUnitSel(e.target.value)}>
          <option value="all">{t('allUnits')}</option>
          {visibleUnits.map((u) => (
            <option key={u.id} value={u.id}>U{u.id} — {unitName(u)}</option>
          ))}
        </select>

        <select className="select" value={modeSel} onChange={(e) => setModeSel(e.target.value)}>
          <option value="adaptive">{t('adaptive')}</option>
          <option value="weak">{t('onlyWeak')}</option>
          <option value="new">{t('onlyNew')}</option>
          <option value="random">{t('randomOrder')}</option>
        </select>

        <button
          onClick={() => go(`/study/${unitSel}?pick=${modeSel}`)}
          className="btn btn-primary btn-full"
        >
          {t('studyUnit')}
        </button>
      </div>

      {/* ── Mock exam ── */}
      <div className="card">
        <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>
          </svg>
          {t('examTitle')}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <Ollie pose="timer" size={64} glow="gold" />
          <p style={{ fontSize: '0.82rem', color: 'var(--text2)', margin: 0, lineHeight: 1.5 }}>
            {t('examBlurb')}
          </p>
        </div>

        <select className="select" value={examUnit} onChange={(e) => setExamUnit(e.target.value)}>
          <option value="all">{t('fullExam')}</option>
          {visibleUnits.map((u) => (
            <option key={u.id} value={u.id}>U{u.id} — {unitName(u)}</option>
          ))}
        </select>

        <div className="quick-options">
          {[30, 50, 100].map((n) => (
            <button
              key={n}
              onClick={() => setExamCount(n)}
              className={`qcount-btn${examCount === n ? ' active' : ''}`}
            >
              {n} Q
            </button>
          ))}
        </div>

        <button
          onClick={() => go(`/study/${examUnit}?mode=exam&limit=${examCount}`)}
          className="btn btn-danger btn-full"
          style={{ gap: 7 }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>
          </svg>
          {t('startExam')}
        </button>
      </div>

      {/* ── Scope reminder ── */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text3)', fontWeight: 700 }}>
            {t('scope')}
          </span>
          <span style={{
            padding: '5px 11px', borderRadius: 99, fontSize: '0.74rem', fontWeight: 700,
            border: inFocus ? '1px solid rgba(245,158,11,0.45)' : '1px solid rgba(79,142,247,0.45)',
            background: inFocus ? 'rgba(245,158,11,0.1)' : 'rgba(79,142,247,0.1)',
            color: inFocus ? 'var(--warning)' : 'var(--accent)',
          }}>
            {inFocus ? t('focus') : t('complete')}
          </span>
          <a href="/settings" style={{ fontSize: '0.74rem', color: 'var(--text3)', textDecoration: 'underline' }}>
            {t('change')}
          </a>
        </div>

        {focusNote && (
          <p style={{
            fontSize: '0.76rem', lineHeight: 1.5,
            color: focusNote.warn ? 'var(--warning)' : 'var(--text3)',
            marginTop: 10, marginBottom: 0,
          }}>
            {focusNote.text}
          </p>
        )}
      </div>

      {/* ── Lessons (beta): read + listen ── */}
      {(() => {
        const lessonUnits = Object.keys(LESSONS)
          .map(Number)
          .filter((id) => units.some((u) => u.id === id))
          .sort((a, b) => a - b)
        if (lessonUnits.length === 0) return null
        return (
          <div
            className="card"
            style={{
              padding: '12px 14px', marginBottom: 12,
              border: '1px solid rgba(245,158,11,0.45)',
              background: 'linear-gradient(135deg, rgba(245,158,11,0.10), rgba(124,92,252,0.08))',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ fontSize: '1.6rem', lineHeight: 1 }} aria-hidden>🎧</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text)' }}>
                    {lang === 'es' ? 'Nuevo: lecciones con audio' : 'New: lessons with audio'}
                  </span>
                  <BetaBadge lang={lang} />
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text3)', marginTop: 3, lineHeight: 1.4 }}>
                  {lang === 'es'
                    ? 'Lee el capítulo o escúchalo con Rosa y Leo, en inglés o en español.'
                    : 'Read the chapter or listen to Rosa and Leo, in English or Spanish.'}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
              {lessonUnits.map((id) => (
                <a
                  key={`lesson-${id}`}
                  href={`/study/${id}/lesson`}
                  style={{
                    fontSize: '0.78rem', fontWeight: 700, padding: '6px 12px', borderRadius: 999,
                    border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)',
                  }}
                >
                  {lang === 'es' ? `Unidad ${id}` : `Unit ${id}`} ›
                </a>
              ))}
            </div>
          </div>
        )
      })()}

      {/* ── Audio quiz (pilot): recorded questions, hands-free ── */}
      {audioQuizUnits.length > 0 && (
        <div
          className="card"
          style={{
            padding: '12px 14px', marginBottom: 12,
            border: '1px solid rgba(79,142,247,0.45)',
            background: 'linear-gradient(135deg, rgba(79,142,247,0.10), rgba(124,92,252,0.08))',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ fontSize: '1.6rem', lineHeight: 1 }} aria-hidden>🚗</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text)' }}>
                  {lang === 'es' ? 'Nuevo: quiz en audio' : 'New: audio quiz'}
                </span>
                <BetaBadge lang={lang} />
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text3)', marginTop: 3, lineHeight: 1.4 }}>
                {lang === 'es'
                  ? 'Rosa pregunta, tú piensas, Leo responde. Sin tocar la pantalla.'
                  : 'Rosa asks, you think, Leo answers. No need to touch the screen.'}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
            {audioQuizUnits.map((id) => (
              <a
                key={`audio-quiz-${id}`}
                href={`/study/${id}/audio-quiz`}
                style={{
                  fontSize: '0.78rem', fontWeight: 700, padding: '6px 12px', borderRadius: 999,
                  border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text)',
                }}
              >
                {lang === 'es' ? `Unidad ${id}` : `Unit ${id}`} ›
              </a>
            ))}
          </div>
        </div>
      )}

      {/* ── Unit grid ── */}
      <div className="section-header" style={{ marginBottom: 8, marginTop: 4 }}>
        <div className="section-title">{t('unitsTitle')}</div>
      </div>

      <div className="unit-grid">
        {visibleUnits.map((u) => {
          // Accuracy over every answer given; coverage over the unit's questions.
          const pct  = u.answered > 0 ? Math.round((u.correct / u.answered) * 100) : 0
          const n    = countOf(u)
          const seen = Math.min(focusActive ? (u.seenEssential ?? 0) : (u.seen ?? 0), n)
          const cov  = n > 0 ? Math.round((seen / n) * 100) : 0
          return (
            <a key={u.id} href={`/study/${u.id}`} className="unit-card" style={{ position: 'relative' }}>
              {u.isPa && (
                <span style={{
                  position: 'absolute', top: 8, right: 8,
                  fontSize: '0.55rem', fontWeight: 800, letterSpacing: '0.06em',
                  padding: '2px 5px', borderRadius: 4,
                  background: 'rgba(124,92,252,0.16)', border: '1px solid rgba(124,92,252,0.4)',
                  color: 'var(--accent2)',
                }}>PA</span>
              )}
              <div style={{
                fontSize: '0.62rem', color: 'var(--text3)', fontWeight: 700,
                textTransform: 'uppercase', letterSpacing: '0.05em',
              }}>
                {t('unit')} {u.id}
              </div>
              <div style={{
                fontSize: '0.82rem', fontWeight: 700, margin: '4px 0',
                lineHeight: 1.3, color: 'var(--text)',
                // Every title box is at least three lines tall (the longest English
                // title on a phone), so the bar lands at the same height in every
                // card without relying on the browser stretching the card.
                flex: 1, minHeight: '3.9em',
              }}>
                {unitName(u)}
              </div>
              <div className="prog-bar" style={{ marginTop: 'auto' }}>
                <div className="prog-fill" style={{
                  width: `${cov}%`,
                  background: 'linear-gradient(90deg, var(--accent), var(--accent2))',
                }}/>
              </div>
              {/* Footer is always exactly one line, so the bar sits at the same
                  distance from the bottom of every card. */}
              <div style={{
                fontSize: '0.7rem', color: 'var(--text3)', marginTop: 4, lineHeight: 1.45,
                display: 'flex', justifyContent: 'space-between', gap: 6, whiteSpace: 'nowrap',
              }}>
                {u.answered > 0 ? (
                  <>
                    <span>{seen}/{n} {t('answeredOf')}</span>
                    <span title={t('accuracy')} style={{
                      fontWeight: 700,
                      color: pct >= 80 ? 'var(--success)' : pct >= 50 ? 'var(--warning)' : 'var(--danger)',
                    }}>{pct}%</span>
                  </>
                ) : (
                  <span>{n} {focusActive ? t('essentials') : t('questions')}</span>
                )}
              </div>
            </a>
          )
        })}
      </div>
    </div>
  )
}
