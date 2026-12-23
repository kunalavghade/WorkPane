import React, { useRef, useState } from 'react';
import {
  Check,
  Image as ImageIcon,
  Laptop,
  Link2,
  Moon,
  Palette,
  RotateCcw,
  Sun,
  Upload,
  X,
} from 'lucide-react';

import { usePaneFlow } from '../state/PaneFlowProvider';
import {
  ACCENT_PRESETS,
  BG_PRESETS,
  THEME_LIST,
} from '../lib/themes';
import { LIMITS } from '../lib/constants';
import {
  Button,
  Field,
  IconButton,
  SectionLabel,
  Segmented,
  SliderRow,
  cx,
  tok,
} from './primitives';

const readAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Could not read that file'));
    reader.readAsDataURL(file);
  });

/**
 * Background uploads are downscaled and re-encoded before they reach
 * chrome.storage. A 12 MP photo would otherwise cost ~16 MB of quota and make
 * every storage read slow.
 */
const optimiseImage = async (file) => {
  const dataUrl = await readAsDataUrl(file);
  const mime = file.type || 'image/jpeg';

  // Vector and animated formats stay exactly as uploaded.
  if (mime === 'image/svg+xml' || mime === 'image/gif') return dataUrl;

  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => {
      try {
        const longest = Math.max(image.naturalWidth, image.naturalHeight);
        const scale = Math.min(1, LIMITS.maxBackdropEdge / longest);
        const tooHeavy = dataUrl.length > 1.2 * 1024 * 1024;
        if (scale === 1 && !tooHeavy) {
          resolve(dataUrl);
          return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL(mime === 'image/png' ? 'image/png' : 'image/jpeg', 0.86));
      } catch {
        resolve(dataUrl);
      }
    };
    image.onerror = () => resolve(dataUrl);
    image.src = dataUrl;
  });
};

// ------------------------------------------------------------------- pieces
export function ThemeGrid({ columns = 2 }) {
  const { theme: activeTheme, updateAppearance } = usePaneFlow();

  return (
    <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {THEME_LIST.map((theme) => {
        const active = activeTheme.id === theme.id;
        return (
          <button
            key={theme.id}
            type="button"
            onClick={() => updateAppearance({ colorThemeId: theme.id, themeMode: theme.mode })}
            className={cx(
              'flex items-center gap-2 rounded-xl p-2 text-left transition-all hover:scale-[1.01]',
              active ? '' : 'hover:opacity-90'
            )}
            style={{
              backgroundColor: theme.canvas,
              border: `1.5px solid ${active ? theme.accent : 'var(--pf-border)'}`,
              boxShadow: active ? `0 0 0 1px ${theme.accent}` : 'none',
            }}
            title={`${theme.name} · ${theme.mode}`}
          >
            <span className="flex shrink-0 -space-x-1">
              {theme.swatch.map((hex, i) => (
                <span
                  key={i}
                  className="h-3.5 w-3.5 rounded-full"
                  style={{ backgroundColor: hex, border: '1px solid rgba(128,128,128,0.35)' }}
                />
              ))}
            </span>
            <span className="min-w-0 flex-1 truncate text-[11px] font-medium" style={{ color: theme.textPrimary }}>
              {theme.name}
            </span>
            {active ? <Check size={11} style={{ color: theme.accent }} className="shrink-0" /> : null}
          </button>
        );
      })}
    </div>
  );
}

export function AccentPicker() {
  const { appearance, theme, updateAppearance } = usePaneFlow();
  const active = appearance.customAccent || theme.accent;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {ACCENT_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => updateAppearance({ customAccent: preset.hex })}
            className="h-6 w-6 rounded-full transition-transform hover:scale-110"
            style={{
              backgroundColor: preset.hex,
              boxShadow:
                active.toLowerCase() === preset.hex.toLowerCase()
                  ? `0 0 0 2px var(--pf-canvas), 0 0 0 3.5px ${preset.hex}`
                  : 'none',
            }}
            title={preset.label}
            aria-label={preset.label}
          />
        ))}
        <label
          className="relative h-6 w-6 cursor-pointer overflow-hidden rounded-full"
          style={{
            background: 'conic-gradient(#f43f5e, #f59e0b, #10b981, #06b6d4, #6366f1, #d946ef, #f43f5e)',
            boxShadow: '0 0 0 1px var(--pf-border)',
          }}
          title="Pick a custom accent"
        >
          <input
            type="color"
            value={appearance.customAccent || theme.accent}
            onChange={(event) => updateAppearance({ customAccent: event.target.value })}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            aria-label="Custom accent colour"
          />
        </label>
      </div>
      {appearance.customAccent ? (
        <button
          type="button"
          onClick={() => updateAppearance({ customAccent: '' })}
          className="text-[10.5px] hover:underline"
          style={{ color: tok.accent }}
        >
          Use the palette accent
        </button>
      ) : null}
    </div>
  );
}

export function BackgroundPicker({ compact = false }) {
  const { appearance, updateAppearance, toast } = usePaneFlow();
  const fileRef = useRef(null);
  const [urlInput, setUrlInput] = useState(appearance.bgImageUrl || '');
  const [busy, setBusy] = useState(false);

  const applyPreset = (presetId) => {
    updateAppearance({ bgPresetId: presetId, bgImageUrl: '' });
    setUrlInput('');
  };

  const clear = () => {
    updateAppearance({ bgPresetId: '', bgImageUrl: '' });
    setUrlInput('');
  };

  const onFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast('That file is not an image', { kind: 'error' });
      return;
    }
    setBusy(true);
    try {
      const dataUrl = await optimiseImage(file);
      updateAppearance({ bgImageUrl: dataUrl, bgOpacity: Math.max(appearance.bgOpacity, 55) });
      setUrlInput('');
      toast('Background updated');
    } catch {
      toast('Could not read that image', { kind: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const applyUrl = () => {
    const value = urlInput.trim();
    if (!value) return;
    if (!/^(https?:|data:image\/)/i.test(value)) {
      toast('Enter an https:// image URL', { kind: 'error' });
      return;
    }
    updateAppearance({ bgImageUrl: value });
    toast('Background updated');
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <SectionLabel>Background</SectionLabel>
        <button type="button" onClick={clear} className="text-[10.5px] hover:underline" style={{ color: tok.muted }}>
          Clear
        </button>
      </div>

      <div className={cx('grid gap-1.5', compact ? 'grid-cols-3' : 'grid-cols-3 sm:grid-cols-6')}>
        {BG_PRESETS.map((preset) => {
          const active = !appearance.bgImageUrl && appearance.bgPresetId === preset.id;
          const style =
            preset.type === 'css'
              ? { backgroundImage: preset.value }
              : { backgroundImage: `url("${preset.value}")`, backgroundSize: 'cover', backgroundPosition: 'center' };
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className={cx('rounded-lg transition-transform hover:scale-[1.03]', compact ? 'h-11' : 'h-14')}
              style={{ ...style, border: `2px solid ${active ? tok.accent : tok.border}` }}
              title={preset.label}
              aria-label={preset.label}
            />
          );
        })}
      </div>

      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />

      <div className="flex gap-1.5">
        <Button
          variant="accent"
          size={compact ? 'sm' : 'md'}
          icon={busy ? undefined : Upload}
          disabled={busy}
          onClick={() => fileRef.current?.click()}
        >
          {busy ? 'Optimising…' : 'Upload'}
        </Button>
        <Field
          value={urlInput}
          onChange={(event) => setUrlInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              applyUrl();
            }
          }}
          onBlur={() => {
            if (urlInput.trim() && urlInput.trim() !== appearance.bgImageUrl) applyUrl();
          }}
          placeholder="Paste an image URL…"
          className={compact ? 'py-1.5 text-[11px]' : ''}
        />
      </div>

      <div className="flex items-center gap-1">
        {['cover', 'contain', 'tile'].map((fit) => (
          <button
            key={fit}
            type="button"
            onClick={() => updateAppearance({ bgFit: fit })}
            className="flex-1 rounded-lg py-1 text-[10.5px] font-medium capitalize transition-colors"
            style={{
              backgroundColor: appearance.bgFit === fit ? tok.accentSoft : 'transparent',
              color: appearance.bgFit === fit ? tok.accent : tok.muted,
              border: `1px solid ${appearance.bgFit === fit ? tok.accent : tok.border}`,
            }}
          >
            {fit}
          </button>
        ))}
      </div>
    </div>
  );
}

export function AppearanceSliders({ compact = false, includeAngle = true }) {
  const { appearance, updateAppearance } = usePaneFlow();

  return (
    <div className={cx('grid gap-3', compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2')}>
      <SliderRow
        label="Background opacity"
        value={appearance.bgOpacity}
        min={0}
        max={100}
        unit="%"
        onChange={(value) => updateAppearance({ bgOpacity: value })}
      />
      <SliderRow
        label="Background blur"
        value={appearance.bgBlur}
        min={0}
        max={24}
        unit="px"
        onChange={(value) => updateAppearance({ bgBlur: value })}
      />
      <SliderRow
        label="Panel glass opacity"
        value={appearance.surfaceOpacity}
        min={40}
        max={100}
        unit="%"
        onChange={(value) => updateAppearance({ surfaceOpacity: value })}
      />
      <SliderRow
        label="Panel backdrop blur"
        value={appearance.surfaceBlur}
        min={0}
        max={24}
        unit="px"
        onChange={(value) => updateAppearance({ surfaceBlur: value })}
      />
      {includeAngle ? (
        <SliderRow
          label="Workspace bar chamfer"
          value={appearance.workspaceAngle}
          min={0}
          max={24}
          unit="px"
          onChange={(value) => updateAppearance({ workspaceAngle: value })}
          hint="Cuts the top-right corner of workspace bars. 0 turns the chamfer off."
        />
      ) : null}
    </div>
  );
}

export function AppearanceControls({ compact = false, sections = ['mode', 'themes', 'accent', 'background', 'sliders'] }) {
  const { appearance, setThemeMode } = usePaneFlow();
  const has = (name) => sections.includes(name);

  return (
    <div className={cx('space-y-4', compact && 'space-y-3.5')}>
      {has('mode') ? (
        <div className="space-y-1.5">
          <SectionLabel>Mode</SectionLabel>
          <Segmented
            size={compact ? 'sm' : 'md'}
            value={appearance.themeMode}
            onChange={setThemeMode}
            options={[
              { id: 'system', label: 'System', icon: Laptop },
              { id: 'light', label: 'Light', icon: Sun },
              { id: 'dark', label: 'Dark', icon: Moon },
            ]}
          />
        </div>
      ) : null}

      {has('themes') ? (
        <div className="space-y-1.5">
          <SectionLabel>Colour themes · {THEME_LIST.length}</SectionLabel>
          <ThemeGrid columns={compact ? 2 : 3} />
        </div>
      ) : null}

      {has('accent') ? (
        <div className="space-y-1.5">
          <SectionLabel>Accent colour</SectionLabel>
          <AccentPicker />
        </div>
      ) : null}

      {has('background') ? <BackgroundPicker compact={compact} /> : null}

      {has('sliders') ? (
        <div className="space-y-3 pt-1">
          <AppearanceSliders compact={compact} />
        </div>
      ) : null}
    </div>
  );
}

// ------------------------------------------------------------------- drawer
export function AppearanceDrawer({ open, onClose }) {
  const { resetAppearance } = usePaneFlow();
  if (!open) return null;

  return (
    <aside
      className="pf-slide-in fixed bottom-3 right-3 top-3 z-40 flex w-[330px] max-w-[92vw] flex-col overflow-hidden rounded-2xl"
      style={{
        backgroundColor: 'rgba(var(--pf-sidebar-rgb), 0.94)',
        backdropFilter: 'blur(22px)',
        WebkitBackdropFilter: 'blur(22px)',
        border: `1px solid ${tok.borderStrong}`,
        boxShadow: 'var(--pf-shadow-dialog)',
      }}
    >
      <div className="flex shrink-0 items-center justify-between px-4 py-3" style={{ borderBottom: `1px solid ${tok.border}` }}>
        <div className="flex items-center gap-2">
          <Palette size={15} style={{ color: tok.accent }} />
          <span className="text-[13px] font-semibold" style={{ color: tok.text }}>
            Live appearance
          </span>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="xs" icon={RotateCcw} onClick={resetAppearance}>
            Reset
          </Button>
          <IconButton icon={X} label="Close appearance" size={15} onClick={onClose} />
        </div>
      </div>

      <div className="pf-scroll flex-1 overflow-y-auto p-4">
        <AppearanceControls compact />
      </div>
    </aside>
  );
}
