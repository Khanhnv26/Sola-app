export interface ApiResponse<T> {
  status: number
  code: string
  message: string
  data: T
  timestamp: string
}

export interface PageResponse<T> {
  page: number
  size: number
  totalElements: number
  totalPages: number
  content: T[]
  first: boolean
  last: boolean
}

export interface AmbientSoundResponse {
  id: string
  code: string
  name: string
  audioUrl: string | null
}

export interface AmbientLayerResponse {
  code: string
  name: string
  audioUrl: string | null
  volumePercent: number
}

export interface StationSourceResponse {
  id: string
  title: string
  sourceType: string
  streamFormat: string | null
  sourceUrl: string
  coverImageUrl: string | null
  healthStatus: string
  priorityOrder: number
}

export interface StationSummaryResponse {
  id: string
  slug: string
  name: string
  description: string | null
  moodTag: string
  defaultFocusMinutes: number
  themeKey: string
  featured: boolean
  ownerDisplayName: string | null
  primarySourceTitle: string | null
  playCount: number
  ambientLayers: AmbientLayerResponse[]
}

export interface StationDetailResponse extends StationSummaryResponse {
  defaultSleepMinutes: number | null
  sources: StationSourceResponse[]
}

export interface EpisodeResponse {
  id: string
  title: string
  summary: string | null
  audioUrl: string
  imageUrl: string | null
  durationSeconds: number | null
  publishedAt: string | null
  sourceId: string
  showTitle: string
}
