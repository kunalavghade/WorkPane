import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Clock,
  Copy,
  ExternalLink,
  FolderPlus,
  History,
  LayoutGrid,
  Maximize2,
  RefreshCw,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';

import { usePaneFlow } from '../state/PaneFlowProvider';
import { useConfirm } from './feedback';
import { LAYOUTS, WORKSPACE_COLORS } from '../lib/constants';
import { domainOf, findDuplicates, tabCountLabel, summariseTabs, timeAgo } from '../lib/tabsModel';
import { WorkspaceDialog } from './dialogs';
import {
  Button,
  Chip,
  ELEVATED_BG,
  EmptyState,
  Favicon,
  IconButton,
  SectionLabel,
  cx,
  tok,
} from './primitives';

export function LayoutPreview({ count, active }) {
  const cols = count === 1 ? 'grid-cols-1' : count === 3 ? 'grid-cols-3' : 'grid-cols-2';
  const rows = count === 4 ? 'grid-rows-2' : 'grid-rows-1';
  return (
    <div className={cx('grid h-full w-full gap-1', cols, rows)}>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="rounded-[4px] transition-colors"
          style={{
            backgroundColor: active ? tok.accent : tok.borderStrong,
            opacity: active ? 0.9 : 0.55,
          }}
        />
      ))}
    </div>
  );
}

export function LayoutPicker({ compact = false }) {
  const flow = usePaneFlow();
  const activeLayout = flow.settings.layout.activeLayout;

  if (compact) {
    return (
      <div className="grid grid-cols-4 gap-1.5">
        {LAYOUTS.map((layout) => {
          const active = activeLayout === layout.count;
          return (
            <button
              key={layout.count}
              type="button"
              onClick={() => flow.applyLayout(layout.count)}
              className="flex flex-col items-center gap-1.5 rounded-xl p-2 transition-all hover:scale-[1.02]"
              style={{
                backgroundColor: ELEVATED_BG,
                border: `1.5px solid ${active ? tok.accent : tok.border}`,
              }}
              title={`${layout.title} — ${layout.desc}`}
            >
              <div className="h-9 w-full rounded-lg p-1.5" style={{ backgroundColor: tok.canvas }}>
                <LayoutPreview count={layout.count} active={active} />
              </div>
              <span className="text-[10.5px] font-semibold" style={{ color: active ? tok.accent : tok.dim }}>
                {layout.count} pane{layout.count === 1 ? '' : 's'}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {LAYOUTS.map((layout) => {
        const active = activeLayout === layout.count;
        return (
          <button
            key={layout.count}
            type="button"
            onClick={() => flow.applyLayout(layout.count)}
            className="space-y-3 rounded-2xl p-4 text-left transition-all hover:scale-[1.01]"
            style={{
              backgroundColor: active ? tok.accentSoft : ELEVATED_BG,
              border: `1.5px solid ${active ? tok.accent : tok.border}`,
            }}
          >
            <div className="h-24 rounded-xl p-2.5" style={{ backgroundColor: tok.canvas }}>
              <LayoutPreview count={layout.count} active={active} />
            </div>
            <div>
              <div className="flex items-center gap-2 text-[13px] font-semibold" style={{ color: tok.text }}>
                {layout.title}
                {active ? (
                  <span className="rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold" style={{ backgroundColor: tok.accent, color: tok.accentText }}>
                    ACTIVE
                  </span>
                ) : null}
              </div>
              <div className="mt-0.5 text-[11.5px]" style={{ color: tok.muted }}>
                {layout.desc}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}

function WindowCard({ win, tabs, index, onSaveAsWorkspace }) {
  const flow = usePaneFlow();
  const confirm = useConfirm();

  const activeTab = tabs.find((tab) => tab.active) || tabs[0];
  const domains = [...new Set(tabs.map((tab) => domainOf(tab.url)).filter(Boolean))].slice(0, 4);

  return (
    <div
      className="flex flex-col gap-3 rounded-2xl p-3.5"
      style={{
        backgroundColor: ELEVATED_BG,
        border: `1.5px solid ${win.focused ? tok.accent : tok.border}`,
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[12.5px] font-semibold" style={{ color: tok.text }}>
              Window {index + 1}
            </span>
            {win.focused ? <Chip color={tok.accent}>focused</Chip> : null}
          </div>
          <div className="mt-0.5 truncate text-[11px]" style={{ color: tok.muted }} title={activeTab?.title}>
            {activeTab ? activeTab.title || activeTab.url : 'Empty window'}
          </div>
        </div>
        <span className="shrink-0 text-[10.5px] tabular-nums" style={{ color: tok.muted }}>
          {tabCountLabel(tabs.length)}
        </span>
      </div>

      <div className="flex min-h-[28px] flex-wrap gap-1">
        {domains.length ? (
          domains.map((domain) => (
            <span
              key={domain}
              className="rounded-md px-1.5 py-0.5 text-[10px]"
              style={{ backgroundColor: tok.hover, color: tok.dim }}
            >
              {domain}
            </span>
          ))
        ) : (
          <span className="text-[10.5px] italic" style={{ color: tok.muted }}>
            No tabs in this window
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <Button size="sm" variant="outline" icon={Maximize2} onClick={() => flow.focusWindow(win.id)}>
          Focus
        </Button>
        <Button size="sm" variant="outline" icon={FolderPlus} disabled={!tabs.length} onClick={() => onSaveAsWorkspace(win, tabs)}>
          Save as workspace
        </Button>
        <IconButton
          icon={X}
          label="Close window"
          size={14}
          className="ml-auto"
          onClick={async () => {
            const ok = await confirm({
              title: `Close Window ${index + 1}?`,
              message: `This closes the window and everything in it. Chrome keeps it in Recently closed so you can restore it.`,
              details: `${tabCountLabel(tabs.length)}: ${summariseTabs(tabs, 3)}`,
              confirmLabel: 'Close window',
              tone: 'danger',
            });
            if (ok) flow.closeWindow(win.id);
          }}
        />
      </div>
    </div>
  );
}

export function WindowsView() {
  const flow = usePaneFlow();
  const confirm = useConfirm();
  const [workspaceDialog, setWorkspaceDialog] = useState(null);

  useEffect(() => {
    flow.loadRecentlyClosed();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tabsByWindow = useMemo(() => {
    const map = new Map();
    for (const tab of flow.tabs) {
      if (!map.has(tab.windowId)) map.set(tab.windowId, []);
      map.get(tab.windowId).push(tab);
    }
    for (const list of map.values()) list.sort((a, b) => a.index - b.index);
    return map;
  }, [flow.tabs]);

  const duplicates = useMemo(() => findDuplicates(flow.tabs), [flow.tabs]);
  const duplicateVictims = duplicates.reduce((total, group) => total + group.tabs.length - 1, 0);

  const openSaveDialog = (win, tabs) => {
    const seed = tabs.find((tab) => tab.active) || tabs[0];
    const label = seed ? (seed.title || domainOf(seed.url) || 'Window').slice(0, 28) : `Window ${win.id}`;
    setWorkspaceDialog({
      name: label,
      icon: 'layers',
      color: WORKSPACE_COLORS[Math.abs(win.id) % WORKSPACE_COLORS.length],
      tabIds: tabs.map((tab) => tab.id),
      note: `Creates a workspace from the ${tabCountLabel(tabs.length)} in this window. Nothing is moved or closed.`,
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-[20px] font-semibold tracking-tight" style={{ color: tok.text }}>
          Multi-window layouts
        </h1>
        <p className="mt-1 text-[12px] leading-relaxed" style={{ color: tok.muted }}>
          Tiles your real Chrome windows into a grid with <code className="text-[11px]">chrome.windows</code>. If you have
          fewer windows than panes, the focused window's tabs are split into new windows first — tabs are moved, never
          closed.
        </p>
      </div>

      <LayoutPicker />

      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <SectionLabel>Open windows · {flow.windows.length}</SectionLabel>
          <Button size="sm" variant="ghost" icon={RefreshCw} onClick={() => { flow.refresh(); flow.loadRecentlyClosed(); }}>
            Refresh
          </Button>
        </div>
        {flow.windows.length === 0 ? (
          <EmptyState icon={LayoutGrid} title="No normal windows" message="Open a window to see it here." />
        ) : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {flow.windows.map((win, index) => (
              <WindowCard
                key={win.id}
                win={win}
                index={index}
                tabs={tabsByWindow.get(win.id) || []}
                onSaveAsWorkspace={openSaveDialog}
              />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-2.5">
        <SectionLabel>Duplicate tabs</SectionLabel>
        {duplicates.length === 0 ? (
          <div
            className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-[12px]"
            style={{ backgroundColor: ELEVATED_BG, border: `1px solid ${tok.border}`, color: tok.muted }}
          >
            <Copy size={13} /> No duplicate tabs across your windows.
          </div>
        ) : (
          <div className="space-y-2 rounded-2xl p-3.5" style={{ backgroundColor: ELEVATED_BG, border: `1px solid ${tok.border}` }}>
            <div className="flex items-center justify-between gap-3">
              <div className="text-[12px]" style={{ color: tok.dim }}>
                <span className="font-semibold" style={{ color: tok.text }}>
                  {duplicateVictims} duplicate{duplicateVictims === 1 ? '' : 's'}
                </span>{' '}
                across {duplicates.length} page{duplicates.length === 1 ? '' : 's'} — the active or pinned copy is always kept.
              </div>
              <Button
                size="sm"
                variant="outline"
                icon={Trash2}
                onClick={async () => {
                  const ok = await confirm({
                    title: `Close ${duplicateVictims} duplicate tab${duplicateVictims === 1 ? '' : 's'}?`,
                    message: 'One copy of each page stays open. Everything else is closed.',
                    confirmLabel: 'Close duplicates',
                    tone: 'danger',
                  });
                  if (ok) flow.dedupe();
                }}
              >
                Close duplicates
              </Button>
            </div>
            <div className="space-y-1">
              {duplicates.slice(0, 5).map((group) => (
                <div key={group.key} className="flex items-center gap-2 text-[11.5px]" style={{ color: tok.muted }}>
                  <span className="rounded px-1.5 py-0.5 text-[10px] font-semibold" style={{ backgroundColor: tok.hover }}>
                    ×{group.tabs.length}
                  </span>
                  <span className="min-w-0 flex-1 truncate" style={{ color: tok.dim }}>
                    {group.tabs[0].title || group.tabs[0].url}
                  </span>
                  <span className="truncate text-[10.5px]">{domainOf(group.tabs[0].url)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <SectionLabel>Recently closed</SectionLabel>
          <Button size="sm" variant="ghost" icon={RefreshCw} onClick={() => flow.loadRecentlyClosed()}>
            Refresh
          </Button>
        </div>
        {flow.recentlyClosed.length === 0 ? (
          <div
            className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-[12px]"
            style={{ backgroundColor: ELEVATED_BG, border: `1px solid ${tok.border}`, color: tok.muted }}
          >
            <History size={13} /> Nothing closed recently.
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl" style={{ backgroundColor: ELEVATED_BG, border: `1px solid ${tok.border}` }}>
            {flow.recentlyClosed.map((entry) => (
              <div
                key={entry.id}
                className="group flex items-center gap-2.5 px-3 py-2 transition-colors hover:bg-[var(--pf-hover)]"
                style={{ borderBottom: `1px solid ${tok.border}` }}
              >
                {entry.kind === 'window' ? (
                  <span
                    className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md"
                    style={{ backgroundColor: tok.hover, color: tok.muted }}
                  >
                    <LayoutGrid size={11} />
                  </span>
                ) : (
                  <Favicon src="" name={entry.title} url={entry.url} size={15} />
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12px]" style={{ color: tok.text }}>
                    {entry.title}
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px]" style={{ color: tok.muted }}>
                    <Clock size={9} />
                    {timeAgo(entry.closedAt)}
                    {entry.kind === 'window' ? ` · ${tabCountLabel(entry.tabCount)}` : ''}
                  </div>
                </div>
                <Button size="xs" variant="ghost" icon={RotateCcw} onClick={() => flow.restoreClosed(entry.sessionId)}>
                  Restore
                </Button>
              </div>
            ))}
          </div>
        )}
      </section>

      <WorkspaceDialog
        open={Boolean(workspaceDialog)}
        onClose={() => setWorkspaceDialog(null)}
        initial={workspaceDialog}
        submitLabel="Create workspace"
        onSubmit={(values) => {
          const created = flow.createWorkspace(values);
          if (created) flow.toast(`Workspace “${created.name}” created from window`);
        }}
      />
    </div>
  );
}
