import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { getFriendlyErrorMessage, isAbortError } from '../api/errors'
import { fetchDiscoverStations, fetchPublicEpisodes } from '../api/publicApi'
import type { EpisodeResponse, PageResponse, StationSummaryResponse } from '../api/types'
import { useAudio } from '../audio/AudioProvider'
import { EASE_CALM, SPRING_PILL, staggerDelay } from '../motion/presets'
import { formatSeconds, tagLabel } from '../utils/format'

const CATEGORY_OPTIONS = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'LOFI', label: 'Lo-fi Thư giãn' },
  { id: 'FOCUS', label: 'Tập trung sâu' },
  { id: 'PODCAST', label: 'Podcast' },
]

export function DiscoverPage() {
  const navigate = useNavigate()
  const {
    activeStation,
    nowPlayingKind,
    episodeProgress,
    selectStation,
    playEpisode,
    getEpisodePosition,
  } = useAudio()

  const [category, setCategory] = useState<string>('ALL')
  const [searchInput, setSearchInput] = useState<string>('')
  const [debouncedQuery, setDebouncedQuery] = useState<string>('')
  const [stationPage, setStationPage] = useState<number>(0)

  const [stationsData, setStationsData] = useState<PageResponse<StationSummaryResponse> | null>(null)
  const [episodesData, setEpisodesData] = useState<PageResponse<EpisodeResponse> | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [retryTick, setRetryTick] = useState<number>(0)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim())
      setStationPage(0)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    const controller = new AbortController()
    setIsLoading(true)
    setErrorMsg(null)

    Promise.all([
      fetchDiscoverStations(
        { category, q: debouncedQuery, page: stationPage, size: 12 },
        { signal: controller.signal }
      ),
      fetchPublicEpisodes(
        { q: debouncedQuery, page: 0, size: 20 },
        { signal: controller.signal }
      ),
    ])
      .then(([stationsRes, episodesRes]) => {
        if (controller.signal.aborted) return
        setStationsData(stationsRes)
        setEpisodesData(episodesRes)
        setIsLoading(false)
      })
      .catch((err: unknown) => {
        if (isAbortError(err) || controller.signal.aborted) return
        setErrorMsg(getFriendlyErrorMessage(err))
        setIsLoading(false)
      })

    return () => controller.abort()
  }, [category, debouncedQuery, stationPage, retryTick])

  const stations = stationsData?.content ?? []
  const totalStations = stationsData?.totalElements ?? 0
  const totalPages = stationsData?.totalPages ?? 1
  const episodes = episodesData?.content ?? []
  const isPodcastTab = category === 'PODCAST'

  return (
    <section className="pb-24 space-y-4">
      <div className="bento-card rounded-[24px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold" style={{ color: 'var(--ink-primary)' }}>
              Khám phá Kênh Nhạc &amp; Cộng đồng
            </h2>
            <p className="text-xs" style={{ color: 'var(--ink-secondary)' }}>
              Các kênh tuyển chọn sẵn và kênh do cộng đồng chia sẻ
            </p>
          </div>
          <span className="sub-tile rounded-full px-3.5 py-1.5 text-xs font-semibold" style={{ color: 'var(--ink-secondary)' }}>
            {isLoading && !stationsData ? 'Đang tìm...' : `${totalStations} kênh phù hợp`}
          </span>
        </div>

        {/* In-Page Contextual Search & Filter Bar */}
        <div className="sub-tile rounded-2xl p-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          <div
            className="rounded-full px-3.5 h-10 flex items-center gap-2 w-full md:w-72"
            style={{ background: 'var(--card-bg)', border: '1px solid var(--border-soft)' }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--ink-muted)' }} aria-hidden="true">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm kênh nhạc hoặc tập podcast..."
              aria-label="Tìm kênh nhạc hoặc tập podcast"
              className="bg-transparent border-0 outline-none text-xs w-full"
              style={{ color: 'var(--ink-primary)' }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {CATEGORY_OPTIONS.map((cat) => {
              const active = category === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setCategory(cat.id)
                    setStationPage(0)
                  }}
                  className="relative tactile cursor-pointer focus-ring rounded-full px-3.5 h-9 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors"
                  style={{
                    background: active ? 'transparent' : 'var(--card-bg)',
                    border: active ? '1px solid transparent' : '1px solid var(--border-soft)',
                    color: active ? 'var(--ink-on-dark)' : 'var(--ink-secondary)',
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="discover-category-pill"
                      transition={SPRING_PILL}
                      className="absolute inset-0 rounded-full"
                      style={{ background: 'var(--dark-pill)' }}
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-1.5">
                    {active && <span className="w-2 h-2 rounded-full" style={{ background: 'var(--gold-accent)' }} />}
                    {cat.label}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {errorMsg && (
          <div className="sub-tile rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span style={{ color: 'var(--status-err)' }}>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setRetryTick((t) => t + 1)}
              className="charcoal-pill tactile cursor-pointer focus-ring rounded-full px-3.5 py-1.5 font-semibold"
            >
              Thử lại
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoading && stations.length === 0 ? (
            [0, 1, 2].map((skeleton) => (
              <div key={skeleton} className="sub-tile rounded-2xl p-4 h-40 animate-pulse" />
            ))
          ) : stations.length === 0 ? (
            <div className="sub-tile rounded-2xl p-6 text-center text-xs sm:col-span-2 lg:col-span-3" style={{ color: 'var(--ink-muted)' }}>
              Không tìm thấy kênh nào khớp từ khóa hiện tại.
            </div>
          ) : (
            stations.map((st, idx) => {
              const active = nowPlayingKind === 'station' && st.slug === activeStation?.slug
              return (
                <motion.article
                  key={st.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, delay: staggerDelay(idx), ease: EASE_CALM }}
                  className="sub-tile bento-interactive rounded-2xl p-4 flex flex-col justify-between gap-3"
                  style={active ? { borderColor: 'var(--gold-accent)' } : undefined}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="gold-pill rounded-full px-2.5 py-0.5 text-xs font-semibold">
                        {tagLabel(st.moodTag)}
                      </span>
                      <h3 className="text-base font-semibold mt-1.5" style={{ color: 'var(--ink-primary)' }}>
                        {st.name}
                      </h3>
                    </div>
                    <span className="text-xs shrink-0" style={{ color: 'var(--ink-muted)' }}>
                      {st.ownerDisplayName ?? 'Tuyển chọn'}
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                    {st.description ?? 'Kênh âm thanh tập trung.'}
                  </p>

                  <div
                    className="flex items-center justify-between pt-2"
                    style={{ borderTop: '1px solid var(--border-soft)' }}
                  >
                    <span className="text-xs truncate pr-2" style={{ color: 'var(--ink-muted)' }}>
                      {st.primarySourceTitle ?? 'Sola Studio'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void selectStation(st.slug, true, st)
                        navigate('/studio')
                      }}
                      className="charcoal-pill tactile cursor-pointer focus-ring rounded-full px-3.5 py-1 text-xs font-semibold shrink-0"
                    >
                      Nghe
                    </button>
                  </div>
                </motion.article>
              )
            })
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-end gap-2 pt-2 text-xs">
            <button
              type="button"
              disabled={stationPage <= 0}
              onClick={() => setStationPage((p) => Math.max(0, p - 1))}
              className="sub-tile tactile cursor-pointer focus-ring rounded-full px-3.5 py-1.5 font-semibold disabled:opacity-45"
            >
              Trang trước
            </button>
            <span style={{ color: 'var(--ink-muted)' }}>
              Trang {stationPage + 1} / {totalPages}
            </span>
            <button
              type="button"
              disabled={stationsData?.last ?? true}
              onClick={() => setStationPage((p) => p + 1)}
              className="sub-tile tactile cursor-pointer focus-ring rounded-full px-3.5 py-1.5 font-semibold disabled:opacity-45"
            >
              Trang sau
            </button>
          </div>
        )}
      </div>

      {/* Episodes Bento Card */}
      <div
        className="bento-card rounded-[24px] p-5 sm:p-6 space-y-3"
        style={isPodcastTab ? { borderColor: 'var(--gold-accent)' } : undefined}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold" style={{ color: 'var(--ink-primary)' }}>
            Danh sách tập Podcast
          </h2>
          <span
            className="text-xs"
            style={{ color: isPodcastTab ? 'var(--gold-text)' : 'var(--ink-muted)' }}
          >
            {isPodcastTab ? 'Đang làm nổi bật theo chủ đề Podcast' : 'Bấm vào tập bất kỳ để nghe tiếp'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {episodes.length === 0 ? (
            <div className="sub-tile rounded-2xl p-5 text-center text-xs md:col-span-2" style={{ color: 'var(--ink-muted)' }}>
              {isLoading ? 'Đang tải danh sách tập Podcast...' : 'Không tìm thấy tập podcast phù hợp.'}
            </div>
          ) : (
            episodes.map((ep, idx) => {
              const progress = episodeProgress[ep.id]
              const pos = getEpisodePosition(ep.id)
              const statusText =
                progress?.status === 'COMPLETED'
                  ? 'Đã nghe xong'
                  : pos > 0
                    ? 'Nghe tiếp'
                    : 'Bắt đầu nghe'
              return (
                <motion.button
                  key={ep.id}
                  type="button"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, delay: staggerDelay(idx), ease: EASE_CALM }}
                  onClick={() => {
                    playEpisode(ep, true)
                    navigate('/studio')
                  }}
                  className="sub-tile bento-interactive cursor-pointer focus-ring text-left rounded-2xl p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate" style={{ color: 'var(--ink-primary)' }}>
                      {ep.title}
                    </div>
                    <div className="text-xs truncate" style={{ color: 'var(--ink-muted)' }}>
                      {ep.showTitle} · {statusText}
                    </div>
                  </div>
                  <span className="charcoal-pill rounded-full px-2.5 py-1 text-xs font-mono shrink-0">
                    {formatSeconds(pos > 0 ? pos : ep.durationSeconds ?? 0)}
                  </span>
                </motion.button>
              )
            })
          )}
        </div>
      </div>
    </section>
  )
}
