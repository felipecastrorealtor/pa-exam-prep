'use client'

import type { ThemePref } from '@/lib/theme'
import { useTheme } from './useTheme'
import { MoonIcon, SunIcon, SystemIcon } from './ThemeIcons'

const OPTIONS: { id: ThemePref; en: string; es: string; Icon: typeof SunIcon }[] = [
  { id: 'light',  en: 'Light',  es: 'Claro',   Icon: SunIcon },
  { id: 'dark',   en: 'Dark',   es: 'Oscuro',  Icon: MoonIcon },
  { id: 'system', en: 'System', es: 'Sistema', Icon: SystemIcon },
]

/**
 * The Appearance card on the Profile page.
 *
 * Applies and saves on tap — there is nothing to confirm, and a theme you have
 * to press "Save" to see is a theme nobody finds. Stored on this device only.
 */
export default function ThemeSetting({ lang }: { lang: 'en' | 'es' }) {
  const { pref, mounted, setTheme } = useTheme()
  const isEs = lang === 'es'

  return (
    <div className="card">
      <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
        <span style={{ display: 'inline-flex', color: 'var(--warning)' }}><SunIcon size={15} /></span>
        {isEs ? 'Apariencia' : 'Appearance'}
      </div>
      <div role="radiogroup" aria-label={isEs ? 'Apariencia' : 'Appearance'} style={{ display: 'flex', gap: 8 }}>
        {OPTIONS.map(({ id, en, es, Icon }) => {
          // Nothing is marked until the saved choice has been read, so the
          // default never flashes as selected on someone who picked another.
          const on = mounted && pref === id
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setTheme(id)}
              style={{
                flex: 1, padding: '10px 6px', borderRadius: 'var(--radius-sm)',
                background: on
                  ? 'linear-gradient(135deg,var(--accent),var(--accent2))'
                  : 'var(--surface2)',
                border: `1px solid ${on ? 'transparent' : 'var(--border)'}`,
                color: on ? '#fff' : 'var(--text2)',
                fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer',
                transition: 'all 0.2s',
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7,
              }}
            >
              <Icon size={16} />
              {isEs ? es : en}
            </button>
          )
        })}
      </div>
      <p style={{ fontSize: '0.72rem', color: 'var(--text3)', marginTop: 10, lineHeight: 1.45 }}>
        {isEs
          ? 'Se guarda en este dispositivo. «Sistema» sigue el modo claro u oscuro de tu teléfono o computadora.'
          : 'Saved on this device. "System" follows your phone or computer\'s light or dark mode.'}
      </p>
    </div>
  )
}
