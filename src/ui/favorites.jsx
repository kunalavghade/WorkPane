import React from 'react';
import { Plus, X } from 'lucide-react';

import { usePaneFlow } from '../state/PaneFlowProvider';
import { faviconFor } from '../lib/chromeApi';
import { ELEVATED_BG, Favicon, SectionLabel, tok } from './primitives';

/**
 * Quick-launch shortcuts. Clicking a tile opens the page *inside the active
 * workspace* so it is filed immediately.
 */
export function FavoritesRow({ onAdd, compact = false }) {
  const flow = usePaneFlow();

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <SectionLabel>Shortcuts</SectionLabel>
        {onAdd ? (
          <button
            type="button"
            onClick={onAdd}
            className="rounded p-0.5 transition-colors hover:bg-[var(--pf-hover)]"
            style={{ color: tok.muted }}
            title="Add a shortcut"
            aria-label="Add a shortcut"
          >
            <Plus size={12} />
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        {flow.favorites.map((favorite) => {
          const src = faviconFor({ url: favorite.url }, 32);
          return (
            <button
              key={favorite.id}
              type="button"
              draggable
              onDragStart={(event) => {
                event.dataTransfer.setData('text/uri-list', favorite.url);
                event.dataTransfer.setData('text/plain', favorite.url);
              }}
              onClick={() => {
                flow.openInWorkspace(flow.activeWorkspaceId, favorite.url);
                flow.toast(`Opening ${favorite.name}`);
              }}
              className="group relative flex flex-col items-center gap-1 rounded-xl px-1 py-2 transition-all hover:scale-[1.03]"
              style={{ backgroundColor: ELEVATED_BG, border: `1px solid ${tok.border}` }}
              title={favorite.url}
            >
              <Favicon src={src} name={favorite.name} url={favorite.url} size={compact ? 15 : 16} />
              <span className="max-w-full truncate px-0.5 text-[10px] font-medium" style={{ color: tok.dim }}>
                {favorite.name}
              </span>
              <span
                role="button"
                tabIndex={-1}
                aria-label={`Remove ${favorite.name}`}
                onClick={(event) => {
                  event.stopPropagation();
                  flow.removeFavorite(favorite.id);
                }}
                className="absolute -right-1 -top-1 hidden h-4 w-4 items-center justify-center rounded-full group-hover:flex"
                style={{ backgroundColor: tok.canvas, color: tok.muted, border: `1px solid ${tok.border}` }}
              >
                <X size={8} />
              </span>
            </button>
          );
        })}

        {onAdd ? (
          <button
            type="button"
            onClick={onAdd}
            className="flex flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 transition-colors hover:bg-[var(--pf-hover)]"
            style={{ border: `1px dashed ${tok.borderStrong}`, color: tok.muted }}
            title="Add a shortcut"
          >
            <Plus size={14} />
            <span className="text-[10px] font-medium">Add</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
