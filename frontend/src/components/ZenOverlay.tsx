import { AnimatePresence, motion } from 'motion/react'
import { useAudio } from '../audio/AudioProvider'
import { EASE_CALM, EASE_EXIT } from '../motion/presets'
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

  const heading =
    nowPlayingKind === 'episode' && activeEpisode
      ? activeEpisode.title
      : activeStation?.name ?? 'Sola Studio'

  return (
    <AnimatePresence>
      {isZenOpen && (
        <motion.div
          key="zen-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.34, ease: EASE_CALM } }}
          exit={{ opacity: 0, transition: { duration: 0.22, ease: EASE_EXIT } }}
          className="fixed inset-0 z-50"
          style={{ background: 'var(--shell-bg)' }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="zenHeading"
        >
          <div className="w-full h-full p-6 sm:p-10 flex flex-col justify-between">
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.3, ease: EASE_CALM } }}
              exit={{ opacity: 0, y: -6, transition: { duration: 0.16, ease: EASE_EXIT } }}
              className="max-w-4xl w-full mx-auto flex items-center justify-between"
            >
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
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.38, ease: EASE_CALM } }}
              exit={{ opacity: 0, scale: 0.97, y: 10, transition: { duration: 0.2, ease: EASE_EXIT } }}
              className="max-w-xl w-full mx-auto text-center space-y-5"
            >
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
            </motion.div>

            <p className="text-center text-xs" style={{ color: 'var(--ink-muted)' }}>
              Nhấn Esc để quay lại
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
