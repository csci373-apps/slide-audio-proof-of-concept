# Slide + Audio Editor

Small React + Vite app for syncing slide content to an audio track.

The app does two jobs:

1. `View mode` plays the audio and reveals slide content when checkpoints are reached.
2. `Edit mode` lets you retime those checkpoints and update the slide copy in memory.

## Tech Stack

- React 19
- TypeScript
- Vite
- WaveSurfer.js

## Run Locally

```bash
npm install
npm run dev
```

Then open the local Vite URL shown in the terminal.

To build for production:

```bash
npm run build
```

## Project Layout

- [`src/App.tsx`](/Users/svanwart/unca/csci373/player/src/App.tsx): top-level state and app behavior
- [`src/components/SlidePreview.tsx`](/Users/svanwart/unca/csci373/player/src/components/SlidePreview.tsx): presentation view
- [`src/components/SlideEditor.tsx`](/Users/svanwart/unca/csci373/player/src/components/SlideEditor.tsx): editing UI for blocks
- [`src/components/WaveformPanel.tsx`](/Users/svanwart/unca/csci373/player/src/components/WaveformPanel.tsx): audio dock and draggable checkpoint markers
- [`src/slideUtils.ts`](/Users/svanwart/unca/csci373/player/src/slideUtils.ts): shared helpers for labels, checkpoint math, and seed normalization
- [`src/slideTypes.ts`](/Users/svanwart/unca/csci373/player/src/slideTypes.ts): shared TypeScript types
- [`src/checkpoints.json`](/Users/svanwart/unca/csci373/player/src/checkpoints.json): starter slide content and checkpoint timing data

## How The Data Model Works

There are two main pieces of state:

- `checkpoints`: timestamp markers on the audio timeline
- `contentBlocks`: slide blocks that are either always visible or assigned to a checkpoint

Each content block can:

- stay visible all the time with `checkpointId: null`
- appear when its assigned checkpoint is reached

The title is just another content block with `role: "title"`.

## Editing Notes

- Audio is loaded from `public/ai-demo.mp3` by default.
- Recording does not overwrite the file on disk. It replaces the current track in browser memory only.
- Dragging markers in `Edit mode` changes checkpoint times.
- Adding or deleting checkpoint assignments updates the waveform markers automatically.


## Handoff Notes

- Most behavior lives in [`src/App.tsx`](/Users/svanwart/unca/csci373/player/src/App.tsx), but shared math and normalization were intentionally moved into [`src/slideUtils.ts`](/Users/svanwart/unca/csci373/player/src/slideUtils.ts) to keep the component easier to read.
- The seed JSON allows checkpoint messages to be omitted; the app fills in sensible defaults during normalization.
- The UI currently edits data in memory only. Refreshing the page resets it to the values in [`src/checkpoints.json`](/Users/svanwart/unca/csci373/player/src/checkpoints.json).
