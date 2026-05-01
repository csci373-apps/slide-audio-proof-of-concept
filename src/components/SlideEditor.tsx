import { formatTime } from '../formatTime'
import type { Checkpoint, ContentBlock } from '../slideTypes'

type SlideEditorProps = {
    activeCheckpointId: string | null
    activeEditorBlockId: string | null
    checkpointNumberById: Record<string, number>
    contentBlocks: ContentBlock[]
    onAddCheckpointForBlock: (contentBlockId: string) => void
    onDeleteCheckpointForBlock: (contentBlockId: string) => void
    onSelectBlock: (block: ContentBlock) => void
    onToggleBlockMenu: (blockId: string) => void
    openMenuBlockId: string | null
    revealedCheckpointIds: string[]
    visibleCheckpoints: Checkpoint[]
}

export function SlideEditor({
    activeCheckpointId,
    activeEditorBlockId,
    checkpointNumberById,
    contentBlocks,
    onAddCheckpointForBlock,
    onDeleteCheckpointForBlock,
    onSelectBlock,
    onToggleBlockMenu,
    openMenuBlockId,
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
                    block.checkpointId !== null &&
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
                                        {block.order}
                                    </span>
                                    <p className="checkpoint-slide-message">
                                        {block.content}
                                    </p>
                                </div>
                                <div className="content-block-controls">
                                    <p className="checkpoint-slide-assignment">
                                        {block.checkpointId
                                            ? `${checkpointNumberById[block.checkpointId] ?? block.order} @ ${formatTime(
                                                  assignedCheckpoint?.time ?? 0,
                                              )}`
                                            : 'Always visible'}
                                    </p>
                                    <button
                                        type="button"
                                        className={`content-block-menu-button ${
                                            openMenuBlockId === block.id
                                                ? 'content-block-menu-button-active'
                                                : ''
                                        }`}
                                        aria-label={`Open actions for ${block.title}`}
                                        onClick={(event) => {
                                            event.stopPropagation()
                                            onToggleBlockMenu(block.id)
                                        }}
                                    >
                                        Edit
                                    </button>
                                </div>
                            </div>

                            {openMenuBlockId === block.id ? (
                                <div
                                    className="content-block-menu"
                                    onClick={(event) => {
                                        event.stopPropagation()
                                    }}
                                >
                                    {block.checkpointId ? (
                                        <>
                                            <p className="content-block-menu-note">
                                                Drag the highlighted timeline marker to
                                                retime this checkpoint.
                                            </p>
                                            <span className="content-block-menu-divider">
                                                or
                                            </span>
                                            <button
                                                type="button"
                                                className="content-block-menu-action content-block-menu-action-danger"
                                                onClick={() => {
                                                    onDeleteCheckpointForBlock(block.id)
                                                }}
                                            >
                                                Remove checkpoint
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <p className="content-block-menu-note">
                                                Add a checkpoint at the current playhead
                                                to reveal this block later.
                                            </p>
                                            <span className="content-block-menu-divider">
                                                or
                                            </span>
                                            <button
                                                type="button"
                                                className="content-block-menu-action"
                                                onClick={() => {
                                                    onAddCheckpointForBlock(block.id)
                                                }}
                                            >
                                                Add checkpoint at playhead
                                            </button>
                                        </>
                                    )}
                                </div>
                            ) : null}
                        </div>
                    </article>
                )
            })}
        </div>
    )
}
