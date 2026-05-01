import { formatTime } from '../formatTime'
import type { SlideMode } from '../slideTypes'

type PlayerPanelProps = {
    currentTime: number
    duration: number
    errorMessage: string
    isPlaying: boolean
    isReady: boolean
    mode: SlideMode
    trackFileName: string
    trackUrl: string
    visibleCheckpointCount: number
    onTogglePlayback: () => Promise<void>
}

export function PlayerPanel({
    currentTime,
    duration,
    errorMessage,
    isPlaying,
    isReady,
    mode,
    trackFileName,
    trackUrl,
    visibleCheckpointCount,
    onTogglePlayback,
}: PlayerPanelProps) {
    return (
        <section className="player-card">
            <div className="control-row">
                <button
                    className="transport-button"
                    type="button"
                    onClick={() => {
                        void onTogglePlayback()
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
                <span>{isReady ? 'Ready to play' : 'Loading waveform...'}</span>
                <code>{trackUrl}</code>
                <span className="status-pill">
                    {visibleCheckpointCount} checkpoints
                </span>
                <span className="status-pill">
                    {mode === 'edit' ? 'Editing in memory' : 'View only'}
                </span>
            </div>

            {errorMessage ? (
                <p className="helper-text helper-text-error">
                    {errorMessage} Add an MP3 at <code>public/{trackFileName}</code>{' '}
                    or update <code>TRACK_FILE_NAME</code> in{' '}
                    <code>src/App.tsx</code>.
                </p>
            ) : null}
        </section>
    )
}
