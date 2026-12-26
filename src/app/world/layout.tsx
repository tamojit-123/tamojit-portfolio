import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Interactive 3D World | Tamojit Das',
  description:
    'Explore Tamojit Das’s portfolio in an interactive low-poly Nature 3D open world with Rapier physics, mini-games, and ambient audio.',
  openGraph: {
    title: 'Interactive 3D World | Tamojit Das',
    description:
      'Drive through The Forgotten Valley to explore Tamojit Das’s experience, projects, skills, and education.',
    type: 'website',
  },
};

export default function WorldLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
