import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import PortfolioPanel from '@/components/world/PortfolioPanel';
import WorldHUD from '@/components/world/WorldHUD';
import { WORLD_HALF_SIZE } from '@/components/world/Terrain';
import { WORLD_ZONES } from '@/components/world/worldZones';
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
  });

  it('renders project data and closes cleanly', () => {
    useWorldStore.getState().setOpenPanel('projects');
    render(<PortfolioPanel />);

    expect(screen.getByRole('dialog', { name: /selected projects/i })).toBeInTheDocument();
    expect(screen.getByText('Project Context Map MCP')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /close panel/i }));
    expect(useWorldStore.getState().openPanel).toBeNull();
  });

  it('does not render a Press E prompt since entering a zone auto-opens the popup', () => {
    useWorldStore.getState().setIntroActive(false);
    useWorldStore.getState().setActiveZone('about');
    render(<WorldHUD readout={{ x: 0, z: -68, headingDeg: 0, speed: 0 }} />);

    expect(screen.queryByRole('button', { name: /press e/i })).not.toBeInTheDocument();
  });
});
