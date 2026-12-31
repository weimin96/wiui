import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Button } from './button.js'
import { IconButton } from './icon-button.js'
import { cn } from './cn.js'
import { useText } from './locale.js'

export type AudioPlayerProps = {
  src: string
  title?: string
  subtitle?: string
  /** Normalized amplitudes (0–1) for the waveform; a deterministic fallback is drawn when omitted. */
  peaks?: number[]
  /** Known duration in seconds, used until metadata has loaded. */
  duration?: number
  artwork?: ReactNode
  initialRate?: number
  rates?: number[]
  onPlay?: () => void
  onPause?: () => void
  onEnded?: () => void
  onTimeUpdate?: (currentTime: number) => void
  onError?: (message: string) => void
  className?: string
}

function PlayIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M7.2 4.7a1 1 0 0 1 1.5-.86l7.1 4.4a1 1 0 0 1 0 1.7l-7.1 4.4a1 1 0 0 1-1.5-.86V4.7Z" />
    </svg>
  )
}

function PauseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <rect x="5.2" y="4.3" width="3.4" height="11.4" rx="1.2" />
      <rect x="11.4" y="4.3" width="3.4" height="11.4" rx="1.2" />
    </svg>
  )
}

function MusicIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M8 14.3V5.2l7-1.4v9.1M8 14.3a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM15 13a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function formatTime(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0:00'
  const whole = Math.floor(value)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

export function AudioPlayer({
  src,
  title,
  subtitle,
  peaks,
  duration: durationOverride,
  artwork,
  initialRate = 1,
  rates = [1, 1.25, 1.5, 2],
  onPlay,
  onPause,
  onEnded,
  onTimeUpdate,
  onError,
  className,
}: AudioPlayerProps) {
  const text = useText()
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [playing, setPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [durationState, setDurationState] = useState(0)
  const [rate, setRate] = useState(initialRate)
  const [error, setError] = useState<string | null>(null)

  const effectiveDuration =
    Number.isFinite(durationState) && durationState > 0
      ? durationState
      : Number.isFinite(durationOverride) && (durationOverride ?? 0) > 0
        ? durationOverride!
        : 0

  useEffect(
    () => () => {
      audioRef.current?.pause()
    },
    [],
  )

  const bars = useMemo(() => {
    const count = Math.max(16, Math.min(96, peaks?.length ?? 48))
    return Array.from({ length: count }, (_, index) => {
      const supplied = peaks?.[index]
      if (typeof supplied === 'number' && Number.isFinite(supplied)) {
        return Math.max(0.12, Math.min(1, supplied))
      }
      if (peaks && peaks.length > 0) {
        const scaled = (index / Math.max(1, count - 1)) * (peaks.length - 1)
        const lower = Math.floor(scaled)
        const upper = Math.min(peaks.length - 1, lower + 1)
        const mixed = peaks[lower]! * (1 - (scaled - lower)) + peaks[upper]! * (scaled - lower)
        return Math.max(0.12, Math.min(1, mixed))
      }
      return 0.24 + 0.56 * Math.abs(Math.sin(index * 0.52) * Math.cos(index * 0.19 + 0.6))
    })
  }, [peaks])

  const progress = effectiveDuration > 0 ? Math.max(0, Math.min(1, currentTime / effectiveDuration)) : 0
  const rateIndex = rates.indexOf(rate)

  const toggle = async () => {
    const audio = audioRef.current
    if (!audio || error) return
    if (!audio.paused) {
      audio.pause()
      return
    }
    try {
      audio.playbackRate = rate
      await audio.play()
    } catch {
      const message = text('audioUnsupported')
      setError(message)
      onError?.(message)
    }
  }

  const seek = (next: number) => {
    const audio = audioRef.current
    const target = Math.max(0, Math.min(effectiveDuration || next, next))
    if (audio) {
      try {
        audio.currentTime = target
      } catch {
        // Metadata may not be ready yet; keep the requested UI position.
      }
    }
    setCurrentTime(target)
    onTimeUpdate?.(target)
  }

  const cycleRate = () => {
    if (rates.length === 0) return
    const nextRate = rates[(rateIndex + 1 + rates.length) % rates.length] ?? 1
    setRate(nextRate)
    if (audioRef.current) audioRef.current.playbackRate = nextRate
  }

  const retry = () => {
    setError(null)
    const audio = audioRef.current
    if (audio) {
      try {
        audio.load()
      } catch {
        // Ignore explicit reload failures; the audio error handler reports real failures.
      }
    }
  }

  return (
    <div
      data-wii-audio-player=""
      data-playing={playing ? '' : undefined}
      className={cn('wii-audio-player', className)}
    >
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={event => {
          const value = event.currentTarget.duration
          if (Number.isFinite(value)) setDurationState(value)
        }}
        onDurationChange={event => {
          const value = event.currentTarget.duration
          if (Number.isFinite(value)) setDurationState(value)
        }}
        onTimeUpdate={event => {
          const next = event.currentTarget.currentTime
          setCurrentTime(next)
          onTimeUpdate?.(next)
        }}
        onPlay={() => {
          setPlaying(true)
          onPlay?.()
        }}
        onPause={() => {
          setPlaying(false)
          onPause?.()
        }}
        onEnded={() => {
          setPlaying(false)
          setCurrentTime(effectiveDuration)
          onEnded?.()
        }}
        onError={() => {
          const message = text('audioLoadFailed')
          setError(message)
          setPlaying(false)
          onError?.(message)
        }}
      />

      <div className="wii-audio-head">
        <span className="wii-audio-artwork" aria-hidden="true">
          {artwork ?? <MusicIcon />}
        </span>
        <div className="wii-audio-title-group">
          {title && <strong className="wii-audio-title">{title}</strong>}
          {subtitle && <span className="wii-audio-subtitle">{subtitle}</span>}
        </div>
      </div>

      {error && (
        <div className="wii-audio-error" role="alert">
          <span>{error}</span>
          <button type="button" className="wii-audio-retry" onClick={retry}>
            {text('reload')}
          </button>
        </div>
      )}

      <div className="wii-audio-body">
        <IconButton
          size="lg"
          variant="primary"
          className="wii-audio-play"
          aria-label={playing ? text('pause') : text('play')}
          aria-pressed={playing}
          disabled={Boolean(error) || !src}
          onClick={() => void toggle()}
        >
          {playing ? <PauseIcon /> : <PlayIcon />}
        </IconButton>

        <div className="wii-audio-track">
          <div className="wii-audio-waveform">
            <span className="wii-audio-bars" aria-hidden="true">
              {bars.map((level, index) => (
                <span
                  key={index}
                  className="wii-audio-bar"
                  data-played={index / bars.length <= progress ? '' : undefined}
                  style={{ '--wii-audio-level': `${Math.round(level * 100)}%` } as CSSProperties}
                />
              ))}
            </span>
            <input
              type="range"
              className="wii-audio-seek"
              aria-label={text('playbackProgress')}
              aria-valuetext={`${formatTime(currentTime)} / ${formatTime(effectiveDuration)}`}
              min={0}
              max={effectiveDuration || 1}
              step={0.05}
              value={Math.min(currentTime, effectiveDuration || 0)}
              disabled={!effectiveDuration}
              onChange={event => seek(Number(event.target.value))}
            />
          </div>
          <div className="wii-audio-meta">
            <span className="wii-audio-time">
              {formatTime(currentTime)} / {formatTime(effectiveDuration)}
            </span>
            {rates.length > 0 && (
              <Button
                variant="ghost"
                size="xs"
                className="wii-audio-rate"
                aria-label={text('playbackRate', rate)}
                onClick={cycleRate}
              >
                {rate}×
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
