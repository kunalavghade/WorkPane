/**
 * The only module that talks to `chrome.*` for tab/window/group operations.
 *
 * Two rules hold throughout:
 *  1. Every call is wrapped so a rejected Chrome promise never breaks the UI.
 *  2. Nothing here moves or closes a tab unless the caller explicitly asked for
 *     that exact tab — there is no "helpful" background reorganisation.
 */

import { CHROME_GROUP_COLORS } from './constants';
import { isDiscardable, isRestrictedUrl, splitIntoChunks } from './tabsModel';

export const isExtension =
  typeof chrome !== 'undefined' && Boolean(chrome.runtime && chrome.runtime.id);

const quiet = async (promise, fallback = undefined) => {
  try {
    return await promise;
  } catch (err) {
    // Chrome rejects for entirely normal reasons (tab already gone, window
    // closed mid-operation). Those are expected and must not surface as errors.
    console.debug('[paneflow] chrome call skipped:', err && err.message ? err.message : err);
    return fallback;
  }
};

const api = () => (isExtension ? chrome : null);

/** PaneFlow's own pages (dashboard/side panel opened as tabs) are UI, not user tabs. */
export const isOwnPage = (url) => {
  if (!url || !isExtension) return false;
  try {
    const base = chrome.runtime.getURL('');
    return Boolean(base) && url.startsWith(base);
  } catch {
    return false;
  }
};

export const queryTabs = async () => {
  if (!isExtension) return [];
  const tabs = await quiet(chrome.tabs.query({}), []);
  return tabs.filter(
    (tab) =>
      typeof tab.id === 'number' &&
      typeof tab.windowId === 'number' &&
      tab.windowId >= 0 &&
      !isOwnPage(tab.url)
  );
};

export const queryWindows = async () => {
  if (!isExtension) return [];
  const windows = await quiet(chrome.windows.getAll({ windowTypes: ['normal'] }), []);
  return windows.filter((win) => typeof win.id === 'number');
};

export const queryGroups = async () => {
  if (!isExtension) return [];
  return quiet(chrome.tabGroups.query({}), []);
};

export const getActiveTab = async () => {
  if (!isExtension) return null;
  const [tab] = await quiet(chrome.tabs.query({ active: true, lastFocusedWindow: true }), []);
  return tab || null;
};

export const getCurrentWindowId = async () => {
  if (!isExtension) return null;
  const win = await quiet(chrome.windows.getCurrent(), null);
  return win && typeof win.id === 'number' ? win.id : null;
};

/** Focus a tab the way a human would: raise its window, then activate it. */
export const activateTab = async (tabId) => {
  if (!isExtension) return false;
  const tab = await quiet(chrome.tabs.get(tabId), null);
  if (!tab) return false;
  await quiet(chrome.windows.update(tab.windowId, { focused: true }));
  const updated = await quiet(chrome.tabs.update(tabId, { active: true }), null);
  return Boolean(updated);
};

export const closeTabs = async (tabIds = []) => {
  const ids = tabIds.filter((id) => typeof id === 'number');
  if (!ids.length || !isExtension) return 0;
  await quiet(chrome.tabs.remove(ids));
  return ids.length;
};

/**
 * Suspends tabs to release memory. Chrome does the suspending; PaneFlow only
 * ever asks for tabs that are safe to suspend.
 */
export const discardTabs = async (tabs = []) => {
  if (!isExtension) return 0;
  const targets = tabs.filter(isDiscardable);
  let discarded = 0;
  for (const tab of targets) {
    const result = await quiet(chrome.tabs.discard(tab.id), null);
    if (result) discarded += 1;
  }
  return discarded;
};

export const moveTabsToWindow = async (tabIds = [], windowId) => {
  const ids = tabIds.filter((id) => typeof id === 'number');
  if (!ids.length || !isExtension || typeof windowId !== 'number') return false;
  const moved = await quiet(chrome.tabs.move(ids, { windowId, index: -1 }), null);
  return Boolean(moved);
};

export const moveTabsToNewWindow = async (tabIds = []) => {
  const ids = tabIds.filter((id) => typeof id === 'number');
  if (!ids.length || !isExtension) return null;
  const [first, ...rest] = ids;
  const win = await quiet(chrome.windows.create({ tabId: first }), null);
  if (!win) return null;
  if (rest.length) await quiet(chrome.tabs.move(rest, { windowId: win.id, index: -1 }));
  return win;
};

export const createTab = async ({ url, windowId, active = true, index } = {}) => {
  if (!isExtension) return null;
  const props = { active };
  if (url) props.url = url;
  if (typeof windowId === 'number') props.windowId = windowId;
  if (typeof index === 'number') props.index = index;
  return quiet(chrome.tabs.create(props), null);
};

export const openUrls = async (urls = [], options = {}) => {
  const created = [];
  for (const url of urls) {
    if (!url) continue;
    const tab = await createTab({ ...options, url });
    if (tab) created.push(tab);
  }
  return created;
};

const distance = (hexA, hexB) => {
  const parse = (hex) => {
    const n = parseInt(String(hex).replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const a = parse(hexA);
  const b = parse(hexB);
  return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
};

export const groupColorFor = (hex) => {
  let best = 'grey';
  let bestDistance = Infinity;
  for (const [name, value] of Object.entries(CHROME_GROUP_COLORS)) {
    const d = distance(hex || '#64748B', value);
    if (d < bestDistance) {
      bestDistance = d;
      best = name;
    }
  }
  return best;
};

/**
 * Mirrors a workspace into native Chrome tab groups — one group per window,
 * because Chrome tab groups cannot span windows.
 */
export const groupTabs = async (tabs = [], { title, color } = {}) => {
  if (!isExtension) return [];
  const groupable = tabs.filter((tab) => typeof tab.id === 'number' && !tab.pinned);
  if (!groupable.length) return [];

  const byWindow = new Map();
  for (const tab of groupable) {
    if (!byWindow.has(tab.windowId)) byWindow.set(tab.windowId, []);
    byWindow.get(tab.windowId).push(tab.id);
  }

  const groupIds = [];
  for (const [windowId, tabIds] of byWindow) {
    const groupId = await quiet(
      chrome.tabs.group({ tabIds, createProperties: { windowId } }),
      null
    );
    if (typeof groupId !== 'number') continue;
    groupIds.push(groupId);
    await quiet(
      chrome.tabGroups.update(groupId, {
        title: title || undefined,
        color: groupColorFor(color),
        collapsed: false,
      })
    );
  }
  return groupIds;
};

export const ungroupTabs = async (tabs = []) => {
  const ids = tabs.filter((tab) => typeof tab.id === 'number' && tab.groupId >= 0).map((tab) => tab.id);
  if (!ids.length || !isExtension) return 0;
  await quiet(chrome.tabs.ungroup(ids));
  return ids.length;
};

/** The display the focused window lives on, in Chrome's window coordinates. */
const workArea = (focusedWindow) => {
  if (typeof screen !== 'undefined' && screen.availWidth > 0) {
    return {
      left: screen.availLeft ?? 0,
      top: screen.availTop ?? 0,
      width: screen.availWidth,
      height: screen.availHeight,
    };
  }
  if (focusedWindow && focusedWindow.width) {
    return {
      left: focusedWindow.left ?? 0,
      top: focusedWindow.top ?? 0,
      width: focusedWindow.width,
      height: focusedWindow.height,
    };
  }
  return { left: 0, top: 0, width: 1440, height: 900 };
};

/**
 * Tiles Chrome windows into 1–4 panes on the current display.
 *
 * If there are fewer windows than panes, the focused window's tabs are split
 * across new windows first (never more than one tab per new window, so a window
 * is never left empty). Tabs are moved, never closed.
 */
export async function applyLayout(count = 2) {
  if (!isExtension) return { windows: 0, created: 0 };
  const panes = Math.min(4, Math.max(1, Number(count) || 1));

  let windows = await queryWindows();
  if (!windows.length) return { windows: 0, created: 0 };

  const focused = windows.find((win) => win.focused) || windows[0];
  let created = 0;

  if (windows.length < panes) {
    const needed = panes - windows.length;
    const tabs = await quiet(chrome.tabs.query({ windowId: focused.id }), []);
    // The active tab (or the first one) stays behind so no window is emptied;
    // every other non-pinned tab can seed a new pane.
    const keep = tabs.find((tab) => tab.active) || tabs[0];
    const splittable = tabs.filter((tab) => tab !== keep && !tab.pinned && typeof tab.id === 'number');
    const parts = Math.min(needed, splittable.length);
    if (parts > 0) {
      for (const chunk of splitIntoChunks(splittable, parts)) {
        const win = await moveTabsToNewWindow(chunk.map((tab) => tab.id));
        if (win) created += 1;
      }
    }
    windows = await queryWindows();
  }

  const targets = windows
    .slice()
    .sort((a, b) => (b.focused ? 1 : 0) - (a.focused ? 1 : 0) || a.id - b.id)
    .slice(0, panes);

  const area = workArea(focused);
  const gap = 8;
  const cols = panes === 4 ? 2 : panes === 3 ? 3 : panes;
  const rows = panes === 4 ? 2 : 1;

  for (let index = 0; index < targets.length; index += 1) {
    const win = targets[index];

    if (panes === 1) {
      await quiet(chrome.windows.update(win.id, { state: 'normal' }));
      await quiet(
        chrome.windows.update(win.id, {
          left: Math.round(area.left),
          top: Math.round(area.top),
          width: Math.round(area.width),
          height: Math.round(area.height),
        })
      );
      continue;
    }

    const col = index % cols;
    const row = Math.floor(index / cols);
    const width = Math.max(360, Math.floor((area.width - gap * (cols + 1)) / cols));
    const height = Math.max(320, Math.floor((area.height - gap * (rows + 1)) / rows));
    const bounds = {
      left: Math.round(area.left + gap + col * (width + gap)),
      top: Math.round(area.top + gap + row * (height + gap)),
      width,
      height,
    };

    // A maximised window ignores bounds, so normalise it first.
    await quiet(chrome.windows.update(win.id, { state: 'normal' }));
    await quiet(chrome.windows.update(win.id, bounds));
  }

  if (targets[0]) await quiet(chrome.windows.update(targets[0].id, { focused: true }));
  return { windows: targets.length, created };
}

export const focusWindow = async (windowId) => {
  if (!isExtension || typeof windowId !== 'number') return false;
  const win = await quiet(chrome.windows.update(windowId, { focused: true }), null);
  return Boolean(win);
};

export const closeWindow = async (windowId) => {
  if (!isExtension || typeof windowId !== 'number') return false;
  await quiet(chrome.windows.remove(windowId));
  return true;
};

export const recentlyClosed = async (maxResults = 20) => {
  if (!isExtension || !chrome.sessions) return [];
  const sessions = await quiet(chrome.sessions.getRecentlyClosed({ maxResults }), []);
  return sessions.map((entry, index) => {
    if (entry.tab) {
      return {
        id: entry.tab.sessionId || `tab-${index}`,
        kind: 'tab',
        title: entry.tab.title || entry.tab.url || 'Closed tab',
        url: entry.tab.url || '',
        sessionId: entry.tab.sessionId,
        closedAt: (entry.lastModified || 0) * 1000,
        tabCount: 1,
      };
    }
    const win = entry.window || {};
    const tabs = win.tabs || [];
    return {
      id: win.sessionId || `window-${index}`,
      kind: 'window',
      title: tabs[0]?.title || `${tabs.length} tabs`,
      url: tabs[0]?.url || '',
      sessionId: win.sessionId,
      closedAt: (entry.lastModified || 0) * 1000,
      tabCount: tabs.length,
    };
  });
};

export const restoreSession = async (sessionId) => {
  if (!isExtension || !chrome.sessions || !sessionId) return false;
  const restored = await quiet(chrome.sessions.restore(sessionId), null);
  return Boolean(restored);
};

/** A reliable favicon for a tab, falling back to Chrome's own favicon service. */
export const faviconFor = (tab, size = 32) => {
  if (tab && tab.favIconUrl && /^(https?|data):/i.test(tab.favIconUrl)) return tab.favIconUrl;
  if (!tab || !tab.url || isRestrictedUrl(tab.url)) return '';
  if (!isExtension) return '';
  try {
    return chrome.runtime.getURL(`/_favicon/?pageUrl=${encodeURIComponent(tab.url)}&size=${size}`);
  } catch {
    return '';
  }
};

export const extensionPageUrl = (page) => {
  if (!isExtension) return `./${page}`;
  return chrome.runtime.getURL(page);
};

/** Focus an already-open dashboard tab instead of piling up duplicates. */
export const openDashboard = async () => {
  if (!isExtension) {
    window.open('./index.html', '_blank');
    return null;
  }
  const base = chrome.runtime.getURL('index.html');
  // Query everything and match ourselves: URL-pattern queries against
  // chrome-extension:// pages behave differently across Chromium browsers.
  const all = await quiet(chrome.tabs.query({}), []);
  const existing = all.find((tab) => tab.url && (tab.url === base || tab.url.startsWith(base)));
  if (existing) {
    await activateTab(existing.id);
    return existing;
  }
  return quiet(chrome.tabs.create({ url: base }), null);
};

export const openSidePanel = async (windowId) => {
  if (!isExtension || !chrome.sidePanel) return false;
  try {
    let target = typeof windowId === 'number' ? windowId : null;
    if (target == null) {
      const win = await quiet(chrome.windows.getLastFocused(), null);
      target = win && typeof win.id === 'number' ? win.id : null;
    }
    if (target == null) return false;
    await chrome.sidePanel.open({ windowId: target });
    return true;
  } catch (err) {
    console.debug('[paneflow] side panel open skipped:', err && err.message);
    return false;
  }
};

export const sendMessage = async (type, payload = {}) => {
  if (!isExtension) return null;
  return quiet(chrome.runtime.sendMessage({ type, ...payload }), null);
};

export { api };
