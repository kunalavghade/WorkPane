import React, { useEffect } from 'react';

import { usePaneFlow } from '../state/PaneFlowProvider';
import { cx } from './primitives';

/**
 * Applies the resolved palette as CSS variables, paints the backdrop layer and
 * keeps `color-scheme` in sync so native controls and scrollbars follow the
 * theme.
 */
export function ThemeRoot({ className, children, style }) {
  const { theme, themeVars, backdrop, appearance } = usePaneFlow();

  useEffect(() => {
    const root = document.documentElement;
    root.style.colorScheme = theme.mode;
    document.body.style.backgroundColor = theme.canvas;
    // Portalled menus (rendered under <body>) read the same tokens, so mirror
    // the variables onto :root as well as the wrapper below.
    for (const [key, value] of Object.entries(themeVars)) root.style.setProperty(key, value);
  }, [theme.mode, theme.canvas, themeVars]);

  return (
    <div
      className={cx('relative h-full w-full overflow-hidden', className)}
      style={{ ...themeVars, backgroundColor: theme.canvas, color: theme.textPrimary, ...style }}
    >
      {backdrop ? (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0"
          style={{
            ...backdrop,
            opacity: appearance.bgOpacity / 100,
            filter: appearance.bgBlur > 0 ? `blur(${appearance.bgBlur}px)` : undefined,
            transform: appearance.bgBlur > 0 ? 'scale(1.06)' : undefined,
            transition: 'opacity .25s ease, filter .25s ease',
          }}
        />
      ) : null}
      <div className="relative z-10 flex h-full min-h-0 flex-col">{children}</div>
    </div>
  );
}

export function Logo({ size = 28 }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center gap-[3px] rounded-lg shadow-sm"
      style={{ width: size, height: size, background: 'linear-gradient(135deg,#3B82F6,#06B6D4)' }}
      aria-hidden
    >
      <span className="rounded-[2px] bg-white" style={{ width: size * 0.2, height: size * 0.48 }} />
      <span className="rounded-[2px] bg-white" style={{ width: size * 0.2, height: size * 0.34 }} />
    </span>
  );
}
