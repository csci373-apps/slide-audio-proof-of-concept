export type SlideMode = 'view' | 'edit'

export type CheckpointSeed = {
    id: string
    time: number
    message: string
}

export type ContentBlockSeed = {
    id: string
    title: string
    content: string
    checkpointId: string | null
    defaultVisible: boolean
}

export type SlideConfig = {
    slideTitle: string
    checkpoints: CheckpointSeed[]
    contentBlocks: ContentBlockSeed[]
}

export type Checkpoint = CheckpointSeed

export type ContentBlock = ContentBlockSeed & {
    order: number
}
