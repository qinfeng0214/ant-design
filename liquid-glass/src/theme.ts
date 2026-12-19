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
 * 亮色 Menu 选中项文字/图标：系统蓝 #0071E3 压在选中胶囊的浅蓝底
 * （colorPrimaryBg #E6F7FF）上只有约 4.3:1，未达 WCAG AA。
 * 只换选中项文字/图标，选中胶囊底色、全局主色与主按钮都不动。
 */
const LIGHT_SELECTED = '#005FC4';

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
      // 尺寸档位统一：常规 32（Checkbox 由此派生 16）、小 20、大 32。
      // 具体控件（按钮、输入类）在组件层再落到 24，见下方注释。
      controlHeight: 32,
      controlHeightSM: 20,
      controlHeightLG: 32,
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
      // macOS 27 桌面：默认高 24 / 圆角 6 / 横向内距 16 / 字号 13；小 20、大 32。
      Button: {
        borderRadius: 6,
        borderRadiusSM: 6,
        borderRadiusLG: 6,
        controlHeight: 24,
        controlHeightSM: 20,
        controlHeightLG: 32,
        paddingInline: 16,
        fontSize: 13,
        fontWeight: 500,
        primaryColor: '#FFFFFF',
        colorPrimary: dark ? '#0A6FD8' : '#0071E3',
        colorPrimaryHover: dark ? '#0A62C4' : '#0062CC',
        colorPrimaryActive: dark ? '#0957AE' : '#0057B8',
      },
      // 输入类控件统一默认高度 24、圆角 6、字号 13；左右内距 8（Text Field 实测值）。
      // 13px 文字在 24 高里仍留 0.8 的上下内距，不夹字。
      // TimePicker 复用 DatePicker 的样式钩子，不单独建令牌，避免无效属性。
      Input: {
        borderRadius: 6,
        borderRadiusSM: 6,
        borderRadiusLG: 6,
        controlHeight: 24,
        controlHeightSM: 20,
        controlHeightLG: 32,
        paddingInline: 8,
        fontSize: 13,
      },
      InputNumber: {
        borderRadius: 6,
        borderRadiusSM: 6,
        borderRadiusLG: 6,
        controlHeight: 24,
        controlHeightSM: 20,
        controlHeightLG: 32,
        fontSize: 13,
      },
      // 下拉面板圆角 12，多选标签圆角 8。
      // 单选框（含 Cascader / TreeSelect / AutoComplete，共用 Select 令牌）高度由
      // content + controlHeight − fontHeight 推出，fontHeight 是全局 22，
      // 所以行高必须让 13px 文字正好占 22（22/13≈1.6923）才能落 24，不再用 1.5。
      Select: {
        borderRadius: 6,
        borderRadiusSM: 8,
        borderRadiusLG: 12,
        controlHeight: 24,
        controlHeightSM: 20,
        controlHeightLG: 32,
        fontSize: 13,
        lineHeight: 22 / 13,
      },
      DatePicker: {
        borderRadius: 6,
        borderRadiusSM: 6,
        borderRadiusLG: 6,
        controlHeight: 24,
        controlHeightSM: 20,
        controlHeightLG: 32,
        fontSize: 13,
      },
      Mentions: {
        borderRadius: 6,
        controlHeight: 24,
        controlHeightSM: 20,
        controlHeightLG: 32,
        fontSize: 13,
      },
      // 触发器高 24，内部色块走 controlHeightSM，钉到 18；
      // 内边距取 paddingXXS 2（减 1px 描边后每侧 1）。
      ColorPicker: {
        borderRadius: 6,
        borderRadiusSM: 5,
        controlHeight: 24,
        controlHeightSM: 18,
        controlHeightLG: 32,
        paddingXXS: 2,
        fontSize: 13,
      },
      // 与同排 16px 的 Checkbox 对齐，圆点沿用 AntD 每侧 4px 留白 + 1px 描边：16 - (4+1)*2 = 6。
      Radio: { radioSize: 16, dotSize: 6 },
      // 桌面套件 Checkbox 16 / 圆角 5.5
      Checkbox: { borderRadiusSM: 5.5 },
      // 分段控件：高 24、圆角 6（轨道与选中块同半径，靠 2px 轨道内距分层）
      Segmented: {
        borderRadius: 6,
        borderRadiusSM: 6,
        borderRadiusLG: 6,
        controlHeight: 24,
        controlHeightSM: 20,
        controlHeightLG: 32,
        fontSize: 13,
        trackBg: dark ? 'rgba(118,118,128,0.28)' : 'rgba(118,118,128,0.14)',
      },
      Card: { borderRadiusLG: 20 },
      Modal: { borderRadiusLG: 18 },
      Menu: {
        itemBorderRadius: 8,
        itemHeight: 24,
        // 选中项文字与图标（图标继承 currentColor）单独调色，选中胶囊底色保持不变：
        // 亮色用更深的蓝压住浅蓝底，暗色用提亮后的亮蓝。
        itemSelectedColor: dark ? DARK_SELECTED.color : LIGHT_SELECTED,
        subMenuItemSelectedColor: dark ? DARK_SELECTED.color : LIGHT_SELECTED,
        horizontalItemSelectedColor: dark ? DARK_SELECTED.color : LIGHT_SELECTED,
      },
      // 下拉面板圆角 12、菜单项圆角 8；项高由行高 22 + 上下各 1 内距收成 24。
      Dropdown: {
        paddingBlock: 1,
        borderRadiusSM: 8,
        borderRadiusLG: 12,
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
      // 表格以中文可读为先：13–14px 正文行高约 22，默认上下各留 4，行高约 30；
      // middle 4 / small 3 把 40 的 small 行压回 28 上下。
      Table: {
        borderRadiusLG: 16,
        headerBg: 'transparent',
        cellPaddingBlock: 4,
        cellPaddingBlockMD: 4,
        cellPaddingBlockSM: 3,
      },
      // 分页与 24 档对齐：普通 24、小 20、大 32。
      Pagination: {
        itemSize: 24,
        itemSizeSM: 20,
        itemSizeLG: 32,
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
      // 标准 54×24 胶囊：把手 20 时上下各留 2 才对中，所以把把手与内边距一起钉死。
      // 关联内边距按 antd 的推导式同步核算：innerMinMargin = handleSize/2，
      // innerMaxMargin = handleSize + trackPadding × 3；small 尺寸保持原生不变。
      Switch: {
        trackHeight: 24,
        trackMinWidth: 54,
        trackPadding: 2,
        handleSize: 20,
        innerMinMargin: 10,
        innerMaxMargin: 26,
      },
      // 气泡卡片（Popover Body）圆角 20
      Popover: { borderRadiusLG: 20 },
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
