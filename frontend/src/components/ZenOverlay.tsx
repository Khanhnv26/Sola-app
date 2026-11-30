import { useAudio } from '../audio/AudioProvider'
import { formatSeconds } from '../utils/format'
import { WaveCanvas } from './WaveCanvas'

export function ZenOverlay() {
  const {
    isZenOpen,
    setZenOpen,
    activeStation,
    activeEpisode,
    nowPlayingKind,
    secondsLeft,
    isPlaying,
    togglePlay,
    timerRunning,
    toggleTimer,
  } = useAudio()

  if (!isZenOpen) return null

  const heading =
    nowPlayingKind === 'episode' && activeEpisode
      ? activeEpisode.title
      : activeStation?.name ?? 'Sola Studio'

  return (
    <div
      className="fixed inset-0 z-50"
      style={{ background: 'var(--shell-bg)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="zenHeading"
    >
      <div className="w-full h-full p-6 sm:p-10 flex flex-col justify-between">
        <div className="max-w-4xl w-full mx-auto flex items-center justify-between">
          <span className="liquid-chrome rounded-full px-4 py-1.5 text-xs font-semibold" style={{ color: 'var(--ink-primary)' }}>
            Chế độ tĩnh lặng
          </span>
          <button
            type="button"
            onClick={() => setZenOpen(false)}
            className="liquid-chrome tactile cursor-pointer focus-ring rounded-full px-4 py-2 text-xs font-medium"
            style={{ color: 'var(--ink-primary)' }}
          >
            Thoát (Esc)
          </button>
        </div>

        <div className="max-w-xl w-full mx-auto text-center space-y-5">
          <h2 id="zenHeading" className="text-3xl sm:text-5xl font-semibold tracking-tight" style={{ color: 'var(--ink-primary)' }}>
            {heading}
          </h2>
          <div className="text-6xl sm:text-7xl font-semibold font-mono tabular-nums" style={{ color: 'var(--ink-primary)' }}>
            {formatSeconds(secondsLeft)}
          </div>
          <div className="bento-card rounded-[24px] p-4">
            <WaveCanvas isPlaying={isPlaying} bars={42} forceGold className="w-full h-24 block" ariaLabel="Sóng âm Zen" />
          </div>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => togglePlay()}
              className="charcoal-pill tactile cursor-pointer focus-ring rounded-full px-6 py-3 text-sm font-semibold"
            >
              {isPlaying ? 'Tạm dừng' : 'Phát'}
            </button>
            <button
              type="button"
              onClick={toggleTimer}
              className="gold-pill tactile cursor-pointer focus-ring rounded-full px-6 py-3 text-sm font-semibold"
            >
              {timerRunning ? 'Tạm dừng đếm' : 'Bắt đầu đếm'}
            </button>
          </div>
        </div>

        <p className="text-center text-xs" style={{ color: 'var(--ink-muted)' }}>
          Nhấn Esc để quay lại
        </p>
      </div>
    </div>
  )
}
