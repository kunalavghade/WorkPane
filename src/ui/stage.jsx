import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  ExternalLink,
  FolderPlus,
  Globe,
  Layers,
  MinusCircle,
  Moon,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';

import { usePaneFlow } from '../state/PaneFlowProvider';
import { useConfirm } from './feedback';
import { INBOX_ID } from '../lib/constants';
import { domainOf, tabCountLabel } from '../lib/tabsModel';
import { WorkspaceGlyph } from './icons';
import {
  Button,
  Chip,
  DropdownMenu,
  ELEVATED_BG,
  EmptyState,
  Favicon,
  IconButton,
  SectionLabel,
  cx,
  tok,
} from './primitives';
import { LayoutPicker } from './windows';
import { WorkspaceDialog } from './dialogs';

export function WorkspaceStage() {
  const flow = usePaneFlow();
  const confirm = useConfirm();

  const workspace = flow.activeWorkspace;
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [editing, setEditing] = useState(false);

  const tabs = useMemo(
    () => flow.tabsWithWorkspace.filter((tab) => tab.workspaceId === workspace?.id),
    [flow.tabsWithWorkspace, workspace?.id]
  );

  if (!workspace) return null;

  const isInbox = workspace.isInbox || workspace.id === INBOX_ID;
  const activeTabHere = flow.activeTab && flow.activeTab.workspaceId === workspace.id;

  const submit = (event) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    let target = url.trim();
    if (!trimmedTitle && !target) return;
    if (!target) {
      target = `https://${trimmedTitle.toLowerCase().replace(/[^a-z0-9]+/g, '')}.com`;
    } else if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(target)) {
      target = `https://${target}`;
    }
    flow.openInWorkspace(workspace.id, target);
    flow.toast(`Opened in ${workspace.name}`);
    setTitle('');
    setUrl('');
  };

  const menuItems = [
    {
      id: 'add-current',
      label: 'Add current tab',
      icon: Plus,
      disabled: !flow.activeTab,
      onClick: () => {
        flow.assignTab(flow.activeTab.id, workspace.id);
        flow.toast(`Added to ${workspace.name}`);
      },
    },
    { separator: true },
    { id: 'rename', label: 'Rename & restyle', icon: Pencil, onClick: () => setEditing(true) },
    { id: 'group', label: 'Group in Chrome', icon: Layers, onClick: () => flow.groupWorkspace(workspace.id) },
    { id: 'ungroup', label: 'Ungroup in Chrome', icon: MinusCircle, onClick: () => flow.ungroupWorkspace(workspace.id) },
    { separator: true },
    { id: 'sort-title', label: 'Sort tabs A→Z', icon: ArrowUpDown, onClick: () => flow.sortWorkspaceTabs(workspace.id, 'title') },
    { id: 'sort-site', label: 'Sort by site', icon: ArrowUpDown, onClick: () => flow.sortWorkspaceTabs(workspace.id, 'domain') },
    { id: 'suspend', label: 'Suspend all tabs', icon: Moon, onClick: () => flow.discardWorkspace(workspace.id) },
    { separator: true },
    {
      id: 'close-all',
      label: 'Close all tabs',
      icon: X,
      danger: true,
      disabled: tabs.length === 0,
      onClick: async () => {
        const ok = await confirm({
          title: `Close ${tabCountLabel(tabs.length)} in “${workspace.name}”?`,
          message: 'The tabs are closed in Chrome. You can reopen them from Recently closed.',
          confirmLabel: 'Close tabs',
          tone: 'danger',
        });
        if (ok) flow.closeWorkspace(workspace.id);
      },
    },
    {
      id: 'delete',
      label: 'Delete workspace',
      icon: Trash2,
      danger: true,
      disabled: isInbox,
      onClick: async () => {
        const ok = await confirm({
          title: `Delete “${workspace.name}”?`,
          message: 'Its tabs stay open in Chrome and move to Inbox.',
          confirmLabel: 'Delete workspace',
          tone: 'danger',
        });
        if (ok) flow.deleteWorkspace(workspace.id);
      },
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Workspace header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: `${workspace.color}22`, color: workspace.color }}
          >
            <WorkspaceGlyph name={workspace.icon} size={19} />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-[20px] font-semibold tracking-tight" style={{ color: tok.text }}>
              {workspace.name}
            </h1>
            <p className="truncate text-[12px]" style={{ color: tok.muted }}>
              {tabCountLabel(tabs.length)} · {flow.windows.length} window{flow.windows.length === 1 ? '' : 's'}
              {isInbox ? ' · new tabs land here automatically' : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant={activeTabHere ? 'outline' : 'accent'}
            icon={Plus}
            disabled={!flow.activeTab}
            onClick={() => {
              flow.assignTab(flow.activeTab.id, workspace.id);
              flow.toast(`Added “${flow.activeTab.title || 'tab'}” to ${workspace.name}`);
            }}
          >
            Add current tab
          </Button>
          <Button variant="outline" icon={Layers} disabled={!tabs.length} onClick={() => flow.groupWorkspace(workspace.id)}>
            <span className="hidden sm:inline">Group in Chrome</span>
            <span className="sm:hidden">Group</span>
          </Button>
          <DropdownMenu
            width={210}
            trigger={({ toggle }) => (
              <Button variant="outline" icon={MoreHorizontal} onClick={toggle} aria-label="Workspace options" />
            )}
            items={menuItems}
          />
        </div>
      </div>

      {/* Add website */}
      <form
        onSubmit={submit}
        className="flex flex-wrap items-center gap-2 rounded-2xl p-3"
        style={{ backgroundColor: ELEVATED_BG, border: `1px solid ${tok.border}` }}
      >
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Website title, e.g. GitHub"
          className="min-w-[150px] flex-1 rounded-xl px-3 py-2 text-[12.5px] outline-none"
          style={{ backgroundColor: tok.canvas, color: tok.text, border: `1px solid ${tok.border}` }}
        />
        <input
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="URL (optional)"
          className="min-w-[150px] flex-1 rounded-xl px-3 py-2 text-[12.5px] outline-none"
          style={{ backgroundColor: tok.canvas, color: tok.text, border: `1px solid ${tok.border}` }}
        />
        <Button type="submit" variant="accent" icon={Plus} disabled={!title.trim() && !url.trim()}>
          Add website
        </Button>
      </form>

      {/* Tabs */}
      {tabs.length === 0 ? (
        <div className="rounded-2xl" style={{ backgroundColor: ELEVATED_BG, border: `1px dashed ${tok.borderStrong}` }}>
          <EmptyState
            icon={FolderPlus}
            title="This workspace is empty"
            message="Drag a tab from the sidebar onto this workspace, press “Add current tab”, or type a URL above to open one here."
          />
        </div>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-3">
          {tabs.map((tab) => (
            <article
              key={tab.id}
              onClick={() => flow.focusTab(tab.id)}
              className="group relative flex cursor-pointer flex-col gap-3 rounded-2xl p-3.5 transition-all hover:scale-[1.01]"
              style={{
                backgroundColor: tab.active ? tok.accentSoft : ELEVATED_BG,
                border: `1.5px solid ${tab.active ? tok.accent : tok.border}`,
              }}
              title={tab.url}
            >
              <div className="flex items-start gap-2.5">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                  style={{ backgroundColor: tok.canvas }}
                >
                  <Favicon src={tab.favicon} name={tab.title} url={tab.url} size={18} />
                </span>
                <div className="min-w-0 flex-1 pr-1">
                  <div className="truncate text-[13px] font-semibold" style={{ color: tab.discarded ? tok.muted : tok.text }}>
                    {tab.title || tab.url || 'Untitled'}
                  </div>
                  <div className="mt-0.5 truncate text-[11px]" style={{ color: tok.muted }}>
                    {domainOf(tab.url) || tab.url}
                  </div>
                </div>
              </div>

              <div
                className="absolute right-2 top-2 hidden items-center gap-0.5 rounded-lg p-0.5 shadow-sm group-hover:flex group-focus-within:flex"
                style={{
                  backgroundColor: 'var(--pf-canvas)',
                  border: `1px solid ${tok.border}`,
                }}
              >
                <IconButton
                  icon={ExternalLink}
                  label="Switch to tab"
                  size={13}
                  onClick={(event) => {
                    event.stopPropagation();
                    flow.focusTab(tab.id);
                  }}
                />
                <IconButton
                  icon={Moon}
                  label="Suspend tab"
                  size={13}
                  disabled={tab.active || tab.pinned || tab.discarded}
                  onClick={(event) => {
                    event.stopPropagation();
                    flow.discardTab(tab.id);
                  }}
                />
                <IconButton
                  icon={X}
                  label="Close tab"
                  size={13}
                  onClick={(event) => {
                    event.stopPropagation();
                    flow.closeTab(tab.id);
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {tab.active ? <Chip color={tok.accent}>active</Chip> : null}
                {tab.pinned ? <Chip>pinned</Chip> : null}
                {tab.discarded ? (
                  <Chip>
                    <Moon size={9} /> suspended
                  </Chip>
                ) : null}
                {tab.audible ? (
                  <Chip>
                    <Volume2 size={9} /> playing
                  </Chip>
                ) : null}
                {tab.incognito ? <Chip>incognito</Chip> : null}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Window layout */}
      <section className="space-y-2.5 pt-1">
        <div className="flex items-center justify-between">
          <SectionLabel>Window layout</SectionLabel>
          <span className="text-[10.5px]" style={{ color: tok.muted }}>
            {flow.windows.length} Chrome window{flow.windows.length === 1 ? '' : 's'} open
          </span>
        </div>
        <LayoutPicker />
        <p className="text-[10.5px] leading-relaxed" style={{ color: tok.muted }}>
          Clicking a layout tiles your real windows — it never closes a tab or a window.
        </p>
      </section>

      <WorkspaceDialog
        open={editing}
        onClose={() => setEditing(false)}
        initial={workspace}
        submitLabel="Save"
        onSubmit={(values) => flow.updateWorkspace(workspace.id, values)}
      />
    </div>
  );
}
