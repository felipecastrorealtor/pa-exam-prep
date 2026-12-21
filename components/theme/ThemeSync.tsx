'use client'

import { useEffect, useLayoutEffect } from 'react'
import { applyTheme, readThemePref, THEME_STORAGE_KEY } from '@/lib/theme'

/**
 * Keeps the applied theme honest after the page has loaded. Renders nothing.
 *
 * The script in <head> sets the theme before first paint; this covers what can
 * change afterwards: the OS flipping between light and dark while the choice
 * is "System", another tab changing the choice, React resetting the attribute,
 * and the browser-chrome colour (the <meta name="theme-color"> tag does not
 * exist yet when the head script runs).
 */
// Layout effect in the browser so the theme is back in place before the next
// paint; plain effect on the server, where a layout effect only logs a warning.
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect

export default function ThemeSync() {
  useBeforePaint(() => {
    applyTheme(readThemePref())

    const media = window.matchMedia('(prefers-color-scheme: light)')
    const onSystemChange = () => {
      if (readThemePref() === 'system') applyTheme('system')
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === THEME_STORAGE_KEY) applyTheme(readThemePref())
    }

    // React owns <html data-theme="dark"> from the server render. If it ever
    // rewrites that attribute (it does when a hydration error makes it rebuild
    // the page on the client), put the saved theme straight back.
    const observer = new MutationObserver(() => applyTheme(readThemePref()))
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    // Safari < 14 only has the deprecated addListener.
    if (media.addEventListener) media.addEventListener('change', onSystemChange)
    else media.addListener(onSystemChange)
    window.addEventListener('storage', onStorage)

    return () => {
      observer.disconnect()
      if (media.removeEventListener) media.removeEventListener('change', onSystemChange)
      else media.removeListener(onSystemChange)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  return null
}
