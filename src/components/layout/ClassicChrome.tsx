'use client';

import { usePathname } from 'next/navigation';
import GlobalBackgroundWrapper from '@/components/layout/GlobalBackgroundWrapper';
import SmoothScrollProvider from '@/components/providers/SmoothScrollProvider';

export default function ClassicChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isWorldRoute = pathname === '/world' || pathname.startsWith('/world/');

  if (isWorldRoute) {
    return <>{children}</>;
  }

  return (
    <SmoothScrollProvider>
      <GlobalBackgroundWrapper />
      {children}
    </SmoothScrollProvider>
  );
}
