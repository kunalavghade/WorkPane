import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, Undo2, X, XCircle } from 'lucide-react';

import { usePaneFlow } from '../state/PaneFlowProvider';
import { Button, Modal, tok } from './primitives';

// ---------------------------------------------------------------- confirm
const ConfirmContext = createContext(null);

/**
 * Promise-based confirmation. Destructive actions (closing many tabs, deleting
 * a workspace) route through here so the user always gets one clear question
 * instead of a silent action.
 */
export function ConfirmProvider({ children }) {
  const [request, setRequest] = useState(null);
  const resolverRef = useRef(null);

  const settle = useCallback((result) => {
    setRequest(null);
    const resolve = resolverRef.current;
    resolverRef.current = null;
    if (resolve) resolve(result);
  }, []);

  const confirm = useCallback((options) => {
    const config = typeof options === 'string' ? { message: options } : options || {};
    setRequest({
      title: config.title || 'Are you sure?',
      message: config.message || '',
      confirmLabel: config.confirmLabel || 'Confirm',
      cancelLabel: config.cancelLabel || 'Cancel',
      tone: config.tone || 'default',
      details: config.details || null,
    });
    return new Promise((resolve) => {
      resolverRef.current = resolve;
    });
  }, []);

  const value = useMemo(() => ({ confirm }), [confirm]);

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      <Modal open={Boolean(request)} onClose={() => settle(false)} width={400}>
        {request ? (
          <div className="p-5">
            <div className="flex items-start gap-3">
              <span
                className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                style={{
                  backgroundColor:
                    request.tone === 'danger' ? 'rgba(244,63,94,0.14)' : 'var(--pf-accent-soft)',
                  color: request.tone === 'danger' ? '#FB7185' : tok.accent,
                }}
              >
                <AlertTriangle size={16} />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-[14px] font-semibold" style={{ color: tok.text }}>
                  {request.title}
                </h2>
                {request.message ? (
                  <p className="mt-1 text-[12px] leading-relaxed" style={{ color: tok.dim }}>
                    {request.message}
                  </p>
                ) : null}
                {request.details ? (
                  <p className="mt-2 rounded-lg px-2 py-1.5 text-[11px] leading-relaxed" style={{ backgroundColor: tok.hover, color: tok.muted }}>
                    {request.details}
                  </p>
                ) : null}
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => settle(false)}>
                {request.cancelLabel}
              </Button>
              {/* Focus lands on Cancel via Modal, so a stray Enter never closes tabs. */}
              <Button variant={request.tone === 'danger' ? 'danger' : 'accent'} onClick={() => settle(true)}>
                {request.confirmLabel}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const context = useContext(ConfirmContext);
  if (!context) throw new Error('useConfirm must be used inside <ConfirmProvider>');
  return context.confirm;
}

// ---------------------------------------------------------------- toasts
const TOAST_ICONS = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
  warn: AlertTriangle,
};

export function ToastViewport() {
  const { toasts, dismissToast } = usePaneFlow();

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-[60] flex flex-col items-center gap-1.5 px-3">
      {toasts.map((toast) => {
        const Icon = TOAST_ICONS[toast.kind] || Info;
        const tint =
          toast.kind === 'error' ? '#FB7185' : toast.kind === 'success' ? '#34D399' : toast.kind === 'warn' ? '#FBBF24' : tok.accent;
        return (
          <div
            key={toast.id}
            className="pf-pop pointer-events-auto flex max-w-[92vw] items-center gap-2 rounded-xl px-3 py-2 text-[11.5px] shadow-lg"
            style={{
              backgroundColor: 'var(--pf-canvas)',
              color: tok.text,
              border: `1px solid ${tok.border}`,
              boxShadow: 'var(--pf-shadow-dialog)',
            }}
          >
            <Icon size={13} style={{ color: tint }} />
            <span className="min-w-0 flex-1 leading-snug">{toast.message}</span>
            {toast.action ? (
              <button
                type="button"
                onClick={() => {
                  dismissToast(toast.id);
                  toast.action.onClick();
                }}
                className="ml-1 inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold"
                style={{ backgroundColor: tok.accentSoft, color: tok.accent }}
              >
                <Undo2 size={10} />
                {toast.action.label}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="shrink-0 rounded p-0.5"
              style={{ color: tok.muted }}
              aria-label="Dismiss"
            >
              <X size={11} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
