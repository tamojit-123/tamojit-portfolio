'use client';

import { FaArrowDown, FaArrowLeft, FaArrowRight, FaArrowUp, FaBolt } from 'react-icons/fa';
import { useWorldStore } from '@/stores/useWorldStore';

export default function TouchControls() {
  const setMobileInput = useWorldStore((state) => state.setMobileInput);

  const bindAxis = (key: 'forward' | 'turn', value: number) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setMobileInput({ [key]: value });
      if (useWorldStore.getState().introActive) {
        useWorldStore.getState().setIntroActive(false);
      }
    },
    onPointerUp: () => setMobileInput({ [key]: 0 }),
    onPointerCancel: () => setMobileInput({ [key]: 0 }),
    onPointerLeave: () => setMobileInput({ [key]: 0 }),
  });

  const bindFlag = (key: 'boost' | 'jump') => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setMobileInput({ [key]: true });
    },
    onPointerUp: () => setMobileInput({ [key]: false }),
    onPointerCancel: () => setMobileInput({ [key]: false }),
    onPointerLeave: () => setMobileInput({ [key]: false }),
  });

  const btnClass =
    'flex h-12 w-12 touch-none select-none items-center justify-center rounded-2xl border border-[var(--line)] bg-[var(--surface)] text-[var(--text-primary)] backdrop-blur-lg active:scale-95 active:border-[var(--accent-cyan)]';

  return (
    <div
      aria-label="Touch driving controls"
      className="pointer-events-auto flex items-end justify-between gap-4 lg:hidden"
    >
      {/* Left / Right steering */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Steer left"
          className={btnClass}
          {...bindAxis('turn', 1)}
        >
          <FaArrowLeft aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Steer right"
          className={btnClass}
          {...bindAxis('turn', -1)}
        >
          <FaArrowRight aria-hidden="true" />
        </button>
      </div>

      {/* Boost / Jump / Forward / Reverse */}
      <div className="flex items-end gap-2">
        <div className="flex flex-col gap-2">
          <button
            type="button"
            aria-label="Boost"
            className={`${btnClass} text-[var(--accent-cyan)]`}
            {...bindFlag('boost')}
          >
            <FaBolt aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Jump"
            className={`${btnClass} text-[10px] font-bold uppercase tracking-wider`}
            {...bindFlag('jump')}
          >
            JMP
          </button>
        </div>
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            aria-label="Drive forward"
            className={btnClass}
            {...bindAxis('forward', 1)}
          >
            <FaArrowUp aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Reverse"
            className={btnClass}
            {...bindAxis('forward', -1)}
          >
            <FaArrowDown aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
