/**
 * Preview-only shim.
 *
 * When the built pages are opened in a plain browser tab (for design review
 * with `npm run dev` / `vite preview`), `chrome.*` does not exist. This installs
 * a small in-memory stand-in so every screen renders with realistic data.
 *
 * Inside the real extension `chrome.runtime.id` already exists, so this module
 * returns immediately and does nothing.
 */

const alreadyExtension = typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id;

if (!alreadyExtension && typeof window !== 'undefined') {
  // eslint-disable-next-line no-inner-declarations
  const install = () => {
    let nextTabId = 1000;
    let nextWindowId = 100;
    let nextGroupId = 50;

    const makeEvent = () => {
      const listeners = new Set();
      return {
        addListener: (fn) => listeners.add(fn),
        removeListener: (fn) => listeners.delete(fn),
        hasListener: (fn) => listeners.has(fn),
        _emit: (...args) => listeners.forEach((fn) => fn(...args)),
      };
    };

    const windows = [
      { id: 1, focused: true, incognito: false, type: 'normal', state: 'normal', left: 0, top: 0, width: 1280, height: 800 },
      { id: 2, focused: false, incognito: false, type: 'normal', state: 'normal', left: 100, top: 60, width: 1100, height: 760 },
    ];

    const seed = [
      [1, 'Notion — Architecture Spec', 'https://notion.so/paneflow/spec', true, false],
      [1, 'Linear — Q4 Roadmap', 'https://linear.app/paneflow/roadmap', false, false],
      [1, 'Figma — Design System', 'https://figma.com/file/pf-tokens', false, false],
      [1, 'GitHub — paneflow/extension', 'https://github.com/paneflow/extension', false, true],
      [1, 'Hacker News', 'https://news.ycombinator.com', false, false],
      [1, 'Readwise Daily Digest', 'https://readwise.io/daily', false, false],
      [1, 'Spotify — Web Player', 'https://open.spotify.com', false, false],
      [2, 'Keychron K3 Pro', 'https://keychron.com', false, false],
      [2, 'MDN — chrome.tabs API', 'https://developer.chrome.com/docs/extensions/reference/api/tabs', false, false],
      [2, 'YouTube — Lo-fi beats', 'https://youtube.com/watch?v=jfKfPfyJRdk', true, false],
      [2, 'The Pragmatic Engineer', 'https://newsletter.pragmaticengineer.com', false, false],
      [2, 'Google Calendar', 'https://calendar.google.com', false, false],
    ];

    const tabs = [];
    const perWindowIndex = {};
    for (const [windowId, title, url, pinned, discarded] of seed) {
      perWindowIndex[windowId] = (perWindowIndex[windowId] || 0) + 1;
      tabs.push({
        id: nextTabId++,
        windowId,
        index: perWindowIndex[windowId] - 1,
        active: false,
        pinned,
        audible: false,
        discarded,
        incognito: false,
        groupId: -1,
        status: 'complete',
        title,
        url,
        favIconUrl: '',
        lastAccessed: Date.now() - Math.floor(Math.random() * 6e6),
      });
    }
    // One active tab per window.
    tabs.find((tab) => tab.windowId === 1 && tab.title === 'Hacker News').active = true;
    tabs.find((tab) => tab.windowId === 2 && tab.title === 'YouTube — Lo-fi beats').active = true;

    const events = {
      tabs: {
        onCreated: makeEvent(),
        onRemoved: makeEvent(),
        onUpdated: makeEvent(),
        onActivated: makeEvent(),
        onMoved: makeEvent(),
        onAttached: makeEvent(),
        onDetached: makeEvent(),
        onReplaced: makeEvent(),
      },
      windows: { onCreated: makeEvent(), onRemoved: makeEvent(), onFocusChanged: makeEvent() },
      tabGroups: { onCreated: makeEvent(), onUpdated: makeEvent(), onRemoved: makeEvent(), onMoved: makeEvent() },
      storageChanged: makeEvent(),
    };

    const PREVIEW_KEY = 'pf:preview-local';

    const readPreviewLocal = () => {
      try {
        const raw = localStorage.getItem(PREVIEW_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') return parsed;
        }
      } catch {
        /* private mode or corrupt value — fall back to seeding */
      }
      return null;
    };

    const writePreviewLocal = (data) => {
      try {
        localStorage.setItem(PREVIEW_KEY, JSON.stringify(data));
      } catch {
        /* quota / disabled */
      }
    };

    // Seeding mirrors the extension's first run: Inbox, Work, Personal with a
    // handful of tabs already filed, so every screen has something to show.
    const seedLocal = () => {
      const [inbox, work, personal] = ['ws-inbox', 'ws-work', 'ws-personal'];
      const now = Date.now();
      const seeded = {
        'pf:workspaces': [
          { id: inbox, name: 'Inbox', icon: 'folder', color: '#64748B', isInbox: true, createdAt: 0 },
          { id: work, name: 'Work', icon: 'briefcase', color: '#3B82F6', isInbox: false, createdAt: 1 },
          { id: personal, name: 'Personal', icon: 'user', color: '#10B981', isInbox: false, createdAt: 2 },
        ],
        'pf:favorites': [
          { id: 'fav-gmail', name: 'Gmail', url: 'https://mail.google.com', color: '#EA4335' },
          { id: 'fav-youtube', name: 'YouTube', url: 'https://youtube.com', color: '#EF4444' },
          { id: 'fav-drive', name: 'Drive', url: 'https://drive.google.com', color: '#3B82F6' },
          { id: 'fav-calendar', name: 'Calendar', url: 'https://calendar.google.com', color: '#10B981' },
        ],
        'pf:ui': { activeWorkspaceId: work },
        'pf:assignments': {},
      };
      const workTitles = ['Notion', 'Linear', 'Figma', 'GitHub', 'MDN'];
      const personalTitles = ['Readwise', 'Spotify', 'YouTube', 'Pragmatic', 'Calendar'];
      for (const tab of tabs) {
        const ws = workTitles.some((word) => tab.title.includes(word))
          ? work
          : personalTitles.some((word) => tab.title.includes(word))
            ? personal
            : null;
        if (ws) seeded['pf:assignments'][String(tab.id)] = { ws, url: tab.url, at: now, sid: 'preview' };
      }
      return seeded;
    };

    const savedLocal = readPreviewLocal();
    const local = savedLocal || seedLocal();
    const session = { 'pf:sid': 'preview' };
    const groups = [];

    const makeStorage = (backing, area) => ({
      get: async (keys) => {
        if (keys == null) return { ...backing };
        const list = typeof keys === 'string' ? [keys] : Array.isArray(keys) ? keys : Object.keys(keys);
        const out = {};
        for (const key of list) if (key in backing) out[key] = backing[key];
        return out;
      },
      set: async (values) => {
        const changes = {};
        for (const [key, value] of Object.entries(values)) {
          changes[key] = { oldValue: backing[key], newValue: value };
          backing[key] = value;
        }
        if (area === 'local') writePreviewLocal(backing);
        events.storageChanged._emit(changes, area);
      },
      clear: async () => {
        for (const key of Object.keys(backing)) delete backing[key];
        if (area === 'local') {
          try {
            localStorage.removeItem(PREVIEW_KEY);
          } catch {
            /* ignore */
          }
        }
      },
    });

    const normalTabs = () => tabs.filter((tab) => tab.windowId >= 0);

    const chromeShim = {
      runtime: {
        id: 'paneflow-preview',
        getURL: (path) => {
          if (String(path).startsWith('/_favicon/')) {
            try {
              const pageUrl = new URLSearchParams(String(path).split('?')[1]).get('pageUrl');
              const host = new URL(pageUrl).hostname;
              return `https://www.google.com/s2/favicons?domain=${host}&sz=32`;
            } catch {
              return '';
            }
          }
          return String(path).replace(/^\//, './');
        },
        sendMessage: async () => null,
        onMessage: makeEvent(),
      },
      storage: {
        local: makeStorage(local, 'local'),
        session: makeStorage(session, 'session'),
        onChanged: events.storageChanged,
      },
      tabs: {
        ...events.tabs,
        query: async (info = {}) => {
          let list = normalTabs();
          if (info.windowId != null) list = list.filter((tab) => tab.windowId === info.windowId);
          if (info.active) list = list.filter((tab) => tab.active);
          if (info.url) {
            const prefix = String(info.url).replace(/\*$/, '');
            list = list.filter((tab) => (tab.url || '').startsWith(prefix));
          }
          return list.map((tab) => ({ ...tab }));
        },
        get: async (id) => {
          const tab = tabs.find((item) => item.id === id);
          if (!tab) throw new Error('No tab with id');
          return { ...tab };
        },
        update: async (id, props) => {
          const tab = tabs.find((item) => item.id === id);
          if (!tab) throw new Error('No tab with id');
          if (props.active) {
            tabs.filter((item) => item.windowId === tab.windowId).forEach((item) => (item.active = false));
          }
          Object.assign(tab, props);
          events.tabs.onUpdated._emit(tab.id, { active: props.active }, { ...tab });
          events.tabs.onActivated._emit({ tabId: tab.id, windowId: tab.windowId });
          return { ...tab };
        },
        create: async (props = {}) => {
          const windowId = props.windowId || (windows.find((win) => win.focused) || windows[0]).id;
          const list = tabs.filter((item) => item.windowId === windowId);
          const tab = {
            id: nextTabId++,
            windowId,
            index: list.length,
            active: props.active !== false,
            pinned: false,
            audible: false,
            discarded: false,
            incognito: false,
            groupId: -1,
            status: 'complete',
            title: props.url || 'New tab',
            url: props.url || 'chrome://newtab',
            favIconUrl: '',
            lastAccessed: Date.now(),
          };
          if (tab.active) tabs.filter((item) => item.windowId === windowId).forEach((item) => (item.active = false));
          tabs.push(tab);
          events.tabs.onCreated._emit({ ...tab });
          return { ...tab };
        },
        remove: async (ids) => {
          const list = Array.isArray(ids) ? ids : [ids];
          for (const id of list) {
            const index = tabs.findIndex((tab) => tab.id === id);
            if (index >= 0) {
              const [removed] = tabs.splice(index, 1);
              events.tabs.onRemoved._emit(removed.id, { windowId: removed.windowId });
            }
          }
        },
        move: async (ids) => {
          const list = Array.isArray(ids) ? ids : [ids];
          for (const id of list) {
            const tab = tabs.find((item) => item.id === id);
            if (tab) tab.index = tabs.filter((item) => item.windowId === tab.windowId).length;
          }
          events.tabs.onMoved._emit(list[0], {});
          return list.map((id) => ({ ...tabs.find((tab) => tab.id === id) }));
        },
        discard: async (id) => {
          const tab = tabs.find((item) => item.id === id);
          if (!tab || tab.active || tab.pinned || tab.audible) return null;
          tab.discarded = true;
          events.tabs.onUpdated._emit(tab.id, { discarded: true }, { ...tab });
          return { ...tab };
        },
        group: async ({ tabIds = [], createProperties = {} } = {}) => {
          const groupId = nextGroupId++;
          for (const id of tabIds) {
            const tab = tabs.find((item) => item.id === id);
            if (tab) tab.groupId = groupId;
          }
          groups.push({ id: groupId, groupId, title: '', color: 'blue', windowId: createProperties.windowId });
          events.tabs.onUpdated._emit(tabIds[0], { groupId }, {});
          return groupId;
        },
        ungroup: async (ids = []) => {
          for (const id of ids) {
            const tab = tabs.find((item) => item.id === id);
            if (tab) tab.groupId = -1;
          }
          events.tabs.onUpdated._emit(ids[0], { groupId: -1 }, {});
        },
      },
      windows: {
        ...events.windows,
        getAll: async () => windows.map((win) => ({ ...win })),
        getCurrent: async () => ({ ...windows[0] }),
        update: async (id, props) => {
          const win = windows.find((item) => item.id === id);
          if (!win) throw new Error('No window with id');
          if (props.focused) windows.forEach((item) => (item.focused = item.id === id));
          Object.assign(win, props);
          events.windows.onFocusChanged._emit(id);
          return { ...win };
        },
        create: async (props = {}) => {
          const win = {
            id: nextWindowId++,
            focused: true,
            incognito: false,
            type: 'normal',
            state: 'normal',
            left: 0,
            top: 0,
            width: 900,
            height: 700,
            ...props,
          };
          windows.forEach((item) => (item.focused = false));
          windows.push(win);
          events.windows.onCreated._emit({ ...win });
          return { ...win };
        },
        remove: async (id) => {
          const index = windows.findIndex((item) => item.id === id);
          if (index >= 0) windows.splice(index, 1);
          events.windows.onRemoved._emit(id);
        },
      },
      tabGroups: {
        ...events.tabGroups,
        query: async () => groups.map((group) => ({ ...group })),
        update: async (groupId, props) => {
          const group = groups.find((item) => item.groupId === groupId);
          if (group) Object.assign(group, props);
          return group ? { ...group } : {};
        },
      },
      sessions: {
        getRecentlyClosed: async () => [],
        restore: async () => undefined,
      },
      sidePanel: { open: async () => {}, setPanelBehavior: async () => {} },
      action: { setBadgeText: async () => {}, setBadgeBackgroundColor: async () => {} },
      commands: { onCommand: makeEvent() },
      contextMenus: { onClicked: makeEvent() },
    };

    globalThis.chrome = chromeShim;
  };

  install();
}

export {};
