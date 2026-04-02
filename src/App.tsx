import { useEffect, useMemo, useRef, useState } from 'react'
import WaveSurfer from 'wavesurfer.js'

const TRACK_FILE_NAME = 'louisarmstrong.mp3'
const TRACK_URL = `${import.meta.env.BASE_URL}${TRACK_FILE_NAME}`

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
  const [isReady, setIsReady] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [errorMessage, setErrorMessage] = useState('')

  const trackUrl = useMemo(() => TRACK_URL, [])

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
      cursorColor: '#f8fafc',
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

  const handleTogglePlayback = async () => {
    console.log(currentTime);
    const waveSurfer = wavesurferRef.current

    if (!waveSurfer || !isReady) {
      return
    }

    await waveSurfer.playPause()
  }

  return (
    <main className="app-shell">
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
        </div>

        {errorMessage ? (
            <p className="helper-text helper-text-error">
                {errorMessage} Add an MP3 at <code>public/{TRACK_FILE_NAME}</code> or
                update <code>TRACK_FILE_NAME</code> in <code>src/App.tsx</code>.
            </p>
            ) : null
        }
      </section>

      <section className="waveform-card" aria-label="Audio waveform panel">
        <div ref={waveformRef} className="waveform-panel" />
      </section>
    </main>
  )
}
