import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { getFriendlyErrorMessage } from '../api/errors'
import {
  loadGuestState,
  patchGuestState,
  recordFocusDay,
  saveEpisodeProgress,
  type EpisodeProgressRecord,
} from '../api/guestStorage'
import {
  fetchAmbientSounds,
  fetchFeaturedStations,
  fetchPublicEpisodes,
  fetchStationBySlug,
} from '../api/publicApi'
import type {
  AmbientSoundResponse,
  EpisodeResponse,
  StationDetailResponse,
  StationSummaryResponse,
} from '../api/types'
import { getTodayIsoDate } from '../utils/format'
import { AmbientSynthesizer } from './ambientSynth'

export type NowPlayingKind = 'station' | 'episode'
export type TimerMode = 'focus' | 'sleep'

export interface AmbientLayerItem {
  code: string
  name: string
  volume: number
}

interface AudioContextValue {
  isLoading: boolean
  loadError: string | null
  reloadInitialData: () => void

  featuredStations: StationSummaryResponse[]
  ambientSounds: AmbientSoundResponse[]
  recentEpisodes: EpisodeResponse[]

  activeStation: StationSummaryResponse | null
  activeStationDetail: StationDetailResponse | null
  activeEpisode: EpisodeResponse | null
  nowPlayingKind: NowPlayingKind
  isPlaying: boolean
  streamHint: string | null

  ambientLayers: AmbientLayerItem[]
  episodeProgress: Record<string, EpisodeProgressRecord>
  focusDays: string[]

  timerMode: TimerMode
  timerDurationMinutes: number
  secondsLeft: number
  timerRunning: boolean

  isZenOpen: boolean
  setZenOpen: (open: boolean) => void

  togglePlay: (force?: boolean) => void
  selectStation: (slug: string, autoplay?: boolean, stationHint?: StationSummaryResponse) => Promise<void>
  selectPreviousStation: () => void
  selectRecommendedStation: () => void
  playEpisode: (episode: EpisodeResponse, autoplay?: boolean) => void
  setAmbientVolume: (code: string, volume: number) => void
  selectTimerPreset: (minutes: number) => void
  toggleTimer: () => void
  startSleepTimer: (minutes?: number) => void
  getEpisodePosition: (episodeId: string) => number
}

const AudioContext = createContext<AudioContextValue | null>(null)

const DEFAULT_AMBIENT_SOUNDS: AmbientSoundResponse[] = [
  { id: 'rain', code: 'RAIN', name: 'Tiếng mưa nhẹ', audioUrl: null },
  { id: 'cafe', code: 'CAFE', name: 'Quán cafe ấm', audioUrl: null },
  { id: 'drone', code: 'DRONE', name: 'Âm nền dịu', audioUrl: null },
]

function isPlayableLiveUrl(url: string | null | undefined, sourceType?: string): boolean {
  if (!url) return false
  if (sourceType === 'PODCAST_RSS') return false
  if (/\.example\b/i.test(url)) return false
  if (/\.xml(\?|$)/i.test(url) || /\/rss(\/|\?|$)/i.test(url)) return false
  return /^https?:\/\//i.test(url)
}

export function AudioProvider({ children }: { children: ReactNode }) {
  const initialGuest = useMemo(() => loadGuestState(), [])

  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadNonce, setReloadNonce] = useState(0)

  const [featuredStations, setFeaturedStations] = useState<StationSummaryResponse[]>([])
  const [ambientSounds, setAmbientSounds] = useState<AmbientSoundResponse[]>(DEFAULT_AMBIENT_SOUNDS)
  const [recentEpisodes, setRecentEpisodes] = useState<EpisodeResponse[]>([])

  const [activeStation, setActiveStation] = useState<StationSummaryResponse | null>(null)
  const [activeStationDetail, setActiveStationDetail] = useState<StationDetailResponse | null>(null)
  const [activeEpisode, setActiveEpisode] = useState<EpisodeResponse | null>(null)
  const [nowPlayingKind, setNowPlayingKind] = useState<NowPlayingKind>('station')
  const [isPlaying, setIsPlaying] = useState(false)
  const [streamHint, setStreamHint] = useState<string | null>(null)

  const [ambientVolumes, setAmbientVolumes] = useState<Record<string, number>>(
    () => initialGuest.ambientVolumes
  )
  const [episodeProgress, setEpisodeProgress] = useState<Record<string, EpisodeProgressRecord>>(
    () => initialGuest.episodeProgress
  )
  const [focusDays, setFocusDays] = useState<string[]>(() => initialGuest.focusDays)

  const [timerMode, setTimerMode] = useState<TimerMode>('focus')
  const [timerDurationMinutes, setTimerDurationMinutes] = useState<number>(25)
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60)
  const [timerRunning, setTimerRunning] = useState<boolean>(false)
  const [isZenOpen, setZenOpen] = useState<boolean>(false)

  const audioRef = useRef<HTMLAudioElement | null>(null)
  const synthRef = useRef<AmbientSynthesizer | null>(null)
  const lastSavedTickRef = useRef<number>(0)

  if (!synthRef.current) {
    synthRef.current = new AmbientSynthesizer()
  }

  // Create persistent HTML5 <audio> element once
  useEffect(() => {
    const audio = new Audio()
    audio.preload = 'none'
    audioRef.current = audio

    return () => {
      audio.pause()
      audio.src = ''
      audioRef.current = null
      synthRef.current?.dispose()
    }
  }, [])

  const applyStationMixToState = useCallback(
    (station: StationSummaryResponse, preserveSavedIfMatch: boolean) => {
      const saved = loadGuestState()
      const useSaved =
        preserveSavedIfMatch &&
        saved.activeStationSlug === station.slug &&
        Object.keys(saved.ambientVolumes).length > 0

      if (useSaved) {
        setAmbientVolumes(saved.ambientVolumes)
      } else {
        const nextVolumes: Record<string, number> = {}
        for (const layer of station.ambientLayers) {
          nextVolumes[layer.code] = layer.volumePercent
        }
        setAmbientVolumes(nextVolumes)
        patchGuestState({ activeStationSlug: station.slug, ambientVolumes: nextVolumes })
      }
      setTimerDurationMinutes(station.defaultFocusMinutes || 25)
      setTimerMode('focus')
      setTimerRunning(false)
      setSecondsLeft((station.defaultFocusMinutes || 25) * 60)
    },
    []
  )

  // Load initial public data from Backend
  useEffect(() => {
    const controller = new AbortController()
    setIsLoading(true)
    setLoadError(null)

    Promise.all([
      fetchAmbientSounds({ signal: controller.signal }),
      fetchFeaturedStations({ signal: controller.signal }),
      fetchPublicEpisodes({ page: 0, size: 4 }, { signal: controller.signal }),
    ])
      .then(async ([sounds, featured, episodesPage]) => {
        if (controller.signal.aborted) return
        if (sounds.length > 0) {
          setAmbientSounds(sounds)
        }
        setFeaturedStations(featured)
        setRecentEpisodes(episodesPage.content)

        const savedSlug = loadGuestState().activeStationSlug
        const initialStation =
          featured.find((s) => s.slug === savedSlug) ?? featured[0] ?? null

        if (initialStation) {
          setActiveStation(initialStation)
          applyStationMixToState(initialStation, true)
          try {
            const detail = await fetchStationBySlug(initialStation.slug, {
              signal: controller.signal,
            })
            if (!controller.signal.aborted) {
              setActiveStationDetail(detail)
            }
          } catch {
            // Keep summary info if detail fetch fails
          }
        } else if (savedSlug) {
          try {
            const detail = await fetchStationBySlug(savedSlug, { signal: controller.signal })
            if (!controller.signal.aborted) {
              setActiveStation(detail)
              setActiveStationDetail(detail)
              applyStationMixToState(detail, true)
            }
          } catch {
            // Ignore missing saved slug
          }
        }
        setIsLoading(false)
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        setLoadError(getFriendlyErrorMessage(err))
        setIsLoading(false)
      })

    return () => controller.abort()
  }, [reloadNonce, applyStationMixToState])

  const reloadInitialData = useCallback(() => {
    setReloadNonce((n) => n + 1)
  }, [])

  // Synchronize HTML5 Audio + Web Audio Ambient Synth whenever playback state changes
  const fadeFactor =
    timerMode === 'sleep' && timerRunning && secondsLeft <= 15
      ? Math.max(0, secondsLeft / 15)
      : 1

  useEffect(() => {
    void synthRef.current?.sync(isPlaying, fadeFactor, ambientVolumes)
  }, [isPlaying, fadeFactor, ambientVolumes])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.volume = Math.max(0, Math.min(1, 0.8 * fadeFactor))
  }, [fadeFactor])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    if (!isPlaying) {
      audio.pause()
      return
    }

    if (nowPlayingKind === 'station') {
      const primarySource = activeStationDetail?.sources?.[0]
      const url = primarySource?.sourceUrl
      if (isPlayableLiveUrl(url, primarySource?.sourceType)) {
        if (audio.src !== url) {
          audio.src = url!
        }
        setStreamHint('Đang phát trực tiếp')
        audio.play().catch(() => {
          setStreamHint('Đang phát âm thanh nền thư giãn')
        })
      } else {
        audio.pause()
        audio.removeAttribute('src')
        setStreamHint('Đang phát âm thanh nền thư giãn')
      }
      return
    }

    if (nowPlayingKind === 'episode' && activeEpisode) {
      const url = activeEpisode.audioUrl
      if (isPlayableLiveUrl(url)) {
        if (audio.src !== url) {
          audio.src = url
          const savedPos = episodeProgress[activeEpisode.id]?.positionSeconds ?? 0
          if (savedPos > 0) {
            audio.currentTime = savedPos
          }
        }
        setStreamHint('Đang phát tập Podcast')
        audio.play().catch(() => {
          setStreamHint('Đang nghe Podcast cùng âm thanh nền')
        })
      } else {
        audio.pause()
        audio.removeAttribute('src')
        setStreamHint('Đang nghe Podcast cùng âm thanh nền')
      }
    }
  }, [isPlaying, nowPlayingKind, activeStationDetail, activeEpisode])

  // Track episode progress (both real <audio> and simulated fallback for .example URLs)
  useEffect(() => {
    if (!isPlaying || nowPlayingKind !== 'episode' || !activeEpisode) return

    const episodeId = activeEpisode.id
    const duration = activeEpisode.durationSeconds ?? 1200

    const interval = window.setInterval(() => {
      const audio = audioRef.current
      let nextPos: number

      if (audio && audio.src && !audio.paused && !Number.isNaN(audio.currentTime)) {
        nextPos = Math.floor(audio.currentTime)
      } else {
        const current = episodeProgress[episodeId]?.positionSeconds ?? 0
        nextPos = current + 1 >= duration ? duration : current + 1
      }

      setEpisodeProgress((prev) => {
        const safeDur = Math.max(duration, 1)
        const clamped = Math.max(0, Math.min(nextPos, safeDur))
        const status = clamped >= safeDur - 5 ? 'COMPLETED' : 'IN_PROGRESS'
        return {
          ...prev,
          [episodeId]: {
            positionSeconds: clamped,
            durationSeconds: safeDur,
            status,
            updatedAt: new Date().toISOString(),
          },
        }
      })

      lastSavedTickRef.current += 1
      if (lastSavedTickRef.current >= 10) {
        lastSavedTickRef.current = 0
        saveEpisodeProgress(episodeId, nextPos, duration)
      }
    }, 1000)

    return () => {
      window.clearInterval(interval)
      const currentPos = episodeProgress[episodeId]?.positionSeconds ?? 0
      saveEpisodeProgress(episodeId, currentPos, duration)
    }
  }, [isPlaying, nowPlayingKind, activeEpisode])

  // Countdown timer for focus & sleep fade-out
  useEffect(() => {
    if (!timerRunning) return

    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval)
          setTimerRunning(false)
          if (timerMode === 'sleep') {
            setIsPlaying(false)
          } else {
            const updatedDays = recordFocusDay(getTodayIsoDate())
            setFocusDays(updatedDays)
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => window.clearInterval(interval)
  }, [timerRunning, timerMode])

  // Close Zen mode on Escape key
  useEffect(() => {
    if (!isZenOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setZenOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isZenOpen])

  const togglePlay = useCallback((force?: boolean) => {
    setIsPlaying((prev) => (typeof force === 'boolean' ? force : !prev))
  }, [])

  const selectStation = useCallback(
    async (slug: string, autoplay = true, stationHint?: StationSummaryResponse) => {
      setNowPlayingKind('station')
      const matched =
        stationHint ?? featuredStations.find((s) => s.slug === slug) ?? null
      if (matched) {
        setActiveStation(matched)
        applyStationMixToState(matched, false)
      }

      if (autoplay) {
        setIsPlaying(true)
      }

      try {
        const detail = await fetchStationBySlug(slug)
        setActiveStation(detail)
        setActiveStationDetail(detail)
        if (!matched) {
          applyStationMixToState(detail, false)
        }
      } catch (err) {
        setLoadError(getFriendlyErrorMessage(err))
      }
    },
    [featuredStations, applyStationMixToState]
  )

  const selectPreviousStation = useCallback(() => {
    if (featuredStations.length === 0) return
    const idx = featuredStations.findIndex((s) => s.slug === activeStation?.slug)
    const prevIdx = idx <= 0 ? featuredStations.length - 1 : idx - 1
    void selectStation(featuredStations[prevIdx].slug, true, featuredStations[prevIdx])
  }, [featuredStations, activeStation, selectStation])

  const selectRecommendedStation = useCallback(() => {
    if (featuredStations.length === 0) return
    const candidates = featuredStations.filter((s) => s.slug !== activeStation?.slug)
    const pool = candidates.length > 0 ? candidates : featuredStations
    const picked = pool[Math.floor(Math.random() * pool.length)]
    void selectStation(picked.slug, true, picked)
  }, [featuredStations, activeStation, selectStation])

  const playEpisode = useCallback((episode: EpisodeResponse, autoplay = true) => {
    setActiveEpisode(episode)
    setNowPlayingKind('episode')
    setRecentEpisodes((prev) => {
      const exists = prev.some((e) => e.id === episode.id)
      return exists ? prev : [episode, ...prev]
    })
    if (autoplay) {
      setIsPlaying(true)
    }
  }, [])

  const setAmbientVolume = useCallback((code: string, volume: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(volume)))
    setAmbientVolumes((prev) => {
      const next = { ...prev, [code]: clamped }
      patchGuestState({ ambientVolumes: next })
      return next
    })
  }, [])

  const selectTimerPreset = useCallback((minutes: number) => {
    setTimerRunning(false)
    setTimerMode('focus')
    setTimerDurationMinutes(minutes)
    setSecondsLeft(minutes * 60)
  }, [])

  const toggleTimer = useCallback(() => {
    setTimerRunning((prev) => {
      if (!prev && secondsLeft <= 0) {
        setSecondsLeft(timerDurationMinutes * 60)
      }
      return !prev
    })
  }, [secondsLeft, timerDurationMinutes])

  const startSleepTimer = useCallback((minutes = 30) => {
    setTimerMode('sleep')
    setTimerDurationMinutes(minutes)
    setSecondsLeft(minutes * 60)
    setTimerRunning(true)
    setIsPlaying(true)
  }, [])

  const getEpisodePosition = useCallback(
    (episodeId: string) => episodeProgress[episodeId]?.positionSeconds ?? 0,
    [episodeProgress]
  )

  const ambientLayers: AmbientLayerItem[] = useMemo(
    () =>
      ambientSounds.map((sound) => ({
        code: sound.code,
        name: sound.name,
        volume: ambientVolumes[sound.code] ?? 25,
      })),
    [ambientSounds, ambientVolumes]
  )

  const value: AudioContextValue = {
    isLoading,
    loadError,
    reloadInitialData,
    featuredStations,
    ambientSounds,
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
    isZenOpen,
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
  }

  return <AudioContext.Provider value={value}>{children}</AudioContext.Provider>
}

export function useAudio(): AudioContextValue {
  const ctx = useContext(AudioContext)
  if (!ctx) {
    throw new Error('useAudio must be used inside AudioProvider')
  }
  return ctx
}
