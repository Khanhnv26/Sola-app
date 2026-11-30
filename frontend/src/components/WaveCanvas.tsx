import { useEffect, useRef } from 'react'
import { useTheme } from '../theme/ThemeContext'

interface WaveCanvasProps {
  isPlaying: boolean
  bars?: number
  forceGold?: boolean
  className?: string
  ariaLabel?: string
}

export function WaveCanvas({
  isPlaying,
  bars = 28,
  forceGold = false,
  className = 'w-full h-12 block',
  ariaLabel = 'Sóng âm',
}: WaveCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const phaseRef = useRef<number>(0)
  const { theme } = useTheme()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let frameId = 0

    const draw = () => {
      const rect = canvas.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return

      const dpr = window.devicePixelRatio || 1
      const targetWidth = Math.round(rect.width * dpr)
      const targetHeight = Math.round(rect.height * dpr)
      if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
        canvas.width = targetWidth
        canvas.height = targetHeight
      }

      const ctx = canvas.getContext('2d')
      if (!ctx) return

      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.clearRect(0, 0, rect.width, rect.height)

      const step = rect.width / bars
      const isLight = theme === 'light'
      const baseColor = forceGold ? '#F5C428' : isLight ? '#1E1F24' : '#F8FAFC'
      const goldColor = '#F5C428'

      for (let i = 0; i < bars; i++) {
        const amp = isPlaying
          ? (Math.sin(phaseRef.current + i * 0.42) * 0.5 + 0.5) * 0.72 + 0.18
          : 0.22 + Math.abs(Math.sin(i * 0.65)) * 0.48
        const h = Math.max(4, amp * rect.height * 0.85)
        const x = i * step + step * 0.25
        const y = (rect.height - h) / 2

        ctx.fillStyle = i < Math.floor(bars * 0.42) ? goldColor : baseColor
        ctx.globalAlpha = i < Math.floor(bars * 0.42) ? 0.95 : isPlaying ? 0.85 : 0.35
        ctx.beginPath()
        ctx.roundRect(x, y, Math.max(2, step * 0.45), h, 2)
        ctx.fill()
      }
      ctx.restore()
    }

    draw()

    const renderLoop = () => {
      if (!reducedMotion && isPlaying) {
        phaseRef.current += 0.09
        draw()
        frameId = window.requestAnimationFrame(renderLoop)
      }
    }

    if (!reducedMotion && isPlaying) {
      frameId = window.requestAnimationFrame(renderLoop)
    }

    const onResize = () => draw()
    window.addEventListener('resize', onResize)

    return () => {
      window.removeEventListener('resize', onResize)
      if (frameId) {
        window.cancelAnimationFrame(frameId)
      }
    }
  }, [isPlaying, bars, forceGold, theme])

  return <canvas ref={canvasRef} className={className} aria-label={ariaLabel} />
}
