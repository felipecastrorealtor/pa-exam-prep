import Link from 'next/link'
import Ollie from '@/components/ui/Ollie'
import { tipOfTheDay } from '@/lib/content/daily-tips'

const T = {
  title:    { en: 'Tip of the day',      es: 'Consejo del día' },
  fact:     { en: 'Fact',                es: 'Dato' },
  trap:     { en: 'Common trap',         es: 'Trampa común' },
  strategy: { en: 'Strategy',            es: 'Estrategia' },
  practice: { en: 'Practice Unit {n} →', es: 'Practicar Unidad {n} →' },
}

/** Professor Ollie's daily tip on Home — same tip for everyone, new each day. */
export default function TipOfTheDay({ lang, now }: { lang: 'en' | 'es'; now?: Date }) {
  const tip = tipOfTheDay(now)
  const isEs = lang === 'es'
  return (
    <div className="card" style={{ display: 'flex', gap: 6, alignItems: 'flex-start', padding: '12px 14px 14px 4px' }}>
      <Ollie pose="hint" size={84} glow="gold" />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
          <span style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text)' }}>{T.title[lang]}</span>
          <span style={{
            fontSize: '0.66rem', fontWeight: 800, letterSpacing: '0.05em', textTransform: 'uppercase',
            padding: '2px 8px', borderRadius: 99,
            background: 'rgba(245,166,35,0.14)', border: '1px solid rgba(245,166,35,0.4)', color: 'var(--warning)',
          }}>{T[tip.kind][lang]}</span>
        </div>
        <p style={{ margin: 0, fontSize: '0.86rem', lineHeight: 1.5, color: 'var(--text2)' }}>
          {isEs ? tip.es : tip.en}
        </p>
        {tip.unit && (
          <Link href={`/study/${tip.unit}`} style={{
            display: 'inline-block', marginTop: 8, fontSize: '0.8rem', fontWeight: 700,
            color: 'var(--accent)', textDecoration: 'none',
          }}>
            {T.practice[lang].replace('{n}', String(tip.unit))}
          </Link>
        )}
      </div>
    </div>
  )
}
