'use client'

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import clsx from 'clsx'
import {
  speak,
  speechSupported,
  voiceAvailability,
  type SpeechLang,
  type SpeechSegment,
} from '@/lib/speech'

interface Props {
  /** What to read, in order. Built by the caller from the text on screen. */
  segments: SpeechSegment[]
  /** Language of the button's own label. */
  lang: SpeechLang
  /** Called each time a read-aloud starts — for analytics. */
  onPlay?: () => void
  className?: string
}

function SpeakerIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M11 5 6 9H3v6h3l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  )
}

function StopIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <rect x="6" y="6" width="12" height="12" rx="2" />
    </svg>
  )
}

/**
 * "Listen" — reads text aloud with the device's own voice. Tap again to stop.
 *
 * Renders nothing when the device cannot read the text's language, so a
 * student never taps a button that stays silent or hears Spanish read by an
 * English voice.
 */
export default function ListenButton({ segments, lang, onPlay, className }: Props) {
  // Read-aloud support is only knowable in the browser, so the button appears
  // after mount rather than in the server's HTML.
  const [available, setAvailable] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  const stopRef = useRef<(() => void) | null>(null)

  const textLang = segments[0]?.lang ?? lang

  useEffect(() => {
    if (!speechSupported()) return
    const check = () => setAvailable(voiceAvailability(textLang) !== 'no')
    check()
    // Voices load after the page does on most browsers.
    const synth = window.speechSynthesis
    synth.addEventListener?.('voiceschanged', check)
    return () => synth.removeEventListener?.('voiceschanged', check)
  }, [textLang])

  // Stop when the text changes (next question, language switch) or the button
  // leaves the screen. A voice reading the previous question is worse than silence.
  const key = segments.map((s) => `${s.lang}:${s.text}`).join('|')
  useEffect(() => {
    setFailed(false)
    return () => { stopRef.current?.() }
  }, [key])

  // Leaving the page does not always silence the browser by itself.
  useEffect(() => {
    const onHide = () => stopRef.current?.()
    window.addEventListener('pagehide', onHide)
    return () => window.removeEventListener('pagehide', onHide)
  }, [])

  const toggle = useCallback(() => {
    if (playing) { stopRef.current?.(); return }
    setPlaying(true)
    setFailed(false)
    onPlay?.()
    stopRef.current = speak(segments, {
      onEnd: () => { setPlaying(false); stopRef.current = null },
      onUnavailable: () => setFailed(true),
    })
  }, [playing, segments, onPlay])

  // The quiz listens for Enter / Space on the window to go to the next
  // question. Pressed on this button, they should only press this button.
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') e.stopPropagation()
  }

  if (!available || segments.length === 0) return null

  const isEs = lang === 'es'

  if (failed) {
    return (
      <span className={clsx('inline-block text-xs text-gray-500 dark:text-gray-400', className)}>
        {isEs ? 'Audio no disponible en este dispositivo' : 'Audio not available on this device'}
      </span>
    )
  }

  return (
    <button
      type="button"
      onClick={toggle}
      onKeyDown={onKeyDown}
      aria-pressed={playing}
      className={clsx(
        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors',
        playing
          ? 'border-blue-500 text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/30'
          : 'border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800',
        className,
      )}
    >
      {playing ? <StopIcon /> : <SpeakerIcon />}
      {playing ? (isEs ? 'Detener' : 'Stop') : (isEs ? 'Escuchar' : 'Listen')}
    </button>
  )
}
