/**
 * Thin, promise-based persistence layer.
 *
 * Runs against `chrome.storage` inside the extension and transparently falls
 * back to `localStorage` (or memory) when the same UI is opened in a plain
 * browser tab for design work. Nothing here touches the DOM, so the service
 * worker can import it too.
 */

const memory = new Map();

const chromeLocal = () =>
  typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local ? chrome.storage.local : null;

const chromeSession = () =>
  typeof chrome !== 'undefined' && chrome.storage && chrome.storage.session
    ? chrome.storage.session
    : null;

const webStorage = () => {
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {
    /* storage can be blocked */
  }
  return null;
};

async function readFrom(area, key, fallback) {
  if (area) {
    try {
      const result = await area.get(key);
      return result && key in result ? result[key] : fallback;
    } catch (err) {
      console.warn('[paneflow] storage read failed', key, err);
      return fallback;
    }
  }
  if (memory.has(key)) return memory.get(key);
  const ls = webStorage();
  if (ls) {
    try {
      const raw = ls.getItem(key);
      if (raw != null) return JSON.parse(raw);
    } catch {
      /* ignore malformed values */
    }
  }
  return fallback;
}

async function writeTo(area, key, value) {
  memory.set(key, value);
  if (area) {
    try {
      await area.set({ [key]: value });
      return true;
    } catch (err) {
      console.warn('[paneflow] storage write failed', key, err);
      return false;
    }
  }
  const ls = webStorage();
  if (ls) {
    try {
      ls.setItem(key, JSON.stringify(value));
    } catch {
      /* quota */
    }
  }
  return true;
}

export const getLocal = (key, fallback = null) => readFrom(chromeLocal(), key, fallback);
export const setLocal = (key, value) => writeTo(chromeLocal(), key, value);
export const getSession = (key, fallback = null) => readFrom(chromeSession(), key, fallback);
export const setSession = (key, value) => writeTo(chromeSession(), key, value);

export async function getManyLocal(keys) {
  const out = {};
  for (const key of keys) out[key] = await getLocal(key, null);
  return out;
}

/**
 * Subscribe to cross-context storage changes (side panel ↔ dashboard ↔ worker).
 * Returns an unsubscribe function.
 */
export function onStorageChanged(callback) {
  if (typeof chrome === 'undefined' || !chrome.storage || !chrome.storage.onChanged) {
    const handler = (event) => {
      if (event.key && event.newValue != null) callback(event.key, event.newValue, event.oldValue);
    };
    window.addEventListener('pf:storage', handler);
    return () => window.removeEventListener('pf:storage', handler);
  }

  const listener = (changes, area) => {
    if (area !== 'local' && area !== 'session') return;
    for (const [key, { newValue, oldValue }] of Object.entries(changes)) {
      if (newValue !== undefined) callback(key, newValue, oldValue);
    }
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}

let counter = 0;
export const uid = (prefix = 'id') => {
  counter += 1;
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${counter.toString(36)}${rand}`;
};

/** Debounce helper used to coalesce storage writes and event bursts. */
export function debounce(fn, wait = 250) {
  let timer = null;
  const wrapped = (...args) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = null;
      fn(...args);
    }, wait);
  };
  wrapped.flush = (...args) => {
    if (timer) clearTimeout(timer);
    timer = null;
    fn(...args);
  };
  wrapped.cancel = () => {
    if (timer) clearTimeout(timer);
    timer = null;
  };
  return wrapped;
}
