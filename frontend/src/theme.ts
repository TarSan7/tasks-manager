import { useSyncExternalStore } from 'react'

/** Theme preference: 'auto' follows the system setting. Saved per browser. */
export type ThemePref = 'light' | 'dark' | 'auto'

const KEY = 'theme'
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set<() => void>()

function readPref(): ThemePref {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'light' || v === 'dark' ? v : 'auto'
  } catch {
    return 'auto'
  }
}

let pref = readPref()

/** <html data-theme> drives the CSS; it is absent in auto mode. */
function apply() {
  if (pref === 'auto') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = pref
}
apply()

export function setThemePref(next: ThemePref) {
  pref = next
  try {
    if (next === 'auto') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, next)
  } catch {
    /* storage unavailable: preference lasts for this visit only */
  }
  apply()
  listeners.forEach((l) => l())
}

function subscribe(cb: () => void) {
  listeners.add(cb)
  darkQuery.addEventListener('change', cb)
  return () => {
    listeners.delete(cb)
    darkQuery.removeEventListener('change', cb)
  }
}

export const useThemePref = () => useSyncExternalStore(subscribe, () => pref)

/** The theme actually shown, after resolving 'auto'. */
export const useResolvedTheme = (): 'light' | 'dark' =>
  useSyncExternalStore(subscribe, () => (pref === 'auto' ? (darkQuery.matches ? 'dark' : 'light') : pref))
