export const EASE_CALM = [0.16, 1, 0.3, 1] as const
export const EASE_EXIT = [0.4, 0, 1, 1] as const

export const SPRING_PILL = {
  type: 'spring',
  stiffness: 420,
  damping: 34,
  mass: 0.7,
} as const

export const PAGE_MOTION = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.24, ease: EASE_CALM },
} as const

export function staggerDelay(index: number): number {
  return Math.min(index * 0.035, 0.21)
}
