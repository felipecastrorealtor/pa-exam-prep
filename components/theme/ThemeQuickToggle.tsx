'use client'

import type { CSSProperties } from 'react'
import { useTheme } from './useTheme'
import { MoonIcon, SunIcon } from './ThemeIcons'

interface Props {
  lang?: 'en' | 'es'
  /** `menu`: a full-width row for the account menu. `icon`: a round button. */
  variant?: 'menu' | 'icon'
  style?: CSSProperties
}

/**
 * One-tap switch between light and dark. It names the theme you would switch
 * *to*. Tapping it from "System" pins the opposite of what is showing; the
 * three-way choice lives on the Profile page.
 */
export default function ThemeQuickToggle({ lang = 'en', variant = 'icon', style }: Props) {
  const { resolved, mounted, setTheme } = useTheme()
  const isEs = lang === 'es'
  const toLight = resolved === 'dark'
  const label = toLight
    ? (isEs ? 'Modo claro' : 'Light mode')
    : (isEs ? 'Modo oscuro' : 'Dark mode')
  const Glyph = toLight ? SunIcon : MoonIcon
  const onClick = () => setTheme(toLight ? 'light' : 'dark')

  if (variant === 'menu') {
    return (
      <button
        type="button"
        onClick={onClick}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', gap: 8,
          padding: '9px 14px', fontSize: '0.85rem',
          color: 'var(--text2)', background: 'transparent',
          border: 'none', cursor: 'pointer', textAlign: 'left',
          ...style,
        }}
      >
        <span style={{ display: 'inline-flex', width: 15, marginRight: 8, color: toLight ? 'var(--warning)' : 'var(--accent2)' }}>
          <Glyph size={15} />
        </span>
        {label}
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      style={{
        width: 38, height: 38, borderRadius: '50%',
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        background: 'var(--surface)', border: '1px solid var(--border)',
        color: 'var(--text2)', cursor: 'pointer',
        boxShadow: 'var(--card-shadow)',
        // Hidden until the saved theme is known, so the wrong glyph never shows.
        visibility: mounted ? 'visible' : 'hidden',
        ...style,
      }}
    >
      <Glyph size={17} />
    </button>
  )
}
