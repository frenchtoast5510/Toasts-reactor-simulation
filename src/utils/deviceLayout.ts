import { useEffect, useState } from 'react';

export type DeviceLayout = 'mobile' | 'tablet' | 'pc' | 'tv';
export type LayoutPreference = 'auto' | DeviceLayout;

export function detectDeviceLayout(): DeviceLayout {
  if (typeof window === 'undefined') {
    return 'pc';
  }

  const width = window.innerWidth;
  const height = Math.max(1, window.innerHeight);
  const aspect = width / height;
  const coarsePointer =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches
      : false;
  const touchPoints = typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0;
  const isTouchDevice = coarsePointer || touchPoints > 0;

  if (width < 768) {
    return 'mobile';
  }

  if (width > 1920 || (width >= 1600 && height >= 900 && !coarsePointer && aspect >= 2.2)) {
    return 'tv';
  }

  if (width >= 768 && width <= 1279) {
    return 'tablet';
  }

  if (isTouchDevice && coarsePointer && width <= 1366) {
    return 'tablet';
  }

  return 'pc';
}

export function useDeviceLayout(preference: LayoutPreference): {
  detectedLayout: DeviceLayout;
  activeLayout: DeviceLayout;
} {
  const [detectedLayout, setDetectedLayout] = useState<DeviceLayout>(() => detectDeviceLayout());

  useEffect(() => {
    const update = () => {
      setDetectedLayout(detectDeviceLayout());
    };

    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);

    const mediaQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(pointer: coarse)')
        : null;

    if (mediaQuery && typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', update);
    }

    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      if (mediaQuery && typeof mediaQuery.removeEventListener === 'function') {
        mediaQuery.removeEventListener('change', update);
      }
    };
  }, []);

  return {
    detectedLayout,
    activeLayout: preference === 'auto' ? detectedLayout : preference,
  };
}
