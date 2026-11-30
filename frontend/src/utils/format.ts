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

export function getTodayIsoDate(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
