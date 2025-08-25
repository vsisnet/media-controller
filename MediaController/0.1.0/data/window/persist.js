/* Copyright (C) 2014-2025 InBasic
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 *
 * Home: https://github.com/letr0ngvang
 */

'use strict';

const persist = {
  save: (id, value) => chrome.storage.local.set({
    [id]: value
  }),
  
  load: (defaults, callback) => chrome.storage.local.get(defaults, callback)
};