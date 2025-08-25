// Element Picker
'use strict';

class ElementPicker {
  constructor() {
    this.isActive = false;
    this.overlay = null;
    this.currentElement = null;
    this.originalCursor = null;
    
    this.boundHandlers = {
      mouseover: this.handleMouseOver.bind(this),
      mouseout: this.handleMouseOut.bind(this),
      click: this.handleClick.bind(this),
      keydown: this.handleKeyDown.bind(this),
      scroll: this.handleScroll.bind(this)
    };
  }

  activate() {
    if (this.isActive) return;
    
    this.isActive = true;
    this.originalCursor = document.body.style.cursor;
    document.body.style.cursor = 'crosshair';
    
    this.createOverlay();
    this.addEventListeners();
    
    // Element picker is now active
  }

  deactivate() {
    if (!this.isActive) return;
    
    this.isActive = false;
    document.body.style.cursor = this.originalCursor;
    
    this.removeEventListeners();
    this.removeOverlay();
  }

  createOverlay() {
    this.overlay = document.createElement('div');
    this.overlay.id = 'bulk-downloader-overlay';
    this.overlay.style.cssText = `
      position: absolute;
      pointer-events: none;
      z-index: 2147483647;
      background: rgba(66, 133, 244, 0.3);
      border: 2px solid #4285f4;
      border-radius: 2px;
      display: none;
    `;
    document.body.appendChild(this.overlay);
  }

  removeOverlay() {
    if (this.overlay) {
      this.overlay.remove();
      this.overlay = null;
    }
  }

  addEventListeners() {
    document.addEventListener('mouseover', this.boundHandlers.mouseover, true);
    document.addEventListener('mouseout', this.boundHandlers.mouseout, true);
    document.addEventListener('click', this.boundHandlers.click, true);
    document.addEventListener('keydown', this.boundHandlers.keydown, true);
    document.addEventListener('scroll', this.boundHandlers.scroll, true);
  }

  removeEventListeners() {
    document.removeEventListener('mouseover', this.boundHandlers.mouseover, true);
    document.removeEventListener('mouseout', this.boundHandlers.mouseout, true);
    document.removeEventListener('click', this.boundHandlers.click, true);
    document.removeEventListener('keydown', this.boundHandlers.keydown, true);
    document.removeEventListener('scroll', this.boundHandlers.scroll, true);
  }

  handleMouseOver(e) {
    e.preventDefault();
    e.stopPropagation();
    
    this.currentElement = e.target;
    this.highlightElement(e.target);
  }

  handleMouseOut(e) {
    // Keep highlight when moving to child elements
    if (this.currentElement && this.currentElement.contains(e.relatedTarget)) {
      return;
    }
    this.hideHighlight();
  }

  handleClick(e) {
    e.preventDefault();
    e.stopPropagation();
    
    if (this.currentElement) {
      this.selectElement(this.currentElement);
    }
    
    this.deactivate();
  }

  handleKeyDown(e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      this.deactivate();
    }
  }

  handleScroll() {
    if (this.currentElement) {
      this.highlightElement(this.currentElement);
    }
  }

  highlightElement(element) {
    if (!this.overlay) return;
    
    const rect = element.getBoundingClientRect();
    const scrollX = window.pageXOffset || document.documentElement.scrollLeft;
    const scrollY = window.pageYOffset || document.documentElement.scrollTop;
    
    this.overlay.style.display = 'block';
    this.overlay.style.left = (rect.left + scrollX) + 'px';
    this.overlay.style.top = (rect.top + scrollY) + 'px';
    this.overlay.style.width = rect.width + 'px';
    this.overlay.style.height = rect.height + 'px';
  }

  hideHighlight() {
    if (this.overlay) {
      this.overlay.style.display = 'none';
    }
    this.currentElement = null;
  }

  selectElement(element) {
    const sources = this.extractMediaSources(element);
    
    // Send sources to extension (even if empty)
    chrome.runtime.sendMessage({
      cmd: 'element-selected',
      sources: sources,
      elementInfo: {
        tagName: element.tagName,
        className: element.className,
        id: element.id
      }
    });
    
    // Sources sent to extension popup
  }

  extractMediaSources(element) {
    const sources = [];
    const processedUrls = new Set();
    
    // Helper function to add unique sources
    const addSource = (url, type, size) => {
      if (!url || processedUrls.has(url)) return;
      
      // Convert relative URLs to absolute
      try {
        url = new URL(url, window.location.href).href;
      } catch (e) {
        return; // Invalid URL
      }
      
      processedUrls.add(url);
      sources.push({
        url: url,
        type: type,
        size: size || 0
      });
    };
    
    // Check the element itself
    this.extractFromElement(element, addSource);
    
    // Check all descendant elements
    const descendants = element.querySelectorAll('*');
    descendants.forEach(el => this.extractFromElement(el, addSource));
    
    return sources;
  }

  extractFromElement(element, addSource) {
    const tagName = element.tagName.toLowerCase();
    
    // Image elements
    if (tagName === 'img' && element.src) {
      addSource(element.src, 'image');
    }
    
    // Video elements
    if (tagName === 'video') {
      if (element.src) {
        addSource(element.src, 'video');
      }
      // Check source elements within video
      element.querySelectorAll('source').forEach(source => {
        if (source.src) {
          addSource(source.src, 'video');
        }
      });
    }
    
    // Audio elements
    if (tagName === 'audio') {
      if (element.src) {
        addSource(element.src, 'audio');
      }
      // Check source elements within audio
      element.querySelectorAll('source').forEach(source => {
        if (source.src) {
          addSource(source.src, 'audio');
        }
      });
    }
    
    // Background images from CSS
    const computedStyle = getComputedStyle(element);
    const backgroundImage = computedStyle.backgroundImage;
    if (backgroundImage && backgroundImage !== 'none') {
      const matches = backgroundImage.match(/url\(['"]?([^'"]+)['"]?\)/g);
      if (matches) {
        matches.forEach(match => {
          const url = match.replace(/url\(['"]?|['"]?\)/g, '');
          addSource(url, 'image');
        });
      }
    }
    
    // Links to media files
    if (tagName === 'a' && element.href) {
      const href = element.href;
      const mediaExtensions = /\.(jpg|jpeg|png|gif|webp|svg|mp4|webm|mov|avi|mp3|wav|ogg|pdf|doc|docx)$/i;
      if (mediaExtensions.test(href)) {
        const type = this.getTypeFromUrl(href);
        addSource(href, type);
      }
    }
    
    // Check for data attributes that might contain media URLs
    [...element.attributes].forEach(attr => {
      if (attr.name.includes('src') || attr.name.includes('url')) {
        const mediaExtensions = /\.(jpg|jpeg|png|gif|webp|svg|mp4|webm|mov|avi|mp3|wav|ogg)$/i;
        if (mediaExtensions.test(attr.value)) {
          const type = this.getTypeFromUrl(attr.value);
          addSource(attr.value, type);
        }
      }
    });
  }

  getTypeFromUrl(url) {
    const extension = url.split('.').pop().toLowerCase().split('?')[0];
    
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'].includes(extension)) {
      return 'image';
    } else if (['mp4', 'webm', 'mov', 'avi'].includes(extension)) {
      return 'video';
    } else if (['mp3', 'wav', 'ogg'].includes(extension)) {
      return 'audio';
    }
    
    return 'application';
  }


}

// Create global instance
const elementPicker = new ElementPicker();

// Listen for messages from extension
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Content script received message:', message);
  if (message.cmd === 'activate-element-picker') {
    console.log('Activating element picker in content script');
    elementPicker.activate();
    sendResponse(true);
  } else if (message.cmd === 'deactivate-element-picker') {
    console.log('Deactivating element picker in content script');
    elementPicker.deactivate();
    sendResponse(true);
  }
});

// Cleanup when page unloads
window.addEventListener('beforeunload', () => {
  elementPicker.deactivate();
});
