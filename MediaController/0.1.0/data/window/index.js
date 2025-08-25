/* Copyright (C) 2014-2025 InBasic
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 *
 * Home: https://github.com/letr0ngvang
 */

/* globals $, persist */
'use strict';

// App State Management
const AppState = {
  URL_INPUT: 'url-input',
  READY: 'ready'
};

const Mode = {
  FETCH_ALL: 'fetch-all',
  INSPECT: 'inspect'
};

const MonitorState = {
  STOPPED: 'stopped',
  MONITORING: 'monitoring',
  PAUSED: 'paused'
};

let currentState = {
  app: AppState.URL_INPUT,
  mode: Mode.FETCH_ALL,
  monitor: MonitorState.STOPPED,
  inspecting: false,
  tabId: null,
  urls: [],
  stats: { total: 0, media: 0 }
};

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
  updateAppState();
  setupEventListeners();
});

function updateAppState() {
  // Update body classes
  document.body.className = '';
  document.body.classList.add(`app-state-${currentState.app}`);
  document.body.classList.add(`mode-${currentState.mode}`);
  
  // Update UI visibility
  if (currentState.app === AppState.URL_INPUT) {
    $.modeSection.style.display = 'none';
    $.controls.style.display = 'none';
    $.statsSection.style.display = 'none';
    $.filters.style.display = 'none';
    $.linksHead.style.display = 'none';
    $.links.style.display = 'none';
  } else if (currentState.app === AppState.READY) {
    $.modeSection.style.display = 'block';
    $.controls.style.display = 'block';
    $.statsSection.style.display = 'block';
    $.filters.style.display = 'block';
    $.linksHead.style.display = 'block';
    $.links.style.display = 'block';
  }
  
  // Update mode buttons
  $.fetchAllBtn.classList.toggle('active', currentState.mode === Mode.FETCH_ALL);
  $.inspectBtn.classList.toggle('active', currentState.mode === Mode.INSPECT);
  
  // Update monitor button
  updateMonitorButton();
  
  // Update inspect button
  $.inspectModeBtn.classList.toggle('active', currentState.inspecting);
  $.inspectModeBtn.value = currentState.inspecting ? 'Stop Inspecting' : 'Inspect Component';
  
  // Update stats
  $.stats.textContent = `${currentState.stats.media}/${currentState.stats.total}`;
  
  // Update download/copy buttons state
  updateActionButtonsState();
}

function updateMonitorButton() {
  const btn = $.monitorBtn;
  btn.className = 'monitor-btn';
  
  switch (currentState.monitor) {
    case MonitorState.STOPPED:
      btn.value = 'Start';
      break;
    case MonitorState.MONITORING:
      btn.value = 'Pause';
      btn.classList.add('monitoring');
      break;
    case MonitorState.PAUSED:
      btn.value = 'Resume';
      btn.classList.add('paused');
      break;
  }
}

function updateActionButtonsState() {
  const hasSelected = [...$.links.querySelectorAll('[type=checkbox]:checked')].length > 0;
  $.downloadBtn.disabled = !hasSelected;
  $.copyBtn.disabled = !hasSelected;
}

function setupEventListeners() {
  // URL input
  $.urlInput.addEventListener('keydown', handleUrlKeydown);
  $.goBtn.addEventListener('click', navigateToUrl);
  
  // PIN button
  $.pinBtn.addEventListener('click', togglePin);
  
  // Mode buttons
  $.fetchAllBtn.addEventListener('click', () => setMode(Mode.FETCH_ALL));
  $.inspectBtn.addEventListener('click', () => setMode(Mode.INSPECT));
  
  // Control buttons
  $.monitorBtn.addEventListener('click', toggleMonitoring);
  $.inspectModeBtn.addEventListener('click', toggleInspection);
  $.downloadBtn.addEventListener('click', downloadSelected);
  $.copyBtn.addEventListener('click', copyLinks);
  $.clearBtn.addEventListener('click', clearList);
  
  // Filter changes
  $.filters.addEventListener('change', updateFilters);
  $.filters.addEventListener('keyup', updateFilters);
  
  // Table selection
  $.links.addEventListener('click', handleTableClick);
  
  // Header menu toggles
  document.addEventListener('click', handleHeaderMenus);
  
  // Header menu commands
  document.addEventListener('click', handleMenuCommands);
}

function handleUrlKeydown(e) {
  if (e.key === 'Enter') {
    navigateToUrl();
  } else if (e.ctrlKey && e.key === 'v') {
    // Ctrl+V detected - auto navigate after paste
    setTimeout(() => {
      if ($.urlInput.value.trim()) {
        navigateToUrl();
      }
    }, 100);
  }
}

function navigateToUrl() {
  const url = $.urlInput.value.trim();
  if (!url) {
    $.urlStatus.textContent = 'Please enter a URL';
    return;
  }
  
  // Add protocol if missing
  let finalUrl = url;
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    finalUrl = 'https://' + url;
  }
  
  try {
    new URL(finalUrl); // Validate URL
    
    // Create controlled tab
    chrome.tabs.create({
      url: finalUrl,
      active: true
    }, (tab) => {
      if (chrome.runtime.lastError) {
        $.urlStatus.textContent = 'Failed to create tab: ' + chrome.runtime.lastError.message;
      return;
    }
      
      currentState.tabId = tab.id;
      currentState.app = AppState.READY;
      $.urlStatus.textContent = `Opened: ${finalUrl}`;
      $.statusText.textContent = 'Tab opened successfully';
      
      updateAppState();
      
      // Listen for tab updates
      chrome.tabs.onUpdated.addListener(function tabUpdateListener(tabId, changeInfo) {
        if (tabId === currentState.tabId && changeInfo.status === 'complete') {
          $.statusText.textContent = 'Tab loaded, ready to monitor';
          injectContentScript(tabId);
        }
      });
      
      // Listen for tab removal
      chrome.tabs.onRemoved.addListener(function tabRemovedListener(tabId) {
        if (tabId === currentState.tabId) {
          currentState.tabId = null;
          currentState.app = AppState.URL_INPUT;
          currentState.monitor = MonitorState.STOPPED;
          currentState.inspecting = false;
          $.urlStatus.textContent = 'Tab was closed';
          updateAppState();
          chrome.tabs.onUpdated.removeListener(tabUpdateListener);
          chrome.tabs.onRemoved.removeListener(tabRemovedListener);
        }
      });
    });
    
  } catch (e) {
    $.urlStatus.textContent = 'Invalid URL format';
  }
}

function togglePin() {
  $.isPinned = !$.isPinned;
  $.pinBtn.classList.toggle('active', $.isPinned);
  
  chrome.windows.getCurrent((win) => {
    if ($.isPinned) {
      // Keep bringing window to front periodically
      $.pinInterval = setInterval(() => {
        chrome.windows.update(win.id, { 
          focused: true,
          drawAttention: true 
        });
      }, 2000);
      $.statusText.textContent = 'Extension pinned to stay on top';
    } else {
      // Stop pinning
      if ($.pinInterval) {
        clearInterval($.pinInterval);
        $.pinInterval = null;
      }
      $.statusText.textContent = 'Extension unpinned';
    }
  });
}

function setMode(mode) {
  if (currentState.mode !== mode) {
    currentState.mode = mode;
    if (mode === Mode.FETCH_ALL) {
      // Stop inspection when switching to fetch all
      if (currentState.inspecting) {
        toggleInspection();
      }
    }
    updateAppState();
  }
}

function toggleMonitoring() {
  if (!currentState.tabId) return;
  
  switch (currentState.monitor) {
    case MonitorState.STOPPED:
      startMonitoring();
      break;
    case MonitorState.MONITORING:
      pauseMonitoring();
      break;
    case MonitorState.PAUSED:
      resumeMonitoring();
      break;
  }
}

function startMonitoring() {
  currentState.monitor = MonitorState.MONITORING;
  
  // Use original monitor logic but filtered for our tab
  chrome.webRequest.onHeadersReceived.addListener(
    handleNetworkRequest,
    {urls: ['*://*/*']},
    ['responseHeaders']
  );
  
  $.statusText.textContent = 'Monitoring network requests...';
  chrome.action.setBadgeText({text: 'R'});
  updateAppState();
}

function pauseMonitoring() {
  currentState.monitor = MonitorState.PAUSED;
  chrome.webRequest.onHeadersReceived.removeListener(handleNetworkRequest);
  chrome.action.setBadgeText({text: ''});
  $.statusText.textContent = 'Monitoring paused';
  updateAppState();
}

function resumeMonitoring() {
  startMonitoring();
}

function toggleInspection() {
  if (!currentState.tabId) return;
  
  currentState.inspecting = !currentState.inspecting;
  
  if (currentState.inspecting) {
    chrome.tabs.sendMessage(currentState.tabId, {
      cmd: 'activate-element-picker'
    }, (response) => {
      if (chrome.runtime.lastError) {
        currentState.inspecting = false;
        $.statusText.textContent = 'Failed to activate inspection';
      } else {
        $.statusText.textContent = 'Inspection mode active - click elements in tab';
      }
      updateAppState();
    });
  } else {
    chrome.tabs.sendMessage(currentState.tabId, {
      cmd: 'deactivate-element-picker'
    });
    $.statusText.textContent = 'Inspection stopped';
    updateAppState();
  }
}

function handleNetworkRequest(details) {
  // Only monitor our controlled tab
  if (currentState.tabId && details.tabId !== currentState.tabId) {
    return;
  }
  
  // Prevent YouTube video link detection
  if (details.url.indexOf('googlevideo.') !== -1) {
    return;
  }
  
  let type = details.responseHeaders.filter(o => o.name === 'content-type' || o.name === 'Content-Type');
  
  // Remove range from stream URL if possible
  details.url = details.url.replace(/&range=\d+-\d+/, '');
  
  if (type.length) {
    currentState.stats.total += 1;
    type = type[0].value;
    
    const length = details.responseHeaders
      .filter(o => o.name === 'content-length' || o.name === 'Content-Length')
      .map(l => l.value).shift();
    
    if (
      type.startsWith('image') ||
      type.startsWith('video') ||
      type.startsWith('audio') ||
      (type.startsWith('application') && type.indexOf('javascript') === -1)
    ) {
      currentState.stats.media += 1;
      addMediaItem({
        id: details.requestId,
        url: details.url,
        type: type,
        tabId: details.tabId,
        length: length,
        timeStamp: details.timeStamp,
        disposition: details.responseHeaders
          .filter(o => o.name === 'content-disposition' || o.name === 'Content-Disposition')
          .map(o => o.value)
          .shift()
      });
    }
  }
  
  updateAppState();
}

function addMediaItem(item) {
  if (currentState.urls.indexOf(item.url) !== -1) {
    return; // Already exists
  }
  
  const tr = $.tr.cloneNode(true);
  const tds = tr.querySelectorAll('td');
  
  tds[1].title = tds[1].textContent = item.type.split(';').shift();
  tds[2].textContent = isNaN(item.length) ? 'N/A' : bytesToSize(item.length);
  tds[3].title = tds[3].textContent = item.url;
  tds[4].title = tds[4].textContent = (new Date()).toLocaleTimeString();
  tds[6].title = tds[6].textContent = item.tabId;
  
  Object.assign(tr.dataset, {
    id: item.id,
    url: item.url,
    type: item.type.split('/')[0],
    size: isNaN(item.length) || item.length > 10 * 1024 * 1024 ? 'iii' : (
      item.length > 1 * 1024 * 1024 ? 'ii' : (
        item.length > 100 * 1024 ? 'i' : ''
      )
    )
  });
  
  tr.dataset.filename = tds[5].title = tds[5].textContent = findFilename(item);
  tr.dataset.tabId = item.tabId;
  
  const shouldScroll = $.links.scrollHeight - $.links.clientHeight === $.links.scrollTop;
  $.tbody.appendChild(tr);
  if (shouldScroll) {
    $.links.scrollTop = $.links.scrollHeight - $.links.clientHeight;
  }
  
  tr.querySelector('input').checked = isItemChecked(tr);
  currentState.urls.push(item.url);
}

function findFilename(item) {
  if (item.disposition) {
    if (item.disposition.indexOf('inline') !== -1) {
      const matches = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/.exec(item.disposition);
      if (matches && matches.length) {
        return matches[1].replace(/['"]/g, '');
      }
    } else {
      const matches = /filename=([^;]*)/.exec(item.disposition);
      if (matches && matches.length) {
        return matches[1].replace(/["']$/, '').replace(/^["']/, '');
      }
    }
  }
  
  let name = item.url.split('/').pop().split('?').shift();
  let extension = /\.([^.]+)$/.exec(name);
  if (extension && extension.length) {
    extension = extension[1];
    name = name.replace('.' + extension, '');
  } else {
    extension = item.type.split('/').pop().split('+').shift().split(';').shift();
  }
  return name + '.' + extension;
}

function bytesToSize(bytes) {
  if (bytes === 0 || bytes === '0') {
    return '0 Byte';
  }
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return (bytes / Math.pow(k, i)).toFixed(i ? 1 : 0) + ' ' + sizes[i];
}

function isItemChecked(tr) {
  if ($.filtersAll.checked) {
    return true;
  }
  
  let checked = false;
  if ($.filtersApplications.checked) {
    checked = checked || (tr.dataset.type === 'application' || /\.(exe|xpi)/.test(tr.dataset.url));
  }
  if ($.filtersImages.checked) {
    checked = checked || tr.dataset.type === 'image';
  }
  if ($.filtersVideos.checked) {
    checked = checked || tr.dataset.type === 'video';
  }
  if ($.filtersAudios.checked) {
    checked = checked || tr.dataset.type === 'audio';
  }
  if ($.filtersArchives.checked) {
    checked = checked || tr.dataset.type === 'archive';
  }
  if ($.filtersDocuments.checked) {
    checked = checked || tr.dataset.type === 'document';
  }
  
  if ($.regexpFilter.value) {
    try {
      const r = new RegExp($.regexpFilter.value);
      checked = checked || r.test(tr.dataset.url);
      if (tr.dataset.filename && tr.dataset.filename !== '-') {
        checked = checked || r.test(tr.dataset.filename);
      }
    } catch (e) {}
  }
  
  return checked;
}

function updateFilters() {
  [...$.tbody.querySelectorAll('tr')]
    .forEach(tr => tr.querySelector('[type=checkbox]').checked = isItemChecked(tr));
  updateActionButtonsState();
}

function handleTableClick(e) {
  const target = e.target;
  const tr = target.closest('tr');
  if (tr && tr.closest('#links')) {
    if (target.localName !== 'input') {
      const input = tr.querySelector('[type=checkbox]');
      input.checked = !input.checked;
    }
    updateActionButtonsState();
  }
}

function downloadSelected() {
  const items = [...$.links.querySelectorAll(':checked')];
  if (items.length === 0) return;
  
    if (items.length > 10) {
    if (!window.confirm(`Download ${items.length} items?`)) {
        return;
      }
    }
  
  $.statusText.textContent = `Downloading ${items.length} items...`;
  
  items.forEach((item, i) => {
    setTimeout(() => {
      const tr = item.closest('tr');
      const options = { url: tr.dataset.url };
          const filename = tr.dataset.filename;
          if (filename && filename !== '-') {
        options.filename = filename.replace(/[`~!@#$%^&*()_|+\-=?;:'",<>{}[\]\\/]/gi, '');
          }

          chrome.downloads.download(options, () => {
            if (chrome.runtime.lastError) {
              delete options.filename;
              chrome.downloads.download(options);
            }
      });
    }, i * 500);
  });
}

function copyLinks() {
    const links = [...$.links.querySelectorAll(':checked')]
      .map(e => e.closest('tr'))
      .map(tr => tr.dataset.url);
  
  if (links.length === 0) return;
  
  navigator.clipboard.writeText(links.join('\n')).then(() => {
    $.statusText.textContent = `Copied ${links.length} links`;
  });
}

function clearList() {
  $.tbody.textContent = '';
  currentState.urls = [];
  currentState.stats = { total: 0, media: 0 };
  updateAppState();
}

function handleHeaderMenus(e) {
  const cmd = e.target.dataset.cmd;
  $.linksHead.dataset.select = cmd === 'toggle-select';
  $.linksHead.dataset.filter = cmd === 'toggle-filter';
  $.linksHead.dataset.size = cmd === 'toggle-size';
}

function handleMenuCommands(e) {
  const cmd = e.target.dataset.cmd;

  if (cmd && cmd.startsWith('select-')) {
    [...$.links.querySelectorAll('[type=checkbox]')]
      .forEach(checkbox => {
        const tr = checkbox.closest('tr');
        if (cmd === 'select-all') {
          checkbox.checked = true;
        } else if (cmd === 'select-none') {
          checkbox.checked = false;
        } else {
          const type = cmd.replace('select-', '');
          checkbox.checked = tr.dataset.type === type;
        }
      });
    updateActionButtonsState();
  }
  
  if (cmd && cmd.startsWith('filter-')) {
    const filter = cmd.replace('filter-', '');
    $.filterSpan.textContent = `Type (${filter})`;
    // Apply filter logic here
  }
  
  if (cmd && cmd.startsWith('size-')) {
    const size = cmd.replace('size-', '');
    $.sizeSpan.textContent = `Size (${size})`;
    document.body.dataset.size = size;
  }
}

function injectContentScript(tabId) {
  chrome.tabs.sendMessage(tabId, {cmd: 'ping'}, (response) => {
    if (chrome.runtime.lastError) {
      chrome.scripting.executeScript({
        target: { tabId: tabId },
        files: ['/data/inject/element-picker.js']
      });
    }
  });
}

// Message handling
chrome.runtime.onMessage.addListener((message, sender, response) => {
  if (message.cmd === 'element-selected') {
    if (message.sources && message.sources.length > 0) {
      message.sources.forEach(source => {
        currentState.stats.media += 1;
        currentState.stats.total += 1;
        addMediaItem({
          id: Math.random().toString(36).substr(2, 9),
          url: source.url,
          type: source.type || 'application/unknown',
          tabId: currentState.tabId,
          length: source.size || 0,
          timeStamp: Date.now(),
          disposition: null
        });
      });
      $.statusText.textContent = `Added ${message.sources.length} items via inspection`;
    } else {
      $.statusText.textContent = 'No media found in selected element';
    }
    
    // Auto-reset inspection to ready state after selection
    setTimeout(() => {
      if (currentState.inspecting) {
        chrome.tabs.sendMessage(currentState.tabId, {
          cmd: 'deactivate-element-picker'
        });
        setTimeout(() => {
          chrome.tabs.sendMessage(currentState.tabId, {
            cmd: 'activate-element-picker'
          });
          $.statusText.textContent = 'Ready for next inspection';
        }, 100);
      }
    }, 1000);
    
    updateAppState();
  }
});

// Cleanup
addEventListener('beforeunload', () => {
  if (currentState.monitor === MonitorState.MONITORING) {
    chrome.webRequest.onHeadersReceived.removeListener(handleNetworkRequest);
  }
  if ($.pinInterval) {
    clearInterval($.pinInterval);
  }
});