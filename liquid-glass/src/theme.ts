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
 *
 * 尺寸基线（桌面 Web 舒展档）：默认高 36 / 字号 14 / 圆角 10；
 * 小 28、大 44。控件只声明这一组几何，不再用 24 档反复补偿。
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
      // 控件基线：高 36 / 小 28 / 大 44，圆角 10 / 8 / 12（20 的大圆角留给卡片与浮层）
      borderRadius: 10,
      borderRadiusLG: 20,
      borderRadiusSM: 8,
      controlHeight: 36,
      controlHeightSM: 28,
      controlHeightLG: 44,
      // Checkbox / Radio 的 16 由 controlInteractiveSize 派生，默认是 controlHeight / 2；
      // 新基线会把它推到 18，这里钉回 16 保住 16×16。
      controlInteractiveSize: 16,
      fontFamily:
        "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'PingFang SC', 'Helvetica Neue', Arial, sans-serif",
      fontSize: 14,
      boxShadow: dark
        ? '0 12px 40px rgba(0,0,0,0.45)'
        : '0 12px 40px rgba(0,0,0,0.14)',
      boxShadowSecondary: dark
        ? '0 8px 28px rgba(0,0,0,0.40)'
        : '0 8px 28px rgba(0,0,0,0.12)',
      motionDurationFast: '0.12s',
      motionDurationMid: '0.18s',
      motionDurationSlow: '0.26s',
      motionEaseOut: 'cubic-bezier(0.2, 0.75, 0.25, 1)',
      motionEaseInOut: 'cubic-bezier(0.32, 0, 0.16, 1)',
    },
    components: {
      // 主按钮固定白字：底色取更稳的蓝，hover/active 显式变深，
      // 避免算法派生色变亮后白字掉对比。
      // 桌面舒展档：默认高 36 / 小 28 / 大 44，圆角 10 / 8 / 12，横向内距 16。
      Button: {
        borderRadius: 10,
        borderRadiusSM: 8,
        borderRadiusLG: 12,
        controlHeight: 36,
        controlHeightSM: 28,
        controlHeightLG: 44,
        paddingInline: 16,
        fontWeight: 500,
        primaryColor: '#FFFFFF',
        colorPrimary: dark ? '#0A6FD8' : '#0071E3',
        colorPrimaryHover: dark ? '#0A62C4' : '#0062CC',
        colorPrimaryActive: dark ? '#0957AE' : '#0057B8',
      },
      // 输入类与同排控件对齐：36 / 28 / 44，圆角 10 / 8 / 12，左右内距 12。
      // 36 高里 14px 文字行高 22，上下各 6（含 1px 描边）由 antd 推导，不再手写。
      // TimePicker 复用 DatePicker 的样式钩子，不单独建令牌，避免无效属性。
      Input: {
        borderRadius: 10,
        borderRadiusSM: 8,
        borderRadiusLG: 12,
        controlHeight: 36,
        controlHeightSM: 28,
        controlHeightLG: 44,
        paddingInline: 12,
      },
      InputNumber: {
        // Reserve space for the steppers so hover never shifts a unit suffix.
        handleVisible: true,
        borderRadius: 10,
        borderRadiusSM: 8,
        borderRadiusLG: 12,
        controlHeight: 36,
        controlHeightSM: 28,
        controlHeightLG: 44,
        paddingInline: 12,
      },
      // 下拉面板圆角 12，多选标签圆角 8。
      // 高度直接取 controlHeight；行高交回全局的 22（旧写法把行高压成 22 / 13 只为凑 24，
      // 14px 的 fontHeight 本身就是 22，这段补偿已删除）。
      Select: {
        optionSelectedBg: dark ? '#303D4D' : '#E9F0F8',
        optionSelectedColor: dark ? '#AFD8FF' : '#004D9F',
        optionActiveBg: dark ? '#353538' : '#F1F2F5',
        optionSelectedFontWeight: 600,
        optionPadding: '6px 10px',
        borderRadius: 10,
        borderRadiusSM: 8,
        borderRadiusLG: 12,
        controlHeight: 36,
        controlHeightSM: 28,
        controlHeightLG: 44,
      },
      // 日期面板：日期格 32 高、每列 40 宽（面板宽 7×40 + 左右内距），
      // 时间列同步放大，年 / 月 / 周视图的格子抬到 56，切换视图时不跳尺寸。
      DatePicker: {
        borderRadius: 10,
        borderRadiusSM: 8,
        borderRadiusLG: 12,
        controlHeight: 36,
        controlHeightSM: 28,
        controlHeightLG: 44,
        paddingInline: 12,
        cellHeight: 32,
        cellWidth: 40,
        timeCellHeight: 32,
        timeColumnWidth: 56,
        timeColumnHeight: 256,
        withoutTimeCellHeight: 56,
      },
      Mentions: {
        borderRadius: 10,
        borderRadiusSM: 8,
        borderRadiusLG: 12,
        controlHeight: 36,
        controlHeightSM: 28,
        controlHeightLG: 44,
        paddingInline: 12,
      },
      // 触发器高 36 = 色块 28（controlHeightSM）+ 每侧 3 内距（paddingXXS 4 − 1 描边）+ 1 描边。
      // 旧版把色块钉到 18、再在玻璃层写 20 行高凑 24，两处一起删掉。
      ColorPicker: {
        borderRadius: 10,
        borderRadiusSM: 8,
        borderRadiusLG: 12,
        controlHeight: 36,
        controlHeightSM: 28,
        controlHeightLG: 44,
      },
      // 与同排 16px 的 Checkbox 对齐，圆点沿用 AntD 每侧 4px 留白 + 1px 描边：16 - (4+1)*2 = 6。
      Radio: { radioSize: 16, dotSize: 6 },
      // 桌面套件 Checkbox 16 / 圆角 5.5，尺寸由全局 controlInteractiveSize 钉住
      Checkbox: { borderRadiusSM: 5.5 },
      // 分段控件：外高 36 / 28 / 44（含 1px 玻璃描边），圆角 10、选中块 8、轨道内距 2。
      // 高度与标签行高在 glass.css 的「分段控件」段一起钉住，避免和 antd 的推导值互相抵消。
      Segmented: {
        borderRadius: 10,
        borderRadiusSM: 8,
        borderRadiusLG: 12,
        controlHeight: 36,
        controlHeightSM: 28,
        controlHeightLG: 44,
        trackPadding: 2,
        trackBg: dark ? 'rgba(118,118,128,0.28)' : 'rgba(118,118,128,0.14)',
      },
      // 行式选择器共用中性悬停面和独立选中态，保留危险/禁用语义。
      Tree: {
        titleHeight: 32,
        indentSize: 20,
        nodeSelectedBg: dark ? '#303D4D' : '#E9F0F8',
        nodeHoverBg: dark ? '#303033' : '#F2F2F5',
      },
      Collapse: { headerBg: 'transparent', headerPadding: '12px 16px', contentPadding: '0 16px 16px' },
      Divider: { textPaddingInline: '0.8em', orientationMargin: 0.04 },
      Statistic: { contentFontSize: 26, titleFontSize: 13 },
      Message: { contentPadding: '10px 16px' },
      Notification: { width: 360 },
      Anchor: { linkPaddingBlock: 7, colorPrimary: dark ? DARK_SELECTED.color : LIGHT_SELECTED },
      Form: { itemMarginBottom: 20, verticalLabelPadding: '0 0 5px' },
      Descriptions: { labelBg: dark ? '#29292C' : '#F7F7F9', itemPaddingBottom: 12 },
      Result: { titleFontSize: 20, iconFontSize: 52, extraMargin: '16px 0 0' },
      Card: {
        borderRadiusLG: 16,
        headerHeight: 48,
        headerHeightSM: 38,
        bodyPadding: 20,
        bodyPaddingSM: 12,
        headerFontSize: 15,
        headerFontSizeSM: 14,
      },
      Modal: { borderRadiusLG: 18, titleFontSize: 17, titleLineHeight: 1.45 },
      Menu: {
        itemBorderRadius: 8,
        // 菜单行默认 36，与同排控件对齐
        itemHeight: 36,
        itemSelectedBg: dark ? '#303D4D' : '#E9F0F8',
        darkItemSelectedBg: '#303D4D',
        darkItemSelectedColor: '#B6DAFF',
        itemHoverBg: dark ? '#303033' : '#F2F2F5',
        // 亮色用更深的蓝压住浅蓝底，暗色用提亮后的亮蓝。
        itemSelectedColor: dark ? DARK_SELECTED.color : LIGHT_SELECTED,
        subMenuItemSelectedColor: dark ? DARK_SELECTED.color : LIGHT_SELECTED,
        horizontalItemSelectedColor: dark ? DARK_SELECTED.color : LIGHT_SELECTED,
      },
      // 下拉项高 = 行高 22 + 上下各 7 内距（antd 从 controlHeight 推导）= 36；
      // 面板圆角 12 / 行圆角 8，容器内距 6 统一写在 glass.css，
      // 不再往令牌里塞会被样式层覆盖的 paddingBlock。
      Dropdown: {
        borderRadiusSM: 8,
        borderRadiusLG: 12,
      },
      Tabs: {
        horizontalItemPadding: '8px 4px',
        cardBg: 'transparent',
        cardPadding: '6px 12px',
        horizontalItemGutter: 18,
        // 选中页签文字单独提亮，下划线保持全局主色
        ...(dark
          ? {
              itemSelectedColor: DARK_SELECTED.color,
            }
          : {}),
      },
      Tag: {
        borderRadius: 999,
        borderRadiusSM: 999,
        ...(dark ? { colorError: '#FF918C' } : { colorWarning: '#904000' }),
        colorSuccessBg: dark ? '#183828' : '#E5F6EA',
        colorSuccessBorder: dark ? '#2C6041' : '#BDE7CC',
      },
      // 数据行采用 10 / 8 / 6 的垂直内距，保留原有字号。
      // 表头用一档淡色底、靠行间横线分列，不再画竖分隔。
      Table: {
        borderRadiusLG: 16,
        headerBorderRadius: 16,
        headerBg: dark ? '#252527' : '#F6F6F8',
        headerColor: dark ? '#CBCBD1' : '#53545C',
        rowHoverBg: dark ? '#222225' : '#F5F7FA',
        rowSelectedBg: dark ? '#182637' : '#EAF3FF',
        rowSelectedHoverBg: dark ? '#1C2837' : '#E1EDFF',
        borderColor: dark ? '#343438' : '#E7E8EB',
        headerSplitColor: 'transparent',
        headerSortActiveBg: dark ? '#303033' : '#EDEEF2',
        headerSortHoverBg: dark ? '#343438' : '#EBEDF1',
        bodySortBg: dark ? '#1E1E21' : '#FAFBFD',
        cellPaddingBlock: 10,
        cellPaddingBlockMD: 8,
        cellPaddingBlockSM: 6,
      },
      // 分页与 36 档对齐：普通 36、小 28、大 44。
      Pagination: {
        itemSize: 36,
        itemSizeSM: 28,
        itemSizeLG: 44,
        itemActiveBg: dark ? '#303D4D' : '#E9F0F8',
        colorPrimary: dark ? DARK_SELECTED.color : LIGHT_SELECTED,
        ...(dark
          ? {
              itemActiveColor: DARK_SELECTED.color,
            }
          : {}),
      },
      // 日历：日期值行高跟随 controlHeightSM（28），mini 内容高度与头部选择器同步放大，
      // 避免日期格变大后头部被挤压、mini 日历把 6 行压扁。
      Calendar: {
        itemActiveBg: dark ? '#303D4D' : '#E9F0F8',
        miniContentHeight: 320,
        yearControlWidth: 88,
        monthControlWidth: 76,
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
      List: { itemPadding: '10px 8px', itemPaddingSM: '7px 8px' },
      // 低饱和底色，语义由图标、文字与边线共同表达。
      Alert: {
        containerBorderRadius: 12,
        withDescriptionIconSize: 18,
        colorSuccessBg: dark ? '#202D27' : '#F1F7F3',
        colorWarningBg: dark ? '#312A21' : '#FCF6EF',
        colorErrorBg: dark ? '#352427' : '#FDF2F3',
        colorInfoBg: dark ? '#202C39' : '#F1F6FC',
        colorSuccessBorder: dark ? '#35513E' : '#C9E1CE',
        colorWarningBorder: dark ? '#594229' : '#EAD6BF',
        colorErrorBorder: dark ? '#663538' : '#F2CACA',
        colorInfoBorder: dark ? '#324F70' : '#CADDF2',
      },
      // 浮层补充：Tour 走常规版玻璃（补充样式在 glass.css 控件层之后）
      Tour: { borderRadiusLG: 18 },
    },
  };
}
