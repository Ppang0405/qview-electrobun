# qView-Electrobun Implementation Plan

> Detailed implementation plan for recreating qView using Electrobun

**Project**: qView Clone (Electrobun-based Image Viewer)
**Date**: 2026-03-08
**Framework**: Electrobun (Bun + TypeScript)
**Target**: macOS, Windows, Linux

---

## Table of Contents

1. [Project Structure](#project-structure)
2. [Core Requirements Implementation](#core-requirements-implementation)
3. [API Definitions](#api-definitions)
4. [Development Phases](#development-phases)
5. [Testing Checklist](#testing-checklist)

---

## Project Structure

```
qview-electrobun/
├── package.json
├── bun.lockb
├── electrobun.config.ts
├── tsconfig.json
│
├── src/
│   ├── bun/                          # Main process
│   │   ├── index.ts                  # Entry point
│   │   ├── window.ts                 # BrowserWindow management
│   │   ├── menu.ts                   # Application menu setup
│   │   ├── file-handler.ts           # File system operations
│   │   └── rpc.ts                    # RPC handlers setup
│   │
│   ├── webview/                      # Renderer process (UI)
│   │   ├── index.html                # Main UI template
│   │   ├── index.ts                  # Webview entry point & RPC setup
│   │   ├── image-display.ts          # Image rendering logic
│   │   ├── navigation.ts             # Keyboard & mouse navigation
│   │   ├── zoom.ts                   # Zoom & pan logic
│   │   ├── transforms.ts             # Rotate, mirror, flip
│   │   └── styles.css                # UI styling
│   │
│   └── shared/                       # Shared types
│       ├── types.ts                  # RPC schema types
│       ├── constants.ts              # App constants
│       └── utils.ts                  # Shared utilities
│
├── resources/
│   └── icons/                        # App icons for each platform
│       ├── icon.icns                 # macOS
│       ├── icon.ico                  # Windows
│       └── icon.png                  # Linux
│
└── docs/
    ├── qview-research-template.md    # Feature research
    └── implementation-plan.md        # This file
```

---

## Core Requirements Implementation

### 1. Image Display

**Description**: Display images in JPEG, PNG, GIF, WEBP, BMP formats with proper scaling and positioning.

#### Requirements
- [ ] Load image from file path
- [ ] Display in center of window
- [ ] Fit to window by default
- [ ] Support animated GIF playback
- [ ] Handle large images efficiently

#### Implementation Details

##### File: `src/webview/image-display.ts`

```typescript
/**
 * Image Display Manager
 * Handles loading, rendering, and lifecycle of displayed images
 */

// State
interface ImageState {
  currentPath: string | null;
  imageElement: HTMLImageElement;
  containerElement: HTMLElement;
  isLoading: boolean;
  error: string | null;
}

// DOM Structure Required
/*
<div id="image-container" class="image-container">
  <img id="main-image" class="main-image" />
  <div id="loading-spinner" class="loading-spinner hidden"></div>
  <div id="error-message" class="error-message hidden"></div>
</div>
*/

// APIs to Implement
class ImageDisplay {
  /**
   * Load an image from a file:// URL
   * @param filePath - Absolute path to image file
   */
  async loadImage(filePath: string): Promise<void>;

  /**
   * Clear the current image
   */
  clearImage(): void;

  /**
   * Get current image dimensions
   */
  getImageDimensions(): { width: number; height: number };

  /**
   * Check if image is loaded
   */
  isLoaded(): boolean;

  /**
   * Show loading state
   */
  showLoading(): void;

  /**
   * Hide loading state
   */
  hideLoading(): void;

  /**
   * Show error message
   */
  showError(message: string): void;
}
```

##### CSS: `src/webview/styles.css`

```css
/* Image Display Styles */
.image-container {
  width: 100vw;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #1a1a1a;
  overflow: hidden;
}

.main-image {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  transition: transform 0.1s ease-out;
  /* Transform origin is center for zoom */
  transform-origin: center center;
}

/* Loading State */
.loading-spinner {
  position: absolute;
  width: 40px;
  height: 40px;
  border: 3px solid rgba(255, 255, 255, 0.2);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* Error State */
.error-message {
  position: absolute;
  color: #ff6b6b;
  font-size: 14px;
  text-align: center;
  padding: 20px;
}

.hidden {
  display: none !important;
}
```

##### Web APIs Used
- `HTMLImageElement` - Image rendering
- `URL.createObjectURL()` - For blob URLs (if needed)
- `File API` - For drag & drop file handling

##### Electrobun APIs Used
- **RPC** - `loadImage` request to main process for file validation
- **BrowserWindow.setTitle()** - Update window title with filename

---

### 2. Folder Navigation

**Description**: Navigate through images in the same folder using arrow keys.

#### Requirements
- [ ] Load all images from current file's directory
- [ ] Navigate with arrow keys (Left/Right)
- [ ] Jump to first/last file (Home/End)
- [ ] Maintain current index in file list
- [ ] Sort files alphabetically
- [ ] Filter by supported image formats

#### Implementation Details

##### File: `src/bun/file-handler.ts`

```typescript
/**
 * File System Handler (Main Process)
 * Handles all file system operations via RPC
 */

import { promises as fs } from 'node:fs';
import * as path from 'node:path';

// Supported image formats
const IMAGE_EXTENSIONS = [
  '.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp',
  '.JPG', '.JPEG', '.PNG', '.GIF', '.WEBP', '.BMP'
];

export class FileHandler {
  /**
   * Get all image files in a directory
   * @param dirPath - Directory path to scan
   * @returns Sorted array of image file paths
   */
  async getImageFiles(dirPath: string): Promise<string[]> {
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      const files = entries
        .filter(entry => entry.isFile())
        .filter(entry => IMAGE_EXTENSIONS.includes(path.extname(entry.name)))
        .map(entry => path.join(dirPath, entry.name))
        .sort(); // Alphabetical sort

      return files;
    } catch (error) {
      console.error('Error reading directory:', error);
      return [];
    }
  }

  /**
   * Get the directory containing a file
   * @param filePath - Path to file
   * @returns Directory path
   */
  getDirectory(filePath: string): string {
    return path.dirname(filePath);
  }

  /**
   * Get filename from path
   * @param filePath - Full file path
   * @returns Filename with extension
   */
  getFilename(filePath: string): string {
    return path.basename(filePath);
  }

  /**
   * Check if file exists
   * @param filePath - Path to check
   */
  async fileExists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get file index in directory
   * @param filePath - Current file path
   * @param allFiles - All files in directory
   */
  getFileIndex(filePath: string, allFiles: string[]): number {
    return allFiles.indexOf(filePath);
  }

  /**
   * Get next file in directory
   * @param currentIndex - Current index in file list
   * @param allFiles - All files in directory
   * @param direction - 1 for next, -1 for previous
   */
  getNextFile(currentIndex: number, allFiles: string[], direction: number): string | null {
    const newIndex = currentIndex + direction;
    if (newIndex >= 0 && newIndex < allFiles.length) {
      return allFiles[newIndex];
    }
    return null;
  }
}
```

##### File: `src/webview/navigation.ts`

```typescript
/**
 * Navigation Manager (Webview Process)
 * Handles keyboard navigation and file list management
 */

import type { Electroview } from 'electrobun/view';

interface NavigationState {
  currentDirectory: string | null;
  currentFileIndex: number;
  allFiles: string[];
  currentFile: string | null;
}

export class Navigation {
  private state: NavigationState = {
    currentDirectory: null,
    currentFileIndex: -1,
    allFiles: [],
    currentFile: null,
  };

  constructor(private rpc: Electroview) {}

  /**
   * Initialize navigation with a file
   * Loads directory and finds file index
   */
  async initializeWithFile(filePath: string): Promise<void> {
    // Get directory from main process
    const dirPath = await this.rpc.bun.getDirectory({ path: filePath });

    // Get all image files in directory
    const files = await this.rpc.bun.getImageFiles({ dir: dirPath });

    // Find current file index
    const index = files.indexOf(filePath);

    this.state = {
      currentDirectory: dirPath,
      currentFileIndex: index,
      allFiles: files,
      currentFile: filePath,
    };
  }

  /**
   * Navigate to next image
   */
  async goNext(): Promise<string | null> {
    if (this.state.currentFileIndex >= this.state.allFiles.length - 1) {
      return null; // Already at last file
    }

    this.state.currentFileIndex++;
    const nextFile = this.state.allFiles[this.state.currentFileIndex];
    this.state.currentFile = nextFile;

    return nextFile;
  }

  /**
   * Navigate to previous image
   */
  async goPrevious(): Promise<string | null> {
    if (this.state.currentFileIndex <= 0) {
      return null; // Already at first file
    }

    this.state.currentFileIndex--;
    const prevFile = this.state.allFiles[this.state.currentFileIndex];
    this.state.currentFile = prevFile;

    return prevFile;
  }

  /**
   * Jump to first image
   */
  async goFirst(): Promise<string | null> {
    if (this.state.allFiles.length === 0) return null;

    this.state.currentFileIndex = 0;
    const firstFile = this.state.allFiles[0];
    this.state.currentFile = firstFile;

    return firstFile;
  }

  /**
   * Jump to last image
   */
  async goLast(): Promise<string | null> {
    if (this.state.allFiles.length === 0) return null;

    this.state.currentFileIndex = this.state.allFiles.length - 1;
    const lastFile = this.state.allFiles[this.state.currentFileIndex];
    this.state.currentFile = lastFile;

    return lastFile;
  }

  /**
   * Get current state
   */
  getState(): NavigationState {
    return { ...this.state };
  }
}
```

##### Keyboard Event Handlers

```typescript
// In src/webview/index.ts or navigation.ts

document.addEventListener('keydown', async (e) => {
  // Only handle if not in input field
  if (e.target instanceof HTMLInputElement) return;

  switch (e.key) {
    case 'ArrowRight':
      e.preventDefault();
      const nextFile = await navigation.goNext();
      if (nextFile) {
        await imageDisplay.loadImage(nextFile);
        windowTitle.update(nextFile);
      }
      break;

    case 'ArrowLeft':
      e.preventDefault();
      const prevFile = await navigation.goPrevious();
      if (prevFile) {
        await imageDisplay.loadImage(prevFile);
        windowTitle.update(prevFile);
      }
      break;

    case 'Home':
      e.preventDefault();
      const firstFile = await navigation.goFirst();
      if (firstFile) {
        await imageDisplay.loadImage(firstFile);
        windowTitle.update(firstFile);
      }
      break;

    case 'End':
      e.preventDefault();
      const lastFile = await navigation.goLast();
      if (lastFile) {
        await imageDisplay.loadImage(lastFile);
        windowTitle.update(lastFile);
      }
      break;
  }
});
```

##### APIs Used

**Electrobun/Bun APIs:**
- `fs.readdir()` - Read directory contents
- `path.dirname()` - Get directory from file path
- `path.basename()` - Get filename from path
- `path.extname()` - Get file extension
- `path.join()` - Join path segments

**RPC Definitions (see API Definitions section below):**
- `getDirectory` - Get directory from file path
- `getImageFiles` - Get all image files in directory
- `fileExists` - Check if file exists

**Web APIs:**
- `KeyboardEvent` - Arrow key detection
- `Element.classList` - DOM manipulation

---

### 3. Zoom In/Out/Reset

**Description**: Zoom in/out with smooth transitions, reset to fit window.

#### Requirements
- [ ] Zoom in (Ctrl++ / ⌘+)
- [ ] Zoom out (Ctrl+- / ⌘-)
- [ ] Reset zoom (Ctrl+0 / ⌘0)
- [ ] Mouse wheel zoom
- [ ] Smooth transitions
- [ ] Pan when zoomed (click & drag)
- [ ] Fit to window by default

#### Implementation Details

##### File: `src/webview/zoom.ts`

```typescript
/**
 * Zoom Manager
 * Handles zoom levels, pan, and fit-to-window
 */

export class ZoomManager {
  private zoomLevel: number = 1;
  private minZoom: number = 0.1;
  private maxZoom: number = 10;
  private zoomStep: number = 0.25;

  private panX: number = 0;
  private panY: number = 0;

  private isDragging: boolean = false;
  private dragStartX: number = 0;
  private dragStartY: number = 0;

  private imageElement: HTMLImageElement;
  private containerElement: HTMLElement;

  constructor(imageEl: HTMLImageElement, containerEl: HTMLElement) {
    this.imageElement = imageEl;
    this.containerElement = containerEl;
    this.setupEventListeners();
  }

  /**
   * Zoom in by one step
   */
  zoomIn(): void {
    this.setZoom(this.zoomLevel + this.zoomStep);
  }

  /**
   * Zoom out by one step
   */
  zoomOut(): void {
    this.setZoom(this.zoomLevel - this.zoomStep);
  }

  /**
   * Reset zoom to fit window
   */
  resetZoom(): void {
    this.fitToWindow();
  }

  /**
   * Set zoom to specific level
   * @param level - Zoom level (1 = 100%, 2 = 200%, etc.)
   */
  setZoom(level: number): void {
    this.zoomLevel = Math.max(this.minZoom, Math.min(this.maxZoom, level));
    this.applyTransform();
  }

  /**
   * Fit image to window
   */
  fitToWindow(): void {
    const containerRect = this.containerElement.getBoundingClientRect();
    const imgRect = this.imageElement.getBoundingClientRect();

    const scaleX = containerRect.width / this.imageElement.naturalWidth;
    const scaleY = containerRect.height / this.imageElement.naturalHeight;
    const scale = Math.min(scaleX, scaleY, 1); // Don't scale up if smaller

    this.zoomLevel = scale;
    this.panX = 0;
    this.panY = 0;
    this.applyTransform();
  }

  /**
   * Set zoom to actual size (100%)
   */
  setActualSize(): void {
    this.zoomLevel = 1;
    this.panX = 0;
    this.panY = 0;
    this.applyTransform();
  }

  /**
   * Get current zoom level
   */
  getZoomLevel(): number {
    return this.zoomLevel;
  }

  /**
   * Apply CSS transform based on current state
   */
  private applyTransform(): void {
    this.imageElement.style.transform = `scale(${this.zoomLevel}) translate(${this.panX}px, ${this.panY}px)`;
  }

  /**
   * Setup mouse event listeners for drag and wheel zoom
   */
  private setupEventListeners(): void {
    // Mouse wheel zoom
    this.containerElement.addEventListener('wheel', (e) => {
      e.preventDefault();

      if (e.ctrlKey || e.metaKey) {
        // Zoom mode
        const delta = e.deltaY > 0 ? -this.zoomStep : this.zoomStep;
        this.setZoom(this.zoomLevel + delta);
      } else {
        // Pan mode (when zoomed)
        if (this.zoomLevel > 1) {
          this.panX -= e.deltaX;
          this.panY -= e.deltaY;
          this.applyTransform();
        }
      }
    }, { passive: false });

    // Drag to pan
    this.containerElement.addEventListener('mousedown', (e) => {
      if (this.zoomLevel > 1) {
        this.isDragging = true;
        this.dragStartX = e.clientX - this.panX;
        this.dragStartY = e.clientY - this.panY;
        this.containerElement.style.cursor = 'grabbing';
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (this.isDragging) {
        this.panX = e.clientX - this.dragStartX;
        this.panY = e.clientY - this.dragStartY;
        this.applyTransform();
      }
    });

    window.addEventListener('mouseup', () => {
      this.isDragging = false;
      this.containerElement.style.cursor = 'default';
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      // Ctrl+Plus / Cmd+Plus
      if ((e.ctrlKey || e.metaKey) && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        this.zoomIn();
      }
      // Ctrl+Minus / Cmd+Minus
      if ((e.ctrlKey || e.metaKey) && e.key === '-') {
        e.preventDefault();
        this.zoomOut();
      }
      // Ctrl+0 / Cmd+0
      if ((e.ctrlKey || e.metaKey) && e.key === '0') {
        e.preventDefault();
        this.resetZoom();
      }
    });
  }
}
```

##### CSS Updates

```css
/* In styles.css */
.image-container {
  cursor: default;
}

.image-container.draggable {
  cursor: grab;
}

.image-container.dragging {
  cursor: grabbing;
}
```

##### APIs Used

**Web APIs:**
- `WheelEvent` - Mouse wheel zoom/pan
- `MouseEvent` - Drag to pan
- `KeyboardEvent` - Keyboard zoom shortcuts
- `getBoundingClientRect()` - Get container/image dimensions
- `Element.style.transform` - CSS transform application

**CSS:**
- `transform: scale()` - Zoom
- `transform: translate()` - Pan
- `transition` - Smooth animations

---

### 4. Full Screen Mode

**Description**: Toggle full screen mode for distraction-free viewing.

#### Requirements
- [ ] Toggle full screen (F11 / ⌃⌘F)
- [ ] Full screen from menu
- [ ] Escape to exit full screen
- [ ] Maintain zoom state when toggling

#### Implementation Details

##### File: `src/bun/window.ts`

```typescript
/**
 * Window Manager
 * Handles BrowserWindow lifecycle and full screen mode
 */

import { BrowserWindow } from 'electrobun/bun';

export class WindowManager {
  private mainWindow: BrowserWindow;

  constructor() {
    this.mainWindow = new BrowserWindow({
      title: 'qView',
      url: 'views://webview/index.html',
      frame: {
        width: 1200,
        height: 800,
        // Center on screen (optional)
      },
      titleBarStyle: 'default', // or 'hiddenInset' for minimal chrome
      // Enable full screen
      styleMask: {
        FullScreen: true,
      },
    });
  }

  /**
   * Toggle full screen mode
   */
  toggleFullScreen(): void {
    const isFullScreen = this.mainWindow.isFullScreen();
    this.mainWindow.setFullScreen(!isFullScreen);
  }

  /**
   * Set full screen mode
   */
  setFullScreen(enabled: boolean): void {
    this.mainWindow.setFullScreen(enabled);
  }

  /**
   * Check if currently in full screen
   */
  isFullScreen(): boolean {
    return this.mainWindow.isFullScreen();
  }

  /**
   * Get the main window instance
   */
  getWindow(): BrowserWindow {
    return this.mainWindow;
  }

  /**
   * Set window title
   */
  setTitle(title: string): void {
    this.mainWindow.setTitle(title);
  }
}
```

##### RPC Handler (Main Process)

```typescript
// In src/bun/rpc.ts

const rpc = BrowserView.defineRPC<ViewerRPC>({
  handlers: {
    requests: {
      toggleFullScreen: async () => {
        windowManager.toggleFullScreen();
        return windowManager.isFullScreen();
      },
    },
  },
});
```

##### Keyboard Handler (Webview)

```typescript
// In src/webview/index.ts

document.addEventListener('keydown', (e) => {
  // F11 - Toggle full screen (Windows/Linux)
  if (e.key === 'F11') {
    e.preventDefault();
    rpc.bun.toggleFullScreen();
  }

  // Ctrl+Cmd+F - Toggle full screen (macOS)
  if (e.ctrlKey && e.metaKey && e.key === 'f') {
    e.preventDefault();
    rpc.bun.toggleFullScreen();
  }

  // Escape - Exit full screen
  if (e.key === 'Escape') {
    const isFullScreen = await rpc.bun.isFullScreen();
    if (isFullScreen) {
      rpc.bun.setFullScreen(false);
    }
  }
});
```

##### APIs Used

**Electrobun APIs:**
- `BrowserWindow.setFullScreen(bool)` - Set full screen state
- `BrowserWindow.isFullScreen()` - Check if full screen
- `BrowserWindow` constructor options:
  - `styleMask.FullScreen: true` - Enable full screen capability

**Web APIs:**
- `KeyboardEvent.key` - Detect F11, Escape
- `KeyboardEvent.ctrlKey` - Detect Ctrl modifier
- `KeyboardEvent.metaKey` - Detect Cmd modifier (macOS)

---

### 5. Drag & Drop Files

**Description**: Open images by dragging them into the window.

#### Requirements
- [ ] Drag file onto window
- [ ] Handle multiple files (open first)
- [ ] Visual feedback during drag
- [ ] Reject non-image files
- [ ] Load dropped image

#### Implementation Details

##### File: `src/webview/drag-drop.ts`

```typescript
/**
 * Drag & Drop Manager
 * Handles file drag and drop functionality
 */

export class DragDropManager {
  private containerElement: HTMLElement;
  private rpc: Electroview;

  constructor(containerEl: HTMLElement, rpc: Electroview) {
    this.containerElement = containerEl;
    this.rpc = rpc;
    this.setupEventListeners();
  }

  /**
   * Setup drag and drop event listeners
   */
  private setupEventListeners(): void {
    // Prevent default drag behaviors
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
      this.containerElement.addEventListener(eventName, (e) => {
        e.preventDefault();
        e.stopPropagation();
      }, false);
    });

    // Add visual feedback
    this.containerElement.addEventListener('dragenter', () => {
      this.containerElement.classList.add('drag-over');
    });

    this.containerElement.addEventListener('dragleave', (e) => {
      // Only remove if leaving the container (not entering a child)
      if (e.target === this.containerElement) {
        this.containerElement.classList.remove('drag-over');
      }
    });

    this.containerElement.addEventListener('dragover', () => {
      this.containerElement.classList.add('drag-over');
    });

    // Handle drop
    this.containerElement.addEventListener('drop', async (e) => {
      this.containerElement.classList.remove('drag-over');

      const dt = e.dataTransfer;
      const files = dt.files;

      if (files.length > 0) {
        await this.handleDroppedFiles(files);
      }
    });
  }

  /**
   * Handle dropped files
   */
  private async handleDroppedFiles(files: FileList): Promise<void> {
    // Get first file
    const file = files[0];

    // Validate it's an image
    if (!this.isImageFile(file)) {
      this.showError('Not an image file');
      return;
    }

    // Get file path from main process
    const filePath = await this.rpc.bun.getDroppedFilePath({
      name: file.name,
      size: file.size,
      type: file.type,
    });

    if (filePath) {
      // Load the image
      await this.loadImage(filePath);
    }
  }

  /**
   * Check if file is an image
   */
  private isImageFile(file: File): boolean {
    return file.type.startsWith('image/');
  }

  /**
   * Load image with navigation initialization
   */
  private async loadImage(filePath: string): Promise<void> {
    // Emit custom event for main app to handle
    const event = new CustomEvent('load-image', { detail: filePath });
    window.dispatchEvent(event);
  }

  /**
   * Show error message
   */
  private showError(message: string): void {
    const event = new CustomEvent('show-error', { detail: message });
    window.dispatchEvent(event);
  }
}
```

##### RPC Handler (Main Process)

```typescript
// In src/bun/file-handler.ts or rpc.ts

/**
 * Get file path from dropped file info
 * This is needed because browser doesn't have full path access
 */
async getDroppedFilePath(info: { name: string; size: number; type: string }): Promise<string | null> {
  // For security, browser doesn't give full path
  // We need user to select the file or use file dialog

  // Alternative: Use File Dialog
  const result = await this.showOpenDialog({
    filters: [
      { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'] }
    ],
    properties: ['openFile'],
  });

  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }

  return result.filePaths[0];
}
```

##### Alternative: Open File Dialog

Since drag & drop doesn't provide full file paths for security, use file dialog:

```typescript
// In src/bun/window.ts

import { dialog } from 'electrobun/bun'; // Check if dialog API exists

/**
 * Show open file dialog
 */
async openFile(): Promise<string | null> {
  const result = await dialog.showOpenDialog({
    filters: [
      { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'] }
    ],
    properties: ['openFile'],
  });

  if (result.canceled) return null;
  return result.filePaths[0];
}
```

##### CSS

```css
/* Drag & Drop Visual Feedback */
.image-container.drag-over {
  background: #2a2a2a;
  outline: 3px dashed #4a9eff;
}

.image-container.drag-over::after {
  content: 'Drop image here';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: #4a9eff;
  font-size: 18px;
  font-weight: 500;
}
```

##### APIs Used

**Web APIs:**
- `DragEvent` - Drag and drop events
- `DataTransfer.files` - Get dropped files
- `File.type` - Check if image
- `CustomEvent` - Emit custom events

**CSS:**
- `:hover`, `.drag-over` - Visual feedback classes

**Note on File Paths**: Due to browser security, drag & drop doesn't provide full file paths. Use one of these approaches:
1. File dialog (user selects file manually)
2. Read file as Data URL (for small files)
3. Use RPC to show file picker dialog

---

### 6. Basic Window Management

**Description**: Basic window controls and lifecycle management.

#### Requirements
- [ ] Open file dialog (Ctrl+O / ⌘O)
- [ ] New window (⌘N)
- [ ] Close window
- [ ] Minimize/Maximize
- [ ] Update window title with filename
- [ ] Application menu (Edit menu with shortcuts)

#### Implementation Details

##### File: `src/bun/menu.ts`

```typescript
/**
 * Application Menu Setup
 */

import { ApplicationMenu, BrowserWindow } from 'electrobun/bun';

export function setupApplicationMenu(windowManager: WindowManager): void {
  ApplicationMenu.setApplicationMenu([
    // App Menu (macOS)
    {
      label: 'qView',
      submenu: [
        { label: 'About qView', role: 'about' },
        { type: 'separator' },
        { label: 'Quit', role: 'quit', accelerator: 'CmdOrCtrl+Q' },
      ],
    },
    // File Menu
    {
      label: 'File',
      submenu: [
        {
          label: 'Open...',
          action: 'open-file',
          accelerator: 'CmdOrCtrl+O',
        },
        {
          label: 'New Window',
          action: 'new-window',
          accelerator: 'CmdOrCtrl+N',
        },
        { type: 'separator' },
        { label: 'Close Window', role: 'close', accelerator: 'CmdOrCtrl+W' },
      ],
    },
    // Edit Menu (for copy/paste support)
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'pasteAndMatchStyle' },
        { role: 'delete' },
        { role: 'selectAll' },
        { type: 'separator' },
        {
          label: 'Rotate Right',
          action: 'rotate-right',
          accelerator: 'Up',
        },
        {
          label: 'Rotate Left',
          action: 'rotate-left',
          accelerator: 'Down',
        },
        {
          label: 'Mirror',
          action: 'mirror',
          accelerator: 'F',
        },
        {
          label: 'Flip',
          action: 'flip',
          accelerator: 'CmdOrCtrl+F',
        },
        { type: 'separator' },
        {
          label: 'Full Screen',
          action: 'toggle-fullscreen',
          accelerator: 'F11',
        },
      ],
    },
    // View Menu
    {
      label: 'View',
      submenu: [
        {
          label: 'Actual Size',
          action: 'actual-size',
          accelerator: 'O',
        },
        {
          label: 'Zoom In',
          action: 'zoom-in',
          accelerator: 'CmdOrCtrl+Plus',
        },
        {
          label: 'Zoom Out',
          action: 'zoom-out',
          accelerator: 'CmdOrCtrl+-',
        },
        {
          label: 'Reset Zoom',
          action: 'reset-zoom',
          accelerator: 'CmdOrCtrl+0',
        },
        { type: 'separator' },
        {
          label: 'Toggle Full Screen',
          action: 'toggle-fullscreen',
          accelerator: 'F11',
        },
      ],
    },
    // Help Menu
    {
      label: 'Help',
      submenu: [
        { label: 'About qView', role: 'about' },
      ],
    },
  ]);

  // Handle menu actions
  windowManager.getWindow().on('menu-action', (event) => {
    const { action } = event.data;
    handleMenuAction(action, windowManager);
  });
}

function handleMenuAction(action: string, windowManager: WindowManager): void {
  switch (action) {
    case 'open-file':
      // Trigger open file dialog
      windowManager.openFile();
      break;
    case 'new-window':
      // Create new window
      createNewWindow();
      break;
    case 'toggle-fullscreen':
      windowManager.toggleFullScreen();
      break;
    // ... handle other actions
  }
}
```

##### File: `src/bun/window.ts (Extended)`

```typescript
/**
 * Extended Window Manager with menu integration
 */

import { BrowserWindow, dialog } from 'electrobun/bun';

export class WindowManager {
  private mainWindow: BrowserWindow;

  constructor() {
    this.mainWindow = new BrowserWindow({
      title: 'qView',
      url: 'views://webview/index.html',
      frame: { width: 1200, height: 800 },
      titleBarStyle: 'default',
    });
  }

  /**
   * Show open file dialog
   */
  async openFile(): Promise<string | null> {
    const result = await dialog.showOpenDialog({
      filters: [
        {
          name: 'Images',
          extensions: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp'],
        },
      ],
      properties: ['openFile'],
    });

    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }

    const filePath = result.filePaths[0];

    // Notify webview to load the file
    this.mainWindow.webview.rpc.loadImage({ path: filePath });

    return filePath;
  }

  /**
   * Create a new window
   */
  createNewWindow(): void {
    const newWindow = new BrowserWindow({
      title: 'qView',
      url: 'views://webview/index.html',
      frame: { width: 1200, height: 800 },
    });
  }

  /**
   * Update window title
   */
  setTitle(title: string): void {
    this.mainWindow.setTitle(title);
  }

  /**
   * Minimize window
   */
  minimize(): void {
    this.mainWindow.minimize();
  }

  /**
   * Maximize window
   */
  maximize(): void {
    this.mainWindow.maximize();
  }

  /**
   * Close window
   */
  close(): void {
    this.mainWindow.close();
  }

  /**
   * Get window instance
   */
  getWindow(): BrowserWindow {
    return this.mainWindow;
  }
}
```

##### APIs Used

**Electrobun APIs:**
- `ApplicationMenu.setApplicationMenu()` - Set app menu
- `BrowserWindow` - Window management
- `BrowserWindow.setTitle()` - Set window title
- `BrowserWindow.minimize()` - Minimize window
- `BrowserWindow.maximize()` - Maximize window
- `BrowserWindow.close()` - Close window
- `dialog.showOpenDialog()` - Show file picker
- `BrowserView.rpc` - Send messages to webview

---

## API Definitions

### RPC Schema Definition

##### File: `src/shared/types.ts`

```typescript
/**
 * RPC Schema Types
 * Defines the communication contract between main and webview processes
 */

import type { RPCSchema } from 'electrobun/view';

/**
 * Complete RPC Schema for qView
 */
export type ViewerRPC = {
  /**
   * Main Process (Bun) - Handlers running in Node/Bun context
   */
  bun: RPCSchema<{
    /**
     * Request/Response - Two-way communication with return values
     */
    requests: {
      /**
       * Get all image files in a directory
       */
      getImageFiles: {
        params: { dir: string };
        response: string[];
      };

      /**
       * Get directory path from file path
       */
      getDirectory: {
        params: { path: string };
        response: string;
      };

      /**
       * Check if file exists
       */
      fileExists: {
        params: { path: string };
        response: boolean;
      };

      /**
       * Get file metadata
       */
      getFileInfo: {
        params: { path: string };
        response: {
          name: string;
          size: number;
          modified: number;
          width: number;
          height: number;
        };
      };

      /**
       * Toggle full screen mode
       */
      toggleFullScreen: {
        params: {};
        response: boolean;
      };

      /**
       * Set full screen mode
       */
      setFullScreen: {
        params: { enabled: boolean };
        response: void;
      };

      /**
       * Check if in full screen
       */
      isFullScreen: {
        params: {};
        response: boolean;
      };

      /**
       * Show open file dialog
       */
      showOpenDialog: {
        params: {};
        response: string | null;
      };

      /**
       * Create new window
       */
      createNewWindow: {
        params: {};
        response: void;
      };

      /**
       * Set window title
       */
      setTitle: {
        params: { title: string };
        response: void;
      };
    };

    /**
     * Messages - One-way communication (fire and forget)
     */
    messages: {
      /**
       * Log to console from main process
       */
      log: {
        level: 'info' | 'warn' | 'error';
        message: string;
      };

      /**
       * Notify that file was loaded
       */
      fileLoaded: {
        path: string;
        success: boolean;
      };

      /**
       * Notify of error
       */
      error: {
        message: string;
        details?: string;
      };
    };
  }>;

  /**
   * Webview Process - Handlers running in browser context
   */
  webview: RPCSchema<{
    /**
     * Request/Response - Two-way communication
     */
    requests: {
      /**
       * Load and display an image
       */
      loadImage: {
        params: { path: string };
        response: { success: boolean; error?: string };
      };

      /**
       * Update window title
       */
      updateTitle: {
        params: { title: string };
        response: void;
      };

      /**
       * Apply image transform
       */
      applyTransform: {
        params: {
          rotation?: number; // degrees
          scaleX?: number; // for mirror
          scaleY?: number; // for flip
        };
        response: void;
      };

      /**
       * Set zoom level
       */
      setZoom: {
        params: { level: number };
        response: void;
      };

      /**
       * Reset zoom
       */
      resetZoom: {
        params: {};
        response: void;
      };
    };

    /**
     * Messages - One-way communication
     */
    messages: {
      /**
       * Show loading state
       */
      showLoading: {};

      /**
       * Hide loading state
       */
      hideLoading: {};

      /**
       * Show error message
       */
      showError: {
        message: string;
      };

      /**
       * Clear error message
       */
      clearError: {};
    };
  }>;
};
```

---

## Development Phases

### Phase 1: Project Setup & Basic Display
**Duration**: 1-2 days
**Goals**: Get a window open with an image displayed

- [ ] Initialize project with `bunx electrobun init`
- [ ] Set up project structure
- [ ] Create basic HTML template
- [ ] Create BrowserWindow with basic config
- [ ] Load and display a single image
- [ ] Test on macOS

### Phase 2: Navigation
**Duration**: 1-2 days
**Goals**: Navigate through folder images

- [ ] Implement RPC types
- [ ] Create file handler in main process
- [ ] Get directory listing working
- [ ] Arrow key navigation (Left/Right)
- [ ] First/Last file (Home/End)
- [ ] Update window title with filename

### Phase 3: Zoom & Pan
**Duration**: 1 day
**Goals**: Implement zoom controls

- [ ] CSS transform based zoom
- [ ] Mouse wheel zoom
- [ ] Keyboard zoom (Ctrl++ / Ctrl+-)
- [ ] Reset zoom (Ctrl+0)
- [ ] Pan when zoomed (drag)
- [ ] Fit to window

### Phase 4: Window Management
**Duration**: 1 day
**Goals**: Full window controls

- [ ] Full screen toggle (F11)
- [ ] Application menu
- [ ] Open file dialog (Ctrl+O)
- [ ] New window support
- [ ] Window title updates

### Phase 5: Drag & Drop
**Duration**: 0.5 day
**Goals**: Drag files to open

- [ ] Drag event handlers
- [ ] Visual feedback during drag
- [ ] Load dropped image
- [ ] Validate file types

### Phase 6: Polish & Testing
**Duration**: 1-2 days
**Goals**: Fix bugs and polish

- [ ] Error handling
- [ ] Loading states
- [ ] Edge cases (empty folders, corrupted images)
- [ ] Performance optimization
- [ ] Cross-platform testing (macOS, Windows, Linux)
- [ ] Bundle and test distribution

---

## Testing Checklist

### Core Functionality
- [ ] Open JPEG image
- [ ] Open PNG image
- [ ] Open GIF image (animated plays)
- [ ] Open WEBP image
- [ ] Open BMP image
- [ ] Navigate with arrow keys
- [ ] Jump to first file (Home)
- [ ] Jump to last file (End)
- [ ] Zoom in with keyboard
- [ ] Zoom out with keyboard
- [ ] Reset zoom (Ctrl+0)
- [ ] Zoom with mouse wheel
- [ ] Pan when zoomed
- [ ] Full screen toggle
- [ ] Exit full screen with Escape
- [ ] Open file dialog works
- [ ] Drag & drop file

### Edge Cases
- [ ] Empty folder
- [ ] Folder with no images
- [ ] Corrupted image file
- [ ] Very large image (>100MB)
- [ ] Very long filename
- [ ] Special characters in path
- [ ] Navigate at start/end of folder

### Platform-Specific
- [ ] macOS keyboard shortcuts (⌘ instead of Ctrl)
- [ ] macOS full screen (⌃⌘F)
- [ ] Windows F11 full screen
- [ ] Linux F11 full screen
- [ ] Window controls on each platform

---

## File Format Support Matrix

| Format | Extension | Browser Support | Notes |
|--------|-----------|-----------------|-------|
| JPEG | .jpg, .jpeg | ✅ Native | Full support |
| PNG | .png | ✅ Native | Full support |
| GIF | .gif | ✅ Native | Animated supported |
| WEBP | .webp | ✅ Native | Modern browsers |
| BMP | .bmp | ✅ Native | Full support |
| TIFF | .tiff, .tif | ⚠️ Partial | May need library |
| HEIC | .heic | ❌ No | Need heic2any |
| AVIF | .avif | ⚠️ Partial | Modern browsers only |

---

## Next Steps

1. **Initialize project**: `cd /Volumes/T7Touch/_redgifs_project/qview-electrobun && bunx electrobun init`
2. **Create shared types**: Copy RPC schema to `src/shared/types.ts`
3. **Set up main process**: Create window and RPC handlers
4. **Build UI**: Create HTML/CSS/TS for webview
5. **Implement features** following phases above

---

## References

- [Electrobun Documentation](https://blackboard.sh/electrobun/docs/)
- [Electrobun GitHub](https://github.com/blackboardsh/electrobun)
- [qView Original](https://github.com/jurplel/qView)
- [qView Website](https://interversehq.com/qview/)
