/**
 * Pure tab logic — no Chrome APIs, no React, no DOM.
 *
 * Everything in here is a plain function so it can be reasoned about (and
 * unit-tested) independently of the browser.
 */

import { LIMITS } from './constants';

const RESTRICTED_SCHEMES =
  /^(chrome|chrome-untrusted|chrome-search|edge|brave|opera|vivaldi|about|devtools|view-source|chrome-extension|moz-extension|data|blob|filesystem|file):/i;

/**
 * Pages Chrome will not let an extension navigate, discard or script. Anything
 * matching this is treated as read-only by PaneFlow.
 */
export const isRestrictedUrl = (url = '') => !url || RESTRICTED_SCHEMES.test(url);

export const isWebUrl = (url = '') => /^https?:\/\//i.test(url);

/**
 * A tab is only ever suspended when Chrome can do it safely: never the active
 * tab, never a pinned tab, never audio, never incognito, never a page that is
 * still loading, and never a privileged URL.
 */
export const isDiscardable = (tab) =>
  Boolean(tab) &&
  typeof tab.id === 'number' &&
  !tab.active &&
  !tab.pinned &&
  !tab.discarded &&
  !tab.audible &&
  !tab.incognito &&
  tab.status !== 'loading' &&
  !isRestrictedUrl(tab.url);

export const isClosable = (tab) => Boolean(tab) && typeof tab.id === 'number';

export const domainOf = (url = '') => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};

export const titleFromUrl = (url = '') => {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');
    if (!host) return url;
    const path = parsed.pathname === '/' ? '' : parsed.pathname;
    return `${host}${path}`;
  } catch {
    return url;
  }
};

const TRACKING_PARAMS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'gclid',
  'fbclid',
  'mc_cid',
  'mc_eid',
  'ref',
  'ref_src',
];

/** A stable key for duplicate detection: no hash, no tracking params, no slash. */
export const normalizeUrl = (url = '') => {
  try {
    const parsed = new URL(url);
    parsed.hash = '';
    for (const param of TRACKING_PARAMS) parsed.searchParams.delete(param);
    const query = parsed.searchParams.toString();
    const path = parsed.pathname.replace(/\/+$/, '');
    return `${parsed.origin}${path}${query ? `?${query}` : ''}`.toLowerCase();
  } catch {
    return String(url).toLowerCase();
  }
};

export const SORT_MODES = {
  position: 'Window order',
  title: 'Title A→Z',
  domain: 'Site A→Z',
  recent: 'Recently used',
};

export function sortTabs(tabs, mode = 'position') {
  const list = [...tabs];
  if (mode === 'title') {
    return list.sort((a, b) => (a.title || '').localeCompare(b.title || '', undefined, { sensitivity: 'base' }));
  }
  if (mode === 'domain') {
    return list.sort((a, b) => {
      const d = domainOf(a.url).localeCompare(domainOf(b.url), undefined, { sensitivity: 'base' });
      return d !== 0 ? d : (a.title || '').localeCompare(b.title || '');
    });
  }
  if (mode === 'recent') {
    return list.sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0));
  }
  return list.sort((a, b) => a.windowId - b.windowId || a.index - b.index);
}

/** Group live tabs into their workspaces. Unassigned tabs fall back to Inbox. */
export function groupByWorkspace(tabs, assignments, workspaces, inboxId) {
  const buckets = new Map();
  for (const ws of workspaces) buckets.set(ws.id, []);

  const known = new Set(buckets.keys());
  for (const tab of sortTabs(tabs, 'position')) {
    const record = assignments ? assignments[String(tab.id)] : null;
    const wsId = record && known.has(record.ws) ? record.ws : inboxId;
    if (!buckets.has(wsId)) buckets.set(wsId, []);
    buckets.get(wsId).push(tab);
  }
  return buckets;
}

/**
 * Keep the persisted tab→workspace map honest:
 *  - refresh live tabs,
 *  - re-attach records to tabs that came back with a new id (session restore),
 *  - drop records for tabs that are gone once they age out.
 *
 * `sid` identifies the browser session so ids from a previous session are never
 * trusted blindly.
 */
export function reconcileAssignments(tabs, assignments, { sid, now = Date.now() } = {}) {
  const live = new Map();
  for (const tab of tabs) live.set(String(tab.id), tab);

  const next = {};
  const orphans = [];

  for (const [key, record] of Object.entries(assignments || {})) {
    if (!record || typeof record !== 'object' || !record.ws) continue;
    const tab = live.get(key);

    if (tab) {
      // A record from another browser session may collide with a recycled tab id.
      const trusted = !sid || record.sid === sid || !record.url || record.url === tab.url;
      if (trusted) {
        next[key] = { ws: record.ws, url: tab.url || record.url || '', at: record.at || now, sid };
        continue;
      }
    }

    if (record.url && now - (record.at || 0) < LIMITS.orphanTtlMs) {
      orphans.push({ key, ...record });
    }
  }

  // Tabs restored by Chrome after a restart get fresh ids: match them back by
  // URL, newest first. Only records from an earlier browser session qualify —
  // within one session Chrome never reuses a tab id, so a record whose tab is
  // gone belongs to a tab the user closed, and opening the same URL again must
  // not silently pull it back into its old workspace.
  const restorable = orphans.filter((orphan) => !orphan.sid || orphan.sid !== sid);
  restorable.sort((a, b) => (b.at || 0) - (a.at || 0));
  for (const tab of tabs) {
    const key = String(tab.id);
    if (next[key] || !tab.url) continue;
    const index = restorable.findIndex((orphan) => orphan.url === tab.url);
    if (index === -1) continue;
    const [orphan] = restorable.splice(index, 1);
    next[key] = { ws: orphan.ws, url: tab.url, at: now, sid };
  }

  // Keep a bounded tail of unmatched records so the next restart can still match.
  for (const orphan of orphans.slice(0, 120)) {
    next[orphan.key] = { ws: orphan.ws, url: orphan.url, at: orphan.at || now, sid: orphan.sid };
  }

  const entries = Object.entries(next);
  if (entries.length <= LIMITS.maxAssignments) return next;
  entries.sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
  return Object.fromEntries(entries.slice(0, LIMITS.maxAssignments));
}

/** Sets of tabs pointing at the same normalised URL. */
export function findDuplicates(tabs) {
  const map = new Map();
  for (const tab of tabs) {
    if (!isWebUrl(tab.url)) continue;
    const key = normalizeUrl(tab.url);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(tab);
  }
  const duplicates = [];
  for (const [key, group] of map) {
    if (group.length < 2) continue;
    duplicates.push({ key, tabs: sortTabs(group, 'position') });
  }
  return duplicates.sort((a, b) => b.tabs.length - a.tabs.length);
}

const scoreTab = (tab, query) => {
  const title = (tab.title || '').toLowerCase();
  const url = (tab.url || '').toLowerCase();
  const ws = (tab.workspaceName || '').toLowerCase();
  let score = 0;

  if (title === query) score += 120;
  if (title.startsWith(query)) score += 80;
  else if (title.includes(query)) score += 50;
  if (url.includes(query)) score += 25;
  if (ws.includes(query)) score += 15;
  if (!score) return 0;

  // Reward tighter matches: "git" beating "digital garden" for the same prefix.
  score -= Math.min(20, Math.max(0, title.length - query.length) * 0.2);
  if (tab.active) score += 4;
  return score;
};

export function searchTabs(tabs, query) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) {
    return sortTabs(tabs, 'recent').slice(0, 50);
  }
  return tabs
    .map((tab) => ({ tab, score: scoreTab(tab, q) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || (a.tab.title || '').localeCompare(b.tab.title || ''))
    .slice(0, 60)
    .map((entry) => entry.tab);
}

export const tabCountLabel = (count) => (count === 1 ? '1 tab' : `${count} tabs`);

export const workspaceTabCount = (tabs, assignments, wsId) =>
  tabs.reduce((total, tab) => {
    const record = assignments ? assignments[String(tab.id)] : null;
    return total + (record && record.ws === wsId ? 1 : 0);
  }, 0);

/** Human summary used in confirmations. */
export const summariseTabs = (tabs, limit = 4) => {
  const names = tabs.slice(0, limit).map((tab) => tab.title || tab.url || 'Untitled');
  const extra = tabs.length - names.length;
  return extra > 0 ? `${names.join(', ')} and ${extra} more` : names.join(', ');
};

export const splitIntoChunks = (items, parts) => {
  const chunks = [];
  const size = Math.ceil(items.length / parts) || 1;
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size));
  return chunks.filter((chunk) => chunk.length > 0);
};

export const timeAgo = (timestamp) => {
  if (!timestamp) return '';
  const seconds = Math.max(0, Math.round((Date.now() - timestamp) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString();
};
