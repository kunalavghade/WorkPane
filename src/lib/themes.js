/**
 * Colour system for PaneFlow.
 *
 * Ten curated palettes. Each palette describes the surfaces (as "r, g, b"
 * triplets so opacity can be layered on top), the text ramp and the accent.
 * Everything the UI paints comes from these tokens — no component hardcodes a
 * colour, which is what makes the live theme switcher instant.
 */

export const COLOR_THEMES = {
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian Slate',
    mode: 'dark',
    canvas: '#09090B',
    sidebarBase: '16, 16, 20',
    elevatedBase: '26, 26, 32',
    hover: 'rgba(255,255,255,0.06)',
    border: 'rgba(255,255,255,0.09)',
    borderStrong: 'rgba(255,255,255,0.18)',
    textPrimary: '#F4F4F5',
    textSecondary: '#A1A1AA',
    textMuted: '#71717A',
    accent: '#E4E4E7',
    accentSoft: 'rgba(228,228,231,0.13)',
    accentText: '#09090B',
    windowBase: '14, 14, 18',
    windowBar: 'rgba(255,255,255,0.03)',
    backdrop: 'rgba(9,9,11,0.74)',
    shadowDialog: '0 28px 70px -16px rgba(0,0,0,0.85), 0 0 0 1px rgba(255,255,255,0.14)',
    swatch: ['#09090B', '#1E1E26', '#E4E4E7'],
  },
  arctic: {
    id: 'arctic',
    name: 'Arctic Light',
    mode: 'light',
    canvas: '#F1F5F9',
    sidebarBase: '255, 255, 255',
    elevatedBase: '241, 245, 249',
    hover: 'rgba(15,23,42,0.05)',
    border: 'rgba(15,23,42,0.09)',
    borderStrong: 'rgba(15,23,42,0.18)',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#64748B',
    accent: '#18181B',
    accentSoft: 'rgba(24,24,27,0.08)',
    accentText: '#FAFAFA',
    windowBase: '255, 255, 255',
    windowBar: 'rgba(15,23,42,0.03)',
    backdrop: 'rgba(241,245,249,0.76)',
    shadowDialog: '0 24px 60px -16px rgba(15,23,42,0.18), 0 0 0 1px rgba(15,23,42,0.10)',
    swatch: ['#F1F5F9', '#FFFFFF', '#18181B'],
  },
  indigo: {
    id: 'indigo',
    name: 'Midnight Indigo',
    mode: 'dark',
    canvas: '#0B0D1A',
    sidebarBase: '16, 19, 36',
    elevatedBase: '25, 30, 54',
    hover: 'rgba(129,140,248,0.10)',
    border: 'rgba(199,210,254,0.10)',
    borderStrong: 'rgba(199,210,254,0.22)',
    textPrimary: '#EEF2FF',
    textSecondary: '#C7D2FE',
    textMuted: '#818CF8',
    accent: '#818CF8',
    accentSoft: 'rgba(129,140,248,0.20)',
    accentText: '#0B0D1A',
    windowBase: '13, 16, 30',
    windowBar: 'rgba(199,210,254,0.03)',
    backdrop: 'rgba(11,13,26,0.74)',
    shadowDialog: '0 28px 70px -16px rgba(0,0,0,0.85), 0 0 0 1px rgba(199,210,254,0.16)',
    swatch: ['#0B0D1A', '#191E36', '#818CF8'],
  },
  forest: {
    id: 'forest',
    name: 'Forest Sage',
    mode: 'dark',
    canvas: '#08120E',
    sidebarBase: '13, 28, 22',
    elevatedBase: '20, 41, 33',
    hover: 'rgba(52,211,153,0.09)',
    border: 'rgba(167,243,208,0.10)',
    borderStrong: 'rgba(167,243,208,0.20)',
    textPrimary: '#ECFDF5',
    textSecondary: '#A7F3D0',
    textMuted: '#34D399',
    accent: '#10B981',
    accentSoft: 'rgba(16,185,129,0.20)',
    accentText: '#052E16',
    windowBase: '11, 22, 17',
    windowBar: 'rgba(167,243,208,0.03)',
    backdrop: 'rgba(8,18,14,0.74)',
    shadowDialog: '0 28px 70px -16px rgba(0,0,0,0.85), 0 0 0 1px rgba(167,243,208,0.16)',
    swatch: ['#08120E', '#142921', '#10B981'],
  },
  sand: {
    id: 'sand',
    name: 'Warm Sand',
    mode: 'light',
    canvas: '#F5F0E6',
    sidebarBase: '253, 250, 244',
    elevatedBase: '240, 232, 218',
    hover: 'rgba(120,53,15,0.06)',
    border: 'rgba(120,53,15,0.11)',
    borderStrong: 'rgba(120,53,15,0.22)',
    textPrimary: '#292524',
    textSecondary: '#57534E',
    textMuted: '#78716C',
    accent: '#D97706',
    accentSoft: 'rgba(217,119,6,0.14)',
    accentText: '#FFFFFF',
    windowBase: '255, 252, 247',
    windowBar: 'rgba(120,53,15,0.03)',
    backdrop: 'rgba(245,240,230,0.78)',
    shadowDialog: '0 24px 60px -16px rgba(41,37,36,0.18), 0 0 0 1px rgba(120,53,15,0.12)',
    swatch: ['#F5F0E6', '#FDFAF4', '#D97706'],
  },
  rose: {
    id: 'rose',
    name: 'Graphite Rose',
    mode: 'dark',
    canvas: '#121013',
    sidebarBase: '26, 22, 28',
    elevatedBase: '38, 32, 41',
    hover: 'rgba(244,114,182,0.09)',
    border: 'rgba(255,228,230,0.10)',
    borderStrong: 'rgba(255,228,230,0.20)',
    textPrimary: '#FFF1F2',
    textSecondary: '#FECDD3',
    textMuted: '#FDA4AF',
    accent: '#F43F5E',
    accentSoft: 'rgba(244,63,94,0.18)',
    accentText: '#FFFFFF',
    windowBase: '22, 19, 24',
    windowBar: 'rgba(255,228,230,0.03)',
    backdrop: 'rgba(18,16,19,0.74)',
    shadowDialog: '0 28px 70px -16px rgba(0,0,0,0.85), 0 0 0 1px rgba(255,228,230,0.16)',
    swatch: ['#121013', '#2A222D', '#F43F5E'],
  },
  nordic: {
    id: 'nordic',
    name: 'Nordic Frost',
    mode: 'light',
    canvas: '#EBF1F4',
    sidebarBase: '248, 251, 253',
    elevatedBase: '234, 241, 245',
    hover: 'rgba(15,118,110,0.06)',
    border: 'rgba(15,23,42,0.08)',
    borderStrong: 'rgba(15,23,42,0.16)',
    textPrimary: '#0F1F24',
    textSecondary: '#3E5761',
    textMuted: '#647D87',
    accent: '#0F766E',
    accentSoft: 'rgba(15,118,110,0.12)',
    accentText: '#FFFFFF',
    windowBase: '252, 254, 255',
    windowBar: 'rgba(15,118,110,0.03)',
    backdrop: 'rgba(235,241,244,0.74)',
    shadowDialog: '0 24px 60px -16px rgba(15,31,36,0.18), 0 0 0 1px rgba(15,23,42,0.10)',
    swatch: ['#EBF1F4', '#F8FBFD', '#0F766E'],
  },
  amber: {
    id: 'amber',
    name: 'Cyber Amber',
    mode: 'dark',
    canvas: '#14100C',
    sidebarBase: '28, 22, 16',
    elevatedBase: '42, 33, 24',
    hover: 'rgba(245,158,11,0.09)',
    border: 'rgba(253,230,138,0.10)',
    borderStrong: 'rgba(253,230,138,0.22)',
    textPrimary: '#FFFBEB',
    textSecondary: '#FDE68A',
    textMuted: '#D97706',
    accent: '#F59E0B',
    accentSoft: 'rgba(245,158,11,0.18)',
    accentText: '#1C140A',
    windowBase: '24, 19, 14',
    windowBar: 'rgba(253,230,138,0.03)',
    backdrop: 'rgba(20,16,12,0.74)',
    shadowDialog: '0 28px 70px -16px rgba(0,0,0,0.85), 0 0 0 1px rgba(253,230,138,0.16)',
    swatch: ['#14100C', '#2A2118', '#F59E0B'],
  },
  lavender: {
    id: 'lavender',
    name: 'Lavender Dusk',
    mode: 'dark',
    canvas: '#13101C',
    sidebarBase: '27, 23, 39',
    elevatedBase: '39, 34, 56',
    hover: 'rgba(192,132,252,0.09)',
    border: 'rgba(233,213,255,0.11)',
    borderStrong: 'rgba(233,213,255,0.22)',
    textPrimary: '#FAF5FF',
    textSecondary: '#E9D5FF',
    textMuted: '#C084FC',
    accent: '#A855F7',
    accentSoft: 'rgba(168,85,247,0.20)',
    accentText: '#FFFFFF',
    windowBase: '23, 19, 33',
    windowBar: 'rgba(233,213,255,0.03)',
    backdrop: 'rgba(19,16,28,0.74)',
    shadowDialog: '0 28px 70px -16px rgba(0,0,0,0.85), 0 0 0 1px rgba(233,213,255,0.18)',
    swatch: ['#13101C', '#272238', '#A855F7'],
  },
  oceanic: {
    id: 'oceanic',
    name: 'Oceanic Teal',
    mode: 'dark',
    canvas: '#071418',
    sidebarBase: '12, 30, 36',
    elevatedBase: '18, 43, 52',
    hover: 'rgba(45,212,191,0.09)',
    border: 'rgba(153,246,228,0.11)',
    borderStrong: 'rgba(153,246,228,0.22)',
    textPrimary: '#F0FDFA',
    textSecondary: '#99F6E4',
    textMuted: '#2DD4BF',
    accent: '#06B6D4',
    accentSoft: 'rgba(6,182,212,0.18)',
    accentText: '#042026',
    windowBase: '10, 25, 30',
    windowBar: 'rgba(153,246,228,0.03)',
    backdrop: 'rgba(7,20,24,0.74)',
    shadowDialog: '0 28px 70px -16px rgba(0,0,0,0.85), 0 0 0 1px rgba(153,246,228,0.16)',
    swatch: ['#071418', '#122B34', '#06B6D4'],
  },
};

export const THEME_LIST = Object.values(COLOR_THEMES);

export const ACCENT_PRESETS = [
  { id: 'blue', label: 'Blue', hex: '#3B82F6' },
  { id: 'violet', label: 'Violet', hex: '#8B5CF6' },
  { id: 'indigo', label: 'Indigo', hex: '#6366F1' },
  { id: 'emerald', label: 'Emerald', hex: '#10B981' },
  { id: 'teal', label: 'Teal', hex: '#06B6D4' },
  { id: 'amber', label: 'Amber', hex: '#F59E0B' },
  { id: 'rose', label: 'Rose', hex: '#F43F5E' },
  { id: 'mono', label: 'Mono', hex: '#64748B' },
];

const svgUrl = (svg) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

export const BG_PRESETS = [
  {
    id: 'aurora-mesh',
    label: 'Dark Aurora',
    type: 'css',
    value:
      'radial-gradient(at 15% 20%, rgba(56,189,248,0.42) 0px, transparent 50%), radial-gradient(at 85% 15%, rgba(45,212,191,0.34) 0px, transparent 48%), radial-gradient(at 70% 85%, rgba(16,185,129,0.36) 0px, transparent 52%), radial-gradient(at 20% 85%, rgba(59,130,246,0.32) 0px, transparent 50%)',
  },
  {
    id: 'dusk-horizon',
    label: 'Soft Dawn',
    type: 'css',
    value: 'linear-gradient(135deg, #1E1B4B 0%, #581C87 38%, #BE185D 72%, #EA580C 100%)',
  },
  {
    id: 'misty-peaks',
    label: 'Moody Peaks',
    type: 'url',
    value: svgUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0F172A"/><stop offset="60%" stop-color="#334155"/><stop offset="100%" stop-color="#64748B"/></linearGradient></defs><rect width="1440" height="900" fill="url(#sky)"/><circle cx="1120" cy="210" r="85" fill="#E2E8F0" fill-opacity="0.18"/><path d="M0 620 L240 420 L480 560 L790 310 L1080 510 L1290 390 L1440 500 L1440 900 L0 900 Z" fill="#1E293B" fill-opacity="0.72"/><path d="M0 700 L310 490 L610 640 L940 410 L1240 580 L1440 480 L1440 900 L0 900 Z" fill="#0F172A" fill-opacity="0.88"/><path d="M0 780 Q360 710 720 770 T1440 750 L1440 900 L0 900 Z" fill="#020617" fill-opacity="0.95"/></svg>`
    ),
  },
  {
    id: 'frosted-glass',
    label: 'Frosted Glass',
    type: 'url',
    value: svgUrl(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900"><defs><linearGradient id="fg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#38BDF8"/><stop offset="50%" stop-color="#6366F1"/><stop offset="100%" stop-color="#EC4899"/></linearGradient></defs><rect width="1440" height="900" fill="#0F172A"/><circle cx="380" cy="300" r="320" fill="url(#fg)" fill-opacity="0.45"/><circle cx="1060" cy="600" r="360" fill="#10B981" fill-opacity="0.35"/><rect x="120" y="90" width="520" height="720" rx="48" fill="#FFFFFF" fill-opacity="0.06"/><rect x="700" y="140" width="600" height="620" rx="48" fill="#FFFFFF" fill-opacity="0.05"/></svg>`
    ),
  },
  {
    id: 'forest-canopy',
    label: 'Forest Mist',
    type: 'css',
    value:
      'radial-gradient(circle at 22% 28%, rgba(16,185,129,0.55) 0%, transparent 45%), radial-gradient(circle at 80% 72%, rgba(5,150,105,0.45) 0%, transparent 50%), linear-gradient(160deg, #064E3B 0%, #06281E 60%, #02140F 100%)',
  },
  {
    id: 'warm-studio',
    label: 'Warm Studio',
    type: 'css',
    value:
      'radial-gradient(circle at 80% 20%, rgba(251,146,60,0.42) 0%, transparent 50%), radial-gradient(circle at 18% 82%, rgba(244,63,94,0.32) 0%, transparent 50%), linear-gradient(135deg, #431407 0%, #1C1917 65%, #0C0A09 100%)',
  },
];

export const DEFAULT_APPEARANCE = {
  themeMode: 'system', // 'system' | 'light' | 'dark'
  colorThemeId: 'obsidian',
  customAccent: '',
  surfaceOpacity: 82, // 40 - 100 %
  surfaceBlur: 18, // 0 - 24 px
  workspaceAngle: 14, // 0 - 24 px chamfer
  bgPresetId: 'aurora-mesh',
  bgImageUrl: '',
  bgFit: 'cover', // 'cover' | 'contain' | 'tile'
  bgOpacity: 45, // 0 - 100 %
  bgBlur: 0, // 0 - 24 px
};

export const DEFAULT_BEHAVIOR = {
  autoAssignNewTabs: true,
  compactRows: false,
  showTabCountBadge: true,
};

export const hexToRgba = (hex, alpha) => {
  const clean = String(hex || '').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (full.length !== 6) return `rgba(99,102,241,${alpha})`;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(99,102,241,${alpha})`;
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`;
};

export const clamp = (value, min, max) => Math.min(max, Math.max(min, Number(value) || 0));

/**
 * Resolve the palette that should actually be painted, given the user's mode
 * preference, the chosen palette and the OS setting.
 */
export function resolveThemeId(appearance, systemPrefersDark) {
  const selected = COLOR_THEMES[appearance.colorThemeId] || COLOR_THEMES.obsidian;
  const wantDark =
    appearance.themeMode === 'dark' || (appearance.themeMode === 'system' && systemPrefersDark);

  if (wantDark) return selected.mode === 'dark' ? selected.id : COLOR_THEMES.obsidian.id;
  return selected.mode === 'light' ? selected.id : COLOR_THEMES.arctic.id;
}

/**
 * Keep the palette consistent when the user flips Light/Dark. Switching mode
 * lands on a palette that actually belongs to that mode instead of silently
 * showing a different palette than the one that is ticked.
 */
export function themeIdForMode(mode, currentThemeId) {
  const current = COLOR_THEMES[currentThemeId] || COLOR_THEMES.obsidian;
  if (mode === 'system') return current.id;
  if (mode === 'dark') return current.mode === 'dark' ? current.id : COLOR_THEMES.obsidian.id;
  return current.mode === 'light' ? current.id : COLOR_THEMES.arctic.id;
}

export function resolveTheme(appearance, systemPrefersDark) {
  const base = COLOR_THEMES[resolveThemeId(appearance, systemPrefersDark)] || COLOR_THEMES.obsidian;

  const accent = appearance.customAccent;
  if (!accent) return base;

  return {
    ...base,
    accent,
    accentSoft: hexToRgba(accent, base.mode === 'dark' ? 0.2 : 0.12),
    accentText: base.mode === 'dark' ? '#FFFFFF' : '#FFFFFF',
    swatch: [base.swatch[0], base.swatch[1], accent],
  };
}

export const getChamferClip = (anglePx) => {
  const a = clamp(anglePx, 0, 24);
  if (!a) return 'none';
  // One clean cut on the top-right corner: reads as a workspace tab without
  // clipping the left accent bar or fighting the rounded content inside.
  return `polygon(0 0, calc(100% - ${a}px) 0, 100% ${a}px, 100% 100%, 0 100%)`;
};

/** Turn a palette + appearance into the CSS custom properties the UI reads. */
export function buildThemeVars(theme, appearance) {
  const alpha = clamp(appearance.surfaceOpacity, 40, 100) / 100;
  return {
    '--pf-canvas': theme.canvas,
    '--pf-sidebar-rgb': theme.sidebarBase,
    '--pf-elevated-rgb': theme.elevatedBase,
    '--pf-window-rgb': theme.windowBase,
    '--pf-surface-alpha': alpha.toFixed(3),
    '--pf-elevated-alpha': Math.min(1, alpha + 0.06).toFixed(3),
    '--pf-window-alpha': Math.min(1, alpha + 0.04).toFixed(3),
    '--pf-hover': theme.hover,
    '--pf-border': theme.border,
    '--pf-border-strong': theme.borderStrong,
    '--pf-text': theme.textPrimary,
    '--pf-text-secondary': theme.textSecondary,
    '--pf-text-muted': theme.textMuted,
    '--pf-accent': theme.accent,
    '--pf-accent-soft': theme.accentSoft,
    '--pf-accent-text': theme.accentText,
    // Readable accent-coloured ink on tinted surfaces: lightens in dark themes
    // and deepens in light themes by leaning on the palette's own text colour.
    '--pf-accent-ink': `color-mix(in srgb, ${theme.accent} 62%, ${theme.textPrimary})`,
    '--pf-backdrop': theme.backdrop,
    '--pf-window-bar': theme.windowBar,
    '--pf-shadow-dialog': theme.shadowDialog,
    '--pf-blur': `${clamp(appearance.surfaceBlur, 0, 24)}px`,
    '--pf-chamfer': `${clamp(appearance.workspaceAngle, 0, 24)}px`,
    '--pf-chamfer-clip': getChamferClip(appearance.workspaceAngle),
    '--pf-color-scheme': theme.mode,
  };
}

/** The CSS `background-image` + fitting rules for the active backdrop. */
export function resolveBackdrop(appearance) {
  const fit =
    appearance.bgFit === 'contain'
      ? { backgroundSize: 'contain', backgroundRepeat: 'no-repeat', backgroundPosition: 'center' }
      : appearance.bgFit === 'tile'
        ? { backgroundSize: '280px auto', backgroundRepeat: 'repeat', backgroundPosition: 'top left' }
        : { backgroundSize: 'cover', backgroundRepeat: 'no-repeat', backgroundPosition: 'center' };

  const custom = (appearance.bgImageUrl || '').trim();
  if (custom) return { backgroundImage: `url("${custom}")`, ...fit };

  const preset = BG_PRESETS.find((p) => p.id === appearance.bgPresetId);
  if (!preset) return null;
  if (preset.type === 'url') return { backgroundImage: `url("${preset.value}")`, ...fit };
  return { backgroundImage: preset.value, ...fit };
}
