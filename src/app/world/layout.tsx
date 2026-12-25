import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Interactive 3D World | Tamojit Das',
  description:
    'Explore Tamojit Das’s portfolio in an interactive Nature vs Tron 3D world with live theme switching, Rapier physics, and ambient audio.',
  openGraph: {
    title: 'Interactive 3D World | Tamojit Das',
    description:
      'Drive through Nature or Tron mode to explore Tamojit Das’s experience, projects, skills, and education.',
    type: 'website',
  },
};

export default function WorldLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
