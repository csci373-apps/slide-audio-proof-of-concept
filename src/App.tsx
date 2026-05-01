import { useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import WaveSurfer from 'wavesurfer.js'
import { SlideEditor } from './components/SlideEditor'
import { SlideModeToggle } from './components/SlideModeToggle'
import { SlidePreview } from './components/SlidePreview'
import { WaveformPanel } from './components/WaveformPanel'
import checkpointData from './checkpoints.json'
import { formatTime } from './formatTime'
import type { Checkpoint, ContentBlock, SlideConfig, SlideMode } from './slideTypes'

const TRACK_FILE_NAME = 'louisarmstrong.m4a'
const TRACK_URL = `${import.meta.env.BASE_URL}${TRACK_FILE_NAME}`
const CHECKPOINT_EPSILON = 0.15
const WAVEFORM_HEIGHT = 56

function sortCheckpoints(checkpoints: Checkpoint[]) {
    return [...checkpoints].sort((left, right) => left.time - right.time)
}

function getReachedCheckpointIds(checkpoints: Checkpoint[], time: number) {
    return checkpoints
        .filter((checkpoint) => checkpoint.time <= time + CHECKPOINT_EPSILON)
        .map((checkpoint) => checkpoint.id)
}

function clamp(value: number, minimum: number, maximum: number) {
    return Math.min(Math.max(value, minimum), maximum)
}

function formatCheckpointLabel(value: number) {
    let label = ''
    let current = value

    while (current > 0) {
        current -= 1
        label = String.fromCharCode(65 + (current % 26)) + label
        current = Math.floor(current / 26)
    }

    return label || '?'
}

const slideConfig = checkpointData as SlideConfig

export default function App() {
    const waveformRef = useRef<HTMLDivElement | null>(null)
    const waveformStageRef = useRef<HTMLDivElement | null>(null)
    const wavesurferRef = useRef<WaveSurfer | null>(null)
    const [mode, setMode] = useState<SlideMode>('view')
    const [isReady, setIsReady] = useState(false)
    const [isPlaying, setIsPlaying] = useState(false)
    const [currentTime, setCurrentTime] = useState(0)
    const [duration, setDuration] = useState(0)
    const [errorMessage, setErrorMessage] = useState('')
    const [checkpoints, setCheckpoints] = useState<Checkpoint[]>(() =>
        sortCheckpoints(
            slideConfig.checkpoints.map((checkpoint) => ({
                ...checkpoint,
            })),
        ),
    )
    const [contentBlocks, setContentBlocks] = useState<ContentBlock[]>(() =>
        slideConfig.contentBlocks.map((block, index) => ({
            ...block,
            role: block.role ?? 'bullet',
            order: index + 1,
        })),
    )
    const [activeCheckpointId, setActiveCheckpointId] = useState<string | null>(null)
    const [revealedCheckpointIds, setRevealedCheckpointIds] = useState<string[]>([])
    const [draggedCheckpointId, setDraggedCheckpointId] = useState<string | null>(null)
    const [activeEditorBlockId, setActiveEditorBlockId] = useState<string | null>(null)
    const [isAudioDockCollapsed, setIsAudioDockCollapsed] = useState(false)

    const trackUrl = useMemo(() => TRACK_URL, [])
    const orderedCheckpoints = useMemo(
        () => sortCheckpoints(checkpoints),
        [checkpoints],
    )
    const checkpointNumberById = useMemo(
        () =>
            Object.fromEntries(
                contentBlocks
                    .filter((block) => block.checkpointId !== null)
                    .map((block) => [block.checkpointId, block.order]),
            ) as Record<string, number>,
        [contentBlocks],
    )
    const checkpointLabelById = useMemo(
        () =>
            Object.fromEntries(
                Object.entries(checkpointNumberById).map(([id, value]) => [
                    id,
                    formatCheckpointLabel(value),
                ]),
            ) as Record<string, string>,
        [checkpointNumberById],
    )
    const visibleCheckpoints = useMemo(
        () =>
            orderedCheckpoints.filter(
                (checkpoint) =>
                    checkpoint.time >= 0 &&
                    (duration === 0 || checkpoint.time <= duration),
            ),
        [orderedCheckpoints, duration],
    )
    const editorBlockByCheckpointId = useMemo(
        () =>
            Object.fromEntries(
                contentBlocks
                    .filter((block) => block.checkpointId !== null)
                    .map((block) => [block.checkpointId, block]),
            ) as Record<string, ContentBlock>,
        [contentBlocks],
    )
    const renderedContentBlocks = useMemo(() => {
        if (mode === 'edit') {
            return contentBlocks
        }

        return contentBlocks.filter(
            (block) =>
                block.role !== 'title' &&
                (block.defaultVisible ||
                (block.checkpointId !== null &&
                    revealedCheckpointIds.includes(block.checkpointId))),
        )
    }, [contentBlocks, mode, revealedCheckpointIds])
    const visibleSlideTitle = useMemo(() => {
        const titleBlock = contentBlocks.find(
            (block) => block.role === 'title',
        )

        if (!titleBlock) {
            return slideConfig.slideTitle
        }

        if (mode === 'edit') {
            return titleBlock.content
        }

        const isVisible =
            titleBlock.defaultVisible ||
            (titleBlock.checkpointId !== null &&
                revealedCheckpointIds.includes(titleBlock.checkpointId))

        return isVisible ? titleBlock.content : ''
    }, [contentBlocks, mode, revealedCheckpointIds])

    useEffect(() => {
        const container = waveformRef.current

        if (!container) {
            return
        }

        const waveSurfer = WaveSurfer.create({
            container,
            url: trackUrl,
            height: WAVEFORM_HEIGHT,
            waveColor: '#ccc',
            progressColor: '#7f8cff',
            // cursorColor: 'transparent',
            cursorWidth: 0,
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
        setRevealedCheckpointIds([])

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

    // Drop checkpoints no block references (e.g. after "Always visible" or reassign),
    // so waveform markers and counts match the editor.
    useEffect(() => {
        const referencedIds = new Set(
            contentBlocks
                .map((block) => block.checkpointId)
                .filter((id): id is string => id !== null),
        )

        setCheckpoints((previous) => {
            const next = previous.filter((checkpoint) =>
                referencedIds.has(checkpoint.id),
            )
            if (
                next.length === previous.length &&
                next.every((checkpoint, index) => checkpoint === previous[index])
            ) {
                return previous
            }
            return next
        })
    }, [contentBlocks])

    const updateCheckpointTime = (checkpointId: string, nextTime: number) => {
        setCheckpoints((currentCheckpoints) =>
            sortCheckpoints(
                currentCheckpoints.map((checkpoint) =>
                    checkpoint.id === checkpointId
                        ? { ...checkpoint, time: nextTime }
                        : checkpoint,
                ),
            ),
        )
    }

    const updateContentBlockAssignment = (
        contentBlockId: string,
        assignment: string,
    ) => {
        setContentBlocks((currentBlocks) =>
            currentBlocks.map((block) =>
                block.id === contentBlockId
                    ? assignment === 'always'
                        ? {
                              ...block,
                              checkpointId: null,
                              defaultVisible: true,
                          }
                        : {
                              ...block,
                              checkpointId: assignment,
                              defaultVisible: false,
                          }
                    : block,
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

    const makeCheckpointId = () => {
        const existingIds = new Set(checkpoints.map((checkpoint) => checkpoint.id))
        let nextIndex = checkpoints.length + 1

        while (existingIds.has(`checkpoint-${nextIndex}`)) {
            nextIndex += 1
        }

        return `checkpoint-${nextIndex}`
    }

    const addCheckpointForBlock = (contentBlockId: string) => {
        const nextCheckpointId = makeCheckpointId()
        const nextTime = Number(clamp(currentTime, 0, duration || currentTime || 0).toFixed(2))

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
        updateContentBlockAssignment(contentBlockId, nextCheckpointId)
        setActiveEditorBlockId(contentBlockId)
        setActiveCheckpointId(nextCheckpointId)
    }

    const deleteCheckpointForBlock = (contentBlockId: string) => {
        const checkpointId =
            contentBlocks.find((block) => block.id === contentBlockId)?.checkpointId ?? null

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
        const checkpointId =
            contentBlocks.find((block) => block.id === contentBlockId)?.checkpointId ?? null

        if (checkpointId === null) {
            return
        }

        const nextTime = Number(clamp(currentTime, 0, duration || currentTime || 0).toFixed(2))

        updateCheckpointTime(checkpointId, nextTime)
        setActiveEditorBlockId(contentBlockId)
        setActiveCheckpointId(checkpointId)
    }

    const getTimeFromPointer = (clientX: number) => {
        const waveformStage = waveformStageRef.current

        if (!waveformStage || duration <= 0) {
            return null
        }

        const bounds = waveformStage.getBoundingClientRect()
        const ratio = clamp((clientX - bounds.left) / bounds.width, 0, 1)

        return Number((ratio * duration).toFixed(2))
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
                                retime it, or use the selectors below to reassign a
                                block to a different checkpoint.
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
                isCollapsed={isAudioDockCollapsed}
                isPlaying={isPlaying}
                isReady={isReady}
                mode={mode}
                onCheckpointPointerDown={handleCheckpointPointerDown}
                onCheckpointPointerEnd={handleCheckpointPointerEnd}
                onCheckpointPointerMove={handleCheckpointPointerMove}
                onToggleCollapsed={() => {
                    setIsAudioDockCollapsed((current) => !current)
                }}
                onTogglePlayback={handleTogglePlayback}
                visibleCheckpoints={visibleCheckpoints}
                waveformRef={waveformRef}
                waveformStageRef={waveformStageRef}
            />
        </>
    )
}
