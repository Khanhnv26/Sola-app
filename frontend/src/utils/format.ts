export function formatSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds))
  const minutes = Math.floor(clamped / 60)
  const seconds = clamped % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

const MOOD_TAG_LABELS: Record<string, string> = {
  LOFI: 'THƯ GIÃN',
  DEEP_WORK: 'TẬP TRUNG SÂU',
  CODING: 'TẬP TRUNG CAO',
  PODCAST: 'PODCAST',
}

export function tagLabel(moodTag: string): string {
  return MOOD_TAG_LABELS[moodTag] ?? moodTag
}

export interface HealthDisplay {
  label: string
  dotColor: string
}

const HEALTH_DISPLAY_MAP: Record<string, HealthDisplay> = {
  HEALTHY: { label: 'Ổn định', dotColor: '#10B981' },
  DEGRADED: { label: 'Chập chờn', dotColor: '#EA580C' },
  DOWN: { label: 'Đang gián đoạn', dotColor: '#F43F5E' },
  UNKNOWN: { label: 'Sẵn sàng', dotColor: '#FACC15' },
}

export function getHealthDisplay(healthStatus?: string | null): HealthDisplay {
  if (!healthStatus) return HEALTH_DISPLAY_MAP.UNKNOWN
  return HEALTH_DISPLAY_MAP[healthStatus] ?? HEALTH_DISPLAY_MAP.UNKNOWN
}

export function getTodayIsoDate(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
