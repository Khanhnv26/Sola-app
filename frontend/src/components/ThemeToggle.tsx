import { motion } from 'motion/react'
import { SPRING_PILL } from '../motion/presets'
import { useTheme } from '../theme/ThemeContext'

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()

  return (
    <div
      className="liquid-chrome rounded-full p-1 inline-flex items-center gap-1"
      role="group"
      aria-label="Chuyển chế độ Sáng và Tối"
    >
      <button
        type="button"
        onClick={() => setTheme('light')}
        aria-label="Chế độ sáng"
        aria-pressed={theme === 'light'}
        className="relative cursor-pointer focus-ring w-7 h-7 rounded-full flex items-center justify-center transition-colors"
        style={{
          color: theme === 'light' ? 'var(--ink-on-dark)' : 'var(--ink-muted)',
        }}
      >
        {theme === 'light' && (
          <motion.span
            layoutId="theme-toggle-pill"
            transition={SPRING_PILL}
            className="absolute inset-0 rounded-full"
            style={{ background: 'var(--dark-pill)' }}
          />
        )}
        <span className="relative z-10">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" />
          </svg>
        </span>
      </button>

      <button
        type="button"
        onClick={() => setTheme('dark')}
        aria-label="Chế độ tối"
        aria-pressed={theme === 'dark'}
        className="relative cursor-pointer focus-ring w-7 h-7 rounded-full flex items-center justify-center transition-colors"
        style={{
          color: theme === 'dark' ? 'var(--ink-on-dark)' : 'var(--ink-muted)',
        }}
      >
        {theme === 'dark' && (
          <motion.span
            layoutId="theme-toggle-pill"
            transition={SPRING_PILL}
            className="absolute inset-0 rounded-full"
            style={{ background: 'var(--dark-pill)' }}
          />
        )}
        <span className="relative z-10">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
          </svg>
        </span>
      </button>
    </div>
  )
}
