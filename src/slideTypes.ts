export type SlideMode = 'view' | 'edit'

export type CheckpointSeed = {
    id: string
    time: number
    message?: string
}

export type ContentBlockRole = 'title' | 'bullet'

export type ContentBlockSeed = {
    id: string
    content: string
    role?: ContentBlockRole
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
