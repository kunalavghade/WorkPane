/**
 * PaneFlow service worker.
 *
 * Deliberately small: the UI pages talk to chrome.* directly, and this worker
 * only handles the things that must exist without a page open —
 *  - first-run defaults,
 *  - the toolbar action → side panel wiring,
 *  - keyboard commands,
 *  - the right-click menu,
 *  - the toolbar badge.
 *
 * It never reorganises, moves or closes tabs on its own.
 */

import {
  DEFAULT_FAVORITES,
  DEFAULT_WORKSPACES,
  INBOX_ID,
  MESSAGE,
  STORAGE_KEYS,
} from '../lib/constants';
import { debounce, getLocal, onStorageChanged, setLocal } from '../lib/storage';
import { COLOR_THEMES } from '../lib/themes';

const MENU_ROOT = 'pf-root';
const MENU_DASHBOARD = 'pf-open-dashboard';
const MENU_SEARCH = 'pf-search';
const MENU_SAVE_ACTIVE = 'pf-save-active';
const MENU_WORKSPACE_PREFIX = 'pf-ws:';

// ------------------------------------------------------------------ defaults
async function ensureDefaults() {
  const [settings, workspaces, favorites] = await Promise.all([
    getLocal(STORAGE_KEYS.settings, null),
    getLocal(STORAGE_KEYS.workspaces, null),
    getLocal(STORAGE_KEYS.favorites, null),
  ]);

  if (!settings) await setLocal(STORAGE_KEYS.settings, { version: 1 });
  if (!Array.isArray(workspaces) || !workspaces.length) {
    await setLocal(STORAGE_KEYS.workspaces, DEFAULT_WORKSPACES.map((ws) => ({ ...ws })));
  }
  if (!Array.isArray(favorites) || !favorites.length) {
    await setLocal(STORAGE_KEYS.favorites, DEFAULT_FAVORITES);
  }
}

function configureSidePanel() {
  // Clicking the toolbar icon opens the side panel instead of a popup.
  chrome.sidePanel?.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  chrome.action?.setBadgeBackgroundColor({ color: '#3B82F6' }).catch(() => {});
}

// --------------------------------------------------------------------- badge
async function refreshBadge() {
  try {
    const [settings, ui, assignments] = await Promise.all([
      getLocal(STORAGE_KEYS.settings, null),
      getLocal(STORAGE_KEYS.ui, null),
      getLocal(STORAGE_KEYS.assignments, {}),
    ]);

    const show = settings?.behavior?.showTabCountBadge !== false;
    if (!show) {
      await chrome.action.setBadgeText({ text: '' });
      return;
    }

    const activeWorkspace = (ui && ui.activeWorkspaceId) || INBOX_ID;
    const tabs = await chrome.tabs.query({ windowType: 'normal' });
    const ownBase = chrome.runtime.getURL('');
    if (!ownBase) return;

    let count = 0;
    for (const tab of tabs) {
      if (tab.url && tab.url.startsWith(ownBase)) continue;
      const record = assignments ? assignments[String(tab.id)] : null;
      const wsId = (record && record.ws) || INBOX_ID;
      if (wsId === activeWorkspace) count += 1;
    }

    await chrome.action.setBadgeText({ text: count > 99 ? '99+' : count > 0 ? String(count) : '' });

    const themeId = settings?.appearance?.colorThemeId;
    const accent = (COLOR_THEMES[themeId] || COLOR_THEMES.obsidian).accent;
    await chrome.action.setBadgeBackgroundColor({ color: accent });
  } catch (err) {
    console.debug('[paneflow] badge refresh skipped', err && err.message);
  }
}

const refreshBadgeSoon = debounce(refreshBadge, 300);

// -------------------------------------------------------------- context menus
async function rebuildMenus() {
  try {
    // Callback form keeps this correct on Chrome 116–122, where removeAll()
    // does not return a promise yet.
    await new Promise((resolve) => chrome.contextMenus.removeAll(() => resolve()));
    const [workspaces, ui] = await Promise.all([
      getLocal(STORAGE_KEYS.workspaces, DEFAULT_WORKSPACES),
      getLocal(STORAGE_KEYS.ui, null),
    ]);
    const activeId = (ui && ui.activeWorkspaceId) || INBOX_ID;
    const active = (workspaces || []).find((ws) => ws.id === activeId);

    chrome.contextMenus.create({
      id: MENU_ROOT,
      title: 'PaneFlow',
      contexts: ['page', 'tab', 'action'],
    });

    chrome.contextMenus.create({
      id: MENU_SAVE_ACTIVE,
      parentId: MENU_ROOT,
      title: `Save tab to “${active ? active.name : 'Inbox'}”`,
      contexts: ['page', 'tab', 'action'],
    });

    for (const workspace of workspaces || []) {
      chrome.contextMenus.create({
        id: `${MENU_WORKSPACE_PREFIX}${workspace.id}`,
        parentId: MENU_ROOT,
        title: `Move tab to “${workspace.name}”${workspace.id === activeId ? '  ✓' : ''}`,
        contexts: ['page', 'tab', 'action'],
      });
    }

    chrome.contextMenus.create({
      id: 'pf-sep-1',
      parentId: MENU_ROOT,
      type: 'separator',
      contexts: ['page', 'tab', 'action'],
    });

    chrome.contextMenus.create({
      id: MENU_SEARCH,
      parentId: MENU_ROOT,
      title: 'Search open tabs…',
      contexts: ['page', 'tab', 'action'],
    });

    chrome.contextMenus.create({
      id: MENU_DASHBOARD,
      parentId: MENU_ROOT,
      title: 'Open dashboard',
      contexts: ['page', 'tab', 'action'],
    });
  } catch (err) {
    console.debug('[paneflow] menu rebuild skipped', err && err.message);
  }
}

// ------------------------------------------------------------------- helpers
async function assignTab(tabId, workspaceId) {
  if (typeof tabId !== 'number') return;
  let tab = null;
  try {
    tab = await chrome.tabs.get(tabId);
  } catch {
    return;
  }

  const [assignments, sid] = await Promise.all([
    getLocal(STORAGE_KEYS.assignments, {}),
    chrome.storage.session.get('pf:sid').then((value) => value['pf:sid'] || null).catch(() => null),
  ]);

  const next = { ...(assignments || {}) };
  const key = String(tabId);
  if (workspaceId === INBOX_ID) {
    delete next[key];
  } else {
    next[key] = { ws: workspaceId, url: tab.url || '', at: Date.now(), sid };
  }
  await setLocal(STORAGE_KEYS.assignments, next);
}

async function getActiveWorkspaceId() {
  const [ui, workspaces] = await Promise.all([
    getLocal(STORAGE_KEYS.ui, null),
    getLocal(STORAGE_KEYS.workspaces, DEFAULT_WORKSPACES),
  ]);
  const id = (ui && ui.activeWorkspaceId) || INBOX_ID;
  const exists = (workspaces || []).some((ws) => ws.id === id);
  return exists ? id : INBOX_ID;
}

async function openDashboard() {
  const url = chrome.runtime.getURL('index.html');
  const existing = await chrome.tabs.query({ url: `${url}*` }).catch(() => []);
  if (existing && existing.length) {
    await chrome.windows.update(existing[0].windowId, { focused: true }).catch(() => {});
    await chrome.tabs.update(existing[0].id, { active: true }).catch(() => {});
    return;
  }
  await chrome.tabs.create({ url }).catch(() => {});
}

async function openPanel(windowId) {
  try {
    // sidePanel.open needs a concrete window id — it rejects an empty object.
    let target = typeof windowId === 'number' ? windowId : null;
    if (target == null) {
      const win = await chrome.windows.getLastFocused().catch(() => null);
      target = win && typeof win.id === 'number' ? win.id : null;
    }
    if (target == null) return false;
    await chrome.sidePanel.open({ windowId: target });
    return true;
  } catch (err) {
    console.debug('[paneflow] side panel open skipped', err && err.message);
    return false;
  }
}

async function broadcast(type) {
  try {
    await chrome.runtime.sendMessage({ type });
  } catch {
    // No receiver open — entirely normal.
  }
}

async function focusSearch() {
  // Leave a short-lived marker so a side panel (or dashboard) that is only just
  // opening still lands with the search box focused, and clear it if the
  // already-open surface acknowledges the broadcast below.
  try {
    await chrome.storage.session.set({ [STORAGE_KEYS.searchRequest]: Date.now() });
  } catch {
    /* session storage unavailable */
  }

  const opened = await openPanel();
  if (!opened) await openDashboard();
  // Give a freshly opened panel a beat to mount its message listener.
  setTimeout(() => broadcast(MESSAGE.focusSearch), opened ? 260 : 400);
}

// -------------------------------------------------------------------- events
chrome.runtime.onInstalled.addListener(async () => {
  await ensureDefaults();
  configureSidePanel();
  await rebuildMenus();
  await refreshBadge();
});

chrome.runtime.onStartup.addListener(async () => {
  await ensureDefaults();
  configureSidePanel();
  await rebuildMenus();
  refreshBadge();
});

chrome.commands?.onCommand.addListener(async (command) => {
  if (command === 'open-paneflow') {
    const ok = await openPanel();
    if (!ok) await openDashboard();
  } else if (command === 'save-active-tab') {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (tab && typeof tab.id === 'number') {
      await assignTab(tab.id, await getActiveWorkspaceId());
    }
  } else if (command === 'open-search') {
    await focusSearch();
  }
});

chrome.contextMenus?.onClicked.addListener(async (info, tab) => {
  const id = String(info.menuItemId);
  if (id === MENU_DASHBOARD) {
    await openDashboard();
  } else if (id === MENU_SEARCH) {
    await focusSearch();
  } else if (id === MENU_SAVE_ACTIVE) {
    const target = tab && typeof tab.id === 'number' ? tab.id : null;
    if (target != null) await assignTab(target, await getActiveWorkspaceId());
  } else if (id.startsWith(MENU_WORKSPACE_PREFIX)) {
    const workspaceId = id.slice(MENU_WORKSPACE_PREFIX.length);
    if (tab && typeof tab.id === 'number') await assignTab(tab.id, workspaceId);
  }
});

chrome.tabs.onCreated?.addListener(refreshBadgeSoon);
chrome.tabs.onRemoved?.addListener(refreshBadgeSoon);
chrome.tabs.onAttached?.addListener(refreshBadgeSoon);
chrome.tabs.onDetached?.addListener(refreshBadgeSoon);
chrome.tabs.onReplaced?.addListener(refreshBadgeSoon);
chrome.windows.onRemoved?.addListener(refreshBadgeSoon);

const rebuildMenusSoon = debounce(rebuildMenus, 400);
const refreshBadgeAfterSettings = debounce(refreshBadge, 200);

onStorageChanged((key) => {
  if (key === STORAGE_KEYS.workspaces || key === STORAGE_KEYS.ui) {
    rebuildMenusSoon();
    refreshBadgeAfterSettings();
  } else if (key === STORAGE_KEYS.assignments) {
    refreshBadgeAfterSettings();
  } else if (key === STORAGE_KEYS.settings) {
    refreshBadgeAfterSettings();
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === MESSAGE.openSidePanel) {
    openPanel(message.windowId).then((ok) => sendResponse({ ok }));
    return true;
  }
  if (message?.type === MESSAGE.openDashboard) {
    openDashboard().then(() => sendResponse({ ok: true }));
    return true;
  }
  return false;
});
