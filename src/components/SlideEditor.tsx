import { useLayoutEffect, useRef } from 'react'
import type { ContentBlock } from '../slideTypes'

type SlideEditorProps = {
    activeCheckpointId: string | null
    activeEditorBlockId: string | null
    contentBlocks: ContentBlock[]
    onAddCheckpointForBlock: (contentBlockId: string) => void
    onChangeContent: (contentBlockId: string, nextContent: string) => void
    onDeleteCheckpointForBlock: (contentBlockId: string) => void
    onUpdateCheckpointForBlock: (contentBlockId: string) => void
    onSelectBlock: (block: ContentBlock) => void
    revealedCheckpointIds: string[]
}

function formatBlockLabel(order: number) {
    let label = ''
    let current = order

    while (current > 0) {
        current -= 1
        label = String.fromCharCode(65 + (current % 26)) + label
        current = Math.floor(current / 26)
    }

    return label || '?'
}

type EditableTextProps = {
    className: string
    onChange: (nextValue: string) => void
    onSelect: () => void
    tagName: 'div' | 'h2'
    value: string
}

function EditableText({
    className,
    onChange,
    onSelect,
    tagName,
    value,
}: EditableTextProps) {
    const elementRef = useRef<HTMLElement | null>(null)

    useLayoutEffect(() => {
        const element = elementRef.current

        if (!element) {
            return
        }

        if (document.activeElement === element) {
            return
        }

        if (element.textContent !== value) {
            element.textContent = value
        }
    }, [value])

    if (tagName === 'h2') {
        return (
            <h2
                ref={elementRef as React.RefObject<HTMLHeadingElement>}
                className={className}
                contentEditable
                suppressContentEditableWarning
                onClick={(event) => {
                    event.stopPropagation()
                    onSelect()
                }}
                onInput={(event) => {
                    onChange(event.currentTarget.textContent ?? '')
                }}
            />
        )
    }

    return (
        <div
            ref={elementRef as React.RefObject<HTMLDivElement>}
            className={className}
            contentEditable
            suppressContentEditableWarning
            onClick={(event) => {
                event.stopPropagation()
                onSelect()
            }}
            onInput={(event) => {
                onChange(event.currentTarget.textContent ?? '')
            }}
        />
    )
}

export function SlideEditor({
    activeCheckpointId,
    activeEditorBlockId,
    contentBlocks,
    onAddCheckpointForBlock,
    onChangeContent,
    onDeleteCheckpointForBlock,
    onUpdateCheckpointForBlock,
    onSelectBlock,
    revealedCheckpointIds,
}: SlideEditorProps) {
    const titleBlock =
        contentBlocks.find((block) => block.role === 'title') ?? null
    const bodyBlocks = contentBlocks.filter((block) => block.role !== 'title')

    const renderActionButtons = (block: ContentBlock) => {
        if (block.checkpointId) {
            return (
                <>
                    <button
                        type="button"
                        className="content-block-menu-button"
                        aria-label="Update checkpoint to current playhead"
                        onClick={(event) => {
                            event.stopPropagation()
                            onUpdateCheckpointForBlock(block.id)
                        }}
                    >
                        <i
                            className="fa-solid fa-map-pin content-block-action-icon"
                            aria-hidden="true"
                        />
                    </button>
                    <button
                        type="button"
                        className="content-block-menu-button content-block-menu-button-danger"
                        aria-label="Delete checkpoint"
                        onClick={(event) => {
                            event.stopPropagation()
                            onDeleteCheckpointForBlock(block.id)
                        }}
                    >
                        <i
                            className="fa-solid fa-trash content-block-action-icon"
                            aria-hidden="true"
                        />
                    </button>
                </>
            )
        }

        return (
            <button
                type="button"
                className="content-block-menu-button"
                aria-label="Add checkpoint at current playhead"
                onClick={(event) => {
                    event.stopPropagation()
                    onAddCheckpointForBlock(block.id)
                }}
            >
                <i
                    className="fa-solid fa-plus content-block-action-icon"
                    aria-hidden="true"
                />
            </button>
        )
    }

    const renderAssignment = (block: ContentBlock) =>
        block.checkpointId ? '' : 'Always visible'

    const shouldShowActions = (block: ContentBlock) =>
        activeEditorBlockId === block.id

    return (
        <div className="checkpoint-slide-stage">
            <div className="checkpoint-slide-surface checkpoint-slide-surface-editor">
                <div className="checkpoint-slide-surface-header">
                    <p className="checkpoint-slide-kicker">Audio-synced slide</p>
                    {titleBlock ? (
                        <article
                            id={titleBlock.id}
                            className={`checkpoint-editor-title-card ${
                                activeEditorBlockId === titleBlock.id
                                    ? 'checkpoint-slide-item-active'
                                    : ''
                            }`}
                            onClick={() => {
                                onSelectBlock(titleBlock)
                            }}
                        >
                            <div className="checkpoint-editor-title-card-header">
                                <span className="checkpoint-slide-number checkpoint-slide-number-inline">
                                    {formatBlockLabel(titleBlock.order)}
                                </span>
                                <div className="checkpoint-editor-title-copy">
                                    <EditableText
                                        className="checkpoint-slide-title checkpoint-slide-title-editor checkpoint-editor-editable"
                                        onChange={(nextValue) => {
                                            onChangeContent(
                                                titleBlock.id,
                                                nextValue,
                                            )
                                        }}
                                        onSelect={() => {
                                            onSelectBlock(titleBlock)
                                        }}
                                        tagName="h2"
                                        value={titleBlock.content}
                                    />
                                    <div className="content-block-controls">
                                        <p className="checkpoint-slide-assignment">
                                            {renderAssignment(titleBlock)}
                                        </p>
                                        {shouldShowActions(titleBlock)
                                            ? renderActionButtons(titleBlock)
                                            : null}
                                    </div>
                                </div>
                            </div>
                        </article>
                    ) : null}
                </div>

                <ul className="checkpoint-bullet-list checkpoint-editor-list">
                    {bodyBlocks.map((block) => {
                        const isAssignedToActiveCheckpoint =
                            block.checkpointId !== null &&
                            block.checkpointId === activeCheckpointId
                        const isEditorActive = activeEditorBlockId === block.id
                        const isTriggered =
                            block.checkpointId === null ||
                            revealedCheckpointIds.includes(block.checkpointId)

                        return (
                            <li
                                key={block.id}
                                id={block.id}
                                className={`checkpoint-bullet-item checkpoint-editor-item ${
                                    isAssignedToActiveCheckpoint || isEditorActive
                                        ? 'checkpoint-slide-item-active'
                                        : ''
                                } ${
                                    isTriggered
                                        ? 'checkpoint-slide-item-triggered'
                                        : 'checkpoint-slide-item-pending'
                                }`}
                                onClick={() => {
                                    onSelectBlock(block)
                                }}
                            >
                                <div className="checkpoint-editor-card">
                                    <div className="checkpoint-slide-copy-header">
                                        <div className="checkpoint-slide-copy-title-group">
                                            <span className="checkpoint-slide-number checkpoint-slide-number-inline">
                                                {formatBlockLabel(block.order)}
                                            </span>
                                            <div className="checkpoint-bullet-copy">
                                                <EditableText
                                                    className="checkpoint-bullet-body checkpoint-bullet-body-editor checkpoint-editor-editable"
                                                    onChange={(nextValue) => {
                                                        onChangeContent(
                                                            block.id,
                                                            nextValue,
                                                        )
                                                    }}
                                                    onSelect={() => {
                                                        onSelectBlock(block)
                                                    }}
                                                    tagName="div"
                                                    value={block.content}
                                                />
                                            </div>
                                        </div>
                                        <div className="content-block-controls">
                                            <p className="checkpoint-slide-assignment">
                                                {renderAssignment(block)}
                                            </p>
                                            {shouldShowActions(block)
                                                ? renderActionButtons(block)
                                                : null}
                                        </div>
                                    </div>
                                </div>
                            </li>
                        )
                    })}
                </ul>
            </div>
        </div>
    )
}
