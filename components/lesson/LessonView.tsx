'use client'

import { useEffect, useRef, useState } from 'react'
import BetaBadge from '@/components/ui/BetaBadge'
import LessonMarkdown from '@/components/lesson/LessonMarkdown'
import { sectionAnchor, type LessonSection } from '@/lib/lessons'
import type { LessonPayload } from '@/lib/lessons/storage'
import { track } from '@/lib/analytics'

type Lang = 'en' | 'es'
type Tab = 'read' | 'listen'

interface Props {
  unitId: number
  titleEn: string
  titleEs: string | null
  initialLang: Lang
  initialTab: Tab
  initialSection: string | null
  sections: LessonSection[]
  content: Record<Lang, LessonPayload>
}

const T = {
  back:      { en: '← Study',                  es: '← Estudiar' },
  unit:      { en: 'Unit',                     es: 'Unidad' },
  read:      { en: 'Read',                     es: 'Leer' },
  listen:    { en: 'Listen',                   es: 'Escuchar' },
  practice:  { en: 'Practice',                 es: 'Practicar' },
  betaNote:  {
    en: 'New and still in testing. If something looks wrong, tell us with the report button in the questions.',
    es: 'Nuevo y todavía en prueba. Si ves algo raro, avísanos con el botón de reportar en las preguntas.',
  },
  full:      { en: 'Full chapter',             es: 'Capítulo completo' },
  flash:     { en: 'Lightning review',         es: 'Revisión relámpago' },
  fullHint:  { en: 'Rosa and Leo walk through the whole chapter. Safe to play while driving.',
               es: 'Rosa y Leo recorren todo el capítulo. Puedes escucharlo manejando.' },
  flashHint: { en: 'Twenty quick questions and answers. Play it right before the exam.',
               es: 'Veinte preguntas y respuestas rápidas. Escúchala justo antes del examen.' },
  speed:     { en: 'Speed',                    es: 'Velocidad' },
  jump:      { en: 'Jump to a section',        es: 'Ir a una sección' },
  intro:     { en: 'Introduction',             es: 'Introducción' },
  recap:     { en: 'Recap',                    es: 'Resumen' },
  noText:    { en: 'The lesson text is not available right now. Please try again later.',
               es: 'El texto de la lección no está disponible ahora. Inténtalo más tarde.' },
  noAudio:   { en: 'The audio is not available right now. Please try again later.',
               es: 'El audio no está disponible ahora. Inténtalo más tarde.' },
  practiceCta: { en: 'Practice the 60 questions', es: 'Practicar las 60 preguntas' },
}

function fmt(sec: number) {
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}

export default function LessonView(props: Props) {
  const { unitId, sections, content } = props
  const [lang, setLang] = useState<Lang>(props.initialLang)
  const [tab, setTab] = useState<Tab>(props.initialTab)
  const t = (k: keyof typeof T) => T[k][lang]
  const title = lang === 'es' && props.titleEs ? props.titleEs : props.titleEn
  const data = content[lang]

  useEffect(() => {
    track('lesson_opened', { unit_id: unitId, tab: props.initialTab, language: props.initialLang })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Reading deep link: scroll to the section once the text is on screen.
  useEffect(() => {
    if (tab !== 'read' || !props.initialSection) return
    const el = document.getElementById(sectionAnchor(props.initialSection))
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [tab, lang, props.initialSection])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <a href="/study" style={{ fontSize: '0.8rem', color: 'var(--text3)' }}>{t('back')}</a>
        <div style={{ display: 'flex', gap: 4 }} role="group" aria-label="Language">
          {(['en', 'es'] as Lang[]).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLang(l)}
              aria-pressed={lang === l}
              style={{
                fontSize: '0.72rem', fontWeight: 700, padding: '4px 10px', borderRadius: 999,
                border: '1px solid var(--border)',
                background: lang === l ? 'var(--accent)' : 'transparent',
                color: lang === l ? '#fff' : 'var(--text2)',
              }}
            >
              {l.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            {t('unit')} {unitId}
          </span>
          <BetaBadge lang={lang} size="md" />
        </div>
        <h1 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text)', margin: '4px 0 0', lineHeight: 1.3 }}>
          {title}
        </h1>
      </div>

      <div style={{
        fontSize: '0.78rem', color: 'var(--text2)', lineHeight: 1.5,
        background: 'rgba(245,158,11,0.10)', border: '1px solid rgba(245,158,11,0.35)',
        borderRadius: 10, padding: '8px 12px',
      }}>
        {t('betaNote')}
      </div>

      {/* Tabs */}
      <div role="tablist" style={{
        display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4, padding: 4,
        background: 'var(--surface2)', borderRadius: 12, border: '1px solid var(--border)',
      }}>
        {(['read', 'listen'] as Tab[]).map((k) => (
          <button
            key={k}
            role="tab"
            type="button"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            style={{
              padding: '8px 0', borderRadius: 9, fontSize: '0.85rem', fontWeight: 700,
              background: tab === k ? 'var(--surface)' : 'transparent',
              color: tab === k ? 'var(--text)' : 'var(--text3)',
              boxShadow: tab === k ? 'var(--card-shadow)' : 'none',
            }}
          >
            {k === 'read' ? '📖 ' : '🎧 '}{t(k)}
          </button>
        ))}
        <a
          href={`/study/${unitId}`}
          style={{
            padding: '8px 0', borderRadius: 9, fontSize: '0.85rem', fontWeight: 700,
            color: 'var(--text3)', textAlign: 'center',
          }}
        >
          ✏️ {t('practice')}
        </a>
      </div>

      {tab === 'read' ? (
        <div className="card" style={{ padding: '6px 16px 16px' }}>
          {data.markdown ? <LessonMarkdown text={data.markdown} /> : (
            <p style={{ padding: '12px 0', color: 'var(--text2)', fontSize: '0.9rem' }}>{t('noText')}</p>
          )}
          <a href={`/study/${unitId}`} className="btn-primary btn-full" style={{ marginTop: 16, display: 'block', textAlign: 'center' }}>
            {t('practiceCta')}
          </a>
        </div>
      ) : (
        <Listen
          key={lang}
          unitId={unitId}
          lang={lang}
          data={data}
          sections={sections}
          initialSection={props.initialSection}
          t={t}
        />
      )}
    </div>
  )
}

function Listen({
  unitId, lang, data, sections, initialSection, t,
}: {
  unitId: number
  lang: Lang
  data: LessonPayload
  sections: LessonSection[]
  initialSection: string | null
  t: (k: keyof typeof T) => string
}) {
  const [trackKind, setTrackKind] = useState<'full' | 'flash'>('full')
  const [rate, setRate] = useState(1)
  const [now, setNow] = useState(0)
  const audio = useRef<HTMLAudioElement>(null)
  const pendingJump = useRef<number | null>(null)
  const playedOnce = useRef(false)
  const current = trackKind === 'full' ? data.full : data.flash
  const marks = data.full?.sections ?? []

  // Deep link from a missed question: start at that section.
  useEffect(() => {
    if (!initialSection) return
    const m = marks.find((s) => s.id === initialSection)
    if (m) pendingJump.current = m.start
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (audio.current) audio.current.playbackRate = rate
  }, [rate, trackKind])

  function jump(start: number) {
    const el = audio.current
    if (!el) return
    if (trackKind !== 'full') {
      pendingJump.current = start
      setTrackKind('full')
      return
    }
    el.currentTime = start
    void el.play().catch(() => {})
  }

  const label = (id: string) => {
    if (id === 'intro') return t('intro')
    if (id === 'recap') return t('recap')
    const s = sections.find((x) => x.id === id)
    return s ? `${s.id} · ${lang === 'es' ? s.titleEs : s.titleEn}` : id
  }

  const activeId = trackKind === 'full'
    ? [...marks].reverse().find((s) => now >= s.start)?.id ?? null
    : null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        {(['full', 'flash'] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setTrackKind(k)}
            aria-pressed={trackKind === k}
            className="card"
            style={{
              padding: '10px 12px', textAlign: 'left',
              border: trackKind === k ? '2px solid var(--accent)' : '1px solid var(--border)',
            }}
          >
            <div style={{ fontWeight: 800, fontSize: '0.88rem', color: 'var(--text)' }}>
              {k === 'full' ? '🎧 ' : '⚡ '}{t(k)}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text3)', marginTop: 2, lineHeight: 1.4 }}>
              {k === 'full' ? t('fullHint') : t('flashHint')}
            </div>
          </button>
        ))}
      </div>

      <div className="card" style={{ padding: 14 }}>
        {current ? (
          <>
            <audio
              ref={audio}
              key={current.url}
              src={current.url}
              controls
              preload="metadata"
              style={{ width: '100%' }}
              onLoadedMetadata={(e) => {
                const el = e.currentTarget
                el.playbackRate = rate
                if (pendingJump.current != null && trackKind === 'full') {
                  el.currentTime = pendingJump.current
                  pendingJump.current = null
                }
              }}
              onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)}
              onPlay={() => {
                if (playedOnce.current) return
                playedOnce.current = true
                track('lesson_audio_played', { unit_id: unitId, track: trackKind, language: lang })
              }}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text3)', marginRight: 4 }}>{t('speed')}</span>
              {[1, 1.25, 1.5].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRate(r)}
                  aria-pressed={rate === r}
                  style={{
                    fontSize: '0.75rem', fontWeight: 700, padding: '4px 10px', borderRadius: 999,
                    border: '1px solid var(--border)',
                    background: rate === r ? 'var(--accent)' : 'transparent',
                    color: rate === r ? '#fff' : 'var(--text2)',
                  }}
                >
                  {r}x
                </button>
              ))}
            </div>
          </>
        ) : (
          <p style={{ color: 'var(--text2)', fontSize: '0.9rem' }}>{t('noAudio')}</p>
        )}
      </div>

      {marks.length > 0 && (
        <div className="card" style={{ padding: '10px 6px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.05em', padding: '0 10px 6px' }}>
            {t('jump')}
          </div>
          {marks.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => jump(s.start)}
              style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%',
                padding: '9px 10px', borderRadius: 8, fontSize: '0.86rem', textAlign: 'left',
                background: activeId === s.id ? 'rgba(124,92,252,0.12)' : 'transparent',
                color: activeId === s.id ? 'var(--text)' : 'var(--text2)',
                fontWeight: activeId === s.id ? 700 : 500,
              }}
            >
              <span>{label(s.id)}</span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text3)', fontVariantNumeric: 'tabular-nums' }}>{fmt(s.start)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
