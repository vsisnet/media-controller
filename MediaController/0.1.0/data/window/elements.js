/* Copyright (C) 2014-2025 InBasic
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 *
 * Home: https://github.com/letr0ngvang
 */

'use strict';

// eslint-disable-next-line no-var
var $ = {
  // Header
  header: document.getElementById('header'),
  title: document.getElementById('title'),
  pinBtn: document.querySelector('[data-cmd="pin"]'),
  docsLink: document.getElementById('docs-link'),
  
  // URL Section
  urlSection: document.getElementById('url-section'),
  urlInput: document.getElementById('url-input'),
  goBtn: document.querySelector('[data-cmd="navigate"]'),
  urlStatus: document.getElementById('url-status'),
  
  // Mode Section
  modeSection: document.getElementById('mode-section'),
  modeSelector: document.getElementById('mode-selector'),
  fetchAllBtn: document.querySelector('[data-cmd="mode-fetch-all"]'),
  inspectBtn: document.querySelector('[data-cmd="mode-inspect"]'),
  
  // Controls
  controls: document.getElementById('controls'),
  primaryControls: document.getElementById('primary-controls'),
  actionControls: document.getElementById('action-controls'),
  
  monitorBtn: document.querySelector('[data-cmd="toggle-monitor"]'),
  inspectModeBtn: document.querySelector('[data-cmd="toggle-inspect"]'),
  downloadBtn: document.querySelector('[data-cmd="download-browser"]'),
  copyBtn: document.querySelector('[data-cmd="copy-links"]'),
  clearBtn: document.querySelector('[data-cmd="clear"]'),
  
  // Stats
  statsSection: document.getElementById('stats-section'),
  stats: document.getElementById('stats'),
  statusText: document.getElementById('status-text'),
  
  // Filters
  filters: document.getElementById('filters'),
  filtersAll: document.querySelector('#filters [value="all_files"]'),
  filtersImages: document.querySelector('#filters [value="images"]'),
  filtersVideos: document.querySelector('#filters [value="videos"]'),
  filtersAudios: document.querySelector('#filters [value="audios"]'),
  filtersApplications: document.querySelector('#filters [value="applications"]'),
  filtersDocuments: document.querySelector('#filters [value="documents"]'),
  filtersArchives: document.querySelector('#filters [value="archives"]'),
  regexpFilter: document.getElementById('regexp-filter'),
  
  // Links
  linksHead: document.getElementById('links-head'),
  links: document.getElementById('links'),
  tbody: document.querySelector('#links tbody'),
  tr: document.querySelector('#tr tr'),
  
  // Table headers
  filterSpan: document.querySelector('[data-cmd="toggle-filter"] span'),
  sizeSpan: document.querySelector('[data-cmd="toggle-size"] span'),
  
  // Current state
  currentTabId: null,
  isPinned: false
};