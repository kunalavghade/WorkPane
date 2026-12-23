/** Storage keys and shared constants. Pure data — safe to import from the SW. */

export const INBOX_ID = 'ws-inbox';

export const STORAGE_KEYS = {
  settings: 'pf:settings',
  workspaces: 'pf:workspaces',
  favorites: 'pf:favorites',
  assignments: 'pf:assignments',
  ui: 'pf:ui',
  closed: 'pf:closed',
  install: 'pf:install',
  /** Session-storage marker: a search dialog should open as soon as a surface mounts. */
  searchRequest: 'pf:open-search',
};

export const MESSAGE = {
  openDashboard: 'pf:open-dashboard',
  openSidePanel: 'pf:open-side-panel',
  focusSearch: 'pf:focus-search',
  saveActiveTab: 'pf:save-active-tab',
  refreshBadge: 'pf:refresh-badge',
  openAppearance: 'pf:open-appearance',
};

/** Internal request channel between the SW and pages (chrome.runtime.sendMessage). */
export const PORT_NAME = 'pf:port';

export const WORKSPACE_COLORS = [
  '#3B82F6',
  '#06B6D4',
  '#10B981',
  '#F59E0B',
  '#F43F5E',
  '#8B5CF6',
  '#6366F1',
  '#64748B',
];

export const ASSIGNABLE_ICONS = [
  'folder',
  'briefcase',
  'user',
  'shopping',
  'plane',
  'compass',
  'mail',
  'youtube',
  'drive',
  'calendar',
  'file',
  'globe',
  'layers',
  'code',
  'book',
  'sparkles',
];

/** Chrome's own tab-group palette, so native groups map onto PaneFlow colours. */
export const CHROME_GROUP_COLORS = {
  grey: '#5F6368',
  blue: '#1A73E8',
  red: '#D93025',
  yellow: '#F9AB00',
  green: '#1E8E3E',
  pink: '#D01884',
  purple: '#9334E6',
  cyan: '#007B83',
  orange: '#FA903E',
};

export const DEFAULT_WORKSPACES = [
  {
    id: INBOX_ID,
    name: 'Inbox',
    icon: 'folder',
    color: '#64748B',
    isInbox: true,
    createdAt: 0,
  },
  {
    id: 'ws-work',
    name: 'Work',
    icon: 'briefcase',
    color: '#3B82F6',
    isInbox: false,
    createdAt: 1,
  },
  {
    id: 'ws-personal',
    name: 'Personal',
    icon: 'user',
    color: '#10B981',
    isInbox: false,
    createdAt: 2,
  },
];

export const DEFAULT_FAVORITES = [
  { id: 'fav-gmail', name: 'Gmail', url: 'https://mail.google.com', color: '#EA4335' },
  { id: 'fav-youtube', name: 'YouTube', url: 'https://youtube.com', color: '#EF4444' },
  { id: 'fav-drive', name: 'Drive', url: 'https://drive.google.com', color: '#3B82F6' },
  { id: 'fav-calendar', name: 'Calendar', url: 'https://calendar.google.com', color: '#10B981' },
];

export const LAYOUTS = [
  { count: 1, title: 'Single Window', desc: 'One focused, full-width browsing surface.' },
  { count: 2, title: 'Two-Window Split', desc: 'Side-by-side reading and writing.' },
  { count: 3, title: 'Three-Window Trio', desc: 'Research, docs and comms at once.' },
  { count: 4, title: 'Four-Window Grid', desc: 'A balanced 2×2 command centre.' },
];

export const LIMITS = {
  /** Persisted tab→workspace records. Beyond this the oldest are dropped. */
  maxAssignments: 600,
  /** Orphaned records are kept this long so a browser restart can re-match them. */
  orphanTtlMs: 7 * 24 * 60 * 60 * 1000,
  /** Recently closed entries mirrored in the UI. */
  maxClosed: 40,
  /** Background uploads are downscaled to this longest edge before storage. */
  maxBackdropEdge: 2200,
};

export const EXTENSION_PAGES = ['index.html', 'sidepanel.html'];
