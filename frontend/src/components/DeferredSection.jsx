import { Suspense, useEffect, useRef, useState } from 'react';

export default function DeferredSection({ anchor, children }) {
  const placeholder = useRef(null);
  const [nearViewport, setNearViewport] = useState(false);

  useEffect(() => {
    if (nearViewport) return;
    if (!('IntersectionObserver' in window)) {
      setNearViewport(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setNearViewport(true);
    }, { rootMargin: '600px' });
    observer.observe(placeholder.current);
    return () => observer.disconnect();
  }, [nearViewport]);

  const fallback = <div id={anchor} ref={placeholder} className="min-h-80 scroll-mt-20" />;
  return nearViewport ? <Suspense fallback={fallback}>{children}</Suspense> : fallback;
}
