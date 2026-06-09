import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import WaveSurfer from 'wavesurfer.js'
import { SlideEditor } from './components/SlideEditor'
import { SlideModeToggle } from './components/SlideModeToggle'
import { SlidePreview } from './components/SlidePreview'
import { WaveformPanel } from './components/WaveformPanel'
import { formatTime } from './formatTime'
import checkpointData from './checkpoints.json'
import type { Checkpoint, ContentBlock, SlideConfig, SlideMode } from './slideTypes'
import {
    clamp,
    getAlphabeticLabel,
    getReachedCheckpointIds,
    normalizeCheckpoints,
    normalizeContentBlocks,
    roundToHundredths,
    sortCheckpoints,
} from './slideUtils'

const TRACK_FILE_NAME = 'ai-demo.mp3'
const TRACK_URL = `${import.meta.env.BASE_URL}${TRACK_FILE_NAME}`
const WAVEFORM_HEIGHT = 56

const slideConfig = checkpointData as SlideConfig

function getSupportedRecordingMimeType() {
    if (typeof MediaRecorder === 'undefined') {
        return ''
    }

    const candidates = [
        'audio/webm;codecs=opus',
        'audio/ogg;codecs=opus',
        'audio/mp4',
        'audio/webm',
    ]

    return (
        candidates.find((mimeType) => MediaRecorder.isTypeSupported(mimeType)) ?? ''
    )
}

function getStatusMessage(audioSource: 'disk' | 'memory') {
    return audioSource === 'disk'
        ? `Using ${TRACK_FILE_NAME} from disk. Record to replace it in memory.`
        : 'Using your in-memory recording.'
}

function makeCheckpointId(checkpoints: Checkpoint[]) {
    const existingIds = new Set(checkpoints.map((checkpoint) => checkpoint.id))
    let nextIndex = checkpoints.length + 1

    while (existingIds.has(`checkpoint-${nextIndex}`)) {
        nextIndex += 1
    }

    return `checkpoint-${nextIndex}`
}

export default function App() {
    const waveformRef = useRef<HTMLDivElement | null>(null)
    const waveformStageRef = useRef<HTMLDivElement | null>(null)
    const wavesurferRef = useRef<WaveSurfer | null>(null)
    const mediaRecorderRef = useRef<MediaRecorder | null>(null)
    const mediaStreamRef = useRef<MediaStream | null>(null)
    const recordingChunksRef = useRef<Blob[]>([])
    const recordedAudioUrlRef = useRef<string | null>(null)

    const [mode, setMode] = useState<SlideMode>('view')
    const [isReady, setIsReady] = useState(false)
    const [isPlaying, setIsPlaying] = useState(false)
    const [isRecording, setIsRecording] = useState(false)
    const [currentTime, setCurrentTime] = useState(0)
    const [duration, setDuration] = useState(0)
    const [errorMessage, setErrorMessage] = useState('')
    const [statusMessage, setStatusMessage] = useState(
        'Loading default audio from disk...',
    )
    const [trackUrl, setTrackUrl] = useState<string | null>(TRACK_URL)
    const [audioSource, setAudioSource] = useState<'disk' | 'memory'>('disk')
    const [checkpoints, setCheckpoints] = useState<Checkpoint[]>(() =>
        normalizeCheckpoints(slideConfig),
    )
    const [contentBlocks, setContentBlocks] = useState<ContentBlock[]>(() =>
        normalizeContentBlocks(slideConfig),
    )
    const [activeCheckpointId, setActiveCheckpointId] = useState<string | null>(null)
    const [revealedCheckpointIds, setRevealedCheckpointIds] = useState<string[]>([])
    const [draggedCheckpointId, setDraggedCheckpointId] = useState<string | null>(null)
    const [activeEditorBlockId, setActiveEditorBlockId] = useState<string | null>(null)
    const [isAudioDockCollapsed, setIsAudioDockCollapsed] = useState(false)

    const orderedCheckpoints = sortCheckpoints(checkpoints)
    const visibleCheckpoints = orderedCheckpoints.filter(
        (checkpoint) =>
            checkpoint.time >= 0 && (duration === 0 || checkpoint.time <= duration),
    )

    const checkpointNumberById = Object.fromEntries(
        contentBlocks
            .filter((block) => block.checkpointId !== null)
            .map((block) => [block.checkpointId, block.order]),
    ) as Record<string, number>

    const checkpointLabelById = Object.fromEntries(
        Object.entries(checkpointNumberById).map(([id, value]) => [
            id,
            getAlphabeticLabel(value),
        ]),
    ) as Record<string, string>

    const editorBlockByCheckpointId = Object.fromEntries(
        contentBlocks
            .filter((block) => block.checkpointId !== null)
            .map((block) => [block.checkpointId, block]),
    ) as Record<string, ContentBlock>

    const titleBlock = contentBlocks.find((block) => block.role === 'title') ?? null
    const renderedContentBlocks =
        mode === 'edit'
            ? contentBlocks
            : contentBlocks.filter(
                  (block) =>
                      block.role !== 'title' &&
                      (block.defaultVisible ||
                          (block.checkpointId !== null &&
                              revealedCheckpointIds.includes(block.checkpointId))),
              )

    const visibleSlideTitle = (() => {
        if (!titleBlock) {
            return slideConfig.slideTitle
        }

        if (mode === 'edit') {
            return titleBlock.content
        }

        const titleIsVisible =
            titleBlock.defaultVisible ||
            (titleBlock.checkpointId !== null &&
                revealedCheckpointIds.includes(titleBlock.checkpointId))

        return titleIsVisible ? titleBlock.content : ''
    })()

    const releaseRecordedAudioUrl = () => {
        if (recordedAudioUrlRef.current) {
            URL.revokeObjectURL(recordedAudioUrlRef.current)
            recordedAudioUrlRef.current = null
        }
    }

    const stopRecordingStream = () => {
        mediaStreamRef.current?.getTracks().forEach((track) => {
            track.stop()
        })
        mediaStreamRef.current = null
    }

    const getCurrentPlaybackTime = () =>
        roundToHundredths(clamp(currentTime, 0, duration || currentTime || 0))

    const setBlockCheckpoint = (
        contentBlockId: string,
        checkpointId: string | null,
    ) => {
        setContentBlocks((currentBlocks) =>
            currentBlocks.map((block) =>
                block.id === contentBlockId
                    ? {
                          ...block,
                          checkpointId,
                          defaultVisible: checkpointId === null,
                      }
                    : block,
            ),
        )
    }

    const getCheckpointIdForBlock = (contentBlockId: string) =>
        contentBlocks.find((block) => block.id === contentBlockId)?.checkpointId ?? null

    const updateCheckpointTime = (checkpointId: string, nextTime: number) => {
        setCheckpoints((currentCheckpoints) =>
            sortCheckpoints(
                currentCheckpoints.map((checkpoint) =>
                    checkpoint.id === checkpointId
                        ? {
                              ...checkpoint,
                              time: nextTime,
                              message: `Reveal content at ${formatTime(nextTime)}.`,
                          }
                        : checkpoint,
                ),
            ),
        )
    }

    const updateContentBlockContent = (
        contentBlockId: string,
        nextContent: string,
    ) => {
        setContentBlocks((currentBlocks) =>
            currentBlocks.map((block) =>
                block.id === contentBlockId
                    ? {
                          ...block,
                          content: nextContent,
                      }
                    : block,
            ),
        )
    }

    const getTimeFromPointer = (clientX: number) => {
        const waveformStage = waveformStageRef.current

        if (!waveformStage || duration <= 0) {
            return null
        }

        const bounds = waveformStage.getBoundingClientRect()
        const ratio = clamp((clientX - bounds.left) / bounds.width, 0, 1)

        return roundToHundredths(ratio * duration)
    }

    useEffect(() => {
        const container = waveformRef.current

        setIsReady(false)
        setIsPlaying(false)
        setCurrentTime(0)
        setDuration(0)
        setActiveCheckpointId(null)
        setRevealedCheckpointIds([])

        if (!container || !trackUrl) {
            wavesurferRef.current = null
            return
        }

        const waveSurfer = WaveSurfer.create({
            container,
            url: trackUrl,
            height: WAVEFORM_HEIGHT,
            waveColor: '#ccc',
            progressColor: '#7f8cff',
            cursorWidth: 0,
            barWidth: 3,
            barGap: 2,
            barRadius: 999,
            normalize: true,
            dragToSeek: true,
        })

        wavesurferRef.current = waveSurfer
        setErrorMessage('')

        waveSurfer.on('ready', () => {
            setIsReady(true)
            setDuration(waveSurfer.getDuration())
            setStatusMessage(getStatusMessage(audioSource))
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
                    : 'Unable to load the in-memory recording.',
            )
        })

        return () => {
            waveSurfer.destroy()
            wavesurferRef.current = null
        }
    }, [audioSource, trackUrl])

    useEffect(() => {
        return () => {
            if (mediaRecorderRef.current?.state === 'recording') {
                mediaRecorderRef.current.stop()
            }
            stopRecordingStream()
            releaseRecordedAudioUrl()
        }
    }, [])

    useEffect(() => {
        if (!isReady) {
            return
        }

        const reachedCheckpointIds = getReachedCheckpointIds(
            visibleCheckpoints,
            currentTime,
        )

        setRevealedCheckpointIds(reachedCheckpointIds)
        setActiveCheckpointId(reachedCheckpointIds.at(-1) ?? null)
    }, [currentTime, isReady, visibleCheckpoints])

    useEffect(() => {
        if (mode === 'view') {
            setDraggedCheckpointId(null)
            setActiveEditorBlockId(null)
        }
    }, [mode])

    useEffect(() => {
        if (isAudioDockCollapsed) {
            return
        }

        const waveSurfer = wavesurferRef.current

        if (!waveSurfer || !isReady) {
            return
        }

        const redrawWaveform = () => {
            waveSurfer.setOptions({ height: WAVEFORM_HEIGHT })
        }

        const frameId = window.requestAnimationFrame(redrawWaveform)
        const timeoutId = window.setTimeout(redrawWaveform, 120)

        return () => {
            window.cancelAnimationFrame(frameId)
            window.clearTimeout(timeoutId)
        }
    }, [isAudioDockCollapsed, isReady])

    useEffect(() => {
        const referencedIds = new Set(
            contentBlocks
                .map((block) => block.checkpointId)
                .filter((id): id is string => id !== null),
        )

        setCheckpoints((currentCheckpoints) => {
            const nextCheckpoints = currentCheckpoints.filter((checkpoint) =>
                referencedIds.has(checkpoint.id),
            )

            if (
                nextCheckpoints.length === currentCheckpoints.length &&
                nextCheckpoints.every(
                    (checkpoint, index) => checkpoint === currentCheckpoints[index],
                )
            ) {
                return currentCheckpoints
            }

            return nextCheckpoints
        })
    }, [contentBlocks])

    const addCheckpointForBlock = (contentBlockId: string) => {
        const nextCheckpointId = makeCheckpointId(checkpoints)
        const nextTime = getCurrentPlaybackTime()

        setCheckpoints((currentCheckpoints) =>
            sortCheckpoints([
                ...currentCheckpoints,
                {
                    id: nextCheckpointId,
                    time: nextTime,
                    message: `Checkpoint created at ${formatTime(nextTime)}.`,
                },
            ]),
        )

        setBlockCheckpoint(contentBlockId, nextCheckpointId)
        setActiveEditorBlockId(contentBlockId)
        setActiveCheckpointId(nextCheckpointId)
    }

    const deleteCheckpointForBlock = (contentBlockId: string) => {
        const checkpointId = getCheckpointIdForBlock(contentBlockId)

        if (checkpointId === null) {
            return
        }

        setCheckpoints((currentCheckpoints) =>
            currentCheckpoints.filter((checkpoint) => checkpoint.id !== checkpointId),
        )
        setContentBlocks((currentBlocks) =>
            currentBlocks.map((block) =>
                block.checkpointId === checkpointId
                    ? {
                          ...block,
                          checkpointId: null,
                          defaultVisible: true,
                      }
                    : block,
            ),
        )

        if (activeCheckpointId === checkpointId) {
            setActiveCheckpointId(null)
        }

        setActiveEditorBlockId(contentBlockId)
    }

    const updateCheckpointForBlock = (contentBlockId: string) => {
        const checkpointId = getCheckpointIdForBlock(contentBlockId)

        if (checkpointId === null) {
            return
        }

        updateCheckpointTime(checkpointId, getCurrentPlaybackTime())
        setActiveEditorBlockId(contentBlockId)
        setActiveCheckpointId(checkpointId)
    }

    const handleCheckpointPointerDown = (
        event: ReactPointerEvent<HTMLDivElement>,
        checkpointId: string,
    ) => {
        if (mode !== 'edit') {
            return
        }

        const nextTime = getTimeFromPointer(event.clientX)

        if (nextTime === null) {
            return
        }

        event.preventDefault()
        event.stopPropagation()
        event.currentTarget.setPointerCapture(event.pointerId)

        setDraggedCheckpointId(checkpointId)
        setActiveCheckpointId(checkpointId)
        setActiveEditorBlockId(editorBlockByCheckpointId[checkpointId]?.id ?? null)
        updateCheckpointTime(checkpointId, nextTime)
    }

    const handleCheckpointPointerMove = (
        event: ReactPointerEvent<HTMLDivElement>,
        _checkpointId: string,
    ) => {
        if (mode !== 'edit' || draggedCheckpointId === null) {
            return
        }

        const nextTime = getTimeFromPointer(event.clientX)

        if (nextTime === null) {
            return
        }

        event.preventDefault()
        updateCheckpointTime(draggedCheckpointId, nextTime)
    }

    const handleCheckpointPointerEnd = (
        event: ReactPointerEvent<HTMLDivElement>,
        _checkpointId: string,
    ) => {
        if (mode !== 'edit' || draggedCheckpointId === null) {
            return
        }

        const nextTime = getTimeFromPointer(event.clientX)

        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId)
        }

        if (nextTime !== null) {
            updateCheckpointTime(draggedCheckpointId, nextTime)
        }

        setDraggedCheckpointId(null)
    }

    const handleTogglePlayback = async () => {
        const waveSurfer = wavesurferRef.current

        if (!waveSurfer || !isReady) {
            return
        }

        await waveSurfer.playPause()
    }

    const handleToggleRecording = async () => {
        if (isRecording) {
            mediaRecorderRef.current?.stop()
            return
        }

        if (
            typeof navigator === 'undefined' ||
            !navigator.mediaDevices ||
            typeof MediaRecorder === 'undefined'
        ) {
            setErrorMessage('Audio recording is not supported in this browser.')
            return
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            const mimeType = getSupportedRecordingMimeType()
            const mediaRecorder = mimeType
                ? new MediaRecorder(stream, { mimeType })
                : new MediaRecorder(stream)

            mediaStreamRef.current = stream
            mediaRecorderRef.current = mediaRecorder
            recordingChunksRef.current = []

            setErrorMessage('')
            setStatusMessage('Recording in memory...')
            setIsRecording(true)

            mediaRecorder.addEventListener('dataavailable', (event) => {
                if (event.data.size > 0) {
                    recordingChunksRef.current.push(event.data)
                }
            })

            mediaRecorder.addEventListener('stop', () => {
                const audioBlob = new Blob(recordingChunksRef.current, {
                    type: mediaRecorder.mimeType || mimeType || 'audio/webm',
                })
                const nextTrackUrl = URL.createObjectURL(audioBlob)

                releaseRecordedAudioUrl()
                recordedAudioUrlRef.current = nextTrackUrl
                setAudioSource('memory')
                setTrackUrl(nextTrackUrl)
                setIsRecording(false)
                setStatusMessage(
                    'Recorded clip saved in memory and loaded over the disk track.',
                )
                stopRecordingStream()
            })

            mediaRecorder.addEventListener('error', () => {
                setErrorMessage('Recording failed before the clip could be saved.')
                setIsRecording(false)
                stopRecordingStream()
            })

            mediaRecorder.start()
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : 'Microphone access was denied.',
            )
            setIsRecording(false)
            setStatusMessage('Record a clip to create an in-memory audio track.')
            stopRecordingStream()
        }
    }

    return (
        <>
            <main className="app-shell">
                <section
                    className={`checkpoint-banner ${
                        mode === 'view' ? 'checkpoint-banner-view' : ''
                    }`}
                    aria-live="assertive"
                >
                    <div
                        className={`checkpoint-slide ${
                            mode === 'view' ? 'checkpoint-slide-view' : ''
                        }`}
                    >
                        <div className="checkpoint-slide-header">
                            <p className="checkpoint-slide-label">Checkpoint slide</p>
                            <SlideModeToggle mode={mode} onModeChange={setMode} />
                        </div>

                        {mode === 'edit' ? (
                            <p className="checkpoint-slide-helper">
                                All blocks are visible. Drag any waveform marker to
                                retime it, or use the controls on each block to attach
                                content to the current playhead.
                            </p>
                        ) : null}

                        {mode === 'view' ? (
                            <SlidePreview
                                activeCheckpointId={activeCheckpointId}
                                renderedContentBlocks={renderedContentBlocks}
                                slideTitle={visibleSlideTitle}
                            />
                        ) : (
                            <SlideEditor
                                activeCheckpointId={activeCheckpointId}
                                activeEditorBlockId={activeEditorBlockId}
                                contentBlocks={renderedContentBlocks}
                                onAddCheckpointForBlock={addCheckpointForBlock}
                                onChangeContent={updateContentBlockContent}
                                onDeleteCheckpointForBlock={deleteCheckpointForBlock}
                                onUpdateCheckpointForBlock={updateCheckpointForBlock}
                                onSelectBlock={(block) => {
                                    setActiveEditorBlockId(block.id)
                                    setActiveCheckpointId(block.checkpointId)
                                }}
                                revealedCheckpointIds={revealedCheckpointIds}
                            />
                        )}
                    </div>
                </section>
            </main>

            <WaveformPanel
                activeCheckpointId={activeCheckpointId}
                checkpointLabelById={checkpointLabelById}
                currentTime={currentTime}
                draggedCheckpointId={draggedCheckpointId}
                duration={duration}
                errorMessage={errorMessage}
                hasAudio={trackUrl !== null}
                isCollapsed={isAudioDockCollapsed}
                isPlaying={isPlaying}
                isRecording={isRecording}
                isReady={isReady}
                mode={mode}
                onCheckpointPointerDown={handleCheckpointPointerDown}
                onCheckpointPointerEnd={handleCheckpointPointerEnd}
                onCheckpointPointerMove={handleCheckpointPointerMove}
                onToggleRecording={handleToggleRecording}
                onToggleCollapsed={() => {
                    setIsAudioDockCollapsed((current) => !current)
                }}
                onTogglePlayback={handleTogglePlayback}
                statusMessage={statusMessage}
                visibleCheckpoints={visibleCheckpoints}
                waveformRef={waveformRef}
                waveformStageRef={waveformStageRef}
            />
        </>
    )
}
