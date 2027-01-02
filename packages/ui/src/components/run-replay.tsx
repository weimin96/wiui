import { useEffect, useState, type HTMLAttributes } from 'react'
import { Button } from './button.js'
import { cn } from './cn.js'
import { Badge } from './display.js'
import { Empty } from './feedback.js'
import { Slider } from './slider.js'

export interface RunReplayFrame {
  id: string
  timestamp: string
  label: string
  kind: 'message' | 'tool' | 'approval' | 'state'
  summary?: string
  payload?: string
}

export interface RunReplayProps extends HTMLAttributes<HTMLDivElement> {
  title?: string
  frames: RunReplayFrame[]
  activeIndex?: number
  intervalMs?: number
  onIndexChange?: (index: number) => void
}

export function RunReplay({
  title = 'Run Replay',
  frames,
  activeIndex,
  intervalMs = 900,
  onIndexChange,
  className,
  ...rest
}: RunReplayProps) {
  const [innerIndex, setInnerIndex] = useState(0)
  const [playing, setPlaying] = useState(false)

  const maxIndex = Math.max(0, frames.length - 1)
  const currentIndex = Math.min(activeIndex ?? innerIndex, maxIndex)
  const currentFrame = frames[currentIndex]

  const setIndex = (next: number) => {
    const clamped = Math.max(0, Math.min(next, maxIndex))
    if (activeIndex === undefined) setInnerIndex(clamped)
    onIndexChange?.(clamped)
  }

  useEffect(() => {
    if (!playing || frames.length <= 1) return
    const timer = window.setInterval(() => {
      if (currentIndex >= maxIndex) {
        setPlaying(false)
        return
      }
      setIndex(currentIndex + 1)
    }, intervalMs)
    return () => window.clearInterval(timer)
  })

  return (
    <section className={cn('wii-run-replay', className)} aria-label={title} {...rest}>
      <header className="wii-run-replay-head">
        <strong>{title}</strong>
        <span className="wii-run-replay-counter">
          {frames.length === 0 ? '0 / 0' : `${currentIndex + 1} / ${frames.length}`}
        </span>
      </header>
      <div className="wii-run-replay-controls">
        <Button
          size="xs"
          variant="outline"
          className="wii-run-replay-btn"
          disabled={currentIndex <= 0}
          onClick={() => setIndex(currentIndex - 1)}
        >
          Prev
        </Button>
        <Button
          size="xs"
          variant="outline"
          className="wii-run-replay-btn"
          disabled={frames.length <= 1}
          onClick={() => {
            if (!playing && currentIndex >= maxIndex) setIndex(0)
            setPlaying(p => !p)
          }}
        >
          {playing ? 'Pause' : 'Play'}
        </Button>
        <Button
          size="xs"
          variant="outline"
          className="wii-run-replay-btn"
          disabled={currentIndex >= maxIndex}
          onClick={() => setIndex(currentIndex + 1)}
        >
          Next
        </Button>
        <Slider
          className="wii-run-replay-scrubber"
          aria-label="Replay frame"
          showValue={false}
          min={0}
          max={maxIndex}
          value={currentIndex}
          disabled={frames.length === 0}
          onValueChange={setIndex}
        />
      </div>
      {currentFrame ? (
        <div className="wii-run-replay-detail">
          <div className="wii-run-replay-detail-head">
            <Badge size="sm" tone="neutral" className="wii-run-replay-kind">
              {currentFrame.kind}
            </Badge>
            <strong>{currentFrame.label}</strong>
            <span className="wii-run-replay-time">{currentFrame.timestamp}</span>
          </div>
          {currentFrame.summary && <p className="wii-run-replay-summary">{currentFrame.summary}</p>}
          {currentFrame.payload && (
            <pre className="wii-run-replay-payload">
              <code>{currentFrame.payload}</code>
            </pre>
          )}
        </div>
      ) : (
        <Empty title="No replay frames" className="wii-run-replay-empty" />
      )}
    </section>
  )
}
