'use client'

import { useEffect, useRef, useState } from 'react'

export const THEMES = [
  { id: 'glass-light', name: 'Glass Light', mode: 'light', swatch: ['#8fc5ff', '#d5b0ff', '#8fe6de'] },
  { id: 'glass-dark', name: 'Glass Dark', mode: 'dark', swatch: ['#070a18', '#1f4fc4', '#6128a8'] },
]

export const DEFAULT_THEME = 'glass-dark'

// Saved by earlier versions. Any other unknown value was dark, like the default.
const OLD_LIGHT_THEMES = ['light', 'daylight', 'sand', 'mint', 'lavender']

export function isValidTheme(id) {
  return THEMES.some(theme => theme.id === id)
}

export function getSavedTheme() {
  if (typeof window === 'undefined') return DEFAULT_THEME
  const savedTheme =
    window.localStorage.getItem('growwhigh-theme') ||
    window.localStorage.getItem('growhigh-theme') ||
    window.localStorage.getItem('ledgerly-theme')
  if (isValidTheme(savedTheme)) return savedTheme
  return OLD_LIGHT_THEMES.includes(savedTheme) ? 'glass-light' : DEFAULT_THEME
}

const PaletteIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
    <path
      d="M12 3a9 9 0 1 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.6-1.4-.4-.4-.6-.9-.6-1.4 0-1.1.9-2 2-2H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8Zm-5.5 9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm3-4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm3.5 4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z"
      fill="currentColor"
    />
  </svg>
)

export default function ThemeSwitcher({ theme, onChange }) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const handleClick = event => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    const handleKey = event => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handleClick)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])


  return (
    <div className="theme-switcher" ref={containerRef}>
      <button
        className="theme-switcher-trigger"
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Change theme"
        title="Change theme"
        onClick={() => setOpen(value => !value)}
      >
        <span className="theme-switcher-swatch" aria-hidden="true" />
        <span className="theme-switcher-icon" aria-hidden="true">
          <PaletteIcon />
        </span>
      </button>

      {open && (
        <div className="theme-switcher-popover" role="dialog" aria-label="Choose theme">
          <div className="theme-switcher-grid">
            {THEMES.map(themeOption => (
              <ThemeCard
                key={themeOption.id}
                themeOption={themeOption}
                active={themeOption.id === theme}
                onSelect={() => {
                  onChange(themeOption.id)
                  setOpen(false)
                }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export function ThemeCard({ themeOption, active, onSelect }) {
  return (
    <button
      type="button"
      className={active ? 'theme-card active' : 'theme-card'}
      onClick={onSelect}
      aria-pressed={active}
    >
      <span
        className="theme-card-preview"
        style={{
          background: `linear-gradient(135deg, ${themeOption.swatch[0]} 0%, ${themeOption.swatch[0]} 40%, ${themeOption.swatch[1]} 70%, ${themeOption.swatch[2]} 100%)`,
        }}
        aria-hidden="true"
      >
        <span className="theme-card-dot" style={{ background: themeOption.swatch[1] }} />
        <span className="theme-card-dot" style={{ background: themeOption.swatch[2] }} />
      </span>
      <span className="theme-card-name">{themeOption.name}</span>
      {active && (
        <span className="theme-card-check" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="12" height="12">
            <path d="M5 12l5 5L20 7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      )}
    </button>
  )
}
