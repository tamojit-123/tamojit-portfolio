import { beforeEach, describe, expect, it } from 'vitest';
import { useThemeStore } from '@/stores/useThemeStore';
import { useWorldStore } from '@/stores/useWorldStore';

describe('useWorldStore', () => {
  beforeEach(() => {
    useWorldStore.getState().resetWorld();
    useThemeStore.setState({
      theme: 'tron',
      isTransitioning: false,
      targetTheme: null,
      transitionOrigin: { x: 0, y: 0 },
      originResolver: null,
    });
  });

  it('tracks active zone, open panel, and deduplicates visited zones', () => {
    const store = useWorldStore.getState();
    store.setActiveZone('projects');
    store.setOpenPanel('projects');
    store.markZoneVisited('projects');
    store.markZoneVisited('projects');

    const state = useWorldStore.getState();
    expect(state.activeZone).toBe('projects');
    expect(state.openPanel).toBe('projects');
    expect(state.visitedZones).toEqual(['projects']);
  });

  it('updates and resets mobile input including boost and jump', () => {
    useWorldStore.getState().setMobileInput({ forward: 1, turn: -0.5, boost: true, jump: true });
    expect(useWorldStore.getState().mobileInput).toEqual({
      forward: 1,
      turn: -0.5,
      boost: true,
      jump: true,
    });

    useWorldStore.getState().resetMobileInput();
    expect(useWorldStore.getState().mobileInput).toEqual({
      forward: 0,
      turn: 0,
      boost: false,
      jump: false,
    });
  });

  it('tracks introActive state cleanly', () => {
    expect(useWorldStore.getState().introActive).toBe(false);
    useWorldStore.getState().setIntroActive(true);
    expect(useWorldStore.getState().introActive).toBe(true);
    useWorldStore.getState().setIntroActive(false);
    expect(useWorldStore.getState().introActive).toBe(false);
  });

  it('uses theme originResolver when toggling without explicit click origin', () => {
    useThemeStore.getState().setOriginResolver(() => ({ x: 320, y: 240 }));
    useThemeStore.getState().toggleTheme();

    expect(useThemeStore.getState().isTransitioning).toBe(true);
    expect(useThemeStore.getState().transitionOrigin).toEqual({ x: 320, y: 240 });
  });
});
