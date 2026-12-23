import React, { useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  Laptop,
  LayoutDashboard,
  LayoutGrid,
  Layers,
  Maximize2,
  Moon,
  Palette,
  Plus,
  Search,
  Sun,
} from 'lucide-react';

import { usePaneFlow } from '../state/PaneFlowProvider';
import { MESSAGE, STORAGE_KEYS } from '../lib/constants';
import { getSession, setSession } from '../lib/storage';
import { tabCountLabel } from '../lib/tabsModel';
import { AppearanceControls } from './appearance';
import { FavoriteDialog, SearchDialog, WorkspaceDialog } from './dialogs';
import { ToastViewport } from './feedback';
import { FavoritesRow } from './favorites';
import { Logo, ThemeRoot } from './shell';
import {
  ACTIVE_PILL_STYLE,
  Button,
  ELEVATED_BG,
  IconButton,
  SectionLabel,
  Segmented,
  tok,
} from './primitives';
import { WorkspaceList } from './workspaces';

const VIEWS = [
  { id: 'workspaces', label: 'Tabs', icon: Layers },
  { id: 'windows', label: 'Windows', icon: LayoutGrid },
  { id: 'appearance', label: 'Style', icon: Palette },
];

export default function SidePanel() {
  const flow = usePaneFlow();

  const [view, setView] = useState('workspaces');
  const [searchOpen, setSearchOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [favoriteOpen, setFavoriteOpen] = useState(false);

  const tabsByWindow = useMemo(() => {
    const map = new Map();
    for (const tab of flow.tabs) {
      if (!map.has(tab.windowId)) map.set(tab.windowId, []);
      map.get(tab.windowId).push(tab);
    }
    return map;
  }, [flow.tabs]);

  // ⌘K / Ctrl+K searches from anywhere in the panel, as advertised in Settings.
  useEffect(() => {
    const onKey = (event) => {
      const meta = event.metaKey || event.ctrlKey;
      if (meta && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((value) => !value);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!flow.isExtension) return undefined;
    const onMessage = (message) => {
      if (message?.type === MESSAGE.focusSearch) {
        setView('workspaces');
        setSearchOpen(true);
        setSession(STORAGE_KEYS.searchRequest, null);
      }
    };
    chrome.runtime.onMessage.addListener(onMessage);
    return () => chrome.runtime.onMessage.removeListener(onMessage);
  }, [flow.isExtension]);

  // The command may have just opened this panel; pick up a pending search request.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const at = await getSession(STORAGE_KEYS.searchRequest, null);
      if (!cancelled && typeof at === 'number' && Date.now() - at < 5000) {
        setView('workspaces');
        setSearchOpen(true);
        setSession(STORAGE_KEYS.searchRequest, null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const workspace = flow.activeWorkspace;

  const saveActiveTab = () => {
    if (!flow.activeTab || !workspace) return;
    flow.assignTab(flow.activeTab.id, workspace.id);
    flow.toast(`Saved to ${workspace.name}`);
  };

  return (
    <ThemeRoot>
      {/* Header */}
      <header
        className="flex shrink-0 items-center justify-between gap-2 px-3 py-2.5"
        style={{ borderBottom: `1px solid ${tok.border}` }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <Logo size={24} />
          <div className="min-w-0">
            <div className="truncate text-[12.5px] font-semibold leading-tight" style={{ color: tok.text }}>
              PaneFlow
            </div>
            <div className="truncate text-[9.5px] leading-tight" style={{ color: tok.muted }}>
              {tabCountLabel(flow.stats.totalTabs)} · {flow.windows.length} window
              {flow.windows.length === 1 ? '' : 's'}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <IconButton icon={Search} label="Search tabs" size={15} onClick={() => setSearchOpen(true)} />
          <IconButton icon={LayoutDashboard} label="Open dashboard" size={15} onClick={() => flow.openDashboard()} />
        </div>
      </header>

      {/* Current tab action */}
      <div className="shrink-0 space-y-2 px-3 pb-2 pt-2.5">
        <Button
          variant="accent"
          size="md"
          icon={Plus}
          className="w-full justify-center"
          disabled={!flow.activeTab || !workspace}
          onClick={saveActiveTab}
        >
          <span className="truncate">
            Add current tab to {workspace ? workspace.name : 'workspace'}
          </span>
        </Button>
        <Segmented size="sm" value={view} onChange={setView} options={VIEWS} />
      </div>

      {/* Body */}
      <div className="pf-scroll flex-1 overflow-y-auto px-3 pb-3">
        {view === 'workspaces' ? (
          <div className="space-y-3">
            <FavoritesRow compact onAdd={() => setFavoriteOpen(true)} />

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <SectionLabel>Workspaces · {flow.workspaces.length}</SectionLabel>
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-semibold transition-colors hover:bg-[var(--pf-hover)]"
                  style={{
                    color: tok.dim,
                    backgroundColor: 'rgba(var(--pf-elevated-rgb), var(--pf-elevated-alpha))',
                    border: `1px solid ${tok.border}`,
                  }}
                >
                  <Plus size={11} /> New
                </button>
              </div>
              <WorkspaceList
                compact
                clickAction="focus"
                maxTabs={flow.behavior.compactRows ? 8 : 5}
                onSelectWorkspace={() => {}}
              />
            </div>
          </div>
        ) : null}

        {view === 'windows' ? (
          <div className="space-y-3">
            <div className="space-y-2">
              <SectionLabel>Tile windows</SectionLabel>
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((count) => {
                  const active = flow.settings.layout.activeLayout === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => flow.applyLayout(count)}
                      className="flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-[10.5px] font-semibold transition-all hover:scale-[1.02]"
                      style={{
                        backgroundColor: ELEVATED_BG,
                        color: active ? tok.accent : tok.dim,
                        border: `1.5px solid ${active ? tok.accent : tok.border}`,
                      }}
                    >
                      {count} pane{count === 1 ? '' : 's'}
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] leading-relaxed" style={{ color: tok.muted }}>
                Tiles your real Chrome windows. Tabs are moved, never closed.
              </p>
            </div>

            <div className="space-y-1.5">
              <SectionLabel>Open windows · {flow.windows.length}</SectionLabel>
              {flow.windows.map((win, index) => {
                const tabs = tabsByWindow.get(win.id) || [];
                const activeTab = tabs.find((tab) => tab.active) || tabs[0];
                return (
                  <div
                    key={win.id}
                    className="flex items-center gap-2 rounded-xl px-2.5 py-2"
                    style={{
                      backgroundColor: ELEVATED_BG,
                      border: `1px solid ${win.focused ? tok.accent : tok.border}`,
                    }}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[11.5px] font-semibold" style={{ color: tok.text }}>
                        Window {index + 1}
                        <span className="text-[10px] font-normal tabular-nums" style={{ color: tok.muted }}>
                          · {tabs.length}
                        </span>
                      </div>
                      <div className="truncate text-[10px]" style={{ color: tok.muted }}>
                        {activeTab ? activeTab.title || activeTab.url : 'Empty window'}
                      </div>
                    </div>
                    <IconButton
                      icon={Maximize2}
                      label="Focus window"
                      size={12}
                      onClick={() => flow.focusWindow(win.id)}
                    />
                  </div>
                );
              })}
              <button
                type="button"
                onClick={() => flow.openDashboard()}
                className="inline-flex items-center gap-1 text-[10.5px] font-medium hover:underline"
                style={{ color: tok.accent }}
              >
                Manage windows in the dashboard <ExternalLink size={10} />
              </button>
            </div>
          </div>
        ) : null}

        {view === 'appearance' ? (
          <div className="rounded-2xl p-3" style={{ backgroundColor: ELEVATED_BG, border: `1px solid ${tok.border}` }}>
            <AppearanceControls compact />
          </div>
        ) : null}
      </div>

      {/* Footer */}
      <footer
        className="flex shrink-0 items-center justify-between px-3 py-2"
        style={{ borderTop: `1px solid ${tok.border}` }}
      >
        <div className="flex items-center gap-1">
          {[
            { id: 'system', icon: Laptop, label: 'System theme' },
            { id: 'light', icon: Sun, label: 'Light theme' },
            { id: 'dark', icon: Moon, label: 'Dark theme' },
          ].map(({ id, icon: Icon, label }) => (
            <IconButton
              key={id}
              icon={Icon}
              label={label}
              size={12}
              active={flow.appearance.themeMode === id}
              onClick={() => flow.setThemeMode(id)}
              style={flow.appearance.themeMode === id ? ACTIVE_PILL_STYLE : undefined}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => view !== 'appearance' && setView('appearance')}
          className="inline-flex items-center gap-1 truncate text-[10.5px] font-medium"
          style={{ color: tok.muted }}
        >
          <Palette size={11} /> {flow.theme.name}
        </button>
      </footer>

      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
      <WorkspaceDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        submitLabel="Create workspace"
        onSubmit={(values) => {
          const created = flow.createWorkspace(values);
          if (created) {
            flow.toast(`Workspace “${created.name}” created`);
            setView('workspaces');
          }
        }}
      />
      <FavoriteDialog open={favoriteOpen} onClose={() => setFavoriteOpen(false)} />
      <ToastViewport />
    </ThemeRoot>
  );
}
