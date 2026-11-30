export type ThemeMode = 'light' | 'dark'

export interface EpisodeProgressRecord {
  positionSeconds: number
  durationSeconds: number
  status: 'IN_PROGRESS' | 'COMPLETED'
  updatedAt: string
}

export interface GuestStorageState {
  theme: ThemeMode
  activeStationSlug: string | null
  ambientVolumes: Record<string, number>
  episodeProgress: Record<string, EpisodeProgressRecord>
  focusDays: string[]
}

const STORAGE_KEY = 'sola_guest_v1'

const DEFAULT_STATE: GuestStorageState = {
  theme: 'light',
  activeStationSlug: null,
  ambientVolumes: {},
  episodeProgress: {},
  focusDays: [],
}

export function loadGuestState(): GuestStorageState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_STATE }
    const parsed = JSON.parse(raw) as Partial<GuestStorageState>
    return {
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      activeStationSlug: typeof parsed.activeStationSlug === 'string' ? parsed.activeStationSlug : null,
      ambientVolumes: parsed.ambientVolumes && typeof parsed.ambientVolumes === 'object' ? parsed.ambientVolumes : {},
      episodeProgress: parsed.episodeProgress && typeof parsed.episodeProgress === 'object' ? parsed.episodeProgress : {},
      focusDays: Array.isArray(parsed.focusDays) ? parsed.focusDays : [],
    }
  } catch {
    return { ...DEFAULT_STATE }
  }
}

export function patchGuestState(patch: Partial<GuestStorageState>): GuestStorageState {
  const current = loadGuestState()
  const next: GuestStorageState = {
    ...current,
    ...patch,
    ambientVolumes: patch.ambientVolumes ?? current.ambientVolumes,
    episodeProgress: patch.episodeProgress ?? current.episodeProgress,
    focusDays: patch.focusDays ?? current.focusDays,
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage quota errors in restricted browser modes
  }
  return next
}

export function saveEpisodeProgress(
  episodeId: string,
  positionSeconds: number,
  durationSeconds: number
): Record<string, EpisodeProgressRecord> {
  const current = loadGuestState()
  const safeDuration = Math.max(durationSeconds, 1)
  const clampedPos = Math.max(0, Math.min(Math.floor(positionSeconds), safeDuration))
  const status: 'IN_PROGRESS' | 'COMPLETED' =
    clampedPos >= safeDuration - 5 ? 'COMPLETED' : 'IN_PROGRESS'

  const updated: Record<string, EpisodeProgressRecord> = {
    ...current.episodeProgress,
    [episodeId]: {
      positionSeconds: clampedPos,
      durationSeconds: safeDuration,
      status,
      updatedAt: new Date().toISOString(),
    },
  }
  patchGuestState({ episodeProgress: updated })
  return updated
}

export function recordFocusDay(isoDate: string): string[] {
  const current = loadGuestState()
  if (current.focusDays.includes(isoDate)) {
    return current.focusDays
  }
  const updated = [...current.focusDays, isoDate]
  patchGuestState({ focusDays: updated })
  return updated
}
