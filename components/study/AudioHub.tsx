'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import BetaBadge from '@/components/ui/BetaBadge'

export type AudioTab = 'lessons' | 'quiz'

export interface AudioHubUnit {
  id: number
  title: string
  /** Sections in the lesson, when the unit has one. */
  lessonSections: number | null
  hasQuiz: boolean
}

interface Props {
  lang: 'en' | 'es'
  initialTab: AudioTab
  units: AudioHubUnit[]
}

/** Where the student last was, kept on this device only. */
const LAST_KEY = 'repa-audio-last'
interface Last { tab: AudioTab; unitId: number }

function hrefFor(tab: AudioTab, unitId: number) {
  return tab === 'lessons' ? `/study/${unitId}/lesson` : `/study/${unitId}/audio-quiz`
}

/**
 * Everything there is to listen to, in one place: the lessons and the audio
 * quiz, one tab each, listed by unit with its title.
 *
 * It exists so the Study screen can stay short — there the two are a button
 * each — while this page has room to show every unit by name.
 */
export default function AudioHub({ lang, initialTab, units }: Props) {
  const isEs = lang === 'es'
  const [tab, setTab] = useState<AudioTab>(initialTab)
  const [last, setLast] = useState<Last | null>(null)

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(LAST_KEY) ?? 'null') as Last | null
      if (saved && (saved.tab === 'lessons' || saved.tab === 'quiz') && Number.isInteger(saved.unitId)) setLast(saved)
    } catch {
      // Nothing saved, or storage is blocked: the page works the same without it.
    }
  }, [])

  const choose = (next: AudioTab) => {
    setTab(next)
    // Keeps the address in step so "back" from a lesson returns to the same tab.
    window.history.replaceState(null, '', `/study/audio?tab=${next}`)
  }
  const remember = (unitId: number) => {
    try {
      window.localStorage.setItem(LAST_KEY, JSON.stringify({ tab, unitId } satisfies Last))
    } catch {
      // Storage blocked: the link still opens.
    }
  }

  const lessons = units.filter((u) => u.lessonSections !== null)
  const quizzes = units.filter((u) => u.hasQuiz)
  const list = tab === 'lessons' ? lessons : quizzes

  // Only offer "continue" for something that still exists.
  const lastUnit = last
    ? units.find((u) => u.id === last.unitId && (last.tab === 'lessons' ? u.lessonSections !== null : u.hasQuiz))
    : undefined

  const tabs: { id: AudioTab; icon: string; label: string; count: number }[] = [
    { id: 'lessons', icon: '🎧', label: isEs ? 'Lecciones' : 'Lessons', count: lessons.length },
    { id: 'quiz', icon: '🚗', label: isEs ? 'Quiz en audio' : 'Audio quiz', count: quizzes.length },
  ]

  return (
    <div style={{ maxWidth: 620, margin: '0 auto', padding: '4px 0 24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <Link href="/study" aria-label={isEs ? 'Volver a Estudiar' : 'Back to Study'} style={{ color: 'var(--text2)', fontSize: '1.3rem', lineHeight: 1 }}>‹</Link>
        <span style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--text)' }}>{isEs ? 'Audio' : 'Audio'}</span>
        <BetaBadge lang={lang} />
      </div>

      {last && lastUnit && (
        <a
          href={hrefFor(last.tab, last.unitId)}
          className="card"
          style={{
            display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', marginBottom: 12,
            border: '1px solid rgba(79,142,247,0.45)',
            background: 'linear-gradient(135deg, rgba(79,142,247,0.10), rgba(124,92,252,0.08))',
          }}
        >
          <span style={{
            width: 38, height: 38, borderRadius: '50%', flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            background: 'linear-gradient(135deg,var(--accent),var(--accent2))', color: '#fff', fontSize: '0.9rem',
          }} aria-hidden>▶</span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', fontSize: '0.68rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--accent)' }}>
              {isEs ? 'Continuar' : 'Continue'}
            </span>
            <span style={{ display: 'block', fontSize: '0.88rem', fontWeight: 700, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {isEs ? 'Unidad' : 'Unit'} {lastUnit.id} · {lastUnit.title}
            </span>
            <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--text3)' }}>
              {last.tab === 'lessons' ? (isEs ? 'Lección con audio' : 'Lesson with audio') : (isEs ? 'Quiz en audio' : 'Audio quiz')}
            </span>
          </span>
        </a>
      )}

      <div role="tablist" aria-label="Audio" style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        {tabs.map((t) => {
          const on = tab === t.id
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => choose(t.id)}
              style={{
                flex: 1, padding: '10px 8px', borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                fontSize: '0.84rem', fontWeight: 800,
                background: on ? 'linear-gradient(135deg,var(--accent),var(--accent2))' : 'var(--surface2)',
                border: `1px solid ${on ? 'transparent' : 'var(--border)'}`,
                color: on ? '#fff' : 'var(--text2)',
              }}
            >
              <span aria-hidden>{t.icon}</span> {t.label}
              <span style={{ opacity: 0.8, fontWeight: 600 }}> · {t.count}</span>
            </button>
          )
        })}
      </div>

      <p style={{ fontSize: '0.76rem', color: 'var(--text3)', lineHeight: 1.45, margin: '0 2px 12px' }}>
        {tab === 'lessons'
          ? (isEs ? 'Lee el capítulo o escúchalo con Rosa y Leo, en inglés o en español.' : 'Read the chapter or listen to Rosa and Leo, in English or Spanish.')
          : (isEs ? 'Rosa pregunta, tú piensas, Leo responde. Sin tocar la pantalla.' : 'Rosa asks, you think, Leo answers. No need to touch the screen.')}
      </p>

      {list.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: 'var(--text2)', fontSize: '0.88rem' }}>
          {isEs ? 'Todavía no hay audio aquí.' : 'No audio here yet.'}
        </div>
      ) : (
        <div role="tabpanel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {list.map((u) => (
            <a
              key={`${tab}-${u.id}`}
              href={hrefFor(tab, u.id)}
              onClick={() => remember(u.id)}
              className="card"
              style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 14px' }}
            >
              <span style={{
                width: 34, height: 34, borderRadius: 10, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text2)', fontWeight: 800, fontSize: '0.85rem',
              }}>{u.id}</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: '0.88rem', fontWeight: 700, color: 'var(--text)', lineHeight: 1.3 }}>{u.title}</span>
                <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--text3)', marginTop: 2 }}>
                  {tab === 'lessons'
                    ? `${u.lessonSections} ${isEs ? 'secciones · leer o escuchar' : 'sections · read or listen'}`
                    : (isEs ? 'Preguntas del modo Foco · manos libres' : 'Focus-mode questions · hands-free')}
                </span>
              </span>
              <span style={{ color: 'var(--text3)', fontSize: '1.1rem' }} aria-hidden>›</span>
            </a>
          ))}
        </div>
      )}

      {tab === 'quiz' && quizzes.length > 0 && quizzes.length < lessons.length && (
        <p style={{ textAlign: 'center', fontSize: '0.74rem', color: 'var(--text3)', marginTop: 14 }}>
          {isEs ? 'Más unidades muy pronto.' : 'More units coming soon.'}
        </p>
      )}
    </div>
  )
}
