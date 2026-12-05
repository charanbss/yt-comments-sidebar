(() => {
  'use strict';

  const MODE_KEY = 'ytSidebarMode';
  const LEGACY_ENABLED_KEY = 'ytCommentsSidebarEnabled';
  const MODES = ['suggestions', 'comments', 'ask'];
  const MODE_LABELS = {
    suggestions: 'Suggestions',
    comments: 'Comments',
    ask: 'Ask AI',
  };

  const PLACEHOLDER_ID = 'yt-cs-comments-placeholder';
  const BAR_ID = 'yt-cs-control-bar';
  const ASK_NOTICE_ID = 'yt-cs-ask-notice';

  let currentMode = 'suggestions';
  let syncScheduled = false;
  let lastScrollDispatch = 0;
  let askTriggeredForUrl = '';
  let descriptionExpandedForUrl = '';
  const boundScrollContainers = new WeakSet();

  function normalizeMode(mode) {
    return MODES.includes(mode) ? mode : 'suggestions';
  }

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

  function ensureControlBar(secondaryInner) {
    let bar = document.getElementById(BAR_ID);
    if (!bar) {
      bar = document.createElement('div');
      bar.id = BAR_ID;
      bar.className = 'yt-cs-bar';
      bar.setAttribute('role', 'tablist');
      bar.setAttribute('aria-label', 'Sidebar view mode');

      for (const mode of MODES) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'yt-cs-tab';
        btn.dataset.mode = mode;
        btn.setAttribute('role', 'tab');
        btn.textContent = MODE_LABELS[mode];
        btn.addEventListener('click', () => {
          if (mode === 'ask') {
            askTriggeredForUrl = '';
          }
          setModeState(mode);
        });
        bar.appendChild(btn);
      }
    }

    const tabs = bar.querySelectorAll('.yt-cs-tab');
    for (const tab of tabs) {
      const isActive = tab.dataset.mode === currentMode;
      tab.classList.toggle('active', isActive);
      tab.setAttribute('aria-selected', String(isActive));
    }

    if (bar.parentElement !== secondaryInner || secondaryInner.firstElementChild !== bar) {
      secondaryInner.insertBefore(bar, secondaryInner.firstChild);
    }
  }

  function removeControlBar() {
    const bar = document.getElementById(BAR_ID);
    if (bar && bar.parentElement) {
      bar.remove();
    }
  }

  function bindScrollHelper(container) {
    if (!container || boundScrollContainers.has(container)) {
      return;
    }
    boundScrollContainers.add(container);

    container.addEventListener(
      'scroll',
      () => {
        if (!isWatchPage()) {
          return;
        }
        const nearBottom = container.scrollTop + container.clientHeight >= container.scrollHeight - 400;
        if (!nearBottom) {
          return;
        }
        const now = Date.now();
        if (now - lastScrollDispatch >= 300) {
          lastScrollDispatch = now;
          window.dispatchEvent(new Event('scroll'));
        }
      },
      { passive: true }
    );
  }

  function moveCommentsToSidebar(flexy, secondaryInner) {
    const commentsEl = flexy.querySelector('ytd-comments#comments');
    if (!commentsEl) {
      return;
    }

    bindScrollHelper(commentsEl);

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
      window.dispatchEvent(new Event('scroll'));
    }
  }

  function restoreComments() {
    const placeholder = document.getElementById(PLACEHOLDER_ID);
    const commentsEl = document.querySelector('ytd-watch-flexy ytd-comments#comments');

    if (placeholder && placeholder.parentElement) {
      if (commentsEl && commentsEl.parentElement !== placeholder.parentElement) {
        placeholder.parentElement.insertBefore(commentsEl, placeholder);
      }
      placeholder.remove();
    }
  }

  function findAskPanel(flexy) {
    const panels = flexy.querySelectorAll('#secondary #panels ytd-engagement-panel-section-list-renderer');
    for (const panel of panels) {
      const targetId = (panel.getAttribute('target-id') || '').toLowerCase();
      if (targetId.includes('ask') || targetId.includes('youchat') || targetId.includes('you_chat')) {
        return panel;
      }
      const titleEl = panel.querySelector('#header #title-text, #header yt-formatted-string#title');
      if (titleEl && titleEl.textContent.trim().toLowerCase() === 'ask') {
        return panel;
      }
    }
    return null;
  }

  function findAskButton(flexy) {
    const buttons = flexy.querySelectorAll('#above-the-fold button, #actions button, ytd-watch-metadata button');
    for (const btn of buttons) {
      const label = (btn.getAttribute('aria-label') || '').trim().toLowerCase();
      const text = (btn.textContent || '').trim().toLowerCase();
      if (text === 'ask' || label === 'ask' || label.startsWith('ask ')) {
        return btn;
      }
    }
    return null;
  }

  function removeAskNotice() {
    const notice = document.getElementById(ASK_NOTICE_ID);
    if (notice && notice.parentElement) {
      notice.remove();
    }
  }

  function showAskNotice(secondaryInner) {
    let notice = document.getElementById(ASK_NOTICE_ID);
    if (!notice) {
      notice = document.createElement('div');
      notice.id = ASK_NOTICE_ID;
      notice.className = 'yt-cs-ask-notice';
      notice.textContent = 'Ask AI is not available for this video or account.';
    }
    const bar = document.getElementById(BAR_ID);
    if (notice.parentElement !== secondaryInner) {
      if (bar && bar.parentElement === secondaryInner) {
        secondaryInner.insertBefore(notice, bar.nextSibling);
      } else {
        secondaryInner.appendChild(notice);
      }
    }
  }

  function closeAskPanel(flexy) {
    removeAskNotice();
    const askPanel = findAskPanel(flexy);
    if (askPanel && askPanel.getAttribute('visibility') === 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED') {
      const closeBtn = askPanel.querySelector('#dismiss-button button, button[aria-label="Close"]');
      if (closeBtn) {
        closeBtn.click();
      }
    }
  }

  function activateAskMode(flexy, secondaryInner) {
    const askPanel = findAskPanel(flexy);
    const isExpanded = askPanel?.getAttribute('visibility') === 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED';

    if (isExpanded) {
      removeAskNotice();
      return;
    }

    const currentUrl = window.location.href;
    if (askTriggeredForUrl !== currentUrl) {
      const askBtn = findAskButton(flexy);
      if (askBtn) {
        askTriggeredForUrl = currentUrl;
        removeAskNotice();
        askBtn.click();
        return;
      }
    }

    if (!askPanel) {
      showAskNotice(secondaryInner);
    }
  }

  function ensureDescriptionExpanded(flexy) {
    const currentUrl = window.location.href;
    if (descriptionExpandedForUrl === currentUrl) {
      return;
    }

    const expander = flexy.querySelector('ytd-watch-metadata #description-inline-expander, #above-the-fold ytd-text-inline-expander#description-inline-expander');
    if (!expander) {
      return;
    }

    if (expander.hasAttribute('is-expanded')) {
      descriptionExpandedForUrl = currentUrl;
      return;
    }

    const expandBtn = expander.querySelector('tp-yt-paper-button#expand, #expand');
    if (expandBtn && !expandBtn.hasAttribute('hidden')) {
      descriptionExpandedForUrl = currentUrl;
      expandBtn.click();
    }
  }

  function syncState() {
    syncScheduled = false;
    document.documentElement.dataset.ytCsMode = currentMode;

    const flexy = getWatchFlexy();
    if (!isWatchPage() || !flexy) {
      removeControlBar();
      removeAskNotice();
      restoreComments();
      return;
    }

    ensureDescriptionExpanded(flexy);

    const secondaryInner = flexy.querySelector('#secondary #secondary-inner');
    if (secondaryInner) {
      ensureControlBar(secondaryInner);
    }

    if (currentMode === 'comments') {
      closeAskPanel(flexy);
      if (secondaryInner) {
        moveCommentsToSidebar(flexy, secondaryInner);
      }
    } else if (currentMode === 'ask') {
      restoreComments();
      if (secondaryInner) {
        activateAskMode(flexy, secondaryInner);
      }
    } else {
      closeAskPanel(flexy);
      restoreComments();
      const relatedEl = flexy.querySelector('#secondary #related');
      if (relatedEl) {
        bindScrollHelper(relatedEl);
      }
    }
  }

  function scheduleSync() {
    if (syncScheduled) {
      return;
    }
    syncScheduled = true;
    requestAnimationFrame(syncState);
  }

  function setModeState(nextMode) {
    currentMode = normalizeMode(nextMode);
    try {
      chrome.storage.sync.set({ [MODE_KEY]: currentMode });
    } catch {
      // Fallback if extension context is invalidated
    }
    scheduleSync();
  }

  function initStorage() {
    try {
      chrome.storage.sync.get([MODE_KEY, LEGACY_ENABLED_KEY], (result) => {
        if (result[MODE_KEY]) {
          currentMode = normalizeMode(result[MODE_KEY]);
        } else if (Object.prototype.hasOwnProperty.call(result, LEGACY_ENABLED_KEY)) {
          currentMode = result[LEGACY_ENABLED_KEY] ? 'comments' : 'suggestions';
        } else {
          currentMode = 'suggestions';
        }
        scheduleSync();
      });

      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName === 'sync' && Object.prototype.hasOwnProperty.call(changes, MODE_KEY)) {
          currentMode = normalizeMode(changes[MODE_KEY].newValue);
          if (currentMode === 'ask') {
            askTriggeredForUrl = '';
          }
          scheduleSync();
        }
      });
    } catch {
      currentMode = 'suggestions';
      scheduleSync();
    }
  }

  function initObservers() {
    const onNavigate = () => {
      askTriggeredForUrl = '';
      descriptionExpandedForUrl = '';
      scheduleSync();
    };

    window.addEventListener('yt-navigate-finish', onNavigate, { passive: true });
    window.addEventListener('yt-page-data-updated', scheduleSync, { passive: true });

    const observer = new MutationObserver(() => {
      if (!isWatchPage()) {
        return;
      }
      const flexy = getWatchFlexy();
      const secondaryInner = flexy?.querySelector('#secondary #secondary-inner');
      const bar = document.getElementById(BAR_ID);

      if (secondaryInner && (!bar || bar.parentElement !== secondaryInner)) {
        scheduleSync();
        return;
      }

      if (descriptionExpandedForUrl !== window.location.href) {
        const expander = flexy?.querySelector('ytd-watch-metadata #description-inline-expander, #above-the-fold ytd-text-inline-expander#description-inline-expander');
        if (expander && !expander.hasAttribute('is-expanded')) {
          scheduleSync();
          return;
        }
      }

      if (currentMode === 'comments' && secondaryInner) {
        const commentsEl = flexy?.querySelector('ytd-comments#comments');
        if (commentsEl && !secondaryInner.contains(commentsEl)) {
          scheduleSync();
        }
      } else if (currentMode === 'ask' && secondaryInner) {
        const askPanel = findAskPanel(flexy);
        if (askPanel?.getAttribute('visibility') === 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED' && document.getElementById(ASK_NOTICE_ID)) {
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
