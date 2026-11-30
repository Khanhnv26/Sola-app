import { AnimatePresence, motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useAudio } from '../audio/AudioProvider'
import { useAuth } from '../auth/AuthContext'
import { WaveCanvas } from '../components/WaveCanvas'
import { EASE_CALM, EASE_EXIT, SPRING_PILL } from '../motion/presets'
import { formatSeconds, getHealthDisplay, getTodayIsoDate, tagLabel } from '../utils/format'

const WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

function getCurrentWeekCalendar() {
  const now = new Date()
  const dayOfWeek = now.getDay()
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
  const monday = new Date(now)
  monday.setDate(now.getDate() + diffToMonday)

  const todayIso = getTodayIsoDate()
  const days = WEEKDAY_LABELS.map((label, idx) => {
    const d = new Date(monday)
    d.setDate(monday.getDate() + idx)
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    return {
      label,
      dayNumber: d.getDate(),
      iso,
      isToday: iso === todayIso,
    }
  })

  const monthTitle = `Tháng ${now.getMonth() + 1}, ${now.getFullYear()}`
  return { monthTitle, days }
}

export function StudioPage() {
  const { displayName } = useAuth()
  const {
    isLoading,
    loadError,
    reloadInitialData,
    featuredStations,
    recentEpisodes,
    activeStation,
    activeStationDetail,
    activeEpisode,
    nowPlayingKind,
    isPlaying,
    streamHint,
    ambientLayers,
    episodeProgress,
    focusDays,
    timerMode,
    timerDurationMinutes,
    secondsLeft,
    timerRunning,
    setZenOpen,
    togglePlay,
    selectStation,
    selectPreviousStation,
    selectRecommendedStation,
    playEpisode,
    setAmbientVolume,
    selectTimerPreset,
    toggleTimer,
    startSleepTimer,
    getEpisodePosition,
  } = useAudio()

  const [boardMode, setBoardMode] = useState<'stations' | 'queue'>('stations')
  const weekCalendar = useMemo(() => getCurrentWeekCalendar(), [])

  const isEp = nowPlayingKind === 'episode' && Boolean(activeEpisode)
  const nowTitle = isEp ? activeEpisode!.title : activeStation?.name ?? 'Solar Morning'
  const nowSub = isEp
    ? `${activeEpisode!.showTitle} · Nghe tiếp ${formatSeconds(getEpisodePosition(activeEpisode!.id))}`
    : activeStation?.primarySourceTitle ?? 'Sola Live'
  const nowDesc = isEp
    ? `Đang phát tập Podcast từ ${activeEpisode!.showTitle}`
    : activeStation?.description ?? 'Không gian tập trung cùng âm thanh dịu nhẹ.'

  const bottomEpisodes = recentEpisodes.slice(0, 2)
  const sleepMinutes = activeStationDetail?.defaultSleepMinutes ?? 30
  const stationHealth = getHealthDisplay(
    isEp ? 'HEALTHY' : activeStationDetail?.sources?.[0]?.healthStatus
  )

  return (
    <section className="min-h-[calc(100dvh-100px)] flex flex-col gap-4 pb-6">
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

      {/* Row 1: Studio Hero Player + Week Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <article className="bento-card rounded-[24px] p-5 lg:col-span-8 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-semibold tracking-tight" style={{ color: 'var(--ink-primary)' }}>
                Xin chào, {displayName}
              </h2>
              <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
                Hôm nay bạn muốn tập trung cùng kênh nào?
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={recentEpisodes.length === 0}
                onClick={() => {
                  const first = recentEpisodes[0]
                  if (first) playEpisode(first, true)
                }}
                className="sub-tile tactile cursor-pointer focus-ring rounded-full px-3.5 py-1.5 text-xs font-medium disabled:opacity-50"
                style={{ color: 'var(--ink-primary)' }}
              >
                Nghe tiếp tập cũ
              </button>
              <button
                type="button"
                onClick={() => {
                  selectTimerPreset(25)
                  if (!timerRunning) toggleTimer()
                  togglePlay(true)
                }}
                className="sub-tile tactile cursor-pointer focus-ring rounded-full px-3.5 py-1.5 text-xs font-medium"
                style={{ color: 'var(--ink-primary)' }}
              >
                + Tập trung 25p
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-stretch">
            <div className="sub-tile rounded-2xl p-3 md:col-span-8 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-11 h-11 rounded-xl shrink-0 flex items-center justify-center"
                  style={{ background: 'linear-gradient(135deg, #1E1F24, #3B3D47)', color: 'var(--gold-accent)' }}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M9 18V5l12-2v13" />
                    <circle cx="6" cy="18" r="3" />
                    <circle cx="18" cy="16" r="3" />
                  </svg>
                </div>
                <motion.div
                  key={nowTitle}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, ease: EASE_CALM }}
                  className="min-w-0"
                >
                  <div className="text-xs sm:text-sm font-semibold truncate" style={{ color: 'var(--ink-primary)' }}>
                    {nowTitle}
                  </div>
                  <div className="text-xs truncate" style={{ color: 'var(--ink-muted)' }}>
                    {isPlaying && streamHint ? `${nowSub} · ${streamHint}` : nowSub}
                  </div>
                </motion.div>
              </div>

              <WaveCanvas isPlaying={isPlaying} bars={28} className="hidden sm:block w-28 md:w-36 h-8 shrink-0" ariaLabel="Sóng âm" />

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--ink-secondary)' }}>
                  {formatSeconds(secondsLeft)}
                </span>
                <button
                  type="button"
                  onClick={() => togglePlay()}
                  aria-label={isPlaying ? 'Tạm dừng' : 'Phát'}
                  className="charcoal-pill tactile cursor-pointer focus-ring w-9 h-9 rounded-full flex items-center justify-center"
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
              </div>
            </div>

            <button
              type="button"
              onClick={selectPreviousStation}
              className="sub-tile bento-interactive cursor-pointer focus-ring rounded-2xl p-3 md:col-span-2 flex flex-col items-center justify-center gap-1"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" style={{ color: 'var(--ink-primary)' }} aria-hidden="true">
                <polygon points="11 19 2 12 11 5 11 19" />
                <polygon points="22 19 13 12 22 5 22 19" />
              </svg>
              <span className="text-xs font-medium" style={{ color: 'var(--ink-secondary)' }}>
                Kênh trước
              </span>
            </button>

            <button
              type="button"
              onClick={selectRecommendedStation}
              className="sub-tile bento-interactive cursor-pointer focus-ring rounded-2xl p-3 md:col-span-2 flex flex-col items-center justify-center gap-1"
            >
              <span className="w-4 h-4 rounded-full gold-pill inline-block" />
              <span className="text-xs font-medium" style={{ color: 'var(--ink-secondary)' }}>
                Đổi gợi ý
              </span>
            </button>
          </div>
        </article>

        <article className="bento-card rounded-[24px] p-5 lg:col-span-4 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>
              {weekCalendar.monthTitle}
            </h2>
            <span
              className="text-xs font-semibold px-2 py-0.5 rounded-full"
              style={{ background: 'var(--gold-soft-bg)', color: 'var(--gold-text)' }}
            >
              {focusDays.length > 0 ? `${focusDays.length} ngày tập trung` : 'Mới bắt đầu'}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {weekCalendar.days.map((item) => {
              const done = focusDays.includes(item.iso)
              return (
                <div key={item.iso} className="flex flex-col items-center gap-1">
                  <span className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                    {item.label}
                  </span>
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition-colors ${
                      item.isToday ? 'gold-pill' : ''
                    }`}
                    style={
                      item.isToday
                        ? undefined
                        : done
                          ? { background: 'var(--subcard-bg)', color: 'var(--ink-primary)' }
                          : { color: 'var(--ink-muted)' }
                    }
                  >
                    {item.dayNumber}
                  </span>
                </div>
              )
            })}
          </div>

          <div className="sub-tile rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ background: 'var(--gold-accent)' }} />
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate" style={{ color: 'var(--ink-primary)' }}>
                  {timerMode === 'sleep' ? 'Hẹn tắt êm' : 'Giờ tập trung'}
                </div>
                <div className="text-xs font-mono" style={{ color: 'var(--ink-muted)' }}>
                  {formatSeconds(secondsLeft)} · {timerRunning ? 'Đang đếm' : 'Sẵn sàng'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleTimer}
              className="gold-pill tactile cursor-pointer focus-ring rounded-full px-3 py-1 text-xs font-semibold shrink-0"
            >
              {timerRunning ? 'Tạm dừng' : secondsLeft < timerDurationMinutes * 60 ? 'Tiếp tục' : 'Đếm giờ'}
            </button>
          </div>
        </article>
      </div>

      {/* Row 2: Spotlight + Ambient Mixer + Recent Episodes + Right Station Board */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 flex flex-col gap-4">
          <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
            <article className="bento-card rounded-[24px] p-5 md:col-span-7 flex flex-col gap-4">
              <div className="flex items-start justify-between gap-2">
                <motion.div
                  key={nowTitle}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, ease: EASE_CALM }}
                  className="min-w-0"
                >
                  <h2 className="text-base font-semibold truncate" style={{ color: 'var(--ink-primary)' }}>
                    {nowTitle}
                  </h2>
                  <p className="text-xs line-clamp-2" style={{ color: 'var(--ink-muted)' }}>
                    {nowDesc}
                  </p>
                </motion.div>

                <div className="sub-tile rounded-full p-0.5 flex items-center gap-0.5 shrink-0">
                  {[25, 50].map((mins) => {
                    const active = timerMode === 'focus' && timerDurationMinutes === mins
                    return (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => selectTimerPreset(mins)}
                        className="relative cursor-pointer focus-ring rounded-full px-2.5 py-1 text-xs font-semibold transition-colors"
                        style={{
                          color: active ? 'var(--ink-on-dark)' : 'var(--ink-secondary)',
                        }}
                      >
                        {active && (
                          <motion.span
                            layoutId="studio-timer-pill"
                            transition={SPRING_PILL}
                            className="absolute inset-0 rounded-full"
                            style={{ background: 'var(--dark-pill)' }}
                          />
                        )}
                        <span className="relative z-10">{mins}p</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-stretch">
                <div
                  className="sm:col-span-7 rounded-2xl p-4 min-h-[156px] flex flex-col justify-between relative overflow-hidden"
                  style={{
                    background: 'linear-gradient(135deg, #1E1F24 0%, #2C2F3A 60%, #4A3D17 100%)',
                    color: '#FFFFFF',
                  }}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full"
                      style={{ background: 'rgba(255,255,255,0.14)' }}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full transition-colors"
                        style={{ background: isPlaying ? '#10B981' : '#FACC15' }}
                      />
                      {isPlaying ? 'ĐANG PHÁT' : 'SẴN SÀNG'}
                    </span>
                    <span className="opacity-80">{stationHealth.label}</span>
                  </div>
                  <WaveCanvas isPlaying={isPlaying} bars={36} forceGold className="w-full h-16 block" ariaLabel="Sóng âm đài phát" />
                </div>

                <div className="sm:col-span-5 flex flex-col justify-center gap-2.5">
                  <div>
                    <div className="text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>
                      Thời gian còn lại
                    </div>
                    <div className="text-2xl font-semibold font-mono tabular-nums" style={{ color: 'var(--ink-primary)' }}>
                      {formatSeconds(secondsLeft)}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                      {ambientLayers.length} lớp âm thanh nền
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setZenOpen(true)}
                    className="sub-tile tactile cursor-pointer focus-ring rounded-xl px-3 py-2 text-xs font-medium text-left hover:opacity-85"
                    style={{ color: 'var(--ink-primary)' }}
                  >
                    Chế độ tĩnh lặng
                  </button>
                  <button
                    type="button"
                    onClick={() => startSleepTimer(sleepMinutes)}
                    className="sub-tile tactile cursor-pointer focus-ring rounded-xl px-3 py-2 text-xs font-medium text-left hover:opacity-85"
                    style={{ color: 'var(--ink-primary)' }}
                  >
                    Hẹn tắt êm ({sleepMinutes}p)
                  </button>
                </div>
              </div>
            </article>

            {/* 3 Ambient Sliders */}
            <div className="md:col-span-5 flex flex-col gap-3">
              {ambientLayers.map((layer, idx) => {
                const isPrimary = idx === 0
                return (
                  <div
                    key={layer.code}
                    className="bento-card rounded-2xl p-3.5 flex-1 flex flex-col justify-center space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-9 h-9 rounded-xl shrink-0 flex items-center justify-center ${
                            isPrimary ? 'charcoal-pill' : 'sub-tile'
                          }`}
                          style={isPrimary ? { color: 'var(--gold-accent)' } : { color: 'var(--ink-primary)' }}
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                            <path d="M12 2v20M6 7v10M18 7v10" />
                          </svg>
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate" style={{ color: 'var(--ink-primary)' }}>
                            {layer.name}
                          </div>
                          <div className="text-xs font-mono" style={{ color: 'var(--ink-muted)' }}>
                            {layer.volume}%
                          </div>
                        </div>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={layer.volume}
                      onChange={(e) => setAmbientVolume(layer.code, Number(e.target.value))}
                      aria-label={layer.name}
                      className="mini-range w-full"
                    />
                  </div>
                )
              })}
            </div>
          </div>

          {/* 2 Recent Episodes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bottomEpisodes.length > 0 ? (
              bottomEpisodes.map((ep) => {
                const progress = episodeProgress[ep.id]
                const pos = progress?.positionSeconds ?? 0
                const dur = ep.durationSeconds ?? progress?.durationSeconds ?? 1200
                const pct = Math.min(100, Math.round((pos / Math.max(dur, 1)) * 100))
                const active = nowPlayingKind === 'episode' && activeEpisode?.id === ep.id
                const statusLabel =
                  progress?.status === 'COMPLETED'
                    ? 'Đã nghe xong'
                    : pos > 0
                      ? 'Đang nghe dở'
                      : 'Sẵn sàng nghe'

                return (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => playEpisode(ep, true)}
                    className="bento-card bento-interactive cursor-pointer focus-ring rounded-[22px] p-4 flex items-center justify-between gap-3 text-left"
                    style={active ? { borderColor: 'var(--gold-accent)' } : undefined}
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="text-sm font-semibold truncate" style={{ color: 'var(--ink-primary)' }}>
                        {ep.title}
                      </div>
                      <div className="text-xs truncate" style={{ color: 'var(--ink-muted)' }}>
                        {ep.showTitle} · {formatSeconds(pos)}
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <span className="charcoal-pill rounded-full px-2.5 py-0.5 text-xs font-mono font-semibold">
                          {pct}%
                        </span>
                        <span className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                          {statusLabel}
                        </span>
                      </div>
                    </div>
                    <div
                      className="w-16 h-16 rounded-2xl shrink-0 flex items-center justify-center"
                      style={{
                        background: 'linear-gradient(135deg, var(--subcard-bg), var(--gold-soft-bg))',
                        color: 'var(--gold-text)',
                      }}
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <polygon points="6 3 20 12 6 21 6 3" />
                      </svg>
                    </div>
                  </button>
                )
              })
            ) : (
              <div className="bento-card rounded-[22px] p-4 md:col-span-2 text-xs text-center" style={{ color: 'var(--ink-muted)' }}>
                {isLoading ? 'Đang tải các tập Podcast...' : 'Chưa có tập Podcast nào.'}
              </div>
            )}
          </div>
        </div>

        {/* Right 4 Cols: Quick Station / Episode List */}
        <article className="bento-card rounded-[24px] p-5 lg:col-span-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold" style={{ color: 'var(--ink-primary)' }}>
              Danh sách kênh
            </h2>
            <select
              value={boardMode}
              onChange={(e) => setBoardMode(e.target.value as 'stations' | 'queue')}
              aria-label="Lọc danh sách đài"
              className="sub-tile focus-ring rounded-full px-3 py-1 text-xs font-medium cursor-pointer"
              style={{ color: 'var(--ink-primary)' }}
            >
              <option value="stations">Kênh nhạc nền</option>
              <option value="queue">Tập Podcast</option>
            </select>
          </div>

          <div className="flex-1 lg:max-h-[325px] overflow-y-auto pr-1">
            <AnimatePresence mode="wait">
              {boardMode === 'queue' ? (
                <motion.div
                  key="board-queue"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: 0.2, ease: EASE_CALM } }}
                  exit={{ opacity: 0, y: -4, transition: { duration: 0.14, ease: EASE_EXIT } }}
                  className="space-y-2.5"
                >
                  {recentEpisodes.length > 0 ? (
                    recentEpisodes.map((ep) => {
                      const active = nowPlayingKind === 'episode' && activeEpisode?.id === ep.id
                      const pos = getEpisodePosition(ep.id)
                      const dur = ep.durationSeconds ?? 0
                      return (
                        <button
                          key={ep.id}
                          type="button"
                          onClick={() => playEpisode(ep, true)}
                          className="sub-tile bento-interactive cursor-pointer focus-ring w-full text-left rounded-2xl p-3.5 space-y-2 block"
                          style={active ? { borderColor: 'var(--gold-accent)' } : undefined}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold truncate" style={{ color: 'var(--ink-primary)' }}>
                              {ep.title}
                            </span>
                            <span className="gold-pill rounded-full px-2.5 py-0.5 text-xs font-semibold shrink-0">
                              Podcast
                            </span>
                          </div>
                          <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
                            {ep.showTitle} · {formatSeconds(pos)} / {formatSeconds(dur)}
                          </p>
                        </button>
                      )
                    })
                  ) : (
                    <div className="sub-tile rounded-2xl p-4 text-xs text-center" style={{ color: 'var(--ink-muted)' }}>
                      Chưa có tập Podcast.
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="board-stations"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: 0.2, ease: EASE_CALM } }}
                  exit={{ opacity: 0, y: -4, transition: { duration: 0.14, ease: EASE_EXIT } }}
                  className="space-y-2.5"
                >
                  {featuredStations.length > 0 ? (
                    featuredStations.map((st) => {
                      const active = nowPlayingKind === 'station' && activeStation?.slug === st.slug
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => void selectStation(st.slug, true, st)}
                          className="sub-tile bento-interactive cursor-pointer focus-ring w-full text-left rounded-2xl p-3.5 space-y-2 block"
                          style={active ? { borderColor: 'var(--gold-accent)' } : undefined}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold truncate" style={{ color: 'var(--ink-primary)' }}>
                              {st.name}
                            </span>
                            <span className="gold-pill rounded-full px-2.5 py-0.5 text-xs font-semibold shrink-0">
                              {tagLabel(st.moodTag)}
                            </span>
                          </div>
                          {st.description && (
                            <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                              {st.description}
                            </p>
                          )}
                          <div className="flex items-center justify-between text-xs pt-1" style={{ color: 'var(--ink-muted)' }}>
                            <span>Nhịp {st.defaultFocusMinutes} phút</span>
                            <span>{st.primarySourceTitle ?? 'Sola'}</span>
                          </div>
                        </button>
                      )
                    })
                  ) : (
                    <div className="sub-tile rounded-2xl p-4 text-xs text-center" style={{ color: 'var(--ink-muted)' }}>
                      {isLoading ? 'Đang tải danh sách kênh...' : 'Không tìm thấy kênh phù hợp.'}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="pt-2 flex items-center justify-between text-xs" style={{ borderTop: '1px solid var(--border-soft)' }}>
            <span style={{ color: 'var(--ink-muted)' }}>Chọn nhanh trong Phòng nghe</span>
            <Link to="/discover" className="focus-ring font-semibold hover:opacity-80" style={{ color: 'var(--gold-text)' }}>
              Xem tất cả
            </Link>
          </div>
        </article>
      </div>
    </section>
  )
}
