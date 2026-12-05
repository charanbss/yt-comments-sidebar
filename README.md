# YouTube Comments Sidebar

A lightweight Chrome extension (Manifest V3) for `youtube.com` that replaces the video-suggestions sidebar with an independently scrollable comments section.

## Features

- **Scoped to `youtube.com` only**: Runs exclusively on `https://www.youtube.com/*` and `https://youtube.com/*`.
- **Independent sidebar scrolling**: Pins the comments sidebar below the YouTube header (`position: sticky`) with `overscroll-behavior: contain`, so scrolling through comments will not scroll the video player out of view.
- **Instant on/off toggle**: Enable or disable anytime from the extension popup or the persistent **Comments in sidebar** toggle switch at the top of the YouTube sidebar—no page reload required.
- **Preserves YouTube functionality**:
  - Handles YouTube SPA navigation (`yt-navigate-finish`, `yt-page-data-updated`).
  - Automatically adapts to Theater mode, Fullscreen mode, and narrow single-column layouts.
  - Preserves playlists, live chat, comment sorting, replies, timestamps, and infinite scroll pagination.
- **Zero data collection**: No analytics, no tracking, and no external network requests. See [PRIVACY.md](PRIVACY.md).

## Installation

### Option 1: Clone or Download from GitHub
1. Click **Code → Download ZIP** (and extract it) or clone the repository:
   ```bash
   git clone https://github.com/charanbss/yt-comments-sidebar.git
   ```
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the extracted/cloned folder.
5. Open any video on `https://www.youtube.com`.

### Option 2: Download Release ZIP
1. Download the latest `yt-comments-sidebar-*.zip` from the **Releases** page and extract it.
2. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select the extracted folder.
