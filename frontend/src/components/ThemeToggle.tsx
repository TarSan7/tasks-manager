import { setThemePref, useThemePref, type ThemePref } from '../theme'

const OPTIONS: { value: ThemePref; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'auto', label: 'Auto' },
]

export function ThemeToggle() {
  const pref = useThemePref()
  return (
    <div className="theme-toggle" role="radiogroup" aria-label="Theme">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={pref === o.value}
          className={pref === o.value ? 'active' : ''}
          onClick={() => setThemePref(o.value)}
          title={o.value === 'auto' ? 'Follow system setting' : `${o.label} theme`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
