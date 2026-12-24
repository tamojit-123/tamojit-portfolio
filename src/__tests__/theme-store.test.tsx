import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import ThemeToggle from '@/components/theme/ThemeToggle';
import { THEME_STORAGE_KEY, useThemeStore } from '@/stores/useThemeStore';

describe('useThemeStore', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useThemeStore.setState({
      theme: 'tron',
      hydrated: false,
      isTransitioning: false,
      targetTheme: null,
      transitionOrigin: { x: 0, y: 0 },
    });
  });

  it('hydrates a valid saved theme from localStorage', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'nature');
    useThemeStore.getState().hydrateTheme();
    expect(useThemeStore.getState().theme).toBe('nature');
    expect(useThemeStore.getState().hydrated).toBe(true);
  });

  it('falls back to default theme for invalid localStorage values', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'invalid-theme');
    useThemeStore.getState().hydrateTheme();
    expect(useThemeStore.getState().theme).toBe('tron');
  });

  it('starts a transition on toggleTheme and persists after completeThemeSwap', () => {
    useThemeStore.getState().toggleTheme({ x: 100, y: 200 });
    const transitioning = useThemeStore.getState();
    expect(transitioning.isTransitioning).toBe(true);
    expect(transitioning.targetTheme).toBe('nature');
    expect(transitioning.transitionOrigin).toEqual({ x: 100, y: 200 });

    transitioning.completeThemeSwap();
    expect(useThemeStore.getState().theme).toBe('nature');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('nature');

    useThemeStore.getState().endTransition();
    expect(useThemeStore.getState().isTransitioning).toBe(false);
    expect(useThemeStore.getState().targetTheme).toBeNull();
  });

  it('renders ThemeToggle with accurate aria attributes', () => {
    render(<ThemeToggle />);
    const button = screen.getByRole('button', { name: /switch to nature theme/i });
    expect(button).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(button);
    expect(useThemeStore.getState().isTransitioning).toBe(true);
    expect(useThemeStore.getState().targetTheme).toBe('nature');
  });
});
