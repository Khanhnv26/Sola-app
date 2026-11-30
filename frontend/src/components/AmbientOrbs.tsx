import { motion } from 'motion/react'
import { useAudio } from '../audio/AudioProvider'

export function AmbientOrbs() {
  const { isPlaying } = useAudio()

  return (
    <div aria-hidden="true" className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
      <motion.div
        className="absolute -top-20 left-1/4 w-[420px] h-[420px] rounded-full blur-3xl"
        style={{
          opacity: 'var(--orb-alpha)',
          background: 'radial-gradient(circle, #F5C428, transparent 70%)',
        }}
        animate={
          isPlaying
            ? { scale: [1, 1.08, 1], x: [0, 14, 0], y: [0, 10, 0] }
            : { scale: 1, x: 0, y: 0 }
        }
        transition={
          isPlaying
            ? { duration: 9, repeat: Infinity, ease: 'easeInOut' }
            : { duration: 0.8, ease: 'easeOut' }
        }
      />
      <motion.div
        className="absolute bottom-0 right-1/5 w-[380px] h-[380px] rounded-full blur-3xl"
        style={{
          opacity: 'var(--orb-alpha)',
          background: 'radial-gradient(circle, #F59E0B, transparent 72%)',
        }}
        animate={
          isPlaying
            ? { scale: [1, 1.09, 1], x: [0, -14, 0], y: [0, -12, 0] }
            : { scale: 1, x: 0, y: 0 }
        }
        transition={
          isPlaying
            ? { duration: 11, repeat: Infinity, ease: 'easeInOut' }
            : { duration: 0.8, ease: 'easeOut' }
        }
      />
    </div>
  )
}
