import { Link, Outlet, useLocation } from 'react-router'
import { SolaLogoMark } from '../components/SolaLogo'
import { ThemeToggle } from '../components/ThemeToggle'
import { useTheme } from '../theme/ThemeContext'

export function PublicLayout() {
  const { theme } = useTheme()
  const location = useLocation()
  const isLoginPage = location.pathname === '/login'

  return (
    <div
      data-theme={theme}
      className="relative overflow-x-hidden w-full max-w-full min-h-[100dvh] flex flex-col"
    >
      {/* Subtle Warm Ambient Glow */}
      <div aria-hidden="true" className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <div
          className="absolute -top-20 left-1/4 w-[420px] h-[420px] rounded-full blur-3xl"
          style={{ opacity: 'var(--orb-alpha)', background: 'radial-gradient(circle, #F5C428, transparent 70%)' }}
        />
        <div
          className="absolute bottom-0 right-1/5 w-[380px] h-[380px] rounded-full blur-3xl"
          style={{ opacity: 'var(--orb-alpha)', background: 'radial-gradient(circle, #F59E0B, transparent 72%)' }}
        />
      </div>

      <div className="relative z-10 w-full min-h-[100dvh]">
        <div className="app-shell w-full min-h-[100dvh] px-4 sm:px-7 lg:px-10 py-5 lg:py-6 flex flex-col justify-between gap-6">
          <header className="flex items-center justify-between gap-4">
            <Link to="/" className="focus-ring flex items-center gap-2.5 rounded-full pr-2">
              <span className="w-9 h-9 rounded-full charcoal-pill flex items-center justify-center shrink-0">
                <SolaLogoMark size={17} />
              </span>
              <span className="text-sm font-semibold tracking-tight" style={{ color: 'var(--ink-primary)' }}>
                Sola
              </span>
            </Link>

            <div className="flex items-center gap-2.5">
              <ThemeToggle />
              <Link
                to={isLoginPage ? '/studio' : '/login'}
                className="charcoal-pill tactile focus-ring rounded-full px-4 h-9 inline-flex items-center text-xs font-semibold hover:opacity-90 whitespace-nowrap"
              >
                {isLoginPage ? 'Nghe thử' : 'Đăng nhập'}
              </Link>
            </div>
          </header>

          <main className="flex-1 flex flex-col">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  )
}
