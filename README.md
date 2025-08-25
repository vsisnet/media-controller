# Media Controller Extension

## Overview

Media Controller is a lightweight browser extension that helps you fetch and manage media resources from web pages with ease. It is designed to simplify the process of identifying, selecting, and downloading media components without requiring deep technical knowledge.

## Features

* **Fetch All Components**: Collects all detectable media resources on a page in one action.
* **Add Component Manually**: Allows you to select a specific element (like in DevTools) and fetch the associated media or network request.
* **Controlled Tab Mode**: Open a dedicated inspection tab to track and analyze network activity in real time.
* **Real-Time Communication**: The extension communicates between popup and active tabs for accurate fetching.
* **Simple Workflow**: Focused on minimizing noise by letting users target the exact resource they need.

## Future Plans

* **Mini-Browser Integration**: Embed a controlled browsing environment directly into the extension popup for one-stop inspection.
* **Improved Blob Handling**: Workarounds for fetching media served as Blob URLs.
* **Enhanced Filtering**: Advanced filters for resource types, size, and origin.
* **Export Options**: Save captured resources as organized lists or integrate with external download managers.

## Disclaimer

This extension cannot directly download from YouTube or other websites that block or redirect API requests (via XHR or similar methods). For a simpler and more reliable setup, check out my repository:
[letr0ngvang/letr-0ngvangidm](https://github.com/letr0ngvang/letr-0ngvangidm)

That project demonstrates how to integrate with **IDM (Internet Download Manager)** for the most straightforward downloading experience.

## License

MIT License
