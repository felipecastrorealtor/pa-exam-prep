/**
 * Light / dark theme.
 *
 * The choice lives on the device (localStorage), not on the account: a phone
 * used outdoors and a laptop used at night want different answers, and it
 * needs no database column.
 *
 * `data-theme` on <html> is always the *resolved* theme — "light" or "dark",
 * never "system". Both the CSS tokens in globals.css and Tailwind's `dark:`
 * variants key off that one attribute, so they cannot disagree.
 *
 * Dark stays the default for anyone who has never chosen: it is what every
 * existing member is used to, and nobody should open the app one morning to
 * find it changed under them.
 */

export type ThemePref = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'repa-theme'
export const DEFAULT_THEME_PREF: ThemePref = 'dark'

/** Browser chrome colour (the phone's status bar) — matches --bg per theme. */
export const THEME_COLOR: Record<ResolvedTheme, string> = {
  dark: '#0f1117',
  light: '#f3f5fb',
}

/** Fired on window whenever the applied theme changes, for the few components
 *  that cannot be themed by CSS alone. */
export const THEME_EVENT = 'repa-theme-change'

export function readThemePref(): ThemePref {
  try {
    const v = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (v === 'light' || v === 'dark' || v === 'system') return v
  } catch {
    // Private mode / storage blocked — fall through to the default.
  }
  return DEFAULT_THEME_PREF
}

export function resolveTheme(pref: ThemePref): ResolvedTheme {
  if (pref === 'system') {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
  }
  return pref
}

/** Puts the theme on the page. Safe to call repeatedly. */
export function applyTheme(pref: ThemePref): ResolvedTheme {
  const resolved = resolveTheme(pref)
  const root = document.documentElement
  if (root.getAttribute('data-theme') !== resolved) {
    root.setAttribute('data-theme', resolved)
  }
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', THEME_COLOR[resolved])
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: { pref, resolved } }))
  return resolved
}

/** Saves the choice on this device and applies it. */
export function saveThemePref(pref: ThemePref): ResolvedTheme {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, pref)
  } catch {
    // Storage blocked: the theme still applies for this visit.
  }
  return applyTheme(pref)
}

/**
 * Runs in <head> before the first paint (see app/layout.tsx), so a member who
 * chose light never sees a dark flash while the page loads. Kept as a string
 * because it has to execute before React does. Mirrors readThemePref +
 * resolveTheme above — change them together.
 */
export const themeInitScript = `(function(){try{var p=localStorage.getItem('${THEME_STORAGE_KEY}');var t=(p==='light'||p==='dark')?p:(p==='system'?(window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):'${DEFAULT_THEME_PREF}');document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`
