import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { App, ConfigProvider } from 'antd';
import {
  createLiquidGlassTheme,
  type LiquidGlassAppearance,
  type LiquidGlassVariant,
} from './theme';
import { LiquidGlassFilter } from './LiquidGlassFilter';

/** 折射引擎：svg 真折射（默认）/ webgl 预留接口 / off 关闭只留毛玻璃 */
export type LiquidGlassEngine = 'svg' | 'webgl' | 'off';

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
  /**
   * 折射引擎（可插拔，组件层不动）：
   * - 'svg'（默认）：SVG 位移滤镜真折射，适用于 web Chrome、Tauri Windows
   *   （WebView2/Chromium）、Electron。
   * - 'webgl'：预留接口，将来 macOS 客户端（WKWebView）或形状融合动画时实现；
   *   当前选中回退 svg 并在控制台提示未实现。
   * - 'off'：关闭折射，只留令牌加毛玻璃基底。
   */
  engine?: LiquidGlassEngine;
  /** 折射位移强度，越大边缘弯折越明显，默认 72 */
  refractionStrength?: number;
  children: ReactNode;
}

/** 系统「降低透明度」偏好：SSR 下先按 false 渲染，挂载后再同步 */
function useSystemReduceTransparency(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }
    const query = window.matchMedia('(prefers-reduced-transparency: reduce)');
    const sync = () => setReduced(query.matches);
    sync();
    // WebView / 旧 Safari 只实现了 addListener，保留回退
    if (typeof query.addEventListener === 'function') {
      query.addEventListener('change', sync);
      return () => query.removeEventListener('change', sync);
    }
    query.addListener(sync);
    return () => query.removeListener(sync);
  }, []);

  return reduced;
}

export function LiquidGlassProvider({
  appearance = 'light',
  variant = 'regular',
  tint = 0.55,
  reduceTransparency = false,
  refraction,
  engine,
  refractionStrength = 72,
  children,
}: LiquidGlassProviderProps) {
  const effectiveEngine: LiquidGlassEngine =
    engine ?? (refraction === false ? 'off' : 'svg');
  const systemReduceTransparency = useSystemReduceTransparency();
  // 系统偏好与 prop 任一命中，都退回实色毛玻璃，且不再挂折射滤镜
  const effectiveReduceTransparency = reduceTransparency || systemReduceTransparency;
  const theme = useMemo(() => createLiquidGlassTheme(appearance), [appearance]);

  useEffect(() => {
    if (effectiveEngine === 'webgl') {
      console.warn(
        '[antd-liquid-glass] WebGL 折射引擎为预留接口，尚未实现，已回退 SVG 引擎。',
      );
    }
  }, [effectiveEngine]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.lgAppearance = appearance;
    root.dataset.lgVariant = variant;
    root.style.setProperty('--lg-tint', String(Math.min(1, Math.max(0, tint))));
    root.classList.toggle('lg-reduce-transparency', effectiveReduceTransparency);
    // 卸载时清掉本组件写入的全局状态，避免残留影响后续页面
    return () => {
      delete root.dataset.lgAppearance;
      delete root.dataset.lgVariant;
      root.style.removeProperty('--lg-tint');
      root.classList.remove('lg-reduce-transparency');
    };
  }, [appearance, variant, tint, effectiveReduceTransparency]);

  return (
    <ConfigProvider theme={theme}>
      <App>
        <LiquidGlassFilter
          enabled={effectiveEngine !== 'off' && !effectiveReduceTransparency}
          strength={refractionStrength}
        />
        {children}
      </App>
    </ConfigProvider>
  );
}
