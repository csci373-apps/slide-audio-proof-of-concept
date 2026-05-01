import type { SlideMode } from '../slideTypes'

type SlideModeToggleProps = {
    mode: SlideMode
    onModeChange: (mode: SlideMode) => void
}

export function SlideModeToggle({
    mode,
    onModeChange,
}: SlideModeToggleProps) {
    return (
        <div
            className="mode-toggle"
            role="tablist"
            aria-label="Checkpoint editor mode"
        >
            <button
                type="button"
                className={`mode-toggle-button ${
                    mode === 'view' ? 'mode-toggle-button-active' : ''
                }`}
                onClick={() => {
                    onModeChange('view')
                }}
            >
                View mode
            </button>
            <button
                type="button"
                className={`mode-toggle-button ${
                    mode === 'edit' ? 'mode-toggle-button-active' : ''
                }`}
                onClick={() => {
                    onModeChange('edit')
                }}
            >
                Edit mode
            </button>
        </div>
    )
}
