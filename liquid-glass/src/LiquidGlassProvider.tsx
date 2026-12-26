import { useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { App, ConfigProvider, type ConfigProviderProps } from 'antd';
import {
  createLiquidGlassTheme,
  type LiquidGlassAppearance,
  type LiquidGlassVariant,
} from './theme';
import { LiquidGlassFilter } from './LiquidGlassFilter';
import { useGlassInteraction } from './useGlassInteraction';
import { useGlassSprings } from './useGlassSprings';
import { useGlassEnvironment } from './useGlassEnvironment';

/** 折射引擎：svg 真折射（默认）/ webgl 预留接口 / off 关闭只留毛玻璃 */
export type LiquidGlassEngine = 'svg' | 'webgl' | 'off';

export interface LiquidGlassProviderProps {
  /** auto 跟随系统明暗；默认 light，SSR 下首屏按 light 渲染 */
  appearance?: LiquidGlassAppearance | 'auto';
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

/** 系统偏好（明暗、减弱动态与降低透明度）：SSR 下先按浅色/不降透明渲染，挂载后再同步 */
function useSystemPreferences(): { dark: boolean; reduceMotion: boolean; reduceTransparency: boolean } {
  const [preferences, setPreferences] = useState({
    dark: false,
    reduceMotion: false,
    reduceTransparency: false,
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }
    const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const transparencyQuery = window.matchMedia('(prefers-reduced-transparency: reduce)');
    const sync = () =>
      setPreferences({
        dark: darkQuery.matches,
        reduceMotion: motionQuery.matches,
        reduceTransparency: transparencyQuery.matches,
      });
    sync();
    // WebView / 旧 Safari 只实现了 addListener，保留回退
    const cleanups = [darkQuery, motionQuery, transparencyQuery].map((query) => {
      if (typeof query.addEventListener === 'function') {
        query.addEventListener('change', sync);
        return () => query.removeEventListener('change', sync);
      }
      query.addListener(sync);
      return () => query.removeListener(sync);
    });
    return () => cleanups.forEach((cleanup) => cleanup());
  }, []);

  return preferences;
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
  const system = useSystemPreferences();
  // auto 才读系统偏好，显式 light/dark 不受系统影响
  const resolvedAppearance: LiquidGlassAppearance =
    appearance === 'auto' ? (system.dark ? 'dark' : 'light') : appearance;
  // 系统偏好与 prop 任一命中，都退回实色毛玻璃，且不再挂折射滤镜
  const effectiveReduceTransparency = reduceTransparency || system.reduceTransparency;
  const theme = useMemo(
    () => {
      const config = createLiquidGlassTheme(resolvedAppearance);
      if (!system.reduceMotion) return config;
      // CSS transitions read the duration tokens even when RC motion is disabled.
      return {
        ...config,
        token: {
          ...config.token,
          motion: false,
          motionDurationFast: '0s',
          motionDurationMid: '0s',
          motionDurationSlow: '0s',
        },
      };
    },
    [resolvedAppearance, system.reduceMotion],
  );

  // AutoComplete passes its own semantic root class to Select. Tag just
  // that portal, even when a controlled Select is also open elsewhere.
  const { select } = useContext(ConfigProvider.ConfigContext);
  const selectConfig = useMemo<ConfigProviderProps['select']>(() => ({
    ...select,
    classNames: (info) => {
      const inherited = select?.classNames;
      const classes = (typeof inherited === 'function' ? inherited(info) : inherited) ?? {};
      const own = info.props.classNames;
      if (!own || typeof own === 'function' || !own.root?.split(/\s+/).includes('ant-select-auto-complete')) {
        return classes;
      }
      const popup = typeof classes.popup === 'string' ? { root: classes.popup } : classes.popup;
      return {
        ...classes,
        popup: { ...popup, root: [popup?.root, 'lg-suggestions'].filter(Boolean).join(' ') },
      };
    },
  }), [select]);

  // 桌面动态光照：命中面写内联百分比变量，不触发 React 重渲染
  useGlassInteraction(!effectiveReduceTransparency);
  useGlassSprings();
  // 玻璃环境（由 useGlassEnvironment 实现）：传入未降透明时为 true
  useGlassEnvironment(!effectiveReduceTransparency);

  useEffect(() => {
    if (effectiveEngine === 'webgl') {
      console.warn(
        '[antd-liquid-glass] WebGL 折射引擎为预留接口，尚未实现，已回退 SVG 引擎。',
      );
    }
  }, [effectiveEngine]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.lgAppearance = resolvedAppearance;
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
  }, [resolvedAppearance, variant, tint, effectiveReduceTransparency]);

  return (
    <ConfigProvider theme={theme} select={selectConfig}>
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
