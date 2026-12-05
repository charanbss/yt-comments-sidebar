(() => {
  'use strict';

  const STORAGE_KEY = 'ytCommentsSidebarEnabled';
  const ROOT_CLASS = 'yt-cs-enabled';
  const PLACEHOLDER_ID = 'yt-cs-comments-placeholder';
  const BAR_ID = 'yt-cs-control-bar';

  let isEnabled = true;
  let syncScheduled = false;
  let lastScrollDispatch = 0;
  const boundScrollContainers = new WeakSet();

  function isWatchPage() {
    if (window.location.pathname !== '/watch') {
      return false;
    }
    const flexy = getWatchFlexy();
    return Boolean(flexy && !flexy.hasAttribute('hidden'));
  }

  function getWatchFlexy() {
    return document.querySelector('ytd-watch-flexy:not([hidden])') || document.querySelector('ytd-watch-flexy');
  }

  function ensureControlBar(secondaryInner, commentsEl) {
    let bar = document.getElementById(BAR_ID);
    if (!bar) {
      bar = document.createElement('div');
      bar.id = BAR_ID;
      bar.className = 'yt-cs-bar';

      const title = document.createElement('span');
      title.className = 'yt-cs-bar-title';
      title.textContent = 'Comments Sidebar';

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'yt-cs-bar-btn';
      toggleBtn.textContent = 'Show suggestions';
      toggleBtn.title = 'Disable Comments Sidebar and restore video suggestions';
      toggleBtn.addEventListener('click', () => {
        setEnabledState(false);
      });

      bar.appendChild(title);
      bar.appendChild(toggleBtn);
    }

    if (bar.parentElement !== secondaryInner || bar.nextElementSibling !== commentsEl) {
      secondaryInner.insertBefore(bar, commentsEl);
    }
  }

  function removeControlBar() {
    const bar = document.getElementById(BAR_ID);
    if (bar && bar.parentElement) {
      bar.remove();
    }
  }

  function bindScrollHelper(secondaryInner) {
    if (boundScrollContainers.has(secondaryInner)) {
      return;
    }
    boundScrollContainers.add(secondaryInner);

    secondaryInner.addEventListener(
      'scroll',
      () => {
        if (!isEnabled || !isWatchPage()) {
          return;
        }
        const now = Date.now();
        if (now - lastScrollDispatch >= 150) {
          lastScrollDispatch = now;
          window.dispatchEvent(new Event('scroll'));
        }
      },
      { passive: true }
    );
  }

  function moveCommentsToSidebar() {
    const flexy = getWatchFlexy();
    if (!flexy) {
      return;
    }

    const secondaryInner = flexy.querySelector('#secondary #secondary-inner');
    const commentsEl = flexy.querySelector('ytd-comments#comments');
    if (!secondaryInner || !commentsEl) {
      return;
    }

    bindScrollHelper(secondaryInner);

    if (!secondaryInner.contains(commentsEl)) {
      const originalParent = commentsEl.parentElement;
      if (originalParent) {
        let placeholder = document.getElementById(PLACEHOLDER_ID);
        if (!placeholder) {
          placeholder = document.createElement('span');
          placeholder.id = PLACEHOLDER_ID;
          placeholder.hidden = true;
        }
        if (placeholder.parentElement !== originalParent) {
          originalParent.insertBefore(placeholder, commentsEl);
        }
      }

      secondaryInner.appendChild(commentsEl);
      // Notify YouTube's layout/visibility observers that comments are now in view
      window.dispatchEvent(new Event('scroll'));
    }

    ensureControlBar(secondaryInner, commentsEl);
  }

  function restoreComments() {
    removeControlBar();

    const placeholder = document.getElementById(PLACEHOLDER_ID);
    const commentsEl = document.querySelector('ytd-watch-flexy ytd-comments#comments');

    if (placeholder && placeholder.parentElement) {
      if (commentsEl && commentsEl.parentElement !== placeholder.parentElement) {
        placeholder.parentElement.insertBefore(commentsEl, placeholder);
      }
      placeholder.remove();
    }
  }

  function syncState() {
    syncScheduled = false;
    document.documentElement.classList.toggle(ROOT_CLASS, isEnabled);

    if (isEnabled && isWatchPage()) {
      moveCommentsToSidebar();
    } else {
      restoreComments();
    }
  }

  function scheduleSync() {
    if (syncScheduled) {
      return;
    }
    syncScheduled = true;
    requestAnimationFrame(syncState);
  }

  function setEnabledState(nextEnabled) {
    isEnabled = Boolean(nextEnabled);
    try {
      chrome.storage.sync.set({ [STORAGE_KEY]: isEnabled });
    } catch {
      // Fallback if extension context is invalidated
    }
    scheduleSync();
  }

  function initStorage() {
    try {
      chrome.storage.sync.get({ [STORAGE_KEY]: true }, (result) => {
        isEnabled = Boolean(result[STORAGE_KEY]);
        scheduleSync();
      });

      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName === 'sync' && Object.prototype.hasOwnProperty.call(changes, STORAGE_KEY)) {
          isEnabled = Boolean(changes[STORAGE_KEY].newValue);
          scheduleSync();
        }
      });
    } catch {
      isEnabled = true;
      scheduleSync();
    }
  }

  function initObservers() {
    // YouTube SPA navigation events
    window.addEventListener('yt-navigate-finish', scheduleSync, { passive: true });
    window.addEventListener('yt-page-data-updated', scheduleSync, { passive: true });

    // Observe DOM changes until comments and sidebar are mounted/updated
    const observer = new MutationObserver(() => {
      if (isEnabled && isWatchPage()) {
        const flexy = getWatchFlexy();
        const secondaryInner = flexy?.querySelector('#secondary #secondary-inner');
        const commentsEl = flexy?.querySelector('ytd-comments#comments');
        if (secondaryInner && commentsEl && !secondaryInner.contains(commentsEl)) {
          scheduleSync();
        }
      }
    });

    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    } else {
      document.addEventListener(
        'DOMContentLoaded',
        () => {
          observer.observe(document.body, { childList: true, subtree: true });
          scheduleSync();
        },
        { once: true }
      );
    }
  }

  initStorage();
  initObservers();
})();
