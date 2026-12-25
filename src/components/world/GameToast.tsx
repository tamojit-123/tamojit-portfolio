'use client';

import { useEffect } from 'react';
import { useGameStore } from '@/stores/useGameStore';

export default function GameToast() {
  const toast = useGameStore((state) => state.toast);
  const clearToast = useGameStore((state) => state.clearToast);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(clearToast, 3200);
    return () => window.clearTimeout(timer);
  }, [toast, clearToast]);

  if (!toast) return null;

  return (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed left-1/2 top-20 z-30 -translate-x-1/2"
    >
      <div className="panel-soft border border-[var(--accent-cyan)]/60 px-5 py-2.5 text-center shadow-lg backdrop-blur-xl">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-cyan)]">
          {toast.title}
        </p>
        {toast.subtitle && (
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{toast.subtitle}</p>
        )}
      </div>
    </div>
  );
}
