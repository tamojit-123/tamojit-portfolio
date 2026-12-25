import { getTerrainHeight } from './terrainHeight';

export type WorldZoneId =
  | 'about'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'education'
  | 'contact';

export interface WorldZone {
  id: WorldZoneId;
  label: string;
  shortLabel: string;
  position: [number, number]; // [x, z] on the ground plane
  elevation: number; // terrain y height at zone center
  radius: number;
  natureColor: string;
  tronColor: string;
}

const RAW_ZONES: Array<Omit<WorldZone, 'elevation'>> = [
  {
    id: 'about',
    label: 'About Me',
    shortLabel: 'About',
    position: [0, -68],
    radius: 7.0,
    natureColor: '#fbbf24',
    tronColor: '#00f5ff',
  },
  {
    id: 'experience',
    label: 'Work Experience',
    shortLabel: 'Experience',
    position: [82, -34],
    radius: 7.0,
    natureColor: '#6ee7b7',
    tronColor: '#ff6b1a',
  },
  {
    id: 'projects',
    label: 'Selected Projects',
    shortLabel: 'Projects',
    position: [68, 66],
    radius: 7.0,
    natureColor: '#f59e0b',
    tronColor: '#00f5ff',
  },
  {
    id: 'skills',
    label: 'Technical Skills',
    shortLabel: 'Skills',
    position: [-74, 58],
    radius: 7.0,
    natureColor: '#86efac',
    tronColor: '#bc13fe',
  },
  {
    id: 'education',
    label: 'Education & Certs',
    shortLabel: 'Education',
    position: [-88, -28],
    radius: 7.0,
    natureColor: '#fcd34d',
    tronColor: '#38bdf8',
  },
  {
    id: 'contact',
    label: 'Get In Touch',
    shortLabel: 'Contact',
    position: [12, 102],
    radius: 7.0,
    natureColor: '#a7f3d0',
    tronColor: '#ff4da6',
  },
];

export const WORLD_ZONES: WorldZone[] = RAW_ZONES.map((zone) => ({
  ...zone,
  elevation: getTerrainHeight(zone.position[0], zone.position[1]),
}));

export function isNearAnyZone(x: number, z: number, padding = 4): boolean {
  // Keep central spawn clearing unobstructed
  if (Math.hypot(x, z) < 16) return true;
  for (const zone of WORLD_ZONES) {
    const dist = Math.hypot(x - zone.position[0], z - zone.position[1]);
    if (dist < zone.radius + padding) return true;
  }
  return false;
}
