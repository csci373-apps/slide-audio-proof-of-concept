import { useEffect, useMemo, useRef, useState } from 'react'
import WaveSurfer from 'wavesurfer.js'
import checkpointData from './checkpoints.json'

const TRACK_FILE_NAME = 'louisarmstrong.mp3'
const TRACK_URL = `${import.meta.env.BASE_URL}${TRACK_FILE_NAME}`
const CHECKPOINT_EPSILON = 0.15

type Checkpoint = {
  id: string
  time: number
  message: string
}

function formatTime(totalSeconds: number) {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) {
    return '0:00'
  }

  const minutes = Math.floor(totalSeconds / 60)
  const seconds = Math.floor(totalSeconds % 60)

  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

export default function App() {
  const waveformRef = useRef<HTMLDivElement | null>(null)
  const wavesurferRef = useRef<WaveSurfer | null>(null)
  const previousTimeRef = useRef(0)
  const [isReady, setIsReady] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [errorMessage, setErrorMessage] = useState('')
  const [activeCheckpointId, setActiveCheckpointId] = useState<string | null>(null)
  const [checkpointBanner, setCheckpointBanner] = useState<string>('')

  const trackUrl = useMemo(() => TRACK_URL, [])
  const checkpoints = useMemo(
    () =>
      [...(checkpointData as Checkpoint[])].sort((left, right) => left.time - right.time),
    [],
  )
  const visibleCheckpoints = useMemo(
    () =>
      checkpoints.filter(
        (checkpoint) => checkpoint.time >= 0 && (duration === 0 || checkpoint.time <= duration),
      ),
    [checkpoints, duration],
  )

  useEffect(() => {
    const container = waveformRef.current

    if (!container) {
      return
    }

    const waveSurfer = WaveSurfer.create({
      container,
      url: trackUrl,
      height: 100,
      waveColor: '#7f8cff',
      progressColor: '#ff6a3d',
      cursorColor: 'black',
      cursorWidth: 2,
      barWidth: 3,
      barGap: 2,
      barRadius: 999,
      normalize: true,
      dragToSeek: true,
    })

    wavesurferRef.current = waveSurfer

    setIsReady(false)
    setIsPlaying(false)
    setCurrentTime(0)
    setDuration(0)
    setErrorMessage('')
    setActiveCheckpointId(null)
    setCheckpointBanner('')
    previousTimeRef.current = 0

    waveSurfer.on('ready', () => {
      setIsReady(true)
      setDuration(waveSurfer.getDuration())
    })

    waveSurfer.on('play', () => {
      setIsPlaying(true)
    })

    waveSurfer.on('pause', () => {
      setIsPlaying(false)
    })

    waveSurfer.on('timeupdate', (time) => {
      setCurrentTime(time)
    })

    waveSurfer.on('seeking', (time) => {
      setCurrentTime(time)
    })

    waveSurfer.on('finish', () => {
      setIsPlaying(false)
      setCurrentTime(waveSurfer.getDuration())
    })

    waveSurfer.on('error', (error) => {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to load the MP3 from the public directory.',
      )
    })

    return () => {
      waveSurfer.destroy()
      wavesurferRef.current = null
    }
  }, [trackUrl])

  useEffect(() => {
    const previousTime = previousTimeRef.current
    const nextTime = currentTime

    if (!isReady) {
      previousTimeRef.current = nextTime
      return
    }

    if (nextTime + CHECKPOINT_EPSILON < previousTime) {
      setActiveCheckpointId(null)
      setCheckpointBanner('')
      previousTimeRef.current = nextTime
      return
    }

    const crossedCheckpoint = visibleCheckpoints
      .filter(
        (checkpoint) =>
          checkpoint.time > previousTime + CHECKPOINT_EPSILON &&
          checkpoint.time <= nextTime + CHECKPOINT_EPSILON,
      )
      .at(-1)

    if (crossedCheckpoint) {
      setActiveCheckpointId(crossedCheckpoint.id)
      setCheckpointBanner(crossedCheckpoint.message)
    }

    previousTimeRef.current = nextTime
  }, [currentTime, isReady, visibleCheckpoints])

  const handleTogglePlayback = async () => {
    const waveSurfer = wavesurferRef.current

    if (!waveSurfer || !isReady) {
      return
    }

    await waveSurfer.playPause()
  }

  return (
    <main className="app-shell">
      {checkpointBanner ? (
        <aside className="checkpoint-banner" aria-live="assertive">
          {checkpointBanner}
        </aside>
      ) : null}

      <section className="player-card">
        <div className="control-row">
          <button
            className="transport-button"
            type="button"
            onClick={() => {
              void handleTogglePlayback()
            }}
            disabled={!isReady}
          >
            {isPlaying ? 'Pause' : 'Play'}
          </button>

          <div className="timing-block" aria-live="polite">
            <span>{formatTime(currentTime)}</span>
            <span className="timing-separator">/</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        <div className="meta-row">
          <span>
            {isReady ? 'Ready to play' : 'Loading waveform...'}
          </span>
          <code>{trackUrl}</code>
          <span className="status-pill">{visibleCheckpoints.length} checkpoints</span>
        </div>

        {errorMessage ? (
          <p className="helper-text helper-text-error">
            {errorMessage} Add an MP3 at <code>public/{TRACK_FILE_NAME}</code> or
            update <code>TRACK_FILE_NAME</code> in <code>src/App.tsx</code>.
          </p>
        ) : ''
        }
      </section>

      <section className="waveform-card" aria-label="Audio waveform panel">
        <div className="waveform-stage">
          <div ref={waveformRef} className="waveform-panel" />

          {duration > 0 ? (
            <div className="checkpoint-overlay" aria-hidden="true">
              {visibleCheckpoints.map((checkpoint, index) => {
                const offset = `${(checkpoint.time / duration) * 100}%`

                return (
                  <div
                    key={checkpoint.id}
                    className={`checkpoint-marker ${
                      activeCheckpointId === checkpoint.id
                        ? 'checkpoint-marker-active'
                        : ''
                    }`}
                    style={{ left: offset }}
                    title={`${index + 1}. ${formatTime(checkpoint.time)} - ${checkpoint.message}`}
                  >
                    <span className="checkpoint-marker-line" />
                    <span className="checkpoint-marker-label">{index + 1}</span>
                  </div>
                )
              })}
            </div>
          ) : null}
        </div>
      </section>
    </main>
  )
}
