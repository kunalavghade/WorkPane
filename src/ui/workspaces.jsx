import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  FolderInput,
  Layers,
  MinusCircle,
  Moon,
  MoreHorizontal,
  Pencil,
  Pin,
  Plus,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';

import { usePaneFlow } from '../state/PaneFlowProvider';
import { useConfirm } from './feedback';
import { INBOX_ID } from '../lib/constants';
import { tabCountLabel } from '../lib/tabsModel';
import { WorkspaceGlyph } from './icons';
import {
  Chip,
  DropdownMenu,
  ELEVATED_BG,
  Favicon,
  IconButton,
  cx,
  tok,
} from './primitives';
import { InlineRename, WorkspaceDialog } from './dialogs';

const DRAG_TYPE = 'application/x-paneflow-tab';

const TAB_DENSITY = {
  comfortable: 'py-[5px]',
  compact: 'py-[3px]',
};

// ------------------------------------------------------------------ tab row
function TabRow({
  tab,
  isSelected,
  compact,
  onOpen,
  onSelect,
  onSuspend,
  onClose,
  onMoveTo,
  workspaces,
  currentWorkspaceId,
}) {
  const flow = usePaneFlow();

  return (
    <div
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData(DRAG_TYPE, String(tab.id));
        event.dataTransfer.effectAllowed = 'move';
      }}
      onClick={() => {
        onSelect?.(tab);
        onOpen?.(tab);
      }}
      className={cx(
        'group relative flex cursor-pointer items-center gap-2 rounded-lg pl-2 pr-1.5 transition-colors hover:bg-[var(--pf-hover)]',
        TAB_DENSITY[compact ? 'compact' : 'comfortable']
      )}
      style={{
        backgroundColor: isSelected
          ? tok.accentSoft
          : tab.active
            ? 'rgba(var(--pf-elevated-rgb), 0.55)'
            : undefined,
      }}
      title={tab.url}
    >
      <span className="relative shrink-0">
        <Favicon src={tab.favicon} name={tab.title} url={tab.url} size={compact ? 13 : 14} />
        {tab.audible ? (
          <span
            className="absolute -bottom-0.5 -right-0.5 inline-flex h-2.5 w-2.5 items-center justify-center rounded-full"
            style={{ backgroundColor: tok.accent }}
          >
            <Volume2 size={6} style={{ color: tok.accentText }} />
          </span>
        ) : null}
      </span>

      <span
        className="min-w-0 flex-1 truncate text-[12px] leading-5"
        style={{ color: tab.discarded ? tok.muted : tok.text }}
      >
        {tab.title || tab.url || 'Untitled'}
      </span>

      {/* Status marks share the trailing edge with the hover toolbar. */}
      <span className="flex shrink-0 items-center gap-1.5 transition-opacity group-hover:opacity-0 group-focus-within:opacity-0">
        {tab.pinned ? <Pin size={10} style={{ color: tok.muted }} /> : null}
        {tab.discarded ? <Moon size={10} style={{ color: tok.muted }} /> : null}
        {tab.active ? (
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: tok.accent, boxShadow: `0 0 0 3px ${tok.accentSoft}` }}
          />
        ) : null}
      </span>

      {/* Floating row actions — overlaid so hovering never shifts the row. */}
      <div
        className="pointer-events-none absolute right-1 top-1/2 flex -translate-y-1/2 items-center gap-0.5 rounded-lg p-0.5 opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100"
        style={{
          backgroundColor: tok.canvas,
          border: `1px solid ${tok.border}`,
          boxShadow: 'var(--pf-shadow-dialog)',
        }}
        onClick={(event) => event.stopPropagation()}
      >
        <IconButton
          icon={ExternalLink}
          label="Switch to tab"
          size={11}
          style={{ padding: 3 }}
          onClick={(event) => {
            event.stopPropagation();
            flow.focusTab(tab.id);
          }}
        />
        <DropdownMenu
          width={200}
          trigger={({ toggle }) => (
            <IconButton
              icon={FolderInput}
              label="Move to workspace"
              size={11}
              style={{ padding: 3 }}
              onClick={(event) => {
                event.stopPropagation();
                toggle();
              }}
            />
          )}
          items={workspaces.map((ws) => ({
            id: ws.id,
            label: ws.name,
            checked: ws.id === currentWorkspaceId,
            onClick: () => onMoveTo(tab, ws.id),
          }))}
        />
        <IconButton
          icon={Moon}
          label="Suspend tab"
          size={11}
          style={{ padding: 3 }}
          disabled={tab.active || tab.pinned || tab.discarded}
          onClick={(event) => {
            event.stopPropagation();
            onSuspend(tab);
          }}
        />
        <IconButton
          icon={X}
          label="Close tab"
          size={11}
          style={{ padding: 3 }}
          onClick={(event) => {
            event.stopPropagation();
            onClose(tab);
          }}
        />
      </div>
    </div>
  );
}

// ------------------------------------------------------------ workspace list
export function WorkspaceList({
  compact = false,
  clickAction = 'focus',
  maxTabs = 6,
  onSelectWorkspace,
}) {
  const flow = usePaneFlow();
  const confirm = useConfirm();

  const [collapsed, setCollapsed] = useState(() => new Set());
  const [dragOverId, setDragOverId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [selectedTabId, setSelectedTabId] = useState(null);
  const listRef = useRef(null);

  // Keep the active workspace in view when it changes — including when a new
  // workspace is created at the bottom of a long list.
  useEffect(() => {
    const node = listRef.current?.querySelector('[data-ws-active="true"]');
    node?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [flow.activeWorkspaceId]);

  const toggle = (id) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const workspaceMenu = (ws, index) => [
    {
      id: 'add',
      label: 'Add current tab here',
      icon: Plus,
      disabled: !flow.activeTab,
      onClick: () => {
        flow.assignTab(flow.activeTab.id, ws.id);
        flow.toast(`Added “${flow.activeTab.title || 'tab'}” to ${ws.name}`);
      },
    },
    { id: 'group', label: 'Group in Chrome', icon: Layers, onClick: () => flow.groupWorkspace(ws.id) },
    { id: 'ungroup', label: 'Ungroup in Chrome', icon: MinusCircle, onClick: () => flow.ungroupWorkspace(ws.id) },
    { separator: true },
    { id: 'sort-title', label: 'Sort tabs A→Z', icon: ArrowUpDown, onClick: () => flow.sortWorkspaceTabs(ws.id, 'title') },
    { id: 'sort-site', label: 'Sort by site', icon: ArrowUpDown, onClick: () => flow.sortWorkspaceTabs(ws.id, 'domain') },
    { id: 'suspend', label: 'Suspend all tabs', icon: Moon, onClick: () => flow.discardWorkspace(ws.id) },
    { separator: true },
    { id: 'rename', label: 'Rename & restyle', icon: Pencil, onClick: () => setDialog({ mode: 'edit', initial: ws }) },
    { id: 'up', label: 'Move up', icon: ArrowUp, disabled: index === 0, onClick: () => flow.moveWorkspace(ws.id, -1) },
    {
      id: 'down',
      label: 'Move down',
      icon: ArrowDown,
      disabled: index === flow.workspaces.length - 1,
      onClick: () => flow.moveWorkspace(ws.id, 1),
    },
    { separator: true },
    {
      id: 'delete',
      label: 'Delete workspace',
      icon: Trash2,
      danger: true,
      disabled: ws.isInbox,
      onClick: async () => {
        const count = (flow.tabsByWorkspace.get(ws.id) || []).length;
        const ok = await confirm({
          title: `Delete “${ws.name}”?`,
          message: 'The workspace is removed. Its tabs stay open in Chrome and move to Inbox — nothing is closed.',
          details: count ? `${tabCountLabel(count)} will move to Inbox.` : 'This workspace has no tabs.',
          confirmLabel: 'Delete workspace',
          tone: 'danger',
        });
        if (ok) flow.deleteWorkspace(ws.id);
      },
    },
  ];

  return (
    <div ref={listRef} className="space-y-1.5">
      {flow.workspaces.map((ws, index) => {
        const tabs = flow.tabsByWorkspace.get(ws.id) || [];
        const isActive = ws.id === flow.activeWorkspaceId;
        const isCollapsed = collapsed.has(ws.id);
        const visible = tabs.slice(0, maxTabs);
        const hiddenCount = tabs.length - visible.length;
        const isDragOver = dragOverId === ws.id;

        return (
          <div key={ws.id} className="space-y-1">
            <div
              onDragOver={(event) => {
                if (!event.dataTransfer.types.includes(DRAG_TYPE)) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = 'move';
                setDragOverId(ws.id);
              }}
              onDragLeave={() => setDragOverId((prev) => (prev === ws.id ? null : prev))}
              onDrop={(event) => {
                event.preventDefault();
                const tabId = Number(event.dataTransfer.getData(DRAG_TYPE));
                setDragOverId(null);
                if (!Number.isFinite(tabId)) return;
                flow.assignTab(tabId, ws.id);
                flow.toast(`Moved to ${ws.name}`);
              }}
              data-ws-active={isActive ? 'true' : undefined}
              className="group/ws relative flex items-center gap-0.5 rounded-[10px] pr-1 transition-all"
              style={{
                clipPath: 'var(--pf-chamfer-clip)',
                backgroundColor: isDragOver ? tok.accentSoft : isActive ? 'rgba(var(--pf-elevated-rgb), 0.98)' : ELEVATED_BG,
                boxShadow: isDragOver
                  ? `inset 0 0 0 1.5px ${tok.accent}`
                  : isActive
                    ? `inset 0 0 0 1px ${tok.borderStrong}`
                    : `inset 0 0 0 1px ${tok.border}`,
              }}
            >
              {/* Inset accent bar: stays crisp regardless of the chamfer cut. */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-2 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full transition-opacity"
                style={{ backgroundColor: ws.color, opacity: isActive ? 1 : 0.55 }}
              />

              <button
                type="button"
                onClick={() => {
                  flow.setActiveWorkspaceId(ws.id);
                  onSelectWorkspace?.(ws);
                }}
                className="flex min-w-0 flex-1 items-center gap-2 py-1.5 pl-[18px] pr-1 text-left"
              >
                <span
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg transition-colors"
                  style={{
                    backgroundColor: `${ws.color}${isActive ? '36' : '1c'}`,
                    color: ws.color,
                    boxShadow: `inset 0 0 0 1px ${ws.color}${isActive ? '55' : '2a'}`,
                  }}
                >
                  <WorkspaceGlyph name={ws.icon} size={13} />
                </span>

                {editingId === ws.id ? (
                  <InlineRename
                    value={ws.name}
                    onCommit={(name) => {
                      flow.updateWorkspace(ws.id, { name });
                      setEditingId(null);
                    }}
                    onCancel={() => setEditingId(null)}
                  />
                ) : (
                  <span
                    className="min-w-0 flex-1 truncate text-[12.5px] tracking-tight"
                    style={{ color: isActive ? tok.text : tok.dim, fontWeight: isActive ? 600 : 500 }}
                    onDoubleClick={(event) => {
                      event.stopPropagation();
                      if (!ws.isInbox) setEditingId(ws.id);
                    }}
                  >
                    {ws.name}
                  </span>
                )}

                <span
                  className="min-w-[20px] shrink-0 rounded-full px-1.5 py-0.5 text-center text-[10px] font-semibold leading-none tabular-nums"
                  style={{
                    backgroundColor: isActive ? `${ws.color}26` : tok.hover,
                    color: isActive ? tok.text : tok.muted,
                  }}
                >
                  {tabs.length}
                </span>
              </button>

              <IconButton
                icon={ChevronDown}
                label={isCollapsed ? 'Expand' : 'Collapse'}
                size={13}
                style={{
                  padding: 4,
                  transform: isCollapsed ? 'rotate(-90deg)' : 'none',
                  transition: 'transform 0.16s ease, background-color 0.16s ease',
                }}
                onClick={() => toggle(ws.id)}
              />

              {/* Fixed-width slot so revealing the menu never shifts the row. */}
              <div className="w-6 shrink-0 opacity-0 transition-opacity group-hover/ws:opacity-100 focus-within:opacity-100">
                <DropdownMenu
                  width={208}
                  trigger={({ toggle: openMenu }) => (
                    <IconButton
                      icon={MoreHorizontal}
                      label="Workspace options"
                      size={13}
                      style={{ padding: 4 }}
                      onClick={openMenu}
                    />
                  )}
                  items={workspaceMenu(ws, index)}
                />
              </div>
            </div>

            {!isCollapsed ? (
              <div
                className={cx('ml-[19px] space-y-0.5 border-l pl-2', compact ? 'pb-0.5' : 'pb-1.5')}
                style={{ borderColor: isActive ? `${ws.color}45` : tok.border }}
              >
                {tabs.length === 0 ? (
                  <div
                    className="mx-0.5 my-0.5 rounded-lg border border-dashed px-2.5 py-2 text-[10.5px] leading-snug"
                    style={{ borderColor: tok.borderStrong, color: tok.muted }}
                  >
                    No tabs yet — drag one here.
                  </div>
                ) : (
                  visible.map((tab) => (
                    <TabRow
                      key={tab.id}
                      tab={tab}
                      compact={compact}
                      workspaces={flow.workspaces}
                      currentWorkspaceId={ws.id}
                      isSelected={selectedTabId === tab.id}
                      onSelect={(item) => {
                        setSelectedTabId(item.id);
                        flow.setActiveWorkspaceId(ws.id);
                      }}
                      onOpen={
                        clickAction === 'focus'
                          ? (item) => flow.focusTab(item.id)
                          : undefined
                      }
                      onSuspend={(item) => flow.discardTab(item.id)}
                      onClose={(item) => flow.closeTab(item.id)}
                      onMoveTo={(item, wsId) => {
                        flow.assignTab(item.id, wsId);
                        const target = flow.workspaces.find((entry) => entry.id === wsId);
                        if (target) flow.toast(`Moved to ${target.name}`);
                      }}
                    />
                  ))
                )}

                {hiddenCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      flow.setActiveWorkspaceId(ws.id);
                      onSelectWorkspace?.(ws);
                      toggle(ws.id);
                    }}
                    className="ml-0.5 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-semibold transition-colors hover:bg-[var(--pf-hover)]"
                    style={{ color: tok.accentInk }}
                  >
                    <Plus size={10} /> {hiddenCount} more
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        );
      })}

      <WorkspaceDialog
        open={Boolean(dialog)}
        onClose={() => setDialog(null)}
        initial={dialog?.initial || null}
        submitLabel="Save"
        onSubmit={(values) => {
          if (dialog?.initial?.id) flow.updateWorkspace(dialog.initial.id, values);
          else flow.createWorkspace(values);
        }}
      />
    </div>
  );
}

export { DRAG_TYPE };
