'use client'

import Markdown from '@/components/ui/Markdown'
import Ollie from '@/components/ui/Ollie'
import { useState, useRef, useEffect } from 'react'

type Msg = { role: 'user' | 'model'; text: string }

const SUGGESTIONS = [
  '¿Cuál es el tiempo de rescisión en un contrato de PA?',
  '¿Qué es el fair housing y qué clases protege?',
  '¿Cómo funciona el proceso de cierre TRID/RESPA?',
  '¿Qué es un lien y cuál tiene prioridad en PA?',
  'Explica la diferencia entre agency y sub-agency',
]

// Spanish messages for the student. The server sends a short code; the
// English text it also sends is only for logs and tooling.
const ERRORS: Record<string, string> = {
  busy:    'El consultor está muy ocupado en este momento. Intenta de nuevo en unos segundos.',
  rate:    'Hay muchas preguntas a la vez. Espera unos segundos e intenta de nuevo.',
  timeout: 'La respuesta tardó demasiado. Intenta de nuevo o haz la pregunta más corta.',
  config:  'El consultor no está disponible ahora mismo. Ya fuimos notificados; intenta más tarde.',
  network: 'No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.',
  unknown: 'Algo salió mal. Intenta de nuevo en un momento.',
}

const RETRY_STATUSES = new Set([429, 502, 503, 504])
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const WELCOME =
  '¡Hola! Soy tu consultor de Real Estate para el examen de Pennsylvania. ' +
  'Puedo ayudarte con preguntas sobre legislación federal, ley de PA, contratos, ' +
  'gravámenes, fair housing y mucho más. ¿Qué quieres repasar hoy?'

export default function AIConsultantPage() {
  const [messages, setMessages] = useState<Msg[]>([{ role: 'model', text: WELCOME }])
  const [input, setInput]     = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState<string | null>(null)
  const endRef  = useRef<HTMLDivElement>(null)
  const taRef   = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function send(text: string) {
    const trimmed = text.trim()
    if (!trimmed || loading) return

    setError(null)
    setInput('')
    const next: Msg[] = [...messages, { role: 'user', text: trimmed }]
    setMessages(next)
    setLoading(true)

    const body = JSON.stringify({
      history: next
        .filter((m, i) => !(i === 0 && m.role === 'model')) // drop the welcome line
        .map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
    })

    try {
      let res: Response | null = null
      let json: { text?: string; error?: string; code?: string } | null = null

      // One quiet automatic retry: most "busy" moments clear in a second or two,
      // so the student usually never sees the error at all.
      for (let attempt = 0; attempt < 2; attempt++) {
        if (attempt > 0) await sleep(2000)
        res = await fetch('/api/ai-consultant', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body,
        })
        // A killed function answers with HTML, not JSON.
        try { json = await res.json() } catch { json = null }
        if (res.ok && json?.text) break
        if (!RETRY_STATUSES.has(res.status) || json?.code === 'config') break
      }

      if (!res || !res.ok || !json?.text) {
        const status = res?.status ?? 0
        const code = json?.code ?? (status === 504 || status === 502 ? 'timeout' : 'unknown')
        setError(ERRORS[code] ?? ERRORS.unknown)
        setMessages(messages) // roll back the unanswered question
        setInput(trimmed)     // give the question back so they can resend with one tap
      } else {
        setMessages([...next, { role: 'model', text: json.text }])
      }
    } catch {
      setError(ERRORS.network)
      setMessages(messages)
      setInput(trimmed)
    }

    setLoading(false)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - var(--top-h) - var(--nav-h) - 24px)' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <Ollie pose="headset" size={60} priority />
        <div>
          <h1 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text)', margin: 0 }}>Consultor IA</h1>
          <p style={{ fontSize: '0.75rem', color: 'var(--text3)', margin: 0 }}>
            Respuestas sobre Real Estate Federal y de Pennsylvania
          </p>
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12, paddingRight: 2 }}>
        {messages.map((m, i) => (
          <div key={i} style={{
            display: 'flex', gap: 8,
            flexDirection: m.role === 'user' ? 'row-reverse' : 'row',
            alignItems: 'flex-start',
          }}>
            {m.role === 'model' ? (
              <Ollie pose="headset" size={40} glow={false} style={{ marginTop: -4 }} />
            ) : (
            <div style={{
              width: 28, height: 28, borderRadius: '50%', flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'var(--accent)',
              border: '1px solid var(--border)',
            }}>
              {m.role === 'user' ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
                </svg>
              ) : (
                null
              )}
            </div>
            )}
            <div style={{
              maxWidth: '78%',
              background: m.role === 'user' ? 'var(--accent)' : 'var(--surface)',
              color: m.role === 'user' ? '#fff' : 'var(--text)',
              border: m.role === 'user' ? 'none' : '1px solid var(--border)',
              borderRadius: 14, padding: '10px 14px',
              fontSize: '0.88rem', lineHeight: 1.6,
              wordBreak: 'break-word',
            }}>
              {m.role === 'user'
                ? <span style={{ whiteSpace: 'pre-wrap' }}>{m.text}</span>
                : <Markdown text={m.text} />}
            </div>
          </div>
        ))}

        {loading && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', color: 'var(--text3)', fontSize: '0.82rem' }}>
            <Ollie pose="thinking" size={40} glow={false} />
            Pensando…
          </div>
        )}
        <div ref={endRef} />
      </div>

      {error && (
        <div style={{
          background: 'rgba(239,68,68,0.1)', border: '1px solid var(--danger)',
          borderRadius: 'var(--radius-xs)', padding: '9px 13px',
          fontSize: '0.8rem', color: 'var(--danger)', margin: '10px 0 0',
        }}>
          {error}
        </div>
      )}

      {/* Suggestions — only before the first question */}
      {messages.length === 1 && (
        <div style={{ marginTop: 12 }}>
          <p style={{ fontSize: '0.72rem', color: 'var(--text3)', marginBottom: 7 }}>Preguntas rápidas:</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => send(s)}
                style={{
                  background: 'var(--surface2)', border: '1px solid var(--border)',
                  borderRadius: 999, padding: '6px 12px',
                  fontSize: '0.75rem', color: 'var(--text2)',
                  cursor: 'pointer', textAlign: 'left',
                }}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Composer */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', marginTop: 12 }}>
        <textarea
          ref={taRef}
          rows={2}
          maxLength={2000}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input) }
          }}
          placeholder="Escribe tu pregunta de Real Estate…"
          className="input"
          style={{ flex: 1, resize: 'none', fontFamily: 'inherit', lineHeight: 1.5 }}
        />
        <button
          onClick={() => send(input)}
          disabled={loading || !input.trim()}
          aria-label="Enviar"
          style={{
            width: 42, height: 42, borderRadius: '50%', flexShrink: 0,
            background: 'var(--accent)', border: 'none',
            cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
            opacity: loading || !input.trim() ? 0.5 : 1,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
          </svg>
        </button>
      </div>
    </div>
  )
}
