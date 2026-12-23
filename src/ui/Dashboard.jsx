import React, { useEffect, useState } from 'react';
import {
  Laptop,
  LayoutGrid,
  Layers,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightOpen,
  Plus,
  Search,
  Settings,
  Sun,
} from 'lucide-react';

import { usePaneFlow } from '../state/PaneFlowProvider';
import { MESSAGE, STORAGE_KEYS } from '../lib/constants';
import { getSession, setSession } from '../lib/storage';
import { AppearanceDrawer } from './appearance';
import { FavoriteDialog, SearchDialog, WorkspaceDialog } from './dialogs';
import { ToastViewport } from './feedback';
import { FavoritesRow } from './favorites';
import { ThemeRoot, Logo } from './shell';
import { ACTIVE_PILL_STYLE, Button, IconButton, Kbd, SectionLabel, cx, tok } from './primitives';
import { SettingsView } from './settings';
import { WorkspaceStage } from './stage';
import { WindowsView } from './windows';
import { WorkspaceList } from './workspaces';

const STAGES = [
  { id: 'workspace', label: 'Workspace', icon: Layers },
  { id: 'windows', label: 'Windows', icon: LayoutGrid },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Dashboard() {
  const flow = usePaneFlow();

  const [stage, setStage] = useState('workspace');
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window === 'undefined' ? true : window.innerWidth >= 1000
  );
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [favoriteOpen, setFavoriteOpen] = useState(false);

  useEffect(() => {
    const onKey = (event) => {
      const meta = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();
      if (meta && key === 'k') {
        event.preventDefault();
        setSearchOpen((value) => !value);
      } else if (meta && key === 'b') {
        event.preventDefault();
        setSidebarOpen((value) => !value);
      } else if (event.key === 'Escape') {
        setAppearanceOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!flow.isExtension) return undefined;
    const onMessage = (message) => {
      if (message?.type === MESSAGE.focusSearch) {
        setSearchOpen(true);
        setSession(STORAGE_KEYS.searchRequest, null);
      }
    };
    chrome.runtime.onMessage.addListener(onMessage);
    return () => chrome.runtime.onMessage.removeListener(onMessage);
  }, [flow.isExtension]);

  // The toolbar command may open this page fresh; pick up a pending search request.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const at = await getSession(STORAGE_KEYS.searchRequest, null);
      if (!cancelled && typeof at === 'number' && Date.now() - at < 5000) {
        setSearchOpen(true);
        setSession(STORAGE_KEYS.searchRequest, null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <ThemeRoot className="flex flex-col">
      {/* Top bar */}
      <header
        className="pf-panel z-20 flex shrink-0 items-center justify-between gap-2 px-4 py-2.5"
        style={{ borderBottom: `1px solid ${tok.border}`, borderTop: 'none', borderLeft: 'none', borderRight: 'none' }}
      >
        <div className="flex min-w-0 shrink-0 items-center gap-2.5">
          <IconButton
            icon={sidebarOpen ? PanelLeftClose : PanelLeftOpen}
            label={sidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
            size={16}
            onClick={() => setSidebarOpen((value) => !value)}
            style={{ backgroundColor: tok.hover, color: tok.dim }}
          />
          <Logo />
          <div className="min-w-0">
            <div className="truncate text-[13px] font-semibold leading-tight tracking-tight" style={{ color: tok.text }}>
              PaneFlow
            </div>
            <div className="hidden text-[10px] leading-tight xl:block" style={{ color: tok.muted }}>
              Browse more. Switch less.
            </div>
          </div>
        </div>

        <nav
          className="hidden items-center gap-1 rounded-xl p-1 md:flex"
          style={{ backgroundColor: 'rgba(var(--pf-elevated-rgb), var(--pf-elevated-alpha))', border: `1px solid ${tok.border}` }}
        >
          {STAGES.map(({ id, label, icon: Icon }) => {
            const active = stage === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setStage(id)}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-[12px] font-medium transition-all"
                style={active ? ACTIVE_PILL_STYLE : { color: tok.dim }}
              >
                <Icon size={13} /> {label}
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="hidden items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] transition-colors hover:bg-[var(--pf-hover)] lg:inline-flex"
            style={{
              backgroundColor: 'rgba(var(--pf-elevated-rgb), var(--pf-elevated-alpha))',
              color: tok.dim,
              border: `1px solid ${tok.border}`,
            }}
          >
            <Search size={13} />
            <span>Search</span>
            <Kbd>⌘K</Kbd>
          </button>

          <Button
            variant={appearanceOpen ? 'accent' : 'outline'}
            icon={Palette}
            onClick={() => setAppearanceOpen((value) => !value)}
            title="Live appearance studio"
          >
            <span className="hidden xl:inline">Appearance</span>
          </Button>

          <div className="hidden lg:block">
            <Button variant="outline" icon={Plus} onClick={() => setCreateOpen(true)}>
              New workspace
            </Button>
          </div>

          <div className="lg:hidden">
            <IconButton icon={Plus} label="New workspace" size={16} onClick={() => setCreateOpen(true)} />
          </div>

          <IconButton
            icon={PanelRightOpen}
            label="Open the side panel"
            size={16}
            onClick={() => flow.openSidePanel(flow.activeWindowId)}
          />
        </div>
      </header>

      {/* Body */}
      <div className="relative z-10 flex min-h-0 flex-1 gap-3 p-3">
        {sidebarOpen ? (
          <aside
            className="pf-panel flex w-[320px] max-w-[85vw] shrink-0 flex-col overflow-hidden rounded-2xl"
            style={{ border: `1px solid ${tok.border}` }}
          >
            <div className="p-3 pb-2">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-[12px] transition-colors hover:bg-[var(--pf-hover)]"
                style={{
                  backgroundColor: 'rgba(var(--pf-elevated-rgb), var(--pf-elevated-alpha))',
                  color: tok.muted,
                  border: `1px solid ${tok.border}`,
                }}
              >
                <span className="flex items-center gap-2">
                  <Search size={13} /> Search tabs & workspaces…
                </span>
                <Kbd>⌘K</Kbd>
              </button>
            </div>

            <div className="px-3 pb-3">
              <FavoritesRow onAdd={() => setFavoriteOpen(true)} />
            </div>

            <div className="pf-scroll flex-1 space-y-2 overflow-y-auto px-3 pb-3">
              <div className="flex items-center justify-between">
                <SectionLabel>Workspaces</SectionLabel>
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-semibold transition-colors hover:bg-[var(--pf-hover)]"
                  style={{
                    color: tok.dim,
                    backgroundColor: 'rgba(var(--pf-elevated-rgb), var(--pf-elevated-alpha))',
                    border: `1px solid ${tok.border}`,
                  }}
                  title="New workspace"
                >
                  <Plus size={11} /> New
                </button>
              </div>

              <WorkspaceList
                compact={flow.behavior.compactRows}
                clickAction="select"
                maxTabs={7}
                onSelectWorkspace={() => setStage('workspace')}
              />
            </div>

            <div
              className="flex shrink-0 items-center justify-between p-3"
              style={{ borderTop: `1px solid ${tok.border}` }}
            >
              <button
                type="button"
                onClick={() => setStage('settings')}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12px] font-medium transition-colors hover:bg-[var(--pf-hover)]"
                style={{ color: tok.dim }}
              >
                <Settings size={14} /> Settings
              </button>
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
                    size={13}
                    active={flow.appearance.themeMode === id}
                    onClick={() => flow.setThemeMode(id)}
                    style={flow.appearance.themeMode === id ? ACTIVE_PILL_STYLE : undefined}
                  />
                ))}
              </div>
            </div>
          </aside>
        ) : null}

        <main
          className={cx(
            'pf-panel pf-scroll min-w-0 flex-1 overflow-y-auto rounded-2xl p-4 sm:p-5',
            appearanceOpen && 'lg:mr-[344px]'
          )}
          style={{ border: `1px solid ${tok.border}`, transition: 'margin .2s ease' }}
        >
          {/* Mobile stage switcher */}
          <div className="mb-4 flex gap-1 md:hidden">
            {STAGES.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setStage(id)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11.5px] font-medium"
                style={
                  stage === id
                    ? { ...ACTIVE_PILL_STYLE, border: '1px solid transparent' }
                    : {
                        backgroundColor: 'rgba(var(--pf-elevated-rgb), var(--pf-elevated-alpha))',
                        color: tok.dim,
                        border: `1px solid ${tok.border}`,
                      }
                }
              >
                <Icon size={12} /> {label}
              </button>
            ))}
          </div>

          {stage === 'workspace' ? <WorkspaceStage /> : null}
          {stage === 'windows' ? <WindowsView /> : null}
          {stage === 'settings' ? <SettingsView /> : null}
        </main>
      </div>

      <AppearanceDrawer open={appearanceOpen} onClose={() => setAppearanceOpen(false)} />
      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />
      <WorkspaceDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        submitLabel="Create workspace"
        onSubmit={(values) => {
          const created = flow.createWorkspace(values);
          if (created) {
            flow.toast(`Workspace “${created.name}” created`);
            setStage('workspace');
          }
        }}
      />
      <FavoriteDialog open={favoriteOpen} onClose={() => setFavoriteOpen(false)} />
      <ToastViewport />
    </ThemeRoot>
  );
}
