import { motion } from 'motion/react'
import { Link, useNavigate } from 'react-router'
import { useAudio } from '../audio/AudioProvider'
import { WaveCanvas } from '../components/WaveCanvas'
import { EASE_CALM, staggerDelay } from '../motion/presets'
import { getHealthDisplay, tagLabel } from '../utils/format'

const CAPABILITIES = [
  {
    title: 'Đài Radio Trực Tiếp',
    desc: 'Thưởng thức các kênh Lo-fi, Jazz, Acoustic êm dịu phát ổn định suốt ngày dài.',
    badgeClass: 'charcoal-pill',
    badgeStyle: { color: 'var(--gold-accent)' },
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9M19.1 4.9c3.9 3.9 3.9 10.2 0 14.1" />
        <circle cx="12" cy="12" r="2" />
      </svg>
    ),
  },
  {
    title: 'Podcast Nhớ Đoạn Nghe',
    desc: 'Gom các tập yêu thích vào chung danh sách và tự động phát tiếp đúng phút đang nghe dở.',
    badgeClass: 'sub-tile',
    badgeStyle: { color: 'var(--ink-primary)' },
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16" />
        <circle cx="5" cy="19" r="1" />
      </svg>
    ),
  },
  {
    title: 'Trộn Âm Thanh Nền',
    desc: 'Tự phối tiếng mưa rơi, không khí quán cafe và nhạc nền êm dịu theo sở thích riêng.',
    badgeClass: 'sub-tile',
    badgeStyle: { color: 'var(--ink-primary)' },
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M12 2v20M6 7v10M18 7v10" />
      </svg>
    ),
  },
  {
    title: 'Đồng Hồ Tập Trung',
    desc: 'Nhắc giờ 25 hoặc 50 phút, tự nhỏ dần khi đi ngủ và lưu thói quen mỗi ngày.',
    badgeClass: 'gold-pill',
    badgeStyle: undefined,
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    ),
  },
]

export function LandingPage() {
  const navigate = useNavigate()
  const {
    isLoading,
    loadError,
    reloadInitialData,
    featuredStations,
    activeStation,
    activeStationDetail,
    ambientLayers,
    isPlaying,
    togglePlay,
    selectStation,
  } = useAudio()

  const stageStation = activeStation ?? featuredStations[0] ?? null
  const stageHealth = getHealthDisplay(
    activeStationDetail?.slug === stageStation?.slug
      ? activeStationDetail?.sources?.[0]?.healthStatus
      : null
  )
  const quickCards = featuredStations
    .filter((s) => s.slug !== stageStation?.slug)
    .slice(0, 2)

  const ambientSummary = ambientLayers
    .map((l) => `${l.name} ${l.volume}%`)
    .join(' · ')

  return (
    <section className="min-h-[calc(100dvh-116px)] flex flex-col justify-between gap-5">
      {loadError && (
        <div className="bento-card rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <span style={{ color: 'var(--status-warn)' }}>{loadError}</span>
          <button
            type="button"
            onClick={reloadInitialData}
            className="charcoal-pill tactile cursor-pointer focus-ring rounded-full px-3.5 py-1.5 font-semibold"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Layer 1: 12-Col Hero + Interactive Live Station Mosaic */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <motion.article
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.34, ease: EASE_CALM }}
          className="bento-card rounded-[24px] p-6 sm:p-8 lg:p-10 lg:col-span-6 flex flex-col justify-between gap-6"
        >
          <div className="space-y-4">
            <span
              className="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold"
              style={{ background: 'var(--gold-soft-bg)', color: 'var(--gold-text)' }}
            >
              Sola · Góc nghe Radio &amp; Podcast
            </span>
            <h1
              className="max-w-xl text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.1]"
              style={{ color: 'var(--ink-primary)' }}
            >
              Không gian radio êm dịu
              <br />
              cho giờ tập trung mỗi ngày.
            </h1>
            <p className="max-w-md text-sm sm:text-base leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
              Nghe đài trực tiếp, lưu các kênh podcast yêu thích và tự phối âm thanh thiên nhiên trong một không gian gọn nhẹ.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/studio"
                className="charcoal-pill tactile focus-ring rounded-full px-6 py-3 text-sm font-semibold hover:opacity-90 whitespace-nowrap"
              >
                Nghe thử miễn phí
              </Link>
              <Link
                to="/login"
                className="gold-pill tactile focus-ring rounded-full px-6 py-3 text-sm font-semibold hover:opacity-90 whitespace-nowrap"
              >
                Đăng nhập tài khoản
              </Link>
            </div>

            {/* Mini Interactive Audio Preview Bar inside Hero */}
            <div className="sub-tile rounded-2xl p-3 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => togglePlay()}
                aria-label={isPlaying ? 'Tạm dừng nghe thử' : 'Nghe thử âm thanh'}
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
              <motion.div
                key={stageStation?.name ?? 'loading'}
                initial={{ opacity: 0, y: 3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: EASE_CALM }}
                className="min-w-0 flex-1"
              >
                <div className="text-xs font-semibold truncate" style={{ color: 'var(--ink-primary)' }}>
                  {isPlaying ? 'Đang phát' : 'Nghe thử'}: {stageStation?.name ?? (isLoading ? 'Đang tải kênh...' : 'Solar Morning')}
                </div>
                <div className="text-xs truncate" style={{ color: 'var(--ink-muted)' }}>
                  Bấm để nghe trực tiếp âm thanh thư giãn
                </div>
              </motion.div>
              <WaveCanvas isPlaying={isPlaying} bars={22} className="w-24 h-7 shrink-0" ariaLabel="Sóng âm nghe thử" />
            </div>
          </div>
        </motion.article>

        {/* Right 6 Cols: Featured Dark Audio Stage + 2 Quick Station Tiles */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          <motion.article
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, delay: 0.05, ease: EASE_CALM }}
            className="rounded-[24px] p-6 flex-1 flex flex-col justify-between gap-5 relative overflow-hidden"
            style={{
              background: 'linear-gradient(145deg, #1E1F24 0%, #262934 62%, #4A3D17 100%)',
              color: '#FFFFFF',
              boxShadow: 'var(--card-shadow)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full"
                style={{ background: 'rgba(255,255,255,0.12)' }}
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: stageHealth.dotColor }} />
                Đài phát tuyển chọn
              </span>
              <span className="gold-pill rounded-full px-2.5 py-0.5 text-xs font-semibold">{stageHealth.label}</span>
            </div>

            <motion.div
              key={stageStation?.slug ?? 'stage'}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: EASE_CALM }}
              className="space-y-1"
            >
              <div className="text-2xl font-semibold tracking-tight">
                {stageStation?.name ?? (isLoading ? 'Đang tải...' : 'Solar Morning')}
              </div>
              <p className="text-xs opacity-80">
                {stageStation?.primarySourceTitle ?? 'Sola Radio'}
                {ambientSummary ? ` · ${ambientSummary}` : ''}
              </p>
            </motion.div>

            <div
              className="rounded-2xl p-3"
              style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.10)' }}
            >
              <WaveCanvas isPlaying={isPlaying} bars={40} forceGold className="w-full h-20 block" ariaLabel="Sóng âm sân khấu" />
            </div>
          </motion.article>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {quickCards.length > 0 ? (
              quickCards.map((st, idx) => (
                <motion.div
                  key={st.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, delay: 0.08 + staggerDelay(idx), ease: EASE_CALM }}
                  className="bento-card bento-interactive rounded-2xl p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full gold-pill">
                      {tagLabel(st.moodTag)}
                    </span>
                    <h2 className="text-sm font-semibold mt-1.5 truncate" style={{ color: 'var(--ink-primary)' }}>
                      {st.name}
                    </h2>
                    <p className="text-xs truncate" style={{ color: 'var(--ink-muted)' }}>
                      {st.primarySourceTitle ?? 'Sola'} · {st.defaultFocusMinutes} phút
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void selectStation(st.slug, true, st)
                      navigate('/studio')
                    }}
                    aria-label={`Nghe thử ${st.name}`}
                    className="charcoal-pill tactile cursor-pointer focus-ring w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="var(--gold-accent)" aria-hidden="true">
                      <polygon points="6 3 20 12 6 21 6 3" />
                    </svg>
                  </button>
                </motion.div>
              ))
            ) : (
              <>
                <div className="bento-card rounded-2xl p-4 h-24 flex items-center text-xs" style={{ color: 'var(--ink-muted)' }}>
                  {isLoading ? 'Đang tải kênh gợi ý...' : 'Mở Phòng nghe để khám phá thêm kênh'}
                </div>
                <div className="bento-card rounded-2xl p-4 h-24 flex items-center text-xs" style={{ color: 'var(--ink-muted)' }}>
                  {isLoading ? 'Đang tải kênh gợi ý...' : 'Tự do phối 3 lớp âm thanh nền'}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Layer 2: 4 Core Bento Capabilities */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {CAPABILITIES.map((item, idx) => (
          <motion.article
            key={item.title}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.08 + staggerDelay(idx), ease: EASE_CALM }}
            className="bento-card bento-interactive rounded-2xl p-4 space-y-2.5"
          >
            <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${item.badgeClass}`} style={item.badgeStyle}>
              {item.icon}
            </span>
            <h2 className="text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>
              {item.title}
            </h2>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
              {item.desc}
            </p>
          </motion.article>
        ))}
      </div>

      {/* Layer 3: Compact Footer Strip */}
      <footer className="sub-tile rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <span style={{ color: 'var(--ink-secondary)' }}>
          Nghe thử ngay không cần tài khoản · Đăng nhập để lưu kênh riêng và nghe tiếp trên thiết bị khác.
        </span>
        <div className="flex items-center gap-4 font-semibold">
          <Link to="/studio" className="focus-ring hover:opacity-80" style={{ color: 'var(--ink-primary)' }}>
            Mở Phòng Nghe
          </Link>
          <Link to="/login" className="focus-ring hover:opacity-80" style={{ color: 'var(--gold-text)' }}>
            Đăng nhập
          </Link>
        </div>
      </footer>
    </section>
  )
}
