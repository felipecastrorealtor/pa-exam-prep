'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import Ollie from '@/components/ui/Ollie'

/** Route-level error boundary: something threw while rendering a page. */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main style={{
      minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '48px 16px',
    }}>
      <div className="card" style={{ maxWidth: 420, width: '100%', textAlign: 'center', padding: '28px 24px' }}>
        <Ollie pose="error" size={132} style={{ margin: '0 auto 10px' }} />
        <h1 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text)', margin: '0 0 6px' }}>
          Something went wrong · Algo salió mal
        </h1>
        <p style={{ fontSize: '0.88rem', color: 'var(--text2)', lineHeight: 1.55, margin: '0 0 18px' }}>
          Your progress is safe. Try again in a moment.<br />
          Tu progreso está a salvo. Intenta de nuevo en un momento.
        </p>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={reset} className="btn btn-primary" style={{ flex: 1 }}>Try again · Reintentar</button>
          <Link href="/home" className="btn btn-ghost" style={{ flex: 1 }}>Home · Inicio</Link>
        </div>
        {error.digest && (
          <p style={{ fontSize: '0.7rem', color: 'var(--text3)', margin: '14px 0 0', fontFamily: 'ui-monospace, monospace' }}>
            ref {error.digest}
          </p>
        )}
      </div>
    </main>
  )
}
