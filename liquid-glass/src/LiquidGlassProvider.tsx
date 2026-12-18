import { useEffect, type ReactNode } from 'react';
import { App, ConfigProvider } from 'antd';
import {
  createLiquidGlassTheme,
  type LiquidGlassAppearance,
  type LiquidGlassVariant,
} from './theme';

export interface LiquidGlassProviderProps {
  appearance?: LiquidGlassAppearance;
  /** regular（常规版）适合文字多的浮层；clear（清透版）适合照片/视频上方的控件 */
  variant?: LiquidGlassVariant;
  /** 玻璃滑杆：0 = 极清透，1 = 完全着色（对应 iOS 27 设置里的滑杆） */
  tint?: number;
  reduceTransparency?: boolean;
  children: ReactNode;
}

export function LiquidGlassProvider({
  appearance = 'light',
  variant = 'regular',
  tint = 0.55,
  reduceTransparency = false,
  children,
}: LiquidGlassProviderProps) {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.lgAppearance = appearance;
    root.dataset.lgVariant = variant;
    root.style.setProperty('--lg-tint', String(Math.min(1, Math.max(0, tint))));
    root.classList.toggle('lg-reduce-transparency', reduceTransparency);
  }, [appearance, variant, tint, reduceTransparency]);

  return (
    <ConfigProvider theme={createLiquidGlassTheme(appearance)}>
      <App>{children}</App>
    </ConfigProvider>
  );
}
