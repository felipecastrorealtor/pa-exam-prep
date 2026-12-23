'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { track } from '@/lib/analytics'
import BetaBadge from '@/components/ui/BetaBadge'
import type { AudioQuizTrack } from '@/lib/audio-quiz'

interface Props {
  unitId: number
  titleEn: string
  titleEs: string | null
  initialLang: 'en' | 'es'
  tracks: { en: AudioQuizTrack | null; es: AudioQuizTrack | null }
}

const LETTERS = ['A', 'B', 'C', 'D'] as const

function Glyph({ d, size = 22 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d={d} />
    </svg>
  )
}
const PLAY = 'M8 5v14l11-7z'
const PAUSE = 'M6 5h4v14H6zM14 5h4v14h-4z'
const PREV = 'M6 6h2v12H6zM9.5 12 18 6v12z'
const NEXT = 'M16 6h2v12h-2zM6 6l8.5 6L6 18z'

/**
 * Hands-free quiz. One recording per question plays after the other: the
 * question and options, a pause to think, then the answer and explanation.
 *
 * It keeps going with the screen locked because everything that moves it
 * forward is an audio event (`ended`, `timeupdate`) on a single <audio>
 * element — there is no timer for a locked phone to freeze. The screen only
 * follows along: it reveals the answer when the recording reaches it.
 *
 * Nothing here is graded or saved. It is for listening.
 */
export default function AudioQuizPlayer({ unitId, titleEn, titleEs, initialLang, tracks }: Props) {
  // The student's language when it has a recording; otherwise the other one.
  const other = initialLang === 'en' ? 'es' : 'en'
  const [lang, setLang] = useState<'en' | 'es'>(!tracks[initialLang] && tracks[other] ? other : initialLang)
  const [idx, setIdx] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [finished, setFinished] = useState(false)
  const [error, setError] = useState(false)

  const audioRef = useRef<HTMLAudioElement>(null)
  const startedRef = useRef(false)
  const heardRef = useRef(new Set<string>())

  const isEs = lang === 'es'
  const items = tracks[lang]?.items ?? []
  const item = items[idx]
  const title = (isEs ? titleEs : titleEn) ?? titleEn

  // Loads a question into the one <audio> element. Called straight from event
  // handlers — not from an effect — so the browser still counts the play() as
  // part of playback the listener started, which is what lets it continue in
  // the background.
  const load = useCallback((list: typeof items, i: number, autoplay: boolean) => {
    const audio = audioRef.current
    const next = list[i]
    if (!audio || !next) return
    setIdx(i)
    setTime(0)
    setFinished(false)
    setError(false)
    audio.src = next.url
    if (autoplay) void audio.play().catch(() => setPlaying(false))
  }, [])

  // First question, once.
  useEffect(() => {
    const audio = audioRef.current
    if (audio && items[0] && !audio.getAttribute('src')) audio.src = items[0].url
  }, [items])

  const toggle = () => {
    const audio = audioRef.current
    if (!audio || !item) return
    if (finished) { load(items, 0, true); return }
    if (audio.paused) void audio.play().catch(() => setPlaying(false))
    else audio.pause()
  }
  const go = useCallback((delta: number) => {
    const audio = audioRef.current
    const target = idx + delta
    if (!audio || target < 0 || target >= items.length) return
    load(items, target, !audio.paused)
  }, [idx, items, load])

  const onPlay = () => {
    setPlaying(true)
    if (!item) return
    if (!startedRef.current) {
      startedRef.current = true
      track('audio_quiz_started', { unit_id: unitId, language: lang, questions: items.length })
    }
    if (!heardRef.current.has(`${lang}:${item.id}`)) {
      heardRef.current.add(`${lang}:${item.id}`)
      track('question_audio_played', {
        question_id: item.id, unit_id: unitId, part: 'question',
        session_mode: 'audio_quiz', language: lang, source: 'recorded',
      })
    }
  }
  const onEnded = () => {
    if (idx + 1 < items.length) { load(items, idx + 1, true); return }
    setPlaying(false)
    setFinished(true)
    track('audio_quiz_completed', { unit_id: unitId, language: lang, questions_heard: heardRef.current.size })
  }

  const switchLang = (next: 'en' | 'es') => {
    if (next === lang || !tracks[next]) return
    audioRef.current?.pause()
    setLang(next)
    const list = tracks[next]!.items
    // Stay on the same question when the other language has it.
    const same = item ? list.findIndex((x) => x.id === item.id) : -1
    load(list, same >= 0 ? same : 0, false)
  }

  // Lock-screen and headset controls.
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || !item) return
    const ms = navigator.mediaSession
    try {
      ms.metadata = new MediaMetadata({
        title: `${isEs ? 'Pregunta' : 'Question'} ${idx + 1} / ${items.length}`,
        artist: `${isEs ? 'Unidad' : 'Unit'} ${unitId} · ${title}`,
        album: 'REPA Exam',
      })
      ms.setActionHandler('play', () => void audioRef.current?.play())
      ms.setActionHandler('pause', () => audioRef.current?.pause())
      ms.setActionHandler('previoustrack', () => go(-1))
      ms.setActionHandler('nexttrack', () => go(1))
    } catch {
      // Older browsers support only some of these; the on-screen buttons still work.
    }
  }, [go, idx, isEs, item, items.length, title, unitId])

  if (!item) {
    return (
      <div className="card" style={{ maxWidth: 560, margin: '24px auto', textAlign: 'center' }}>
        <p style={{ color: 'var(--text2)', fontSize: '0.9rem', marginBottom: 12 }}>
          {isEs ? 'El quiz en audio de esta unidad todavía no está disponible.' : 'The audio quiz for this unit is not available yet.'}
        </p>
        <Link href="/study" className="btn btn-ghost">{isEs ? 'Volver a Estudiar' : 'Back to Study'}</Link>
      </div>
    )
  }

  const thinkingFrom = Math.max(0, item.answerAt - item.pauseSeconds)
  const revealed = finished || time >= item.answerAt
  const thinking = playing && !revealed && time >= thinkingFrom
  const progress = Math.min(100, ((idx + Math.min(1, time / Math.max(1, item.seconds))) / items.length) * 100)
  const roundBtn = {
    width: 52, height: 52, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    background: 'var(--surface2)', border: '1px solid var(--border)', color: 'var(--text)', cursor: 'pointer',
  } as const

  return (
    <div style={{ maxWidth: 620, margin: '0 auto', padding: '4px 0 24px' }}>
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio
        ref={audioRef}
        preload="auto"
        onPlay={onPlay}
        onPause={() => setPlaying(false)}
        onEnded={onEnded}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onError={() => { setPlaying(false); setError(true) }}
      />

      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <Link href="/study/audio?tab=quiz" aria-label={isEs ? 'Volver' : 'Back'} style={{ color: 'var(--text2)', fontSize: '1.3rem', lineHeight: 1 }}>‹</Link>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text)' }}>{isEs ? 'Quiz en audio' : 'Audio quiz'}</span>
            <BetaBadge lang={lang} />
          </div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text3)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {isEs ? 'Unidad' : 'Unit'} {unitId} · {title}
          </div>
        </div>
        {tracks.en && tracks.es && (
          <div role="group" aria-label={isEs ? 'Idioma del audio' : 'Audio language'}
            style={{ display: 'inline-flex', border: '1px solid var(--border)', borderRadius: 999, overflow: 'hidden' }}>
            {(['en', 'es'] as const).map((l) => (
              <button key={l} type="button" aria-pressed={lang === l} onClick={() => switchLang(l)}
                style={{
                  padding: '6px 12px', fontSize: '0.72rem', fontWeight: 800, border: 'none', cursor: 'pointer',
                  background: lang === l ? 'var(--accent)' : 'var(--surface2)',
                  color: lang === l ? '#fff' : 'var(--text3)',
                }}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="prog-bar" style={{ marginBottom: 6 }}>
        <div className="prog-fill" style={{ width: `${progress}%`, background: 'linear-gradient(90deg,var(--accent),var(--accent2))' }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text3)', marginBottom: 12 }}>
        <span>{isEs ? 'Pregunta' : 'Question'} {idx + 1} / {items.length}</span>
        <span aria-live="polite">
          {finished ? (isEs ? 'Terminado' : 'Finished')
            : thinking ? (isEs ? 'Piensa tu respuesta…' : 'Think of your answer…')
            : revealed ? (isEs ? 'Respuesta' : 'Answer')
            : playing ? (isEs ? 'Escuchando la pregunta' : 'Listening to the question') : ''}
        </span>
      </div>

      <div className="card" style={{ marginBottom: 12 }}>
        <p style={{ color: 'var(--text)', fontSize: '1rem', lineHeight: 1.55, marginBottom: 14 }}>{item.question}</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {LETTERS.map((letter, i) => {
            const right = revealed && item.correct === letter
            return (
              <div key={letter} style={{
                display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 12px', borderRadius: 'var(--radius-sm)',
                border: `1.5px solid ${right ? 'var(--success)' : 'var(--border)'}`,
                background: right ? 'rgba(34,197,94,0.10)' : 'var(--surface2)',
                opacity: revealed && !right ? 0.55 : 1, transition: 'all 0.25s',
              }}>
                <span style={{ fontWeight: 800, fontSize: '0.8rem', color: right ? 'var(--success)' : 'var(--text3)', minWidth: 14 }}>{letter}</span>
                <span style={{ fontSize: '0.88rem', color: 'var(--text)', lineHeight: 1.45 }}>{item.options[i]}</span>
              </div>
            )
          })}
        </div>
        {revealed && item.explanation && (
          <p style={{ marginTop: 14, fontSize: '0.85rem', color: 'var(--text2)', lineHeight: 1.55 }}>{item.explanation}</p>
        )}
      </div>

      {error && (
        <p role="alert" style={{ fontSize: '0.8rem', color: 'var(--danger)', textAlign: 'center', marginBottom: 10 }}>
          {isEs ? 'No se pudo cargar el audio. Recarga la página e inténtalo de nuevo.' : 'The audio could not be loaded. Reload the page and try again.'}
        </p>
      )}

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18 }}>
        <button type="button" onClick={() => go(-1)} disabled={idx === 0} aria-label={isEs ? 'Pregunta anterior' : 'Previous question'}
          style={{ ...roundBtn, opacity: idx === 0 ? 0.4 : 1 }}>
          <Glyph d={PREV} />
        </button>
        <button type="button" onClick={toggle} aria-label={playing ? (isEs ? 'Pausar' : 'Pause') : (isEs ? 'Reproducir' : 'Play')}
          style={{ ...roundBtn, width: 72, height: 72, border: 'none', color: '#fff', background: 'linear-gradient(135deg,var(--accent),var(--accent2))', boxShadow: 'var(--glow-primary)' }}>
          <Glyph d={playing ? PAUSE : PLAY} size={32} />
        </button>
        <button type="button" onClick={() => go(1)} disabled={idx >= items.length - 1} aria-label={isEs ? 'Pregunta siguiente' : 'Next question'}
          style={{ ...roundBtn, opacity: idx >= items.length - 1 ? 0.4 : 1 }}>
          <Glyph d={NEXT} />
        </button>
      </div>

      <p style={{ textAlign: 'center', fontSize: '0.74rem', color: 'var(--text3)', marginTop: 14, lineHeight: 1.5 }}>
        {finished
          ? (isEs ? 'Escuchaste todas las preguntas. Toca reproducir para empezar de nuevo.' : 'You heard every question. Tap play to start again.')
          : (isEs
            ? 'Sigue sonando con la pantalla bloqueada. Aquí no se guardan respuestas ni puntos.'
            : 'It keeps playing with the screen locked. No answers or points are saved here.')}
      </p>
    </div>
  )
}
