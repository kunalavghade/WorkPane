import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { X, Check, ChevronRight } from 'lucide-react';

export const cx = clsx;

/** Theme token shortcuts — every colour in the UI resolves through these. */
export const tok = {
  text: 'var(--pf-text)',
  dim: 'var(--pf-text-secondary)',
  muted: 'var(--pf-text-muted)',
  accent: 'var(--pf-accent)',
  accentSoft: 'var(--pf-accent-soft)',
  accentInk: 'var(--pf-accent-ink)',
  accentText: 'var(--pf-accent-text)',
  border: 'var(--pf-border)',
  borderStrong: 'var(--pf-border-strong)',
  hover: 'var(--pf-hover)',
  canvas: 'var(--pf-canvas)',
};

export const ELEVATED_BG = 'rgba(var(--pf-elevated-rgb), var(--pf-elevated-alpha))';
export const WINDOW_BG = 'rgba(var(--pf-window-rgb), var(--pf-window-alpha))';
export const PANEL_BG = 'rgba(var(--pf-sidebar-rgb), var(--pf-surface-alpha))';

/**
 * Selected pill / tab: a soft accent wash with a hairline ring and readable
 * accent ink, so navigation never competes with the primary action button.
 */
export const ACTIVE_PILL_STYLE = {
  backgroundColor: tok.accentSoft,
  color: tok.accentInk,
  boxShadow: 'inset 0 0 0 1px color-mix(in srgb, var(--pf-accent) 32%, transparent)',
};

// ---------------------------------------------------------------- buttons
const BUTTON_SIZES = {
  xs: 'px-2 py-1 text-[10.5px] gap-1 rounded-md',
  sm: 'px-2.5 py-1 text-[11.5px] gap-1.5 rounded-lg',
  md: 'px-3 py-1.5 text-[12px] gap-1.5 rounded-lg',
  lg: 'px-3.5 py-2 text-[12.5px] gap-2 rounded-xl',
};

export function Button({
  variant = 'outline',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  className,
  style,
  children,
  ...rest
}) {
  const base =
    'inline-flex items-center justify-center font-medium transition-all select-none disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap';

  const variants = {
    accent: 'pf-btn-accent',
    outline: 'pf-hover',
    ghost: 'hover:bg-[var(--pf-hover)]',
    subtle: 'hover:opacity-85',
    danger: '',
  };

  const variantStyle =
    variant === 'accent'
      ? {}
      : variant === 'danger'
        ? { backgroundColor: 'rgba(244,63,94,0.14)', color: '#FB7185', border: '1px solid rgba(244,63,94,0.3)' }
        : variant === 'outline'
          ? { backgroundColor: ELEVATED_BG, color: tok.text, border: `1px solid ${tok.border}` }
          : { color: variant === 'ghost' ? tok.dim : tok.text };

  return (
    <button
      type="button"
      className={cx(base, BUTTON_SIZES[size], variants[variant], className)}
      style={{ ...variantStyle, ...style }}
      {...rest}
    >
      {Icon ? <Icon size={size === 'lg' ? 14 : 13} strokeWidth={2} /> : null}
      {children}
      {IconRight ? <IconRight size={13} /> : null}
    </button>
  );
}

export function IconButton({ icon: Icon, label, active, className, style, size = 15, tone, ...rest }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={cx(
        'inline-flex items-center justify-center rounded-lg transition-colors disabled:opacity-35 disabled:pointer-events-none hover:bg-[var(--pf-hover)]',
        className
      )}
      style={{ padding: 6, color: tone || (active ? tok.accent : tok.muted), ...style }}
      {...rest}
    >
      <Icon size={size} />
    </button>
  );
}

// ---------------------------------------------------------------- surfaces
export function Panel({ as: Tag = 'div', className, children, style, ...rest }) {
  return (
    <Tag
      className={cx('rounded-2xl pf-panel', className)}
      style={{ border: `1px solid ${tok.border}`, ...style }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export function Elevated({ as: Tag = 'div', className, children, style, ...rest }) {
  return (
    <Tag
      className={cx('rounded-xl', className)}
      style={{ backgroundColor: ELEVATED_BG, border: `1px solid ${tok.border}`, ...style }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export function SectionLabel({ children, className, style }) {
  return (
    <div
      className={cx('text-[10px] font-semibold uppercase tracking-[0.12em]', className)}
      style={{ color: tok.muted, ...style }}
    >
      {children}
    </div>
  );
}

export function Divider({ className }) {
  return <div className={cx('h-px w-full', className)} style={{ backgroundColor: tok.border }} />;
}

export function Kbd({ children }) {
  return (
    <kbd
      className="rounded px-1.5 py-0.5 text-[10px] font-medium tabular-nums"
      style={{ backgroundColor: tok.hover, color: tok.muted }}
    >
      {children}
    </kbd>
  );
}

// ---------------------------------------------------------------- controls
export function SliderRow({ label, value, min, max, step = 1, unit = '', onChange, hint }) {
  return (
    <label className="block space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-[11.5px]">
        <span style={{ color: tok.dim }}>{label}</span>
        <span className="font-semibold tabular-nums" style={{ color: tok.text }}>
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        className="pf-range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      {hint ? (
        <span className="block text-[10px]" style={{ color: tok.muted }}>
          {hint}
        </span>
      ) : null}
    </label>
  );
}

export function Toggle({ checked, onChange, label, description }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-[var(--pf-hover)]"
    >
      <span className="min-w-0">
        <span className="block text-[12.5px] font-medium" style={{ color: tok.text }}>
          {label}
        </span>
        {description ? (
          <span className="mt-0.5 block text-[11px] leading-snug" style={{ color: tok.muted }}>
            {description}
          </span>
        ) : null}
      </span>
      <span
        className="relative inline-flex h-[18px] w-[32px] shrink-0 items-center rounded-full transition-colors"
        style={{ backgroundColor: checked ? tok.accent : tok.borderStrong }}
      >
        <span
          className="absolute h-[14px] w-[14px] rounded-full bg-white shadow-sm transition-all"
          style={{ left: checked ? 16 : 2 }}
        />
      </span>
    </button>
  );
}

export function Segmented({ options, value, onChange, size = 'md', className }) {
  return (
    <div
      className={cx('flex items-center gap-0.5 rounded-xl p-0.5', className)}
      style={{ backgroundColor: ELEVATED_BG, border: `1px solid ${tok.border}` }}
    >
      {options.map((option) => {
        const active = value === option.id;
        const Icon = option.icon;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id)}
            className={cx(
              'inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg font-medium transition-all',
              size === 'sm' ? 'px-2 py-1 text-[10.5px]' : 'px-3 py-1.5 text-[12px]'
            )}
            style={active ? ACTIVE_PILL_STYLE : { color: tok.dim }}
          >
            {Icon ? <Icon size={size === 'sm' ? 11 : 13} /> : null}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function Field({ value, onChange, placeholder, onKeyDown, className, type = 'text', ...rest }) {
  return (
    <input
      type={type}
      value={value}
      onChange={onChange}
      onKeyDown={onKeyDown}
      placeholder={placeholder}
      className={cx(
        'min-w-0 flex-1 rounded-xl px-3 py-2 text-[12.5px] outline-none transition-colors focus:border-[var(--pf-accent)]',
        className
      )}
      style={{ backgroundColor: tok.canvas, color: tok.text, border: `1px solid ${tok.border}` }}
      {...rest}
    />
  );
}

// ---------------------------------------------------------------- favicon
export function Favicon({ src, name, url, size = 16, className }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);

  const label = (name || url || '?').trim().charAt(0).toUpperCase() || '?';

  if (!src || failed) {
    return (
      <span
        className={cx('inline-flex shrink-0 items-center justify-center rounded-[4px] font-semibold', className)}
        style={{
          width: size,
          height: size,
          fontSize: Math.max(8, Math.round(size * 0.55)),
          backgroundColor: tok.hover,
          color: tok.muted,
        }}
      >
        {label}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={cx('shrink-0 rounded-[3px] object-contain', className)}
      style={{ width: size, height: size }}
    />
  );
}

// ---------------------------------------------------------------- modal
export function Modal({ open, onClose, children, width = 440, labelledBy }) {
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useLayoutEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      const node = ref.current?.querySelector('input, button, [tabindex]');
      node?.focus?.();
    }, 30);
    return () => clearTimeout(timer);
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="pf-fade-in fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]"
      style={{ backgroundColor: 'var(--pf-backdrop)', backdropFilter: 'blur(3px)' }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className="pf-pop w-full overflow-hidden rounded-2xl"
        style={{ maxWidth: width, backgroundColor: tok.canvas, boxShadow: 'var(--pf-shadow-dialog)' }}
      >
        {children}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- dropdown
/**
 * Menus render in a portal with fixed positioning so they are never clipped by
 * the chamfered workspace bars, rounded panels or scroll containers they sit in.
 */
export function DropdownMenu({ trigger, items, align = 'end', width = 196 }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const anchorRef = useRef(null);
  const menuRef = useRef(null);

  const place = useCallback(() => {
    const rect = anchorRef.current?.getBoundingClientRect();
    if (!rect) return;
    const margin = 8;
    const gap = 4;
    const measured = menuRef.current?.offsetHeight || 0;
    const estimated = Math.min(340, items.length * 31 + 14);
    const menuHeight = measured || estimated;
    let left = align === 'end' ? rect.right - width : rect.left;
    left = Math.min(window.innerWidth - width - margin, Math.max(margin, left));
    let top = rect.bottom + gap;
    if (top + menuHeight > window.innerHeight - margin && rect.top - gap - menuHeight > margin) {
      top = rect.top - gap - menuHeight;
    }
    top = Math.max(margin, Math.min(top, window.innerHeight - margin - Math.min(menuHeight, 200)));
    setPos({ left, top, maxHeight: Math.max(140, window.innerHeight - top - margin) });
  }, [align, items.length, width]);

  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return undefined;
    }
    place();
    const raf = requestAnimationFrame(place);

    const onDown = (event) => {
      if (anchorRef.current?.contains(event.target)) return;
      if (menuRef.current?.contains(event.target)) return;
      setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
      }
    };
    const onViewportChange = () => place();

    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [open, place]);

  return (
    <span className="relative inline-flex" ref={anchorRef}>
      {trigger({ open, toggle: () => setOpen((value) => !value) })}
      {open && pos
        ? createPortal(
            <div
              ref={menuRef}
              role="menu"
              data-pf-menu="true"
              className="pf-pop pf-scroll fixed z-[70] overflow-y-auto rounded-xl py-1"
              style={{
                left: pos.left,
                top: pos.top,
                width,
                maxHeight: pos.maxHeight,
                backgroundColor: tok.canvas,
                boxShadow: 'var(--pf-shadow-dialog)',
              }}
            >
              {items.map((item, index) =>
                item.separator ? (
                  <div key={`sep-${index}`} className="my-1 h-px" style={{ backgroundColor: tok.border }} />
                ) : (
                  <button
                    key={item.id}
                    type="button"
                    role="menuitem"
                    disabled={item.disabled}
                    onClick={() => {
                      setOpen(false);
                      item.onClick?.();
                    }}
                    className="flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-[12px] transition-colors hover:bg-[var(--pf-hover)] disabled:opacity-35"
                    style={{ color: item.danger ? '#FB7185' : tok.text }}
                  >
                    {item.icon ? <item.icon size={13} style={{ color: item.danger ? '#FB7185' : tok.muted }} /> : null}
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {item.checked ? <Check size={12} style={{ color: tok.accent }} /> : null}
                    {item.hint ? (
                      <span className="text-[10px]" style={{ color: tok.muted }}>
                        {item.hint}
                      </span>
                    ) : null}
                  </button>
                )
              )}
            </div>,
            document.body
          )
        : null}
    </span>
  );
}

// ---------------------------------------------------------------- misc
export function EmptyState({ icon: Icon, title, message, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center">
      {Icon ? (
        <span
          className="mb-1 inline-flex h-10 w-10 items-center justify-center rounded-xl"
          style={{ backgroundColor: tok.hover, color: tok.muted }}
        >
          <Icon size={18} />
        </span>
      ) : null}
      <div className="text-[13px] font-semibold" style={{ color: tok.text }}>
        {title}
      </div>
      {message ? (
        <div className="max-w-[280px] text-[11.5px] leading-relaxed" style={{ color: tok.muted }}>
          {message}
        </div>
      ) : null}
      {action}
    </div>
  );
}

export function Chip({ children, color, className }) {
  return (
    <span
      className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium', className)}
      style={{
        backgroundColor: color ? `${color}22` : tok.hover,
        color: color || tok.muted,
        border: `1px solid ${color ? `${color}33` : tok.border}`,
      }}
    >
      {children}
    </span>
  );
}

export function Spinner({ size = 16 }) {
  return (
    <span
      className="inline-block animate-spin rounded-full border-2 border-t-transparent"
      style={{ width: size, height: size, borderColor: tok.borderStrong, borderTopColor: tok.accent }}
    />
  );
}

export function Disclosure({ title, subtitle, defaultOpen = false, children, right }) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((value) => !value)}
          className="flex flex-1 items-center gap-2 rounded-lg px-1 py-1.5 text-left transition-colors hover:bg-[var(--pf-hover)]"
        >
          <ChevronRight
            size={13}
            style={{ color: tok.muted, transform: open ? 'rotate(90deg)' : 'none', transition: 'transform .15s ease' }}
          />
          <span className="text-[12.5px] font-medium" style={{ color: tok.text }}>
            {title}
          </span>
          {subtitle ? (
            <span className="truncate text-[11px]" style={{ color: tok.muted }}>
              {subtitle}
            </span>
          ) : null}
        </button>
        {right}
      </div>
      {open ? (
        <div id={id} className="pf-fade-in pl-6 pt-1">
          {children}
        </div>
      ) : null}
    </div>
  );
}

export function CloseX({ onClick, label = 'Close' }) {
  return <IconButton icon={X} label={label} onClick={onClick} size={15} />;
}
