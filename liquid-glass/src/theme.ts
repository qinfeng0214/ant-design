import { theme as antdTheme, type ThemeConfig } from 'antd';

export type LiquidGlassAppearance = 'light' | 'dark';
export type LiquidGlassVariant = 'regular' | 'clear';

/** 文字令牌用实色，避免半透明叠在玻璃上掉对比 */
const LIGHT_TEXT = {
  colorText: '#1D1D1F',
  colorTextSecondary: '#55555A',
  colorTextTertiary: '#6E6E73',
  colorTextQuaternary: '#74747A',
};
const DARK_TEXT = {
  colorText: '#F5F5F7',
  colorTextSecondary: '#B8B8BD',
  colorTextTertiary: '#A1A1A6',
  colorTextQuaternary: '#8E8E93',
};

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
      // 主色兼顾按钮底色与文字/图标着色
      colorPrimary: dark ? '#0A84FF' : '#0071E3',
      colorSuccess: dark ? '#30D158' : '#1F7A34',
      colorWarning: dark ? '#FF9F0A' : '#B25000',
      colorError: dark ? '#FF453A' : '#D70015',
      colorInfo: dark ? '#64D2FF' : '#0068D9',
      colorLink: dark ? '#64D2FF' : '#0068D9',
      colorLinkHover: dark ? '#9FE6FF' : '#0057B8',
      colorLinkActive: dark ? '#3EC9FF' : '#004494',
      colorTextLightSolid: '#FFFFFF',
      ...(dark ? DARK_TEXT : LIGHT_TEXT),
      // 内容层用实色表面，玻璃半透明只交给 glass.css 的浮层材质
      colorBgContainer: dark ? '#1C1C1E' : '#FFFFFF',
      colorBgElevated: dark ? '#2C2C2E' : '#FFFFFF',
      colorBgLayout: 'transparent',
      colorBorder: dark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.10)',
      colorBorderSecondary: dark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.06)',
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
      // 主按钮固定白字：底色取更稳的蓝，hover/active 显式变深，
      // 避免算法派生色变亮后白字掉对比。
      Button: {
        borderRadius: 999,
        borderRadiusSM: 999,
        borderRadiusLG: 999,
        controlHeight: 38,
        fontWeight: 500,
        primaryColor: '#FFFFFF',
        colorPrimary: dark ? '#0A6FD8' : '#0071E3',
        colorPrimaryHover: dark ? '#0A62C4' : '#0062CC',
        colorPrimaryActive: dark ? '#0957AE' : '#0057B8',
      },
      // 输入类控件统一默认高度 38，与 Button 同高；small / large 继续沿用全局派生值。
      // TimePicker 复用 DatePicker 的样式钩子，不单独建令牌，避免无效属性。
      Input: { borderRadius: 12, controlHeight: 38 },
      InputNumber: { controlHeight: 38 },
      Select: { borderRadius: 12, controlHeight: 38 },
      DatePicker: { controlHeight: 38 },
      Mentions: { controlHeight: 38 },
      ColorPicker: { controlHeight: 38 },
      // 与同排 18px Checkbox 对齐，圆点沿用 AntD 的每侧 4px 留白和 1px 描边。
      Radio: { radioSize: 18, dotSize: 8 },
      // 分段控件各尺寸都保持胶囊
      Segmented: {
        borderRadius: 999,
        borderRadiusSM: 999,
        borderRadiusLG: 999,
        trackBg: dark ? 'rgba(118,118,128,0.28)' : 'rgba(118,118,128,0.14)',
      },
      Card: { borderRadiusLG: 20 },
      Modal: { borderRadiusLG: 24 },
      Menu: { itemBorderRadius: 10, itemHeight: 38 },
      Tabs: { horizontalItemPadding: '8px 4px' },
      Tag: { borderRadius: 999, borderRadiusSM: 999 },
      Table: { borderRadiusLG: 16, headerBg: 'transparent' },
      // 普通页码默认跟 controlHeight（36）走，比 38 的尺寸选择器矮一截，单钉默认尺寸；
      // itemSizeSM / itemSizeLG 继续沿用 controlHeightSM / controlHeightLG。
      Pagination: { itemSize: 38 },
      // 标准 48×28 胶囊：把手 24 时上下左右各留 2 才对中，所以把把手与内边距一起钉死。
      // 关联内边距按 antd 的推导式同步核算：innerMinMargin = handleSize/2，
      // innerMaxMargin = handleSize + trackPadding × 3；small 尺寸保持原生不变。
      Switch: {
        trackHeight: 28,
        trackMinWidth: 48,
        trackPadding: 2,
        handleSize: 24,
        innerMinMargin: 12,
        innerMaxMargin: 30,
      },
      // 内容层：列表与提示保持实色面，不参与玻璃
      List: { itemPadding: '12px 0' },
      Alert: { containerBorderRadius: 16 },
      // 浮层补充：Tour 走常规版玻璃（补充样式在 glass.css 控件层之后）
      Tour: { borderRadiusLG: 18 },
    },
  };
}
