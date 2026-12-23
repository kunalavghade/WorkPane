import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Brush,
  Command,
  Image as ImageIcon,
  Info,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Trash2,
} from 'lucide-react';

import { usePaneFlow } from '../state/PaneFlowProvider';
import { useConfirm } from './feedback';
import { AppearanceControls } from './appearance';
import {
  ACTIVE_PILL_STYLE,
  Button,
  ELEVATED_BG,
  SectionLabel,
  Toggle,
  cx,
  tok,
} from './primitives';

const TABS = [
  { id: 'appearance', label: 'Appearance', icon: Brush },
  { id: 'background', label: 'Background', icon: ImageIcon },
  { id: 'behavior', label: 'Behaviour', icon: Sliders },
  { id: 'about', label: 'About', icon: Info },
];

const SHORTCUTS = [
  { keys: 'Alt + Shift + P', action: 'Open the PaneFlow side panel' },
  { keys: 'Alt + Shift + S', action: 'Save the current tab to the active workspace' },
  { keys: 'Alt + Shift + K', action: 'Search every open tab' },
  { keys: '⌘ / Ctrl + K', action: 'Search (while PaneFlow is focused)' },
  { keys: '⌘ / Ctrl + B', action: 'Toggle the sidebar (dashboard)' },
];

const PERMISSIONS = [
  { name: 'tabs', why: 'Read tab titles and URLs, switch to tabs, and close or suspend the ones you choose.' },
  { name: 'tabGroups', why: 'Mirror a workspace into a native Chrome tab group when you press “Group in Chrome”.' },
  { name: 'storage', why: 'Remember your workspaces, appearance and shortcuts on this device only.' },
  { name: 'sidePanel', why: 'Host the PaneFlow side panel.' },
  { name: 'contextMenus', why: 'Add “Save tab to workspace” to the right-click menu.' },
  { name: 'sessions', why: 'List and restore recently closed tabs and windows.' },
  { name: 'favicon', why: 'Show each tab’s real favicon in lists.' },
];

export function SettingsView() {
  const flow = usePaneFlow();
  const confirm = useConfirm();
  const [tab, setTab] = useState('appearance');
  const [usage, setUsage] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (navigator.storage?.estimate) {
          const estimate = await navigator.storage.estimate();
          if (!cancelled) setUsage(estimate);
        }
      } catch {
        /* not available */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [flow.appearance.bgImageUrl]);

  const resetEverything = async () => {
    const ok = await confirm({
      title: 'Reset PaneFlow completely?',
      message: 'Workspaces, saved shortcuts and every appearance setting are erased. Tabs in Chrome are not touched.',
      confirmLabel: 'Erase all settings',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await chrome.storage.local.clear();
      await chrome.storage.session.clear();
    } catch {
      try {
        localStorage.clear();
      } catch {
        /* ignore */
      }
    }
    window.location.reload();
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-semibold tracking-tight" style={{ color: tok.text }}>
            Settings & appearance
          </h1>
          <p className="mt-1 text-[12px]" style={{ color: tok.muted }}>
            Theme, backdrop, glass and workspace-bar geometry — all live, all stored locally.
          </p>
        </div>
        <Button variant="outline" icon={RotateCcw} onClick={flow.resetAppearance}>
          Reset appearance
        </Button>
      </div>

      <div
        className="flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-xl p-1"
        style={{ backgroundColor: ELEVATED_BG, border: `1px solid ${tok.border}` }}
      >
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-medium transition-all"
              style={active ? ACTIVE_PILL_STYLE : { color: tok.dim }}
            >
              <Icon size={13} /> {label}
            </button>
          );
        })}
      </div>

      {tab === 'appearance' ? (
        <section className="space-y-4 rounded-2xl p-4 sm:p-5" style={{ backgroundColor: ELEVATED_BG, border: `1px solid ${tok.border}` }}>
          <AppearanceControls sections={['mode', 'themes', 'accent', 'sliders']} />
        </section>
      ) : null}

      {tab === 'background' ? (
        <section className="space-y-4 rounded-2xl p-4 sm:p-5" style={{ backgroundColor: ELEVATED_BG, border: `1px solid ${tok.border}` }}>
          <AppearanceControls sections={['background', 'sliders']} />
        </section>
      ) : null}

      {tab === 'behavior' ? (
        <section className="divide-y rounded-2xl p-2" style={{ backgroundColor: ELEVATED_BG, border: `1px solid ${tok.border}`, borderColor: tok.border }}>
          <Toggle
            label="File new tabs automatically"
            description="A new tab joins the workspace of the tab that opened it, otherwise the active workspace. Nothing is ever moved."
            checked={flow.behavior.autoAssignNewTabs}
            onChange={(value) => flow.updateBehavior({ autoAssignNewTabs: value })}
          />
          <Toggle
            label="Compact tab rows"
            description="Tighter rows so more tabs fit in the sidebar and side panel."
            checked={flow.behavior.compactRows}
            onChange={(value) => flow.updateBehavior({ compactRows: value })}
          />
          <Toggle
            label="Show tab count on the toolbar icon"
            description="The PaneFlow badge shows how many tabs are in the active workspace."
            checked={flow.behavior.showTabCountBadge}
            onChange={(value) => flow.updateBehavior({ showTabCountBadge: value })}
          />
        </section>
      ) : null}

      {tab === 'about' ? (
        <div className="space-y-4">
          <section className="space-y-3 rounded-2xl p-4 sm:p-5" style={{ backgroundColor: ELEVATED_BG, border: `1px solid ${tok.border}` }}>
            <SectionLabel>Keyboard shortcuts</SectionLabel>
            <div className="space-y-1.5">
              {SHORTCUTS.map((item) => (
                <div key={item.keys} className="flex items-center justify-between gap-3 text-[12px]">
                  <span style={{ color: tok.dim }}>{item.action}</span>
                  <kbd
                    className="shrink-0 rounded-md px-2 py-1 text-[10.5px] font-semibold"
                    style={{ backgroundColor: tok.canvas, color: tok.text, border: `1px solid ${tok.border}` }}
                  >
                    {item.keys}
                  </kbd>
                </div>
              ))}
            </div>
            <p className="text-[10.5px]" style={{ color: tok.muted }}>
              Change these at <code>chrome://extensions/shortcuts</code>.
            </p>
          </section>

          <section className="space-y-3 rounded-2xl p-4 sm:p-5" style={{ backgroundColor: ELEVATED_BG, border: `1px solid ${tok.border}` }}>
            <div className="flex items-center gap-2">
              <ShieldCheck size={14} style={{ color: tok.accent }} />
              <SectionLabel>Permissions — and exactly why each is needed</SectionLabel>
            </div>
            <div className="space-y-2">
              {PERMISSIONS.map((permission) => (
                <div key={permission.name} className="flex gap-2.5 text-[11.5px] leading-relaxed">
                  <code
                    className="h-fit shrink-0 rounded px-1.5 py-0.5 text-[10.5px]"
                    style={{ backgroundColor: tok.hover, color: tok.accent }}
                  >
                    {permission.name}
                  </code>
                  <span style={{ color: tok.dim }}>{permission.why}</span>
                </div>
              ))}
            </div>
            <p className="text-[11px] leading-relaxed" style={{ color: tok.muted }}>
              PaneFlow asks for no host permissions, injects no scripts into pages and sends nothing off your device.
            </p>
          </section>

          <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 sm:p-5" style={{ backgroundColor: ELEVATED_BG, border: `1px solid ${tok.border}` }}>
            <div className="flex items-center gap-2 text-[12px]" style={{ color: tok.dim }}>
              <Command size={13} />
              <span>
                PaneFlow v1.0.0
                {usage?.usage != null ? ` · ${(usage.usage / 1024).toFixed(0)} kB stored` : ''}
              </span>
            </div>
            <Button variant="danger" icon={Trash2} onClick={resetEverything}>
              Reset everything
            </Button>
          </section>

          <div
            className={cx('flex items-start gap-2 rounded-xl px-3 py-2.5 text-[11px] leading-relaxed')}
            style={{ backgroundColor: ELEVATED_BG, border: `1px dashed ${tok.borderStrong}`, color: tok.muted }}
          >
            <AlertTriangle size={13} className="mt-0.5 shrink-0" />
            <span>
              Chrome will not let any extension touch <code>chrome://</code> pages, the Web Store, or other extensions’
              pages. PaneFlow detects those and leaves them exactly where they are.
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
