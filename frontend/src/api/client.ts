import { ApiError } from './errors'
import type { ApiResponse } from './types'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '')

export interface ApiRequestOptions {
  signal?: AbortSignal
}

export async function apiGet<T>(path: string, options?: ApiRequestOptions): Promise<T> {
  const url = `${API_BASE_URL}${path}`
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
    signal: options?.signal,
  })

  let payload: ApiResponse<T> | null = null
  try {
    payload = (await response.json()) as ApiResponse<T>
  } catch {
    payload = null
  }

  if (!response.ok || !payload || payload.status >= 400) {
    throw new ApiError(
      payload?.status ?? response.status,
      payload?.code ?? 'INTERNAL_ERROR',
      payload?.message ?? `Request failed (${response.status})`
    )
  }

  return payload.data
}
