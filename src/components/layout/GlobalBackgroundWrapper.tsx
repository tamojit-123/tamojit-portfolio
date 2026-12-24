'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

const GlobalBackground = dynamic(() => import('@/components/3d/GlobalBackground'), {
  ssr: false,
  loading: () => <div className="fixed inset-0 -z-50 bg-[var(--bg)]" />
});

export default function GlobalBackgroundWrapper() {
  const [shouldRender, setShouldRender] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer: ReturnType<typeof setTimeout> | undefined;

    const update = () => {
      if (mediaQuery.matches) {
        if (timer) clearTimeout(timer);
        setShouldRender(false);
        return;
      }

      // Delay mounting to ensure FCP happens first
      timer = setTimeout(() => {
        setShouldRender(true);
      }, 100);
    };

    update();
    mediaQuery.addEventListener('change', update);

    return () => {
      if (timer) clearTimeout(timer);
      mediaQuery.removeEventListener('change', update);
    };
  }, []);

  if (!shouldRender) {
    return <div className="fixed inset-0 -z-50 bg-[var(--bg)]" />;
  }

  return <GlobalBackground />;
}
