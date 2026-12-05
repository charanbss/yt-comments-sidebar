(() => {
  'use strict';

  const MODE_KEY = 'ytSidebarMode';
  const LEGACY_ENABLED_KEY = 'ytCommentsSidebarEnabled';
  const MODES = ['suggestions', 'comments', 'ask'];
  const buttons = Array.from(document.querySelectorAll('.seg-btn'));

  function normalizeMode(mode) {
    return MODES.includes(mode) ? mode : 'suggestions';
  }

  function updateUI(mode) {
    const activeMode = normalizeMode(mode);
    for (const btn of buttons) {
      const isActive = btn.dataset.mode === activeMode;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    }
  }

  chrome.storage.sync.get([MODE_KEY, LEGACY_ENABLED_KEY], (result) => {
    let mode = 'suggestions';
    if (result[MODE_KEY]) {
      mode = normalizeMode(result[MODE_KEY]);
    } else if (Object.prototype.hasOwnProperty.call(result, LEGACY_ENABLED_KEY)) {
      mode = result[LEGACY_ENABLED_KEY] ? 'comments' : 'suggestions';
    }
    updateUI(mode);
  });

  for (const btn of buttons) {
    btn.addEventListener('click', () => {
      const mode = normalizeMode(btn.dataset.mode);
      updateUI(mode);
      chrome.storage.sync.set({ [MODE_KEY]: mode });
    });
  }

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'sync' && Object.prototype.hasOwnProperty.call(changes, MODE_KEY)) {
      updateUI(changes[MODE_KEY].newValue);
    }
  });
})();
