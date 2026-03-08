# qView-Electrobun

A lightweight, keyboard-driven desktop image viewer — a recreation of [qView](https://github.com/jurplel/qView) using [Electrobun](https://electrobun.dev/) (Bun + TypeScript).

## Goal

Build a fast, minimal image viewer that opens instantly, stays out of the way, and does one thing well: display images. No bloated menus, no project management — just open a file and browse.

## Stack

- **Runtime**: Bun
- **Framework**: Electrobun (native desktop apps with a webview)
- **Language**: TypeScript (strict mode)
- **Tests**: `bun test`

## Features

- Open images via dialog, drag-and-drop, or clipboard paste
- Browse sibling files in a folder with arrow keys
- Zoom, pan, rotate, mirror, flip
- Animated GIF playback with pause/step/speed controls
- Full-screen mode
- Recent files list
- Right-click context menu
- Formats: JPEG, PNG, GIF, WebP, BMP

## Project Structure

```
docs/                 # Implementation plan & research notes
qview-bun-app/        # The Electrobun application
  src/
    bun/              # Main process — file I/O, window, RPC handlers
    mainview/         # Webview — UI, keyboard, display, GIF player
    shared/           # Types, constants, utilities shared across processes
  tests/              # Unit tests (bun:test)
```

## Getting Started

```sh
cd qview-bun-app
bun install
bun run dev          # Launch in dev mode with hot reload
bun test             # Run all tests
bun run build:canary # Build a distributable .app
```
