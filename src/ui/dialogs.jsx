import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, CornerDownLeft, Globe, Search, X } from 'lucide-react';

import { usePaneFlow } from '../state/PaneFlowProvider';
import { searchTabs, tabCountLabel } from '../lib/tabsModel';
import { ASSIGNABLE_ICONS, WORKSPACE_COLORS } from '../lib/constants';
import { ICON_MAP } from './icons';
import { Button, Favicon, Field, Modal, SectionLabel, cx, tok } from './primitives';

// ------------------------------------------------------------ search (⌘K)
export function SearchDialog({ open, onClose }) {
  const flow = usePaneFlow();
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const listRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setIndex(0);
    }
  }, [open]);

  const tabResults = useMemo(() => {
    if (!open) return [];
    return searchTabs(flow.tabsWithWorkspace, query);
  }, [flow.tabsWithWorkspace, open, query]);

  const workspaceResults = useMemo(() => {
    if (!open) return [];
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return flow.workspaces.filter((ws) => ws.name.toLowerCase().includes(q)).slice(0, 4);
  }, [flow.workspaces, open, query]);

  const items = useMemo(
    () => [
      ...workspaceResults.map((ws) => ({ kind: 'workspace', key: `ws-${ws.id}`, ws })),
      ...tabResults.map((tab) => ({ kind: 'tab', key: `tab-${tab.id}`, tab })),
    ],
    [tabResults, workspaceResults]
  );

  useEffect(() => {
    setIndex(0);
  }, [query]);

  useEffect(() => {
    const node = listRef.current?.querySelector('[data-active="true"]');
    node?.scrollIntoView({ block: 'nearest' });
  }, [index]);

  const run = (item) => {
    if (!item) return;
    if (item.kind === 'workspace') {
      flow.setActiveWorkspaceId(item.ws.id);
      onClose();
      return;
    }
    flow.setActiveWorkspaceId(item.tab.workspaceId);
    flow.focusTab(item.tab.id);
    onClose();
  };

  const onKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setIndex((value) => Math.min(items.length - 1, value + 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setIndex((value) => Math.max(0, value - 1));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      run(items[index]);
    }
  };

  return (
    <Modal open={open} onClose={onClose} width={520}>
      <div className="flex items-center gap-2 px-3.5 py-3" style={{ borderBottom: `1px solid ${tok.border}` }}>
        <Search size={15} style={{ color: tok.muted }} />
        <input
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Search tabs, URLs or workspaces…"
          className="min-w-0 flex-1 bg-transparent text-[13px] outline-none"
          style={{ color: tok.text }}
        />
        <button type="button" onClick={onClose} className="rounded p-1" style={{ color: tok.muted }} aria-label="Close search">
          <X size={14} />
        </button>
      </div>

      <div ref={listRef} className="pf-scroll max-h-[52vh] overflow-y-auto p-1.5">
        {items.length === 0 ? (
          <div className="py-10 text-center text-[12px]" style={{ color: tok.muted }}>
            {query ? 'No tabs match that search.' : 'Start typing to search every open tab.'}
          </div>
        ) : (
          items.map((item, itemIndex) => {
            const active = itemIndex === index;
            if (item.kind === 'workspace') {
              const Icon = ICON_MAP[item.ws.icon] || Globe;
              return (
                <button
                  key={item.key}
                  type="button"
                  data-active={active}
                  onMouseEnter={() => setIndex(itemIndex)}
                  onClick={() => run(item)}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left"
                  style={{ backgroundColor: active ? tok.hover : 'transparent' }}
                >
                  <span
                    className="inline-flex h-5 w-5 items-center justify-center rounded"
                    style={{ backgroundColor: `${item.ws.color}22`, color: item.ws.color }}
                  >
                    <Icon size={12} />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium" style={{ color: tok.text }}>
                    {item.ws.name}
                  </span>
                  <span className="text-[10px]" style={{ color: tok.muted }}>
                    workspace
                  </span>
                  <ArrowRight size={12} style={{ color: tok.muted }} />
                </button>
              );
            }

            const tab = item.tab;
            return (
              <button
                key={item.key}
                type="button"
                data-active={active}
                onMouseEnter={() => setIndex(itemIndex)}
                onClick={() => run(item)}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left"
                style={{ backgroundColor: active ? tok.hover : 'transparent' }}
              >
                <Favicon src={tab.favicon} name={tab.title} url={tab.url} size={15} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-medium" style={{ color: tok.text }}>
                    {tab.title || tab.url}
                  </span>
                  <span className="block truncate text-[10.5px]" style={{ color: tok.muted }}>
                    {tab.url}
                  </span>
                </span>
                <span
                  className="shrink-0 rounded-full px-1.5 py-0.5 text-[9.5px] font-medium"
                  style={{ backgroundColor: `${tab.workspaceColor}22`, color: tab.workspaceColor }}
                >
                  {tab.workspaceName}
                </span>
                {active ? <CornerDownLeft size={12} style={{ color: tok.muted }} /> : null}
              </button>
            );
          })
        )}
      </div>

      <div
        className="flex items-center justify-between px-3.5 py-2 text-[10px]"
        style={{ borderTop: `1px solid ${tok.border}`, color: tok.muted }}
      >
        <span className="flex items-center gap-2">
          <kbd>↑</kbd>
          <kbd>↓</kbd> navigate
          <kbd>↵</kbd> switch
        </span>
        <span>{tabCountLabel(flow.stats.totalTabs)} open</span>
      </div>
    </Modal>
  );
}

// ------------------------------------------------------ workspace create/edit
export function WorkspaceDialog({ open, onClose, initial = null, onSubmit, submitLabel = 'Create' }) {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('folder');
  const [color, setColor] = useState(WORKSPACE_COLORS[0]);

  useEffect(() => {
    if (!open) return;
    setName(initial?.name || '');
    setIcon(initial?.icon || 'folder');
    setColor(initial?.color || WORKSPACE_COLORS[0]);
  }, [initial, open]);

  const submit = (event) => {
    event?.preventDefault?.();
    const trimmed = name.trim();
    if (!trimmed) return;
    onSubmit({ name: trimmed, icon, color, tabIds: initial?.tabIds || [] });
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} width={392}>
      <form onSubmit={submit} className="p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[14px] font-semibold" style={{ color: tok.text }}>
            {initial?.id ? 'Edit workspace' : 'New workspace'}
          </h2>
          <button type="button" onClick={onClose} style={{ color: tok.muted }} aria-label="Close">
            <X size={15} />
          </button>
        </div>

        {initial?.note ? (
          <p className="mb-3 rounded-lg px-2.5 py-1.5 text-[11px] leading-snug" style={{ backgroundColor: tok.hover, color: tok.muted }}>
            {initial.note}
          </p>
        ) : null}

        <Field
          autoFocus
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Workspace name, e.g. Research"
          className="mb-3 w-full"
        />

        <SectionLabel className="mb-1.5">Icon</SectionLabel>
        <div className="mb-3 grid grid-cols-8 gap-1">
          {ASSIGNABLE_ICONS.map((iconName) => {
            const Icon = ICON_MAP[iconName] || Globe;
            const active = icon === iconName;
            return (
              <button
                key={iconName}
                type="button"
                onClick={() => setIcon(iconName)}
                className="inline-flex aspect-square items-center justify-center rounded-lg transition-colors hover:bg-[var(--pf-hover)]"
                style={{
                  backgroundColor: active ? tok.accentSoft : 'transparent',
                  color: active ? tok.accent : tok.muted,
                  border: `1px solid ${active ? tok.accent : 'transparent'}`,
                }}
                title={iconName}
              >
                <Icon size={14} />
              </button>
            );
          })}
        </div>

        <SectionLabel className="mb-1.5">Colour</SectionLabel>
        <div className="mb-4 flex items-center gap-1.5">
          {WORKSPACE_COLORS.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => setColor(hex)}
              className="h-6 w-6 rounded-full transition-transform hover:scale-110"
              style={{
                backgroundColor: hex,
                boxShadow: color === hex ? `0 0 0 2px ${tok.canvas}, 0 0 0 3.5px ${hex}` : 'none',
              }}
              aria-label={hex}
            />
          ))}
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="accent" disabled={!name.trim()}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// ------------------------------------------------------------- add favourite
export function FavoriteDialog({ open, onClose }) {
  const { addFavorite, toast } = usePaneFlow();
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');

  useEffect(() => {
    if (open) {
      setName('');
      setUrl('');
    }
  }, [open]);

  const submit = (event) => {
    event?.preventDefault?.();
    if (!name.trim() || !url.trim()) return;
    addFavorite({ name, url, color: WORKSPACE_COLORS[Math.floor(Math.random() * WORKSPACE_COLORS.length)] });
    toast('Shortcut added');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} width={380}>
      <form onSubmit={submit} className="p-4">
        <h2 className="mb-3 text-[14px] font-semibold" style={{ color: tok.text }}>
          Add a shortcut
        </h2>
        <Field
          autoFocus
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Name, e.g. Linear"
          className="mb-2 w-full"
        />
        <Field
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="linear.app"
          className="mb-4 w-full"
        />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="accent" disabled={!name.trim() || !url.trim()}>
            Add shortcut
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// ------------------------------------------------------------------ inline
export function InlineRename({ value, onCommit, onCancel, className }) {
  const [draft, setDraft] = useState(value);
  const ref = useRef(null);

  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);

  return (
    <input
      ref={ref}
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      onClick={(event) => event.stopPropagation()}
      onBlur={() => (draft.trim() ? onCommit(draft.trim()) : onCancel())}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === 'Enter') {
          if (draft.trim()) onCommit(draft.trim());
          else onCancel();
        } else if (event.key === 'Escape') {
          onCancel();
        }
      }}
      className={cx('w-full rounded-md px-1 py-0.5 text-[12.5px] font-semibold outline-none', className)}
      style={{ backgroundColor: tok.canvas, color: tok.text, border: `1px solid ${tok.accent}` }}
    />
  );
}
