'use client';

import { FaArrowDown, FaArrowLeft, FaArrowRight, FaArrowUp } from 'react-icons/fa';
import { useWorldStore } from '@/stores/useWorldStore';

export default function TouchControls() {
  const setMobileInput = useWorldStore((state) => state.setMobileInput);

  const bindButton = (key: 'forward' | 'turn', value: number) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setMobileInput({ [key]: value });
    },
    onPointerUp: () => setMobileInput({ [key]: 0 }),
    onPointerCancel: () => setMobileInput({ [key]: 0 }),
    onPointerLeave: () => setMobileInput({ [key]: 0 }),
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
          {...bindButton('turn', 1)}
        >
          <FaArrowLeft aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Steer right"
          className={btnClass}
          {...bindButton('turn', -1)}
        >
          <FaArrowRight aria-hidden="true" />
        </button>
      </div>

      {/* Forward / Reverse throttle */}
      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          aria-label="Drive forward"
          className={btnClass}
          {...bindButton('forward', 1)}
        >
          <FaArrowUp aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Reverse"
          className={btnClass}
          {...bindButton('forward', -1)}
        >
          <FaArrowDown aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
