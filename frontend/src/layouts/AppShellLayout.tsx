import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router'
import { useAudio } from '../audio/AudioProvider'
import { useAuth } from '../auth/AuthContext'
import { AmbientOrbs } from '../components/AmbientOrbs'
import { SolaLogoMark } from '../components/SolaLogo'
import { ThemeToggle } from '../components/ThemeToggle'
import { ZenOverlay } from '../components/ZenOverlay'
import { EASE_CALM, EASE_EXIT, PAGE_MOTION, SPRING_PILL } from '../motion/presets'
import { useTheme } from '../theme/ThemeContext'

const PAGE_META: Record<string, { title: string; sub: string }> = {
  '/studio': {
    title: 'Phòng nghe',
    sub: 'Bật chút nhạc nhẹ, giữ trọn nhịp làm việc của bạn',
  },
  '/discover': {
    title: 'Khám phá',
    sub: 'Tìm một giai điệu hợp tâm trạng lúc này',
  },
  '/dashboard': {
    title: 'Góc cá nhân',
    sub: 'Kênh bạn tự lưu và nhật ký mỗi ngày',
  },
  '/admin': {
    title: 'Quản lý kênh',
    sub: 'Theo dõi tín hiệu phát và duyệt kênh mới',
  },
}

export function AppShellLayout() {
  const { theme } = useTheme()
  const { role, displayName } = useAuth()
  const avatarInitial = role === 'GUEST' ? 'K' : (displayName.trim().charAt(0).toUpperCase() || 'U')
  const roleLabel =
    role === 'GUEST'
      ? 'Khách nghe thử'
      : role === 'ADMIN'
        ? 'Quản trị viên'
        : `${displayName} · Thành viên`
  const {
    activeStation,
    activeEpisode,
    nowPlayingKind,
    isPlaying,
    togglePlay,
    setZenOpen,
  } = useAudio()
  const location = useLocation()
  const navigate = useNavigate()
  const [popoverOpen, setPopoverOpen] = useState(false)

  useEffect(() => {
    setPopoverOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!popoverOpen) return
    const close = () => setPopoverOpen(false)
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [popoverOpen])

  const meta = PAGE_META[location.pathname] ?? PAGE_META['/studio']
  const showDock = ['/discover', '/dashboard', '/admin'].includes(location.pathname)

  const isEp = nowPlayingKind === 'episode' && Boolean(activeEpisode)
  const dockTitle = isEp ? activeEpisode!.title : activeStation?.name ?? 'Đang chuẩn bị phòng nghe'
  const dockSource = isEp
    ? activeEpisode!.showTitle
    : activeStation?.primarySourceTitle ?? 'Sola Studio'

  const navItems = [
    {
      path: '/studio',
      label: 'Phòng nghe',
      visible: true,
      icon: (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        </svg>
      ),
    },
    {
      path: '/discover',
      label: 'Khám phá',
      visible: true,
      icon: (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10" />
          <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
        </svg>
      ),
    },
    {
      path: '/dashboard',
      label: 'Góc cá nhân',
      visible: role !== 'GUEST',
      icon: (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 3v18h18" />
          <path d="M18 17V9" />
          <path d="M13 17V5" />
          <path d="M8 17v-3" />
        </svg>
      ),
    },
    {
      path: '/admin',
      label: 'Quản lý kênh',
      visible: role === 'ADMIN',
      icon: (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      ),
    },
  ]

  return (
    <div
      data-theme={theme}
      className="relative overflow-x-clip w-full max-w-full min-h-[100dvh] flex flex-col"
    >
      <AmbientOrbs />

      <div className="relative z-10 w-full min-h-[100dvh]">
        <div className="app-shell w-full min-h-[100dvh] px-4 sm:px-6 lg:px-8 py-4 sm:py-5 flex flex-col lg:flex-row gap-4 sm:gap-5">
          {/* LEFT VERTICAL LIQUID GLASS ICON RAIL */}
          <aside
            aria-label="Điều hướng ứng dụng"
            className="flex lg:flex-col items-center justify-between gap-3 shrink-0 relative lg:sticky lg:top-5 lg:h-[calc(100dvh-40px)]"
          >
            <div className="flex lg:flex-col items-center gap-3">
              <Link
                to="/"
                title="Trang chủ Sola"
                aria-label="Trang chủ Sola"
                className="tactile focus-ring flex flex-col items-center gap-1 p-1.5 rounded-2xl"
              >
                <span className="w-10 h-10 rounded-2xl charcoal-pill flex items-center justify-center shadow-sm">
                  <SolaLogoMark size={18} />
                </span>
                <span className="text-xs font-semibold tracking-tight hidden lg:block" style={{ color: 'var(--ink-primary)' }}>
                  Sola
                </span>
              </Link>

              <nav className="liquid-chrome rounded-full p-1.5 flex lg:flex-col items-center gap-1.5">
                {navItems
                  .filter((item) => item.visible)
                  .map((item) => {
                    const active = location.pathname === item.path
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        title={item.label}
                        aria-label={item.label}
                        className="relative tactile focus-ring w-10 h-10 rounded-full flex items-center justify-center transition-colors"
                        style={{
                          color: active ? 'var(--gold-accent)' : 'var(--ink-secondary)',
                        }}
                      >
                        {active && (
                          <motion.span
                            layoutId="rail-active-pill"
                            transition={SPRING_PILL}
                            className="absolute inset-0 rounded-full"
                            style={{ background: 'var(--dark-pill)' }}
                          />
                        )}
                        <span className="relative z-10">{item.icon}</span>
                      </Link>
                    )
                  })}
              </nav>
            </div>

            {/* Bottom Unified Utility Pill: Quick Play + Zen + Account */}
            <div className="relative">
              <div className="liquid-chrome rounded-full p-1.5 flex lg:flex-col items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => togglePlay()}
                  aria-label={isPlaying ? 'Tạm dừng nhanh' : 'Phát nhanh'}
                  title={isPlaying ? 'Tạm dừng nhạc' : 'Bật nhạc nhanh'}
                  className="relative tactile focus-ring cursor-pointer w-10 h-10 rounded-full flex items-center justify-center transition-colors"
                  style={{
                    background: isPlaying ? 'var(--dark-pill)' : 'transparent',
                    color: isPlaying ? 'var(--gold-accent)' : 'var(--ink-secondary)',
                  }}
                >
                  {isPlaying ? (
                    <>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <rect x="6" y="4" width="4" height="16" rx="1" />
                        <rect x="14" y="4" width="4" height="16" rx="1" />
                      </svg>
                      <span
                        className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
                        style={{ background: 'var(--status-ok)' }}
                      />
                    </>
                  ) : (
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polygon points="6 3 20 12 6 21 6 3" />
                    </svg>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setZenOpen(true)}
                  aria-label="Chế độ tĩnh lặng"
                  title="Chế độ tĩnh lặng"
                  className="tactile focus-ring cursor-pointer w-10 h-10 rounded-full flex items-center justify-center hover:opacity-80"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                  </svg>
                </button>

                <span
                  aria-hidden="true"
                  className="w-px h-5 lg:w-5 lg:h-px mx-0.5 lg:my-0.5 shrink-0"
                  style={{ background: 'var(--border-soft)' }}
                />

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setPopoverOpen((prev) => !prev)
                  }}
                  aria-label="Menu tài khoản"
                  title={roleLabel}
                  className="relative tactile focus-ring cursor-pointer w-10 h-10 rounded-full flex items-center justify-center font-semibold text-xs"
                  style={{
                    background: 'var(--gold-soft-bg)',
                    color: 'var(--gold-text)',
                    border: '1.5px solid rgba(245, 196, 40, 0.45)',
                  }}
                >
                  {role === 'GUEST' ? (
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                  ) : (
                    avatarInitial
                  )}
                  <span
                    className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2"
                    style={{
                      background: role === 'GUEST' ? 'var(--gold-accent)' : 'var(--status-ok)',
                      borderColor: 'var(--card-bg)',
                    }}
                  />
                </button>
              </div>

              <AnimatePresence>
                {popoverOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.94, y: 6 }}
                    animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.18, ease: EASE_CALM } }}
                    exit={{ opacity: 0, scale: 0.94, y: 4, transition: { duration: 0.12, ease: EASE_EXIT } }}
                    onClick={(e) => e.stopPropagation()}
                    className="absolute top-14 right-0 lg:top-auto lg:bottom-0 lg:left-14 lg:right-auto w-56 bento-card rounded-2xl p-2.5 space-y-1.5 z-50"
                  >
                    <div className="px-2 py-1 text-xs font-semibold" style={{ color: 'var(--ink-primary)' }}>
                      {roleLabel}
                    </div>
                    <p className="px-2 text-xs leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                      Cấu hình âm lượng và đoạn nghe dở đang lưu tự động trên trình duyệt.
                    </p>
                    <div className="pt-1.5 mt-1 space-y-1" style={{ borderTop: '1px solid var(--border-soft)' }}>
                      <button
                        type="button"
                        onClick={() => navigate('/login')}
                        className="w-full text-left rounded-xl px-2.5 py-1.5 text-xs font-semibold cursor-pointer hover:opacity-85"
                        style={{ background: 'var(--subcard-bg)', color: 'var(--ink-primary)' }}
                      >
                        Đăng nhập (Chặng 2)
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate('/')}
                        className="w-full text-left rounded-xl px-2.5 py-1.5 text-xs cursor-pointer hover:opacity-85"
                        style={{ color: 'var(--ink-secondary)' }}
                      >
                        Về trang giới thiệu
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </aside>

          {/* RIGHT CONTENT WORKSPACE */}
          <div className="flex-1 min-w-0 flex flex-col gap-4">
            <header className="flex flex-wrap items-center justify-between gap-3">
              <motion.div
                key={meta.title}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: EASE_CALM }}
                className="min-w-0 flex-1"
              >
                <h1 className="text-lg sm:text-xl font-semibold tracking-tight truncate" style={{ color: 'var(--ink-primary)' }}>
                  {meta.title}
                </h1>
                <p className="text-xs truncate" style={{ color: 'var(--ink-muted)' }}>
                  {meta.sub}
                </p>
              </motion.div>

              <div className="flex items-center gap-2.5 shrink-0">
                <ThemeToggle />
                <Link
                  to={location.pathname === '/dashboard' || location.pathname === '/admin' ? '/studio' : '/login'}
                  className="charcoal-pill tactile focus-ring rounded-full px-4 h-10 inline-flex items-center text-xs font-semibold hover:opacity-90 whitespace-nowrap"
                >
                  {location.pathname === '/dashboard' || location.pathname === '/admin'
                    ? 'Về Phòng nghe'
                    : 'Đăng nhập'}
                </Link>
              </div>
            </header>

            <main className="flex-1 flex flex-col">
              <motion.div
                key={location.pathname}
                initial={PAGE_MOTION.initial}
                animate={PAGE_MOTION.animate}
                transition={PAGE_MOTION.transition}
                className="flex-1 flex flex-col"
              >
                <Outlet />
              </motion.div>
            </main>
          </div>
        </div>
      </div>

      {/* FLOATING BOTTOM GLASS PLAYER DOCK */}
      <AnimatePresence>
        {showDock && (
          <motion.aside
            key="floating-dock"
            initial={{ opacity: 0, y: 32, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.32, ease: EASE_CALM } }}
            exit={{ opacity: 0, y: 24, scale: 0.97, transition: { duration: 0.2, ease: EASE_EXIT } }}
            aria-label="Trình phát nhỏ gọn"
            className="fixed bottom-3 left-4 right-4 z-40"
          >
            <div className="liquid-chrome max-w-xl mx-auto rounded-full px-4 py-2 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => togglePlay()}
                  aria-label={isPlaying ? 'Tạm dừng' : 'Phát'}
                  className="charcoal-pill tactile cursor-pointer focus-ring w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                >
                  {isPlaying ? (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="var(--gold-accent)" aria-hidden="true">
                      <rect x="6" y="4" width="4" height="16" />
                      <rect x="14" y="4" width="4" height="16" />
                    </svg>
                  ) : (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="var(--gold-accent)" aria-hidden="true">
                      <polygon points="6 3 20 12 6 21 6 3" />
                    </svg>
                  )}
                </button>
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate" style={{ color: 'var(--ink-primary)' }}>
                    {dockTitle}
                  </div>
                  <div className="text-xs truncate" style={{ color: 'var(--ink-muted)' }}>
                    {dockSource} · {isPlaying ? 'Đang phát' : 'Tạm dừng'}
                  </div>
                </div>
              </div>
              <Link
                to="/studio"
                className="gold-pill tactile focus-ring rounded-full px-3.5 py-1.5 text-xs font-semibold shrink-0"
              >
                Về Phòng nghe
              </Link>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      <ZenOverlay />
    </div>
  )
}
