import { formatTime } from '../formatTime'
import type { Checkpoint, ContentBlock } from '../slideTypes'

type SlideEditorProps = {
    activeCheckpointId: string | null
    activeEditorBlockId: string | null
    checkpointLabelById: Record<string, string>
    contentBlocks: ContentBlock[]
    onAddCheckpointForBlock: (contentBlockId: string) => void
    onDeleteCheckpointForBlock: (contentBlockId: string) => void
    onUpdateCheckpointForBlock: (contentBlockId: string) => void
    onSelectBlock: (block: ContentBlock) => void
    revealedCheckpointIds: string[]
    visibleCheckpoints: Checkpoint[]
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

export function SlideEditor({
    activeCheckpointId,
    activeEditorBlockId,
    checkpointLabelById,
    contentBlocks,
    onAddCheckpointForBlock,
    onDeleteCheckpointForBlock,
    onUpdateCheckpointForBlock,
    onSelectBlock,
    revealedCheckpointIds,
    visibleCheckpoints,
}: SlideEditorProps) {
    return (
        <div className="checkpoint-slide-elements">
            {contentBlocks.map((block) => {
                const isAssignedToActiveCheckpoint =
                    block.checkpointId !== null &&
                    block.checkpointId === activeCheckpointId
                const isEditorActive = activeEditorBlockId === block.id
                const isTriggered =
                    block.checkpointId === null ||
                    revealedCheckpointIds.includes(block.checkpointId)
                const assignedCheckpoint = visibleCheckpoints.find(
                    (checkpoint) => checkpoint.id === block.checkpointId,
                )

                return (
                    <article
                        key={block.id}
                        id={block.id}
                        className={`checkpoint-slide-item ${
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
                        <div className="checkpoint-slide-copy">
                            <div className="checkpoint-slide-copy-header">
                                <div className="checkpoint-slide-copy-title-group">
                                    <span className="checkpoint-slide-number">
                                        {formatBlockLabel(block.order)}
                                    </span>
                                    <p className="checkpoint-slide-message">
                                        {block.content}
                                    </p>
                                </div>
                                <div className="content-block-controls">
                                    <p className="checkpoint-slide-assignment">
                                        {block.checkpointId
                                            ? ''
                                            : 'Always visible'}
                                    </p>
                                    {block.checkpointId ? (
                                        <>
                                            <button
                                                type="button"
                                                className="content-block-menu-button"
                                                onClick={(event) => {
                                                    event.stopPropagation()
                                                    onUpdateCheckpointForBlock(block.id)
                                                }}
                                            >
                                                Update
                                            </button>
                                            <button
                                                type="button"
                                                className="content-block-menu-button content-block-menu-button-danger"
                                                onClick={(event) => {
                                                    event.stopPropagation()
                                                    onDeleteCheckpointForBlock(block.id)
                                                }}
                                            >
                                                Delete
                                            </button>
                                        </>
                                    ) : (
                                        <button
                                            type="button"
                                            className="content-block-menu-button"
                                            onClick={(event) => {
                                                event.stopPropagation()
                                                onAddCheckpointForBlock(block.id)
                                            }}
                                        >
                                            Add
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </article>
                )
            })}
        </div>
    )
}
