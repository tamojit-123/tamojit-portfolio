'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';

const GlobalBackground = dynamic(() => import('@/components/3d/GlobalBackground'), {
  ssr: false,
  loading: () => <div className="fixed inset-0 -z-50 bg-[#050710]" />
});

export default function GlobalBackgroundWrapper() {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    // Delay mounting to ensure FCP happens first
    const timer = setTimeout(() => {
      setIsMounted(true);
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  if (!isMounted) {
    return <div className="fixed inset-0 -z-50 bg-[#050710]" />;
  }

  return <GlobalBackground />;
}
