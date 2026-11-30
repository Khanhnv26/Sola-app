import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { loadGuestState, patchGuestState, type ThemeMode } from '../api/guestStorage'

interface ThemeContextValue {
  theme: ThemeMode
  setTheme: (mode: ThemeMode) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => loadGuestState().theme)

  useEffect(() => {
    document.body.style.backgroundColor = theme === 'dark' ? '#111217' : '#F4F1EA'
    document.documentElement.dataset.theme = theme
    patchGuestState({ theme })
  }, [theme])

  const setTheme = (mode: ThemeMode) => {
    setThemeState(mode === 'dark' ? 'dark' : 'light')
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider')
  }
  return ctx
}
