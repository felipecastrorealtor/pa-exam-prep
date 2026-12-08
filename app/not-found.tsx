import Link from 'next/link'
import Ollie from '@/components/ui/Ollie'

export const metadata = { title: 'Page not found — PA Exam Prep' }

/** 404. Language is unknown here (no session read), so it says it in both. */
export default function NotFound() {
  return (
    <main style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '48px 16px', background: 'var(--bg)',
    }}>
      <div className="card" style={{ maxWidth: 420, width: '100%', textAlign: 'center', padding: '28px 24px' }}>
        <Ollie pose="search" size={132} priority style={{ margin: '0 auto 10px' }} />
        <h1 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text)', margin: '0 0 6px' }}>
          Page not found · Página no encontrada
        </h1>
        <p style={{ fontSize: '0.88rem', color: 'var(--text2)', lineHeight: 1.55, margin: '0 0 18px' }}>
          We looked everywhere and could not find this page.<br />
          Buscamos por todas partes y no encontramos esta página.
        </p>
        <Link href="/home" className="btn btn-primary btn-full">Home · Inicio</Link>
      </div>
    </main>
  )
}
