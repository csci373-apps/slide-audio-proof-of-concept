import type { PointerEvent as ReactPointerEvent, RefObject } from 'react'
import { formatTime } from '../formatTime'
import type { Checkpoint, SlideMode } from '../slideTypes'

type WaveformPanelProps = {
    activeCheckpointId: string | null
    checkpointNumberById: Record<string, number>
    currentTime: number
    draggedCheckpointId: string | null
    duration: number
    errorMessage: string
    isCollapsed: boolean
    isPlaying: boolean
    isReady: boolean
    mode: SlideMode
    onCheckpointPointerDown: (
        event: ReactPointerEvent<HTMLDivElement>,
        checkpointId: string,
    ) => void
    onCheckpointPointerEnd: (
        event: ReactPointerEvent<HTMLDivElement>,
        checkpointId: string,
    ) => void
    onCheckpointPointerMove: (
        event: ReactPointerEvent<HTMLDivElement>,
        checkpointId: string,
    ) => void
    onToggleCollapsed: () => void
    onTogglePlayback: () => Promise<void>
    visibleCheckpoints: Checkpoint[]
    visibleCheckpointCount: number
    waveformRef: RefObject<HTMLDivElement | null>
    waveformStageRef: RefObject<HTMLDivElement | null>
}

function PlayIcon() {
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="audio-dock-icon">
            <path d="M8 6.5v11l9-5.5z" fill="currentColor" />
        </svg>
    )
}

function PauseIcon() {
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="audio-dock-icon">
            <path d="M7 6h4v12H7zm6 0h4v12h-4z" fill="currentColor" />
        </svg>
    )
}

function ChevronDownIcon() {
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="audio-dock-icon">
            <path
                d="M6.7 9.7a1 1 0 0 1 1.4 0l3.9 3.9 3.9-3.9a1 1 0 1 1 1.4 1.4l-4.6 4.6a1 1 0 0 1-1.4 0L6.7 11.1a1 1 0 0 1 0-1.4Z"
                fill="currentColor"
            />
        </svg>
    )
}

function ChevronUpIcon() {
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true" className="audio-dock-icon">
            <path
                d="M17.3 14.3a1 1 0 0 1-1.4 0L12 10.4l-3.9 3.9a1 1 0 1 1-1.4-1.4l4.6-4.6a1 1 0 0 1 1.4 0l4.6 4.6a1 1 0 0 1 0 1.4Z"
                fill="currentColor"
            />
        </svg>
    )
}

export function WaveformPanel({
    activeCheckpointId,
    checkpointNumberById,
    currentTime,
    draggedCheckpointId,
    duration,
    errorMessage,
    isCollapsed,
    isPlaying,
    isReady,
    mode,
    onCheckpointPointerDown,
    onCheckpointPointerEnd,
    onCheckpointPointerMove,
    onToggleCollapsed,
    onTogglePlayback,
    visibleCheckpoints,
    visibleCheckpointCount,
    waveformRef,
    waveformStageRef,
}: WaveformPanelProps) {
    return (
        <section className="audio-dock" aria-label="Audio controls and waveform">
            <div className="audio-dock-shell">
                <div className="audio-dock-toolbar">
                    <div className="audio-dock-controls">
                        <button
                            className="audio-dock-play-button"
                            type="button"
                            onClick={() => {
                                void onTogglePlayback()
                            }}
                            disabled={!isReady}
                            aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
                        >
                            {isPlaying ? <PauseIcon /> : <PlayIcon />}
                        </button>

                        <div className="audio-dock-time" aria-live="polite">
                            <span>{formatTime(currentTime)}</span>
                            <span className="audio-dock-time-separator">/</span>
                            <span>{formatTime(duration)}</span>
                        </div>
                    </div>

                    <div className="audio-dock-meta">
                        <span className="audio-dock-pill">
                            {visibleCheckpointCount} checkpoints
                        </span>
                        <span className="audio-dock-pill">
                            {mode === 'edit' ? 'Edit mode' : 'View mode'}
                        </span>
                        <button
                            type="button"
                            className="audio-dock-collapse-button"
                            onClick={onToggleCollapsed}
                            aria-expanded={!isCollapsed}
                            aria-controls="audio-dock-waveform"
                            aria-label={
                                isCollapsed ? 'Show timeline' : 'Hide timeline'
                            }
                        >
                            {isCollapsed ? <ChevronUpIcon /> : <ChevronDownIcon />}
                        </button>
                    </div>
                </div>

                {errorMessage ? (
                    <p className="audio-dock-error">{errorMessage}</p>
                ) : null}

                <div
                    id="audio-dock-waveform"
                    className={`audio-dock-waveform ${
                        isCollapsed ? 'audio-dock-waveform-collapsed' : ''
                    }`}
                    aria-hidden={isCollapsed}
                >
                    {!isCollapsed && mode === 'edit' ? (
                        <div className="waveform-toolbar">
                            <p className="waveform-toolbar-title">
                                Timeline editor
                            </p>
                            <p className="waveform-toolbar-copy">
                                Drag the highlighted marker to retime the
                                selected checkpoint.
                            </p>
                        </div>
                    ) : null}

                    <div ref={waveformStageRef} className="waveform-stage">
                        <div ref={waveformRef} className="waveform-panel" />

                        {duration > 0 ? (
                            <div
                                className="checkpoint-overlay"
                                aria-hidden="true"
                            >
                                {visibleCheckpoints.map((checkpoint) => {
                                    const offset = `${(checkpoint.time / duration) * 100}%`
                                    const checkpointNumber =
                                        checkpointNumberById[checkpoint.id] ??
                                        '?'
                                    const isActiveCheckpoint =
                                        activeCheckpointId === checkpoint.id
                                    const isEditableMarker =
                                        mode === 'edit' && isActiveCheckpoint

                                    return (
                                        <div
                                            key={checkpoint.id}
                                            className={`checkpoint-marker ${
                                                (draggedCheckpointId ??
                                                    activeCheckpointId) ===
                                                checkpoint.id
                                                    ? 'checkpoint-marker-active'
                                                    : ''
                                            } ${
                                                draggedCheckpointId ===
                                                checkpoint.id
                                                    ? 'checkpoint-marker-dragging'
                                                    : ''
                                            } ${
                                                isEditableMarker
                                                    ? 'checkpoint-marker-editable'
                                                    : 'checkpoint-marker-readonly'
                                            } ${
                                                mode === 'edit' &&
                                                !isActiveCheckpoint
                                                    ? 'checkpoint-marker-muted'
                                                    : ''
                                            }`}
                                            style={{ left: offset }}
                                            title={`${checkpointNumber}. ${checkpoint.message}`}
                                            onPointerDown={(event) => {
                                                onCheckpointPointerDown(
                                                    event,
                                                    checkpoint.id,
                                                )
                                            }}
                                            onPointerMove={(event) => {
                                                onCheckpointPointerMove(
                                                    event,
                                                    checkpoint.id,
                                                )
                                            }}
                                            onPointerUp={(event) => {
                                                onCheckpointPointerEnd(
                                                    event,
                                                    checkpoint.id,
                                                )
                                            }}
                                            onPointerCancel={(event) => {
                                                onCheckpointPointerEnd(
                                                    event,
                                                    checkpoint.id,
                                                )
                                            }}
                                        >
                                            <span className="checkpoint-marker-label">
                                                {checkpointNumber}
                                            </span>
                                            <span className="checkpoint-marker-line" />
                                        </div>
                                    )
                                })}
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>
        </section>
    )
}
