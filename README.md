# PaneFlow — Workspace Tab Manager for Chrome

**Browse more. Switch less.**

PaneFlow is a Manifest V3 Chrome extension that files your open tabs into colour-coded
workspaces, lets you tile real Chrome windows into 1–4 panes, and gives you a ⌘K command
palette for every tab — from a compact side panel or a full dashboard.

It is **non-destructive by design**: PaneFlow never moves, groups or closes a tab unless you
explicitly ask for that exact action. Deleting a workspace moves its tabs to Inbox; tiling
windows moves tabs into new windows, never closes them.

---

## Install

```bash
npm install
npm run build        # outputs the loadable extension in dist/
```

1. Open `chrome://extensions` in Chrome (116 or newer).
2. Turn on **Developer mode**.
3. Click **Load unpacked** and select the `dist/` folder.
4. Pin PaneFlow. Clicking the toolbar icon opens the side panel; the panel's
   **Open dashboard** button opens the full-page workspace view in a tab.

To package a zip for the Chrome Web Store: `npm run zip` → `paneflow.zip`.

### Design preview without installing

`npm run dev` (or `npm run preview`) serves the same UI in a plain browser tab from
`dist-preview/`, without touching the production `dist/` build. When `chrome.runtime` is
absent, `src/dev/previewChrome.js` installs an in-memory `chrome.*` shim with two seeded
windows and twelve tabs, so every screen renders with realistic data. Production builds
swap that shim for an empty module, so the shipped extension contains no preview code.

```bash
npm run preview
# http://localhost:4173/index.html      → full dashboard
# http://localhost:4173/sidepanel.html  → side panel (best viewed ~380 px wide)
```

---

## What you can do

### Workspaces
- **Inbox** catches every tab you have not filed yet. Deleting any other workspace moves
  its tabs back to Inbox — nothing is closed.
- Create, rename (double-click the name), restyle (16 icons, 8 colours), reorder and
  delete workspaces. Drag a tab row onto a workspace bar to move it there.
- **Add current tab** files the focused tab in one click; press the toolbar shortcut
  (`Alt+Shift+S`) to save the tab you are looking at to the active workspace.
- **Group in Chrome** mirrors a workspace into a native `chrome.tabGroups` group (one group
  per window, because Chrome groups cannot span windows). PaneFlow records remain the
  source of truth; ungrouping is one click too.
- **Suspend** tabs via `chrome.tabs.discard` — only tabs Chrome can safely discard (not
  active, pinned, audible, incognito, loading, or privileged pages).
- **Sort** tabs by title or site, pop a tab out into its own window, or close with Undo.

### Multi-window layouts
- **Single / Two-Window Split / Three-Window Trio / Four-Window Grid** tile your real
  windows with `chrome.windows.update`.
- If you have fewer windows than panes, the focused window's tabs are split into new
  windows first. Tabs are always **moved**, never closed.
- The Windows view lists every window with its tabs, lets you focus or save a window as a
  workspace, find **duplicate tabs** across windows, and restore **recently closed** tabs
  and windows via `chrome.sessions`.

### Search
- `⌘K` / `Ctrl+K` opens the command palette: fuzzy search across tab titles, URLs and
  workspace names, with arrow-key navigation and Enter to switch.
- `Alt+Shift+K` opens search in the side panel from anywhere in Chrome.
- Right-click any page → **PaneFlow → Search open tabs…**, **Save tab to “…”**, or
  **Open dashboard**.

### Favourites
- Pin up to four (or more) quick-launch shortcuts. Clicking one opens it *inside the active
  workspace*; drag a shortcut into the page to drop its URL anywhere Chrome accepts it.

### Appearance studio
Everything is live and stored locally — no reload needed:
- **10 colour themes**: Obsidian Slate, Arctic Light, Midnight Indigo, Forest Sage, Warm
  Sand, Graphite Rose, Nordic Frost, Cyber Amber, Lavender Dusk, Oceanic Teal.
- **System / Light / Dark** mode plus 9 accent presets and a custom colour picker.
- **6 backdrop presets**, upload (downscaled to 2200 px and re-encoded before storage) or
  paste an image URL; cover / contain / tile fitting.
- **Sliders** for background opacity and blur, panel glass opacity and blur, and the
  **workspace-bar chamfer** (0–24 px).
- Available from the **Appearance** drawer in the dashboard, the **Style** tab in the side
  panel, and **Settings → Appearance / Background**.

### Settings
Behaviour toggles (auto-file new tabs, compact rows, toolbar badge), the full permission
rationale, keyboard shortcut reference, storage usage and a complete reset.

---

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Alt+Shift+P` | Open the PaneFlow side panel |
| `Alt+Shift+S` | Save the current tab to the active workspace |
| `Alt+Shift+K` | Search every open tab (opens the panel with search focused) |
| `⌘K` / `Ctrl+K` | Search while PaneFlow is focused (dashboard or panel) |
| `⌘B` / `Ctrl+B` | Toggle the dashboard sidebar |

Rebind them at `chrome://extensions/shortcuts`.

---

## Permissions — and exactly why

| Permission | Why it is needed |
| --- | --- |
| `storage`, `unlimitedStorage` | Save workspaces, appearance, shortcuts and uploads on this device. |
| `tabs` | Read tab titles/URLs, switch to, move, discard, group or close the tabs you choose. |
| `tabGroups` | Mirror a workspace into a native Chrome tab group when you press **Group in Chrome**. |
| `sidePanel` | Host the side panel. |
| `contextMenus` | Add the **PaneFlow** submenu to the right-click menu. |
| `sessions` | List and restore recently closed tabs and windows. |
| `favicon` | Show real favicons in lists via Chrome's `/_favicon/` service. |

**No host permissions.** PaneFlow injects no content scripts, reads no page contents, and
sends nothing off your device. Chrome-protected pages (`chrome://`, the Web Store, other
extensions) are detected and left untouched.

---

## How it works

- **MV3, React 19, Vite 7, Tailwind CSS v4, lucide-react.** Multi-page build:
  `index.html` (dashboard), `sidepanel.html` (side panel), and `service-worker.js`
  (background, emitted unhashed so `manifest.json` can point at it).
- **The UI pages talk to `chrome.*` directly** through one thin module
  (`src/lib/chromeApi.js`). There is no request/response state channel to the worker, so
  there is no stale-state class of bugs.
- **The service worker is deliberately small**: first-run defaults, toolbar action →
  side panel wiring, keyboard commands, context menus and the tab-count badge. It never
  reorganises, moves or closes a tab.
- **Workspace membership** is a `{ [tabId]: { ws, url, at, sid } }` map in
  `chrome.storage.local`. Tabs without a record fall back to Inbox. On restore, records
  orphaned by closed tabs are re-attached to restored tabs by URL, scoped to the browser
  session id (`chrome.storage.session` `pf:sid`).
- **Cross-surface sync**: the dashboard and side panel both subscribe to
  `chrome.storage.onChanged`, so a change in one appears instantly in the other.
- **New tabs** are filed automatically (opener's workspace, otherwise the active
  workspace) when *Auto-file new tabs* is on. This is the only automatic assignment and it
  only applies to a workspace record — it never moves a tab in Chrome.
- **Themes** resolve to CSS custom properties (`--pf-*`) painted on a root wrapper and
  mirrored to `:root`, so portalled menus and dialogs follow the active theme too.

### Project layout

```
public/
  manifest.json          MV3 manifest
  icons/                 generated 16/32/48/128 px icons
scripts/
  generate-icons.mjs     pure-Node PNG encoder + icon generator
src/
  background/
    service-worker.js    install defaults, commands, menus, badge, panel wiring
  entries/
    dashboard.jsx        dashboard bootstrap
    sidepanel.jsx        side panel bootstrap
  dev/
    previewChrome.js     in-memory chrome.* shim for plain-browser previews
  lib/
    chromeApi.js         every chrome.* call, guarded
    constants.js         storage keys, default workspaces/favourites, layouts, limits
    storage.js           chrome.storage → localStorage → memory fallback
    tabsModel.js         pure tab logic: grouping, reconciliation, duplicates, search
    themes.js            10 palettes, backdrops, theme variables
  state/
    PaneFlowProvider.jsx single React store + all actions
  ui/
    Dashboard.jsx  SidePanel.jsx  shell.jsx
    stage.jsx  workspaces.jsx  windows.jsx  settings.jsx  appearance.jsx
    dialogs.jsx  feedback.jsx  favorites.jsx  primitives.jsx  icons.jsx
  styles.css             Tailwind v4, glass/chamfer utilities, scrollbars, motion
```

### Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with the preview shim (open `/index.html` or `/sidepanel.html`). |
| `npm run build` | Production build into `dist/` (the loadable extension). |
| `npm run watch` | Rebuild on change for `chrome://extensions` reload loops. |
| `npm run preview` | Build the preview bundle in `dist-preview/` and serve it at `http://localhost:4173`. |
| `npm run verify` | Check `dist/` (manifest references, missing files, no preview code). |
| `npm run zip` | Build, verify and zip `dist/` into `paneflow.zip`. |
| `npm run icons` | Regenerate `public/icons/*.png`. |
