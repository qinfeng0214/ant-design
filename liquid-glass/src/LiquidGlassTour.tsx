import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { Tour, type TourProps } from 'antd';

export type LiquidGlassTourProps = TourProps & { open: boolean };

const useClientLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
let openTours = 0;

// Both the target placeholder and mask otherwise measure the body scrollbar
// and rewrite a document stylesheet independently on every open.
function lockPage() {
  const root = document.documentElement;
  if (openTours++ === 0) {
    const reserveGutter = window.innerWidth > root.clientWidth;
    root.classList.toggle('lg-tour-gutter', reserveGutter);
    root.classList.add('lg-tour-open');
  }
  return () => {
    if (--openTours === 0) root.classList.remove('lg-tour-open', 'lg-tour-gutter');
  };
}

/** Controlled desktop tour. Explicit containers keep Ant's own locking policy. */
export function LiquidGlassTour({ open, getPopupContainer, ...props }: LiquidGlassTourProps) {
  const [portal] = useState(() =>
    typeof document === 'undefined' ? null : document.createElement('div'),
  );
  const useDefaultContainer = getPopupContainer === undefined;
  const getPortal = useCallback(() => portal!, [portal]);

  useClientLayoutEffect(() => {
    if (!portal || !useDefaultContainer) return;
    portal.className = 'lg-tour-portal';
    document.body.appendChild(portal);
    return () => portal.remove();
  }, [portal, useDefaultContainer]);

  useClientLayoutEffect(() => {
    if (open && useDefaultContainer) return lockPage();
  }, [open, useDefaultContainer]);

  return <Tour {...props} open={open} getPopupContainer={getPopupContainer ?? getPortal} />;
}
