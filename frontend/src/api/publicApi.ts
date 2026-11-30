import { apiGet, type ApiRequestOptions } from './client'
import type {
  AmbientSoundResponse,
  EpisodeResponse,
  PageResponse,
  StationDetailResponse,
  StationSummaryResponse,
} from './types'

export function fetchAmbientSounds(options?: ApiRequestOptions): Promise<AmbientSoundResponse[]> {
  return apiGet<AmbientSoundResponse[]>('/api/public/ambient-sounds', options)
}

export function fetchFeaturedStations(options?: ApiRequestOptions): Promise<StationSummaryResponse[]> {
  return apiGet<StationSummaryResponse[]>('/api/public/stations/featured', options)
}

export interface DiscoverStationsParams {
  category?: string
  q?: string
  page?: number
  size?: number
}

export function fetchDiscoverStations(
  params: DiscoverStationsParams,
  options?: ApiRequestOptions
): Promise<PageResponse<StationSummaryResponse>> {
  const search = new URLSearchParams()
  if (params.category && params.category !== 'ALL') {
    search.set('category', params.category)
  }
  if (params.q && params.q.trim()) {
    search.set('q', params.q.trim())
  }
  search.set('page', String(params.page ?? 0))
  search.set('size', String(params.size ?? 12))
  return apiGet<PageResponse<StationSummaryResponse>>(`/api/public/stations/discover?${search.toString()}`, options)
}

export function fetchStationBySlug(slug: string, options?: ApiRequestOptions): Promise<StationDetailResponse> {
  return apiGet<StationDetailResponse>(`/api/public/stations/${encodeURIComponent(slug)}`, options)
}

export interface PublicEpisodesParams {
  q?: string
  page?: number
  size?: number
}

export function fetchPublicEpisodes(
  params: PublicEpisodesParams = {},
  options?: ApiRequestOptions
): Promise<PageResponse<EpisodeResponse>> {
  const search = new URLSearchParams()
  if (params.q && params.q.trim()) {
    search.set('q', params.q.trim())
  }
  search.set('page', String(params.page ?? 0))
  search.set('size', String(params.size ?? 20))
  return apiGet<PageResponse<EpisodeResponse>>(`/api/public/episodes?${search.toString()}`, options)
}
