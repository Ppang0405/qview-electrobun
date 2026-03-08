# QView App - Feature Research & Analysis

> Research document for recreating qview using electrobun

## Overview
- **Website**: https://interversehq.com/qview/
- **GitHub**: https://github.com/jurplel/qView (3.2k stars, GPLv3)
- **Original Framework**: Qt5/C++
- **Target Framework**: Electrobun (Bun-based desktop framework)
- **Research Date**: 2026-03-08

---

## 1. Core Application Type

**qView** is a **minimal image viewer** designed for:
- Quick viewing of images with no distractions
- Fast startup and image switching
- Low memory and CPU usage
- Cross-platform compatibility (Windows, macOS, Linux)

**Primary Use Case**: Open and view images quickly with a clutter-free interface

**Target Platforms**: Windows 10+, macOS 10.13+, Linux (KDE Plasma, GNOME)

---

## 2. UI/UX Features

### Main Window
- [x] **Minimal layout** - No toolbars, just titlebar and image
- [x] **Context menu** - Right-click for additional options
- [x] **Titlebar** - Shows current filename
- [x] **Native feel** - Designed to feel native on each platform

### Navigation
- [x] **Keyboard shortcuts** (see section below)
- [ ] Mouse gestures (not implemented)
- [ ] Touch/screen navigation (not implemented)
- [x] **Folder navigation** - Arrow keys navigate through folder

### Display Features
- [x] **Zoom in/out** - Ctrl++ / Ctrl+- (⌘+ / ⌘- on macOS)
- [x] **Reset zoom** - Ctrl+0 (⌘0 on macOS)
- [x] **Pan/scroll** - Click and drag when zoomed
- [x] **Full screen mode** - F11 / Alt+Enter (⌃⌘F on macOS)
- [x] **Original size** - O key
- [ ] Slideshow mode (not a core feature)
- [ ] Thumbnail views (not a core feature)
- [ ] Grid/List views (not a core feature)

---

## 3. Core Functionality

### File Handling
- [x] **Supported formats**: BMP, GIF, JPG, PNG, WEBP
- [x] **Fast loading** - Opens practically instantly
- [x] **Folder navigation** - Arrow keys browse same folder
- [x] **File history** - Recent files list
- [x] **Drag & drop** - Open images by dragging
- [x] **Paste from clipboard** - Ctrl+V (⌘V on macOS)

### Media Controls (for Animated GIFs)
- [x] **Pause/Play** - P key
- [x] **Next frame** - N key
- [x] **Speed control** - [ / ] to decrease/increase speed
- [ ] Video playback (not supported)

### Image Transforms
- [x] **Rotate right** - ↑ arrow key
- [x] **Rotate left** - ↓ arrow key
- [x] **Mirror** - F key
- [x] **Flip** - Ctrl+F (⌘F on macOS)
- [ ] Crop/Edit capabilities (not supported)

### Organization
- [ ] Favorites/Bookmarks (not supported)
- [ ] Collections/Albums (not supported)
- [ ] Tags/Metadata (not supported)
- [ ] Search functionality (not supported)
- [ ] Filtering options (not supported)

### File Info
- [x] **Show file info** - I key

---

## 4. Keyboard Shortcuts

### Navigation Shortcuts

| Action | Windows | macOS | KDE Plasma | GNOME |
|--------|---------|-------|------------|-------|
| **Open** | Ctrl+O | ⌘O | Ctrl+O | - |
| **First File** | Home | Home | Home | - |
| **Previous File** | ← | ← | ← | - |
| **Next File** | → | → | → | - |
| **Last File** | End | End | End | - |
| **Paste** | Ctrl+V, Shift+Ins | ⌘V, ⌃Y | Ctrl+V, F18, Shift+Ins | - |

### Transform Shortcuts

| Action | Windows | macOS | KDE Plasma | GNOME |
|--------|---------|-------|------------|-------|
| **Rotate Right** | ↑ | ↑ | ↑ | - |
| **Rotate Left** | ↓ | ↓ | ↓ | - |
| **Mirror** | F | F | F | - |
| **Flip** | Ctrl+F | ⌘F | Ctrl+F | - |

### Zoom & Display

| Action | Windows | macOS | KDE Plasma | GNOME |
|--------|---------|-------|------------|-------|
| **Zoom In** | Ctrl++ | ⌘+ | Ctrl++ | - |
| **Zoom Out** | Ctrl+- | ⌘- | Ctrl+- | - |
| **Reset Zoom** | Ctrl+0 | ⌘0 | Ctrl+0 | - |
| **Original Size** | O | O | O | - |
| **Full Screen** | F11, Alt+Enter | ⌃⌘F | F11, Ctrl+Shift+F | Ctrl+F11 |

### GIF Controls

| Action | Windows | macOS | KDE Plasma | GNOME |
|--------|---------|-------|------------|-------|
| **Next Frame** | N | N | N | - |
| **Pause** | P | P | P | - |
| **Decrease Speed** | [ | [ | [ | - |
| **Increase Speed** | ] | ] | ] | - |

### App Controls

| Action | Windows | macOS | KDE Plasma | GNOME |
|--------|---------|-------|------------|-------|
| **Show File Info** | I | I | I | - |
| **New Window** | - | ⌘N | - | - |
| **Quit** | - | ⌘Q | Ctrl+Q | - |
| **Options/Preferences** | - | ⌘, | Ctrl+Shift+, | - |

---

## 5. Advanced Features

### Performance
- [x] **Multithreaded preloading** - Preloads next/previous images
- [x] **Instant startup** - Opens practically instantly
- [x] **Fast image switching** - Low memory and CPU usage
- [x] **Efficient rendering** - Qt5-based

### Customization
- [x] **Configurable preferences** - Many options available
- [x] **Customizable keyboard shortcuts** - All shortcuts can be changed
- [ ] Custom themes/skins (not supported)
- [ ] Plugin/extensions support (not supported)

### Export/Share
- [ ] Export formats (not supported)
- [ ] Sharing integrations (not supported)
- [ ] Batch operations (not supported)

---

## 6. Technical Considerations for Electrobun

### Electrobun Advantages for qView Clone

| Feature | Electrobun Benefit |
|---------|-------------------|
| **Bundle size** | ~12MB (vs Electron's ~100MB+) |
| **Startup time** | Ultra fast (Bun runtime) |
| **Memory usage** | Lower than Electron (uses system webview) |
| **Update size** | Tiny updates (~14KB patches) |
| **TypeScript** | Native TS support for main & renderer |
| **IPC** | Fast, typed RPC between main/webview |

### Original Tech Stack
- **Framework**: Qt5 (C++)
- **License**: GPLv3
- **Platforms**: Windows, macOS, Linux

### Porting Challenges

| Challenge | Solution |
|-----------|----------|
| Image rendering | Use HTML5 `<img>` or Canvas API |
| Image formats | Browser native support + libraries for HEIC/AVIF |
| Folder navigation | Electrobun native file system APIs |
| Keyboard shortcuts | Webview keyboard event handlers |
| Preloading | JavaScript async/await patterns |
| Window management | Electrobun window APIs |

---

## 7. Feature Prioritization

### MVP (Minimum Viable Product)
1. ✅ Image display (JPEG, PNG, GIF, WEBP, BMP)
2. ✅ Folder navigation (arrow keys)
3. ✅ Zoom in/out/reset
4. ✅ Full screen mode
5. ✅ Drag & drop files
6. ✅ Basic window management

### Phase 2 Features
1. Animated GIF controls (pause, next frame, speed)
2. Image transforms (rotate, mirror, flip)
3. File history/recent files
4. Paste from clipboard
5. Preloading (multithreaded)
6. File info display

### Future Enhancements
1. HEIC/HEIF format support
2. AVIF format support
3. TIFF support
4. Customizable keyboard shortcuts
5. Preferences window
6. Slideshow mode
7. Thumbnail sidebar
8. Search/filtering
9. Batch operations
10. Export/share

---

## 8. What Makes qView Unique

**Key Differentiators**:
1. **Pure minimalism** - No toolbars, no distractions
2. **Instant startup** - Opens faster than any other viewer
3. **Fast navigation** - Arrow keys for seamless folder browsing
4. **Low resource usage** - Minimal memory and CPU footprint
5. **Customizable shortcuts** - Every shortcut can be remapped

**User Favorites** (from research):
- Arrow key navigation through folders
- Instant startup time
- Clean, clutter-free interface
- GIF playback controls
- Keyboard shortcut customization

**Common Limitations**:
- No thumbnail view
- No slideshow mode
- Limited editing features
- No batch operations
- No search/filtering

---

## 9. Research Sources

- [x] Official website: https://interversehq.com/qview/
- [x] GitHub repository: https://github.com/jurplel/qView
- [x] Keyboard shortcuts wiki: https://github.com/jurplel/qView/wiki/Keyboard-Shortcuts
- [x] GigaZone review: https://gigazine.net/gsc_news/en/20220116-qview
- [x] ghacks article: https://www.ghacks.net/2020/04/07/qview-is-a-minimalistic-image-viewer-for-windows-linux-and-macos/
- [ ] App store reviews (pending)
- [ ] Reddit discussions (pending)

---

## 10. Notes Section

### Implementation Notes

**Image Rendering Approach**:
- Use HTML5 `<img>` tag for basic display
- Consider Canvas API for transforms (rotate, mirror, flip)
- CSS `transform` for zoom/pan operations

**Folder Navigation**:
- Read directory on file open
- Sort files alphabetically (default)
- Maintain index of current file
- Preload adjacent files

**Electrobun-specific**:
- Use Bun's native file system APIs
- IPC for main ↔ webview communication
- System webview (WKWebView on macOS)

**Performance Considerations**:
- Lazy load images
- Dispose off-screen images
- Limit preloaded images to 2-3
- Use web workers for heavy operations
