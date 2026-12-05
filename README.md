# YT Sidebar

A lightweight Chrome extension (Manifest V3) for `youtube.com` that enhances the watch-page sidebar with a clean 3-mode switcher: **Suggestions**, **Comments**, and **Ask AI**.

## Features

- **Scoped to `youtube.com` only**: Runs exclusively on `https://www.youtube.com/*` and `https://youtube.com/*`.
- **Clean 3-mode sidebar switcher**: Switch between **Suggestions**, **Comments**, and **Ask AI** directly from the top of the sidebar or from the extension popup.
- **Pinned switcher in Comments & Ask AI modes**: The top switcher stays fixed in view while you scroll through comments or Ask AI, and scrolls naturally with the page when **Suggestions** is active.
- **Independent scrolling**: Uses `overscroll-behavior: contain` in **Comments** and **Ask AI** modes so scrolling the sidebar does not scroll the video player out of view.
- **Preserves YouTube functionality**:
  - Handles YouTube SPA navigation (`yt-navigate-finish`, `yt-page-data-updated`).
  - Automatically adapts to Theater mode, Fullscreen mode, and narrow single-column layouts.
  - Preserves playlists, live chat, comment sorting, replies, timestamps, and infinite scroll pagination.
- **Zero data collection**: No analytics, no tracking, and no external network requests. See [PRIVACY.md](PRIVACY.md).

## Installation

### Option 1: Clone or Download from GitHub
1. Click **Code → Download ZIP** (and extract it) or clone the repository:
   ```bash
   git clone https://github.com/charanbss/yt-sidebar.git
   ```
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the extracted/cloned folder.
5. Open any video on `https://www.youtube.com`.

### Option 2: Download Release ZIP
1. Download the latest `yt-sidebar-*.zip` from the **Releases** page and extract it.
2. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select the extracted folder.
