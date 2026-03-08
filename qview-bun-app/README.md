# qView Electrobun

A fast, minimal desktop image viewer built with Electrobun.

## Current Core Features

- Minimal image-first viewer UI
- Open local image files with native dialog
- Folder navigation with `Left`, `Right`, `Home`, and `End`
- Unified zoom, pan, rotate, mirror, and flip transforms
- Full-screen toggle with `F11`, `Alt+Enter`, and `Ctrl+Cmd+F` on macOS
- Drag and drop to open files directly
- Paste image clipboard contents into the viewer
- Recent files list persisted in app data
- File info overlay
- Context menu for common viewer actions
- GIF playback controls backed by a decoder/canvas pipeline

## Supported Formats

- JPEG / JPG
- PNG
- GIF
- WEBP
- BMP

TIFF is intentionally out of scope for this pass.

## Development

```bash
bun dev
```

## Tests

```bash
bun test
```

## Build

```bash
bun run build:canary
```

The current macOS build flow may still fail at the DMG creation step if `hdiutil` is unavailable or misconfigured. Bundling completes before that packaging step.

## Deferred

- Preferences UI
- Custom shortcut remapping
- TIFF support
