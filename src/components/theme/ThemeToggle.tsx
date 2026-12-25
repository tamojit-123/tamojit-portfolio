'use client';

import { FaBolt, FaLeaf } from 'react-icons/fa';
import { useThemeStore } from '@/stores/useThemeStore';

interface ThemeToggleProps {
  className?: string;
}

export default function ThemeToggle({ className = '' }: ThemeToggleProps) {
  const theme = useThemeStore((state) => state.theme);
  const isTransitioning = useThemeStore((state) => state.isTransitioning);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);

  const isNature = theme === 'nature';
  const nextLabel = isNature ? 'Tron' : 'Nature';

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (useThemeStore.getState().originResolver) {
      // Inside /world, let the store project the player's 3D position as wipe origin
      toggleTheme();
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    toggleTheme({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isTransitioning}
      aria-label={`Switch to ${nextLabel} theme`}
      aria-pressed={isNature}
      title={`Switch to ${nextLabel} theme (T)`}
      className={`inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-primary)] backdrop-blur-lg transition-all hover:border-[var(--line-strong)] disabled:cursor-wait disabled:opacity-70 ${className}`}
    >
      {isNature ? (
        <>
          <FaLeaf className="text-sm text-[var(--accent-cyan)]" aria-hidden="true" />
          <span>Nature</span>
        </>
      ) : (
        <>
          <FaBolt className="text-sm text-[var(--accent-cyan)]" aria-hidden="true" />
          <span>Tron</span>
        </>
      )}
    </button>
  );
}
