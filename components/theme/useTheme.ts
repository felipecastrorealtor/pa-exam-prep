'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  DEFAULT_THEME_PREF,
  THEME_EVENT,
  readThemePref,
  resolveTheme,
  saveThemePref,
  type ResolvedTheme,
  type ThemePref,
} from '@/lib/theme'

/**
 * The saved choice and the theme actually on screen.
 *
 * `mounted` is false during server render and the first client render: the
 * server cannot know what is in localStorage, so anything that draws the
 * current choice should wait for it rather than flash the default.
 */
export function useTheme() {
  const [pref, setPref] = useState<ThemePref>(DEFAULT_THEME_PREF)
  const [resolved, setResolved] = useState<ResolvedTheme>('dark')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const sync = () => {
      const p = readThemePref()
      setPref(p)
      setResolved(resolveTheme(p))
    }
    sync()
    setMounted(true)
    window.addEventListener(THEME_EVENT, sync)
    return () => window.removeEventListener(THEME_EVENT, sync)
  }, [])

  const setTheme = useCallback((next: ThemePref) => {
    setPref(next)
    setResolved(saveThemePref(next))
  }, [])

  return { pref, resolved, mounted, setTheme }
}
