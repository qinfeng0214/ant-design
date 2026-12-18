import { theme as antdTheme, type ThemeConfig } from 'antd';

export type LiquidGlassAppearance = 'light' | 'dark';
export type LiquidGlassVariant = 'regular' | 'clear';

/**
 * iOS 27 Liquid Glass（液态玻璃）设计令牌。
 * 依据 Apple（苹果）官方材质指南：玻璃只用于控件/导航/浮层，
 * 内容层使用标准材质；常规版模糊背景并调整明度，清透版高度半透明。
 */
export function createLiquidGlassTheme(
  appearance: LiquidGlassAppearance = 'light',
): ThemeConfig {
  const dark = appearance === 'dark';
  return {
    algorithm: dark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
    token: {
      colorPrimary: dark ? '#0A84FF' : '#007AFF',
      colorSuccess: dark ? '#30D158' : '#34C759',
      colorWarning: dark ? '#FF9F0A' : '#FF9500',
      colorError: dark ? '#FF453A' : '#FF3B30',
      colorInfo: dark ? '#64D2FF' : '#32ADE6',
      colorText: dark ? 'rgba(255,255,255,0.92)' : 'rgba(0,0,0,0.88)',
      colorTextSecondary: dark ? 'rgba(255,255,255,0.62)' : 'rgba(0,0,0,0.56)',
      colorBorder: dark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.10)',
      colorBorderSecondary: dark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.06)',
      colorBgContainer: dark ? 'rgba(44,44,46,0.72)' : 'rgba(255,255,255,0.72)',
      colorBgElevated: dark ? 'rgba(44,44,46,0.78)' : 'rgba(255,255,255,0.78)',
      colorBgLayout: 'transparent',
      borderRadius: 12,
      borderRadiusLG: 20,
      borderRadiusSM: 8,
      controlHeight: 36,
      fontFamily:
        "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'PingFang SC', 'Helvetica Neue', Arial, sans-serif",
      fontSize: 14,
      boxShadow: dark
        ? '0 12px 40px rgba(0,0,0,0.45)'
        : '0 12px 40px rgba(0,0,0,0.14)',
      boxShadowSecondary: dark
        ? '0 8px 28px rgba(0,0,0,0.40)'
        : '0 8px 28px rgba(0,0,0,0.12)',
      motionDurationMid: '0.22s',
      motionDurationSlow: '0.32s',
    },
    components: {
      Button: { borderRadius: 999, controlHeight: 38, fontWeight: 500 },
      Input: { borderRadius: 12, controlHeight: 38 },
      Select: { borderRadius: 12, controlHeight: 38 },
      Segmented: { borderRadius: 999, trackBg: dark ? 'rgba(118,118,128,0.28)' : 'rgba(118,118,128,0.14)' },
      Card: { borderRadiusLG: 20 },
      Modal: { borderRadiusLG: 24 },
      Menu: { itemBorderRadius: 10, itemHeight: 38 },
      Tabs: { horizontalItemPadding: '8px 4px' },
      Tag: { borderRadiusSM: 999 },
      Table: { borderRadiusLG: 16, headerBg: 'transparent' },
      Switch: { trackHeight: 28, trackMinWidth: 48 },
    },
  };
}
