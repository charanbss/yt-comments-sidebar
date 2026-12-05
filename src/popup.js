(() => {
  'use strict';

  const STORAGE_KEY = 'ytCommentsSidebarEnabled';
  const checkbox = document.getElementById('toggle-checkbox');
  const statusText = document.getElementById('status-text');

  function updateUI(enabled) {
    checkbox.checked = enabled;
    statusText.textContent = enabled ? 'Enabled' : 'Disabled';
    statusText.classList.toggle('disabled', !enabled);
  }

  chrome.storage.sync.get({ [STORAGE_KEY]: true }, (result) => {
    updateUI(Boolean(result[STORAGE_KEY]));
  });

  checkbox.addEventListener('change', () => {
    const enabled = checkbox.checked;
    updateUI(enabled);
    chrome.storage.sync.set({ [STORAGE_KEY]: enabled });
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'sync' && Object.prototype.hasOwnProperty.call(changes, STORAGE_KEY)) {
      updateUI(Boolean(changes[STORAGE_KEY].newValue));
    }
  });
})();
