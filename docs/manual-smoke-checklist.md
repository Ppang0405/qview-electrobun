# qView Manual Smoke Checklist

## Static Images

- Open JPG, PNG, WEBP, and BMP from the file dialog
- Verify title updates to `qView - <filename>`
- Verify file info overlay shows filename, dimensions, and size

## Navigation

- Move previous/next with `Left` and `Right`
- Jump to first/last image with `Home` and `End`
- Confirm adjacent navigation feels immediate after the first load

## Viewer Transforms

- Zoom in/out with `Cmd/Ctrl +`, `Cmd/Ctrl -`, and reset with `Cmd/Ctrl 0`
- Pan while zoomed with mouse drag and wheel scrolling
- Rotate, mirror, and flip while zoomed and confirm transforms compose correctly
- Switch between actual size and fit-to-window without losing transform integrity

## Full Screen

- Enter and exit fullscreen with `F11`
- Enter fullscreen with `Alt+Enter`
- On macOS, enter fullscreen with `Ctrl+Cmd+F`
- Exit fullscreen with `Escape`

## Input Surfaces

- Drag and drop an image file directly into the window
- Paste an image from the system clipboard
- Open the context menu and use recent files, transforms, and file-info actions

## GIFs

- Open an animated GIF
- Pause and resume with `P`
- Step one frame at a time with `N` while paused
- Change playback speed with `[` and `]`
