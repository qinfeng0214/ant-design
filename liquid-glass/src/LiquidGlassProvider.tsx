import { useEffect, type ReactNode } from 'react';
import { App, ConfigProvider } from 'antd';
import {
  createLiquidGlassTheme,
  type LiquidGlassAppearance,
  type LiquidGlassVariant,
} from './theme';
import { LiquidGlassFilter } from './LiquidGlassFilter';

export interface LiquidGlassProviderProps {
  appearance?: LiquidGlassAppearance;
  /** regular（常规版）适合文字多的浮层；clear（清透版）适合照片/视频上方的控件 */
  variant?: LiquidGlassVariant;
  /** 玻璃滑杆：0 = 极清透，1 = 完全着色（对应 iOS 27 设置里的滑杆） */
  tint?: number;
  reduceTransparency?: boolean;
  /**
   * 真折射（边缘弯折+色散），默认开。以 Chrome 为准：
   * 通过 backdrop-filter: url() 挂 SVG 位移滤镜实现，零配置自动挂载。
   * 关闭后浮层退回普通毛玻璃；降低透明度时自动禁用。
   */
  refraction?: boolean;
  /** 折射位移强度，越大边缘弯折越明显，默认 72 */
  refractionStrength?: number;
  children: ReactNode;
}

export function LiquidGlassProvider({
  appearance = 'light',
  variant = 'regular',
  tint = 0.55,
  reduceTransparency = false,
  refraction = true,
  refractionStrength = 72,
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
      <App>
        <LiquidGlassFilter
          enabled={refraction && !reduceTransparency}
          strength={refractionStrength}
        />
        {children}
      </App>
    </ConfigProvider>
  );
}
