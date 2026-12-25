import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import PortfolioPanel from '@/components/world/PortfolioPanel';
import WorldHUD from '@/components/world/WorldHUD';
import { WORLD_HALF_SIZE } from '@/components/world/Terrain';
import { WORLD_ZONES } from '@/components/world/worldZones';
import { useThemeStore } from '@/stores/useThemeStore';
import { useWorldStore } from '@/stores/useWorldStore';

describe('worldZones', () => {
  it('defines 6 unique zones inside the world bounds', () => {
    expect(WORLD_ZONES).toHaveLength(6);
    const ids = new Set(WORLD_ZONES.map((z) => z.id));
    expect(ids.size).toBe(6);

    for (const zone of WORLD_ZONES) {
      expect(Math.abs(zone.position[0])).toBeLessThan(WORLD_HALF_SIZE - zone.radius);
      expect(Math.abs(zone.position[1])).toBeLessThan(WORLD_HALF_SIZE - zone.radius);
    }
  });
});

describe('PortfolioPanel', () => {
  beforeEach(() => {
    useWorldStore.getState().resetWorld();
    useThemeStore.setState({ theme: 'tron', isTransitioning: false, targetTheme: null });
  });

  it('renders project data and remains open across theme switches', () => {
    useWorldStore.getState().setOpenPanel('projects');
    const { rerender } = render(<PortfolioPanel />);

    expect(screen.getByRole('dialog', { name: /selected projects/i })).toBeInTheDocument();
    expect(screen.getByText('Project Context Map MCP')).toBeInTheDocument();

    // Simulate theme switch completing — openPanel must remain open
    useThemeStore.setState({ theme: 'nature' });
    rerender(<PortfolioPanel />);
    expect(screen.getByRole('dialog', { name: /selected projects/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /close panel/i }));
    expect(useWorldStore.getState().openPanel).toBeNull();
  });

  it('opens the active zone panel when pressing E even if a button is focused', () => {
    useWorldStore.getState().setIntroActive(false);
    useWorldStore.getState().setActiveZone('about');
    render(<WorldHUD readout={{ x: 0, z: -68, headingDeg: 0, speed: 0 }} />);

    const promptBtn = screen.getByRole('button', { name: /press e · explore about me/i });
    promptBtn.focus();
    fireEvent.keyDown(promptBtn, { key: 'e', code: 'KeyE' });

    expect(useWorldStore.getState().openPanel).toBe('about');
  });
});
