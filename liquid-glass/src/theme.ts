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
 * 暗色选中态：深色算法会把全局主色压暗（#0A84FF 实际渲染为 #0C73DC），
 * 直接用它画选中文字/图标，压在 Menu 的 colorPrimaryBg 深蓝选中底上只有约 2.6:1。
 * 这里只在组件层提亮选中态，不改全局主色、主按钮与尺寸。
 */
const DARK_SELECTED = {
  /** 选中文字/图标：对深蓝选中底约 5.7:1，对内容层约 7.9:1 */
  color: '#6BB6FF',
  /** 提亮后的实色主色底上的文字：白字只有约 2.2:1，改用深墨 */
  onSolid: '#0B1B2A',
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
      Modal: { borderRadiusLG: 18 },
      Menu: {
        itemBorderRadius: 10,
        itemHeight: 38,
        // 选中项文字与图标（图标继承 currentColor）单独提亮，选中胶囊底色保持不变
        ...(dark
          ? {
              itemSelectedColor: DARK_SELECTED.color,
              subMenuItemSelectedColor: DARK_SELECTED.color,
              horizontalItemSelectedColor: DARK_SELECTED.color,
            }
          : {}),
      },
      Tabs: {
        horizontalItemPadding: '8px 4px',
        // 选中页签文字单独提亮，下划线保持全局主色
        ...(dark
          ? {
              itemSelectedColor: DARK_SELECTED.color,
            }
          : {}),
      },
      Tag: { borderRadius: 999, borderRadiusSM: 999 },
      Table: { borderRadiusLG: 16, headerBg: 'transparent' },
      // 普通页码默认跟 controlHeight（36）走，比 38 的尺寸选择器矮一截，单钉默认尺寸；
      // itemSizeSM / itemSizeLG 继续沿用 controlHeightSM / controlHeightLG。
      Pagination: {
        itemSize: 38,
        // 当前页页码文字提亮；激活底色 itemActiveBg 与尺寸不动
        ...(dark
          ? {
              itemActiveColor: DARK_SELECTED.color,
            }
          : {}),
      },
      // 步骤条「处理中/已完成」的小号蓝字与图标：实色前缀底色保持主色，
      // 只把其上文字换成深墨，避免主色提亮后白字对比崩塌
      Steps: dark
        ? {
            colorPrimary: DARK_SELECTED.color,
            colorTextLightSolid: DARK_SELECTED.onSolid,
          }
        : {},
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
      // Alert 的语义面收在组件级：全局语义色的深色种子派生出的亮色底偏灰绿泥色，
      // warning / error 描边又过亮。这里只钉亮色的底色与描边，保持同一套清淡明度，
      // 文字（colorTextHeading）与图标（colorSuccess 等）继续用全局色保证对比；暗色不覆盖。
      Alert: {
        containerBorderRadius: 16,
        ...(dark
          ? {}
          : {
              colorSuccessBg: '#E9F2EB',
              colorSuccessBorder: '#BED9C5',
              colorWarningBg: '#F7EEE6',
              colorWarningBorder: '#E6C7A9',
              colorErrorBg: '#FCEBEC',
              colorErrorBorder: '#F0B5BA',
              colorInfoBg: '#EBF3FC',
              colorInfoBorder: '#B9CFEC',
            }),
      },
      // 浮层补充：Tour 走常规版玻璃（补充样式在 glass.css 控件层之后）
      Tour: { borderRadiusLG: 18 },
    },
  };
}
