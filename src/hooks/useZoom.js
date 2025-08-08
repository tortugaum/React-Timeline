import { useEffect } from 'react';

export const useZoom = (tracksRef, setPpd) => {
  useEffect(() => {
    const el = tracksRef.current;
    if (!el) return;

    const handleWheel = (e) => {
      if (e.ctrlKey) {
        e.preventDefault();
        const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
        setPpd((prev) => Math.max(1, prev * zoomFactor));
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      el.removeEventListener('wheel', handleWheel);
    };
  }, [tracksRef, setPpd]);
};
