import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  DEFAULT_BEHAVIOR,
  DEFAULT_APPEARANCE,
  buildThemeVars,
  resolveBackdrop,
  resolveTheme,
  themeIdForMode,
} from '../lib/themes';
import {
  DEFAULT_FAVORITES,
  DEFAULT_WORKSPACES,
  INBOX_ID,
  STORAGE_KEYS,
} from '../lib/constants';
import { debounce, getLocal, getSession, onStorageChanged, setLocal, setSession, uid } from '../lib/storage';
import {
  activateTab,
  applyLayout as applyLayoutApi,
  closeTabs as closeTabsApi,
  closeWindow as closeWindowApi,
  createTab,
  discardTabs as discardTabsApi,
  faviconFor,
  focusWindow as focusWindowApi,
  groupTabs,
  isExtension,
  moveTabsToNewWindow,
  openDashboard as openDashboardApi,
  openSidePanel as openSidePanelApi,
  queryGroups,
  queryTabs,
  queryWindows,
  recentlyClosed,
  restoreSession,
  ungroupTabs,
} from '../lib/chromeApi';
import {
  domainOf,
  findDuplicates,
  groupByWorkspace,
  isDiscardable,
  reconcileAssignments,
  sortTabs,
} from '../lib/tabsModel';

const PaneFlowContext = createContext(null);

const DEFAULT_SETTINGS = {
  version: 1,
  appearance: { ...DEFAULT_APPEARANCE },
  behavior: { ...DEFAULT_BEHAVIOR },
  layout: { activeLayout: 2 },
};

const mergeSettings = (stored) => ({
  ...DEFAULT_SETTINGS,
  ...(stored || {}),
  appearance: { ...DEFAULT_APPEARANCE, ...(stored?.appearance || {}) },
  behavior: { ...DEFAULT_BEHAVIOR, ...(stored?.behavior || {}) },
  layout: { ...DEFAULT_SETTINGS.layout, ...(stored?.layout || {}) },
});

const sameAssignments = (a, b) => {
  const keysA = Object.keys(a || {});
  const keysB = Object.keys(b || {});
  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    const left = a[key];
    const right = b[key];
    if (!right) return false;
    if (left.ws !== right.ws || left.url !== right.url) return false;
  }
  return true;
};

const sanitizeWorkspaces = (list) => {
  if (!Array.isArray(list) || !list.length) return DEFAULT_WORKSPACES.map((ws) => ({ ...ws }));
  const cleaned = list
    .filter((ws) => ws && typeof ws.id === 'string' && typeof ws.name === 'string')
    .map((ws, index) => ({
      id: ws.id,
      name: ws.name,
      icon: ws.icon || 'folder',
      color: ws.id === 'ws-work' && ws.color === '#6366F1' ? '#3B82F6' : ws.color || '#3B82F6',
      isInbox: Boolean(ws.isInbox) || ws.id === INBOX_ID,
      createdAt: ws.createdAt ?? index,
    }));
  if (!cleaned.some((ws) => ws.isInbox)) {
    cleaned.unshift({ ...DEFAULT_WORKSPACES[0], createdAt: -1 });
  }
  return cleaned;
};

export function PaneFlowProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [workspaces, setWorkspaces] = useState(DEFAULT_WORKSPACES);
  const [assignments, setAssignments] = useState({});
  const [favorites, setFavorites] = useState(DEFAULT_FAVORITES);
  const [tabs, setTabs] = useState([]);
  const [windows, setWindows] = useState([]);
  const [groups, setGroups] = useState([]);
  const [activeWindowId, setActiveWindowId] = useState(null);
  const [activeWorkspaceId, setActiveWorkspaceIdState] = useState(INBOX_ID);
  const [systemPrefersDark, setSystemPrefersDark] = useState(() => {
    try {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return true;
    }
  });
  const [toasts, setToasts] = useState([]);
  const [recentlyClosedList, setRecentlyClosedList] = useState([]);

  const settingsRef = useRef(settings);
  const assignmentsRef = useRef(assignments);
  const workspacesRef = useRef(workspaces);
  const activeWorkspaceRef = useRef(activeWorkspaceId);
  const sessionIdRef = useRef(null);
  const timersRef = useRef(new Map());

  settingsRef.current = settings;
  assignmentsRef.current = assignments;
  workspacesRef.current = workspaces;
  activeWorkspaceRef.current = activeWorkspaceId;

  // ---------------------------------------------------------------- toasts
  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const toast = useCallback(
    (message, options = {}) => {
      const id = uid('toast');
      const kind = options.kind || 'info';
      const ttl = options.ttl ?? (options.action ? 6000 : 2600);
      setToasts((prev) => [...prev.slice(-3), { id, message, kind, action: options.action }]);
      if (ttl > 0) {
        const timer = setTimeout(() => dismissToast(id), ttl);
        timersRef.current.set(id, timer);
      }
      return id;
    },
    [dismissToast]
  );

  useEffect(
    () => () => {
      for (const timer of timersRef.current.values()) clearTimeout(timer);
      timersRef.current.clear();
    },
    []
  );

  // ------------------------------------------------------------ persistence
  const persistSettings = useMemo(
    () => debounce((value) => setLocal(STORAGE_KEYS.settings, value), 300),
    []
  );
  const persistWorkspaces = useMemo(
    () => debounce((value) => setLocal(STORAGE_KEYS.workspaces, value), 250),
    []
  );
  const persistAssignments = useMemo(
    () => debounce((value) => setLocal(STORAGE_KEYS.assignments, value), 400),
    []
  );
  const persistActiveWorkspace = useMemo(
    () => debounce((value) => setLocal(STORAGE_KEYS.ui, { activeWorkspaceId: value }), 250),
    []
  );

  const applyAssignments = useCallback(
    (next, { persist = true } = {}) => {
      assignmentsRef.current = next;
      setAssignments(next);
      if (persist) persistAssignments(next);
    },
    [persistAssignments]
  );

  const patchSettings = useCallback(
    (updater) => {
      setSettings((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
        persistSettings(next);
        return next;
      });
    },
    [persistSettings]
  );

  const updateAppearance = useCallback(
    (patch) =>
      patchSettings((prev) => ({
        ...prev,
        appearance: { ...prev.appearance, ...(typeof patch === 'function' ? patch(prev.appearance) : patch) },
      })),
    [patchSettings]
  );

  const updateBehavior = useCallback(
    (patch) =>
      patchSettings((prev) => ({
        ...prev,
        behavior: { ...prev.behavior, ...(typeof patch === 'function' ? patch(prev.behavior) : patch) },
      })),
    [patchSettings]
  );

  // -------------------------------------------------------------- bootstrap
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const [storedSettings, storedWorkspaces, storedAssignments, storedFavorites, storedUi, sid] =
        await Promise.all([
          getLocal(STORAGE_KEYS.settings, null),
          getLocal(STORAGE_KEYS.workspaces, null),
          getLocal(STORAGE_KEYS.assignments, {}),
          getLocal(STORAGE_KEYS.favorites, null),
          getLocal(STORAGE_KEYS.ui, null),
          getSession('pf:sid', null),
        ]);

      if (cancelled) return;

      if (!sid) {
        const fresh = uid('s');
        sessionIdRef.current = fresh;
        setSession('pf:sid', fresh);
      } else {
        sessionIdRef.current = sid;
      }

      const nextSettings = mergeSettings(storedSettings);
      const nextWorkspaces = sanitizeWorkspaces(storedWorkspaces);
      const nextFavorites = Array.isArray(storedFavorites) && storedFavorites.length ? storedFavorites : DEFAULT_FAVORITES;

      setSettings(nextSettings);
      settingsRef.current = nextSettings;
      setWorkspaces(nextWorkspaces);
      workspacesRef.current = nextWorkspaces;
      setAssignments(storedAssignments || {});
      assignmentsRef.current = storedAssignments || {};
      setFavorites(nextFavorites);

      const storedActive = storedUi && storedUi.activeWorkspaceId;
      const validActive = nextWorkspaces.some((ws) => ws.id === storedActive) ? storedActive : INBOX_ID;
      setActiveWorkspaceIdState(validActive);
      activeWorkspaceRef.current = validActive;

      setReady(true);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // ------------------------------------------------------------ live refresh
  const refresh = useCallback(async () => {
    const [nextTabs, nextWindows, nextGroups] = await Promise.all([
      queryTabs(),
      queryWindows(),
      queryGroups(),
    ]);

    const windowIds = new Set(nextWindows.map((win) => win.id));
    const visibleTabs = nextTabs.filter((tab) => windowIds.has(tab.windowId));

    setWindows(nextWindows);
    setGroups(nextGroups);
    setTabs(visibleTabs);
    const focused = nextWindows.find((win) => win.focused);
    setActiveWindowId(focused ? focused.id : (nextWindows[0] ? nextWindows[0].id : null));

    const nextAssignments = reconcileAssignments(visibleTabs, assignmentsRef.current, {
      sid: sessionIdRef.current,
      now: Date.now(),
    });
    if (!sameAssignments(nextAssignments, assignmentsRef.current)) {
      applyAssignments(nextAssignments);
    }

    return visibleTabs;
  }, [applyAssignments]);

  const refreshSoon = useMemo(() => debounce(() => refresh(), 120), [refresh]);

  useEffect(() => {
    if (!ready) return undefined;

    refresh();

    if (!isExtension) return undefined;

    const onTabEvent = () => refreshSoon();
    const tabEvents = [
      [chrome.tabs.onCreated, onTabEvent],
      [chrome.tabs.onRemoved, onTabEvent],
      [chrome.tabs.onUpdated, onTabEvent],
      [chrome.tabs.onActivated, onTabEvent],
      [chrome.tabs.onMoved, onTabEvent],
      [chrome.tabs.onAttached, onTabEvent],
      [chrome.tabs.onDetached, onTabEvent],
      [chrome.tabs.onReplaced, onTabEvent],
    ];
    for (const [event, handler] of tabEvents) event?.addListener(handler);

    const windowEvents = [chrome.windows.onCreated, chrome.windows.onRemoved, chrome.windows.onFocusChanged];
    for (const event of windowEvents) event?.addListener(onTabEvent);

    const groupEvents = [
      chrome.tabGroups.onCreated,
      chrome.tabGroups.onUpdated,
      chrome.tabGroups.onRemoved,
      chrome.tabGroups.onMoved,
    ];
    for (const event of groupEvents) event?.addListener(onTabEvent);

    return () => {
      refreshSoon.cancel();
      for (const [event, handler] of tabEvents) event?.removeListener(handler);
      for (const event of windowEvents) event?.removeListener(onTabEvent);
      for (const event of groupEvents) event?.removeListener(onTabEvent);
    };
  }, [ready, refresh, refreshSoon]);

  // Auto-assign brand new tabs so nothing is ever "lost" outside a workspace.
  useEffect(() => {
    if (!ready || !isExtension) return undefined;

    const onCreated = (tab) => {
      if (!tab || typeof tab.id !== 'number' || tab.incognito) return;
      if (!settingsRef.current.behavior.autoAssignNewTabs) return;
      // The dashboard itself is PaneFlow UI, never a workspace tab.
      const ownBase = chrome.runtime.getURL('');
      if (ownBase && tab.url && tab.url.startsWith(ownBase)) return;

      const known = new Set(workspacesRef.current.map((ws) => ws.id));
      const openerRecord = tab.openerTabId != null ? assignmentsRef.current[String(tab.openerTabId)] : null;
      const candidate =
        (openerRecord && known.has(openerRecord.ws) && openerRecord.ws) ||
        (known.has(activeWorkspaceRef.current) && activeWorkspaceRef.current) ||
        INBOX_ID;

      if (!candidate || candidate === INBOX_ID) return;
      if (assignmentsRef.current[String(tab.id)]) return;

      applyAssignments(
        {
          ...assignmentsRef.current,
          [String(tab.id)]: { ws: candidate, url: tab.url || '', at: Date.now(), sid: sessionIdRef.current },
        },
        { persist: true }
      );
    };

    chrome.tabs.onCreated.addListener(onCreated);
    return () => chrome.tabs.onCreated.removeListener(onCreated);
  }, [ready, applyAssignments]);

  // Keep multiple open surfaces (side panel + dashboard) in lockstep.
  useEffect(() => {
    if (!ready) return undefined;

    return onStorageChanged((key, value) => {
      if (key === STORAGE_KEYS.settings) {
        const next = mergeSettings(value);
        if (JSON.stringify(next) !== JSON.stringify(settingsRef.current)) {
          setSettings(next);
          settingsRef.current = next;
        }
      } else if (key === STORAGE_KEYS.workspaces) {
        const next = sanitizeWorkspaces(value);
        if (JSON.stringify(next) !== JSON.stringify(workspacesRef.current)) {
          setWorkspaces(next);
          workspacesRef.current = next;
        }
      } else if (key === STORAGE_KEYS.assignments) {
        const next = value || {};
        if (!sameAssignments(next, assignmentsRef.current)) applyAssignments(next, { persist: false });
      } else if (key === STORAGE_KEYS.ui) {
        const nextId = value && value.activeWorkspaceId;
        const valid =
          typeof nextId === 'string' &&
          nextId !== activeWorkspaceRef.current &&
          workspacesRef.current.some((ws) => ws.id === nextId);
        if (valid) {
          setActiveWorkspaceIdState(nextId);
          activeWorkspaceRef.current = nextId;
        }
      } else if (key === STORAGE_KEYS.favorites && Array.isArray(value)) {
        setFavorites(value);
      }
    });
  }, [ready, applyAssignments]);

  // System colour-scheme listener.
  useEffect(() => {
    let media;
    try {
      media = window.matchMedia('(prefers-color-scheme: dark)');
    } catch {
      return undefined;
    }
    const onChange = (event) => setSystemPrefersDark(event.matches);
    media.addEventListener?.('change', onChange);
    return () => media.removeEventListener?.('change', onChange);
  }, []);

  // ------------------------------------------------------------- workspace io
  const persistWorkspacesSoon = useCallback(
    (next) => {
      workspacesRef.current = next;
      setWorkspaces(next);
      persistWorkspaces(next);
    },
    [persistWorkspaces]
  );

  const setActiveWorkspaceId = useCallback(
    (id) => {
      setActiveWorkspaceIdState(id);
      activeWorkspaceRef.current = id;
      persistActiveWorkspace(id);
    },
    [persistActiveWorkspace]
  );

  const createWorkspace = useCallback(
    ({ name, icon = 'folder', color = '#3B82F6', tabIds = [] } = {}) => {
      const trimmed = String(name || '').trim();
      if (!trimmed) return null;

      const workspace = {
        id: uid('ws'),
        name: trimmed,
        icon,
        color,
        isInbox: false,
        createdAt: Date.now(),
      };

      persistWorkspacesSoon([...workspacesRef.current, workspace]);

      if (tabIds.length) {
        const next = { ...assignmentsRef.current };
        for (const tabId of tabIds) {
          next[String(tabId)] = {
            ws: workspace.id,
            url: (tabs.find((tab) => tab.id === tabId) || {}).url || '',
            at: Date.now(),
            sid: sessionIdRef.current,
          };
        }
        applyAssignments(next);
      }

      setActiveWorkspaceId(workspace.id);
      return workspace;
    },
    [applyAssignments, persistWorkspacesSoon, setActiveWorkspaceId, tabs]
  );

  const updateWorkspace = useCallback(
    (id, patch) => {
      persistWorkspacesSoon(
        workspacesRef.current.map((ws) => (ws.id === id ? { ...ws, ...patch, id: ws.id } : ws))
      );
    },
    [persistWorkspacesSoon]
  );

  const deleteWorkspace = useCallback(
    (id) => {
      const target = workspacesRef.current.find((ws) => ws.id === id);
      if (!target || target.isInbox || target.id === INBOX_ID) {
        toast('Inbox cannot be deleted', { kind: 'error' });
        return false;
      }

      persistWorkspacesSoon(workspacesRef.current.filter((ws) => ws.id !== id));

      const next = { ...assignmentsRef.current };
      for (const [tabId, record] of Object.entries(next)) {
        if (record.ws === id) delete next[tabId];
      }
      applyAssignments(next);

      if (activeWorkspaceRef.current === id) setActiveWorkspaceId(INBOX_ID);
      toast(`“${target.name}” deleted — its tabs moved to Inbox`);
      return true;
    },
    [applyAssignments, persistWorkspacesSoon, setActiveWorkspaceId, toast]
  );

  const moveWorkspace = useCallback(
    (id, direction) => {
      const list = [...workspacesRef.current];
      const index = list.findIndex((ws) => ws.id === id);
      const nextIndex = index + direction;
      if (index < 0 || nextIndex < 0 || nextIndex >= list.length) return;
      const [item] = list.splice(index, 1);
      list.splice(nextIndex, 0, item);
      persistWorkspacesSoon(list);
    },
    [persistWorkspacesSoon]
  );

  // ------------------------------------------------------------- assignments
  const assignTab = useCallback(
    (tabId, wsId) => {
      if (typeof tabId !== 'number') return;
      const key = String(tabId);
      const next = { ...assignmentsRef.current };
      if (!wsId || wsId === INBOX_ID) delete next[key];
      else {
        const tab = tabs.find((item) => item.id === tabId);
        next[key] = { ws: wsId, url: (tab && tab.url) || '', at: Date.now(), sid: sessionIdRef.current };
      }
      applyAssignments(next);
    },
    [applyAssignments, tabs]
  );

  const assignTabs = useCallback(
    (tabIds, wsId) => {
      const next = { ...assignmentsRef.current };
      for (const tabId of tabIds) {
        if (typeof tabId !== 'number') continue;
        const key = String(tabId);
        if (!wsId || wsId === INBOX_ID) delete next[key];
        else {
          const tab = tabs.find((item) => item.id === tabId);
          next[key] = { ws: wsId, url: (tab && tab.url) || '', at: Date.now(), sid: sessionIdRef.current };
        }
      }
      applyAssignments(next);
    },
    [applyAssignments, tabs]
  );

  // ------------------------------------------------------------- tab actions
  const focusTab = useCallback(
    async (tabId) => {
      const ok = await activateTab(tabId);
      if (!ok) toast('That tab is no longer open', { kind: 'error' });
    },
    [toast]
  );

  const closeTab = useCallback(
    async (tabId) => {
      const tab = tabs.find((item) => item.id === tabId);
      // Capture the workspace record before Chrome drops the tab, otherwise
      // Undo would have to race the refresh that cleans up the assignment.
      const record = assignmentsRef.current[String(tabId)] || null;
      const closed = await closeTabsApi([tabId]);
      if (closed) {
        toast('Tab closed', {
          action: {
            label: 'Undo',
            onClick: async () => {
              if (!tab || !tab.url) return;
              const restored = await createTab({ url: tab.url });
              if (restored && record) {
                applyAssignments({
                  ...assignmentsRef.current,
                  [String(restored.id)]: { ...record, at: Date.now(), sid: sessionIdRef.current },
                });
              }
            },
          },
        });
      }
    },
    [applyAssignments, tabs, toast]
  );

  const closeTabsBulk = useCallback(
    async (tabIds, label) => {
      const closed = await closeTabsApi(tabIds);
      if (closed) toast(`${label || `${closed} tabs`} closed`);
      return closed;
    },
    [toast]
  );

  const closeWorkspace = useCallback(
    async (wsId) => {
      const list = tabs.filter((tab) => (assignments[String(tab.id)] || {}).ws === wsId);
      return closeTabsBulk(list.map((tab) => tab.id), `${list.length} tab${list.length === 1 ? '' : 's'}`);
    },
    [assignments, closeTabsBulk, tabs]
  );

  const discardTab = useCallback(
    async (tabId) => {
      const tab = tabs.find((item) => item.id === tabId);
      if (!tab || !isDiscardable(tab)) {
        toast('Chrome cannot suspend this tab', { kind: 'error' });
        return;
      }
      const count = await discardTabsApi([tab]);
      if (count) toast('Tab suspended — memory freed');
    },
    [tabs, toast]
  );

  const discardWorkspace = useCallback(
    async (wsId) => {
      const list = tabs.filter(
        (tab) => (assignments[String(tab.id)] || {}).ws === wsId && isDiscardable(tab)
      );
      if (!list.length) {
        toast('Nothing to suspend here', { kind: 'error' });
        return 0;
      }
      const count = await discardTabsApi(list);
      if (count) toast(`${count} tab${count === 1 ? '' : 's'} suspended`);
      return count;
    },
    [assignments, tabs, toast]
  );

  const popOutTab = useCallback(
    async (tabId) => {
      const win = await moveTabsToNewWindow([tabId]);
      if (win) toast('Tab moved to a new window');
      return win;
    },
    [toast]
  );

  const focusWindow = useCallback(async (windowId) => {
    return focusWindowApi(windowId);
  }, []);

  const closeWindow = useCallback(
    async (windowId) => {
      const ok = await closeWindowApi(windowId);
      if (ok) toast('Window closed');
      return ok;
    },
    [toast]
  );

  const groupWorkspace = useCallback(
    async (wsId) => {
      const workspace = workspacesRef.current.find((ws) => ws.id === wsId);
      const list = tabs.filter((tab) => (assignments[String(tab.id)] || {}).ws === wsId);
      if (!workspace || !list.length) {
        toast('Add tabs to this workspace first', { kind: 'error' });
        return;
      }
      const groupIds = await groupTabs(list, { title: workspace.name, color: workspace.color });
      if (groupIds.length) toast(`Grouped ${list.length} tabs in Chrome`);
      else toast('Chrome could not group these tabs', { kind: 'error' });
    },
    [assignments, tabs, toast]
  );

  const ungroupWorkspace = useCallback(
    async (wsId) => {
      const list = tabs.filter((tab) => (assignments[String(tab.id)] || {}).ws === wsId);
      const count = await ungroupTabs(list);
      if (count) toast(`Ungrouped ${count} tab${count === 1 ? '' : 's'}`);
    },
    [assignments, tabs, toast]
  );

  const openInWorkspace = useCallback(
    async (wsId, url) => {
      if (!url) return null;
      const tab = await createTab({ url, active: true });
      if (!tab) return null;
      const key = String(tab.id);
      if (wsId && wsId !== INBOX_ID) {
        applyAssignments({
          ...assignmentsRef.current,
          [key]: { ws: wsId, url, at: Date.now(), sid: sessionIdRef.current },
        });
      } else if (assignmentsRef.current[key]) {
        // Opening into Inbox must clear any auto-assignment the new-tab listener
        // may have added while the tab was being created.
        const next = { ...assignmentsRef.current };
        delete next[key];
        applyAssignments(next);
      }
      return tab;
    },
    [applyAssignments]
  );

  const dedupe = useCallback(async () => {
    const duplicates = findDuplicates(tabs);
    if (!duplicates.length) {
      toast('No duplicate tabs found');
      return 0;
    }
    const victims = [];
    for (const group of duplicates) {
      const keep =
        group.tabs.find((tab) => tab.active) ||
        group.tabs.find((tab) => tab.pinned) ||
        group.tabs[0];
      for (const tab of group.tabs) if (tab.id !== keep.id) victims.push(tab.id);
    }
    const closed = await closeTabsApi(victims);
    if (closed) toast(`${closed} duplicate tab${closed === 1 ? '' : 's'} closed`);
    return closed;
  }, [tabs, toast]);

  const sortWorkspaceTabs = useCallback(
    async (wsId, mode) => {
      const list = tabs.filter((tab) => (assignments[String(tab.id)] || {}).ws === wsId);
      if (list.length < 2) return;
      const ordered = sortTabs(list, mode).filter((tab) => !tab.pinned);
      if (isExtension) {
        for (const tab of ordered) {
          // Appending in sorted order is the least disruptive reorder: relative
          // order of everything else in the window is preserved. Pinned tabs
          // stay put because Chrome requires them to lead a window.
          await chrome.tabs.move(tab.id, { index: -1 }).catch(() => {});
        }
      }
      toast(`Sorted ${ordered.length} tabs by ${mode === 'title' ? 'title' : mode}`);
    },
    [assignments, tabs, toast]
  );

  const applyLayout = useCallback(
    async (count) => {
      const result = await applyLayoutApi(count);
      patchSettings((prev) => ({ ...prev, layout: { ...prev.layout, activeLayout: count } }));
      if (result.windows) {
        toast(
          result.created
            ? `Tiled into ${result.windows} windows (${result.created} new)`
            : `Tiled ${result.windows} window${result.windows === 1 ? '' : 's'}`
        );
      }
      return result;
    },
    [patchSettings, toast]
  );

  const loadRecentlyClosed = useCallback(async () => {
    const list = await recentlyClosed(15);
    setRecentlyClosedList(list);
    return list;
  }, []);

  const restoreClosed = useCallback(
    async (sessionId) => {
      const ok = await restoreSession(sessionId);
      if (ok) {
        toast('Restored');
        setTimeout(() => refresh(), 250);
        setTimeout(() => loadRecentlyClosed(), 600);
      } else {
        toast('Chrome no longer has that session', { kind: 'error' });
      }
      return ok;
    },
    [loadRecentlyClosed, refresh, toast]
  );

  // -------------------------------------------------------------- favourites
  const addFavorite = useCallback(
    ({ name, url, color = '#3B82F6' }) => {
      const trimmedName = String(name || '').trim();
      let finalUrl = String(url || '').trim();
      if (!trimmedName || !finalUrl) return null;
      if (!/^[a-z]+:\/\//i.test(finalUrl)) finalUrl = `https://${finalUrl}`;
      const favorite = { id: uid('fav'), name: trimmedName, url: finalUrl, color };
      setFavorites((prev) => {
        const next = [...prev, favorite];
        setLocal(STORAGE_KEYS.favorites, next);
        return next;
      });
      return favorite;
    },
    []
  );

  const removeFavorite = useCallback((id) => {
    setFavorites((prev) => {
      const next = prev.filter((fav) => fav.id !== id);
      setLocal(STORAGE_KEYS.favorites, next);
      return next;
    });
  }, []);

  // -------------------------------------------------------------- appearance
  const setThemeMode = useCallback(
    (mode) => {
      updateAppearance((prev) => ({
        themeMode: mode,
        colorThemeId: themeIdForMode(mode, prev.colorThemeId),
      }));
    },
    [updateAppearance]
  );

  const resetAppearance = useCallback(() => {
    updateAppearance({ ...DEFAULT_APPEARANCE });
    toast('Appearance reset to defaults');
  }, [toast, updateAppearance]);

  // ---------------------------------------------------------------- derived
  const theme = useMemo(
    () => resolveTheme(settings.appearance, systemPrefersDark),
    [settings.appearance, systemPrefersDark]
  );
  const themeVars = useMemo(() => buildThemeVars(theme, settings.appearance), [theme, settings.appearance]);
  const backdrop = useMemo(() => resolveBackdrop(settings.appearance), [settings.appearance]);

  const activeWorkspace = useMemo(
    () => workspaces.find((ws) => ws.id === activeWorkspaceId) || workspaces[0] || null,
    [activeWorkspaceId, workspaces]
  );

  const tabsByWorkspace = useMemo(
    () => groupByWorkspace(tabs, assignments, workspaces, INBOX_ID),
    [assignments, tabs, workspaces]
  );

  const tabsWithWorkspace = useMemo(() => {
    const byId = new Map(workspaces.map((ws) => [ws.id, ws]));
    return sortTabs(tabs, 'position').map((tab) => {
      const record = assignments[String(tab.id)];
      const ws = (record && byId.get(record.ws)) || byId.get(INBOX_ID) || null;
      return {
        ...tab,
        workspaceId: ws ? ws.id : INBOX_ID,
        workspaceName: ws ? ws.name : 'Inbox',
        workspaceColor: ws ? ws.color : '#64748B',
        favicon: faviconFor(tab, 32),
      };
    });
  }, [assignments, tabs, workspaces]);

  const groupMap = useMemo(() => new Map(groups.map((group) => [group.groupId, group])), [groups]);

  const activeTab = useMemo(
    () =>
      tabsWithWorkspace.find((tab) => tab.active && tab.windowId === activeWindowId) ||
      tabsWithWorkspace.find((tab) => tab.active) ||
      null,
    [tabsWithWorkspace, activeWindowId]
  );

  const stats = useMemo(() => {
    const suspended = tabs.filter((tab) => tab.discarded).length;
    const audible = tabs.filter((tab) => tab.audible).length;
    return {
      totalTabs: tabs.length,
      suspended,
      audible,
      windows: windows.length,
      workspaces: workspaces.length,
      duplicates: findDuplicates(tabs).reduce((total, group) => total + group.tabs.length - 1, 0),
      domains: new Set(tabs.map((tab) => domainOf(tab.url)).filter(Boolean)).size,
    };
  }, [tabs, windows.length, workspaces.length]);

  // ------------------------------------------------------------- ui helpers
  const openDashboard = useCallback(() => openDashboardApi(), []);
  const openSidePanel = useCallback(
    async (windowId) => {
      // chrome.sidePanel.open needs a concrete window id, and it must be called
      // without any await before it so the click's user gesture survives.
      const target = typeof windowId === 'number' ? windowId : activeWindowId;
      const ok = await openSidePanelApi(target);
      if (!ok) toast('Chrome could not open the side panel', { kind: 'error' });
      return ok;
    },
    [activeWindowId, toast]
  );

  const value = useMemo(
    () => ({
      ready,
      isExtension,
      settings,
      appearance: settings.appearance,
      behavior: settings.behavior,
      theme,
      themeVars,
      backdrop,
      workspaces,
      activeWorkspace,
      activeWorkspaceId,
      setActiveWorkspaceId,
      favorites,
      tabs,
      tabsWithWorkspace,
      tabsByWorkspace,
      assignments,
      windows,
      groups,
      groupMap,
      activeTab,
      activeWindowId,
      stats,
      recentlyClosed: recentlyClosedList,
      toasts,
      toast,
      dismissToast,
      updateAppearance,
      setThemeMode,
      updateBehavior,
      resetAppearance,
      createWorkspace,
      updateWorkspace,
      deleteWorkspace,
      moveWorkspace,
      assignTab,
      assignTabs,
      focusTab,
      closeTab,
      closeTabs: closeTabsBulk,
      closeWorkspace,
      discardTab,
      discardWorkspace,
      popOutTab,
      focusWindow,
      closeWindow,
      groupWorkspace,
      ungroupWorkspace,
      openInWorkspace,
      dedupe,
      sortWorkspaceTabs,
      applyLayout,
      loadRecentlyClosed,
      restoreClosed,
      addFavorite,
      removeFavorite,
      refresh,
      openDashboard,
      openSidePanel,
    }),
    [
      ready,
      settings,
      theme,
      themeVars,
      backdrop,
      workspaces,
      activeWorkspace,
      activeWorkspaceId,
      setActiveWorkspaceId,
      favorites,
      tabs,
      tabsWithWorkspace,
      tabsByWorkspace,
      assignments,
      windows,
      groups,
      groupMap,
      activeTab,
      activeWindowId,
      stats,
      recentlyClosedList,
      toasts,
      toast,
      dismissToast,
      updateAppearance,
      setThemeMode,
      updateBehavior,
      resetAppearance,
      createWorkspace,
      updateWorkspace,
      deleteWorkspace,
      moveWorkspace,
      assignTab,
      assignTabs,
      focusTab,
      closeTab,
      closeTabsBulk,
      closeWorkspace,
      discardTab,
      discardWorkspace,
      popOutTab,
      focusWindow,
      closeWindow,
      groupWorkspace,
      ungroupWorkspace,
      openInWorkspace,
      dedupe,
      sortWorkspaceTabs,
      applyLayout,
      loadRecentlyClosed,
      restoreClosed,
      addFavorite,
      removeFavorite,
      refresh,
      openDashboard,
      openSidePanel,
    ]
  );

  return <PaneFlowContext.Provider value={value}>{children}</PaneFlowContext.Provider>;
}

export function usePaneFlow() {
  const context = useContext(PaneFlowContext);
  if (!context) throw new Error('usePaneFlow must be used inside <PaneFlowProvider>');
  return context;
}

export { PaneFlowContext, INBOX_ID };
