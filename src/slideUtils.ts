import type { Checkpoint, ContentBlock, SlideConfig } from './slideTypes'

export const CHECKPOINT_EPSILON = 0.15

export function sortCheckpoints(checkpoints: Checkpoint[]) {
    return [...checkpoints].sort((left, right) => left.time - right.time)
}

export function getReachedCheckpointIds(
    checkpoints: Checkpoint[],
    time: number,
) {
    return checkpoints
        .filter((checkpoint) => checkpoint.time <= time + CHECKPOINT_EPSILON)
        .map((checkpoint) => checkpoint.id)
}

export function clamp(value: number, minimum: number, maximum: number) {
    return Math.min(Math.max(value, minimum), maximum)
}

export function roundToHundredths(value: number) {
    return Number(value.toFixed(2))
}

export function getAlphabeticLabel(value: number) {
    let label = ''
    let current = value

    while (current > 0) {
        current -= 1
        label = String.fromCharCode(65 + (current % 26)) + label
        current = Math.floor(current / 26)
    }

    return label || '?'
}

export function normalizeCheckpoints(slideConfig: SlideConfig) {
    return sortCheckpoints(
        slideConfig.checkpoints.map((checkpoint) => ({
            ...checkpoint,
            message:
                checkpoint.message ??
                `Reveal content at ${checkpoint.time.toFixed(2)} seconds.`,
        })),
    )
}

export function normalizeContentBlocks(slideConfig: SlideConfig): ContentBlock[] {
    return slideConfig.contentBlocks.map((block, index) => ({
        ...block,
        role: block.role ?? 'bullet',
        order: index + 1,
    }))
}
