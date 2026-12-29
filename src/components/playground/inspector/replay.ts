import type { RefObject } from 'react'

import { useCallback, useLayoutEffect, useRef, useState } from 'react'

import { useService } from '@/di'
import { PlaygroundService } from '@/services/playground'

/// Drives the boot replay. The diagram's CSS animations carry their own
/// delays; this hook only sets their shared clock through getAnimations(), so
/// React never renders per frame.

export type ReplayMode = 'idle' | 'playing' | 'paused'

export function useReplay({
  svgRef,
  total,
  editorId,
  ready,
  reducedMotion,
  onTime,
}: {
  svgRef: RefObject<SVGSVGElement | null>
  total: number
  editorId: number | null
  ready: boolean
  reducedMotion: boolean
  onTime: (time: number) => void
}) {
  const playground = useService(PlaygroundService)
  const [mode, setMode] = useState<ReplayMode>('idle')
  const modeRef = useRef(mode)
  modeRef.current = mode
  const time = useRef(total)
  // Where the next 'playing' starts. Kept apart from `time`, which the idle
  // state resets in the same commit.
  const startAt = useRef<number | null>(null)
  const raf = useRef(0)
  const onTimeRef = useRef(onTime)
  onTimeRef.current = onTime

  // Boot animations are CSS animations. Document ripples are started from
  // script and keep their own clock.
  const animations = useCallback(
    () =>
      (svgRef.current?.getAnimations({ subtree: true }) ?? []).filter(
        (animation) => animation instanceof CSSAnimation
      ),
    [svgRef]
  )

  const seek = useCallback(
    (t: number) => {
      time.current = t
      for (const animation of animations()) {
        animation.pause()
        animation.currentTime = t
      }
      onTimeRef.current(t)
    },
    [animations]
  )

  // Autoplay once per editor instance, before the first paint.
  useLayoutEffect(() => {
    if (!ready || editorId === null) return
    if (!playground.claimBootReplay(editorId)) return
    if (reducedMotion) return
    startAt.current = 0
    setMode('playing')
  }, [ready, editorId, reducedMotion, playground])

  useLayoutEffect(() => {
    cancelAnimationFrame(raf.current)
    if (mode === 'idle') {
      time.current = total
      onTimeRef.current(total)
      return
    }
    if (mode === 'playing' && startAt.current !== null) {
      time.current = startAt.current
      startAt.current = null
    }
    seek(time.current)
    if (mode === 'paused') return

    for (const animation of animations()) animation.play()
    const from = time.current
    const start = performance.now()
    const tick = () => {
      const t = from + performance.now() - start
      time.current = t
      onTimeRef.current(Math.min(t, total))
      if (t >= total) {
        setMode('idle')
        return
      }
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
    // `ready` is here so a remounted diagram (list view and back) picks up
    // the saved position and paused state.
  }, [mode, total, seek, animations, ready])

  const play = useCallback(() => {
    startAt.current = time.current >= total - 1 ? 0 : time.current
    setMode('playing')
  }, [total])

  const pause = useCallback(() => setMode('paused'), [])

  const scrub = useCallback(
    (t: number, end = false) => {
      const clamped = Math.max(0, Math.min(total, t))
      time.current = clamped
      if (end && clamped >= total - 1) {
        setMode('idle')
        return
      }
      if (modeRef.current === 'paused') seek(clamped)
      else setMode('paused')
      onTimeRef.current(clamped)
    },
    [seek, total]
  )

  return { mode, play, pause, scrub, booting: mode !== 'idle' }
}
