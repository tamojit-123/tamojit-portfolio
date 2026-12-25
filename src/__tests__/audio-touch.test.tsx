import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import TouchControls from '@/components/world/TouchControls';
import { useWorldStore } from '@/stores/useWorldStore';

describe('sound toggle & TouchControls', () => {
  beforeEach(() => {
    useWorldStore.getState().resetWorld();
  });

  it('toggles soundEnabled state cleanly', () => {
    expect(useWorldStore.getState().soundEnabled).toBe(false);
    useWorldStore.getState().toggleSound();
    expect(useWorldStore.getState().soundEnabled).toBe(true);
    useWorldStore.getState().toggleSound();
    expect(useWorldStore.getState().soundEnabled).toBe(false);
  });

  it('updates and resets mobileInput on pointer down/up', () => {
    render(<TouchControls />);

    const forwardBtn = screen.getByRole('button', { name: /drive forward/i });
    fireEvent.pointerDown(forwardBtn);
    expect(useWorldStore.getState().mobileInput.forward).toBe(1);
    fireEvent.pointerUp(forwardBtn);
    expect(useWorldStore.getState().mobileInput.forward).toBe(0);

    const leftBtn = screen.getByRole('button', { name: /steer left/i });
    fireEvent.pointerDown(leftBtn);
    expect(useWorldStore.getState().mobileInput.turn).toBe(1);
    fireEvent.pointerCancel(leftBtn);
    expect(useWorldStore.getState().mobileInput.turn).toBe(0);
  });
});
