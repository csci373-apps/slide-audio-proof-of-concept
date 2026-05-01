import type { ContentBlock } from '../slideTypes'

type SlidePreviewProps = {
    activeCheckpointId: string | null
    renderedContentBlocks: ContentBlock[]
    slideTitle: string
}

export function SlidePreview({
    activeCheckpointId,
    renderedContentBlocks,
    slideTitle,
}: SlidePreviewProps) {
    return (
        <div className="checkpoint-slide-stage">
            <div className="checkpoint-slide-surface">
                <div className="checkpoint-slide-surface-header">
                    <p className="checkpoint-slide-kicker">Audio-synced slide</p>
                    {slideTitle ? (
                        <h2 className="checkpoint-slide-title">{slideTitle}</h2>
                    ) : null}
                </div>

                {renderedContentBlocks.length === 0 ? (
                    ''
                ) : (
                    <ul className="checkpoint-bullet-list">
                        {renderedContentBlocks.map((block) => {
                            const isAssignedToActiveCheckpoint =
                                block.checkpointId !== null &&
                                block.checkpointId === activeCheckpointId

                            return (
                                <li
                                    key={block.id}
                                    id={block.id}
                                    className={`checkpoint-bullet-item ${
                                        isAssignedToActiveCheckpoint
                                            ? 'checkpoint-bullet-item-active'
                                            : ''
                                    }`}
                                >
                                    <span className="checkpoint-bullet-dot" />
                                    <div className="checkpoint-bullet-copy">
                                        <p className="checkpoint-bullet-body">
                                            {block.content}
                                        </p>
                                    </div>
                                </li>
                            )
                        })}
                    </ul>
                )}
            </div>
        </div>
    )
}
