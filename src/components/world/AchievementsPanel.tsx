'use client';

import { useEffect } from 'react';
import { FaCheckCircle, FaTimes, FaTrophy } from 'react-icons/fa';
import { ACHIEVEMENTS, useGameStore } from '@/stores/useGameStore';

export default function AchievementsPanel() {
  const open = useGameStore((state) => state.achievementsOpen);
  const unlocked = useGameStore((state) => state.unlockedAchievements);
  const setOpen = useGameStore((state) => state.setAchievementsOpen);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  if (!open) return null;

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Achievements"
        className="panel w-full max-w-md border border-[var(--line-strong)] p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FaTrophy aria-hidden="true" className="text-amber-300" />
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              Achievements ({unlocked.length}/{ACHIEVEMENTS.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close achievements"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--line)] text-[var(--text-secondary)] hover:text-white"
          >
            <FaTimes aria-hidden="true" />
          </button>
        </div>

        <ul className="mt-5 space-y-2.5">
          {ACHIEVEMENTS.map((a) => {
            const done = unlocked.includes(a.id);
            return (
              <li
                key={a.id}
                className={`flex items-start gap-3 rounded-xl border p-3 transition-colors ${
                  done
                    ? 'border-[var(--accent-cyan)]/60 bg-[var(--accent-cyan)]/10'
                    : 'border-[var(--line)] bg-white/3 opacity-70'
                }`}
              >
                <FaCheckCircle
                  aria-hidden="true"
                  className={`mt-0.5 shrink-0 ${
                    done ? 'text-[var(--accent-cyan)]' : 'text-[var(--text-muted)]'
                  }`}
                />
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">{a.title}</p>
                  <p className="text-xs text-[var(--text-secondary)]">{a.description}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
