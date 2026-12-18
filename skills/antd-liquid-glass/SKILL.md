---
name: antd-liquid-glass
description: 把 Ant Design（React 组件库）应用改造成 iOS 27 Liquid Glass（液态玻璃）风格时使用：接入主题层、选常规版/清透版、调玻璃滑杆、做亮暗与无障碍兜底、验证浮层可读性。用户提到液态玻璃、iOS 27 风格、毛玻璃弹框、Ant Design 换肤时触发。
---

# Ant Design × iOS 27 Liquid Glass（液态玻璃）

## 何时使用

- 用户要把 Ant Design 应用做成 iOS 27 / Liquid Glass（液态玻璃）风格。
- 用户要毛玻璃弹框、浮层、导航栏，或问常规版与清透版怎么选。
- 不适用：Element Plus（Vue 组件库）项目、原生 iOS 开发、只改品牌色的普通换肤。

## 设计依据（Apple 官方）

- iOS 27 是 Liquid Glass 精修：折射更均匀、对比度更高，设置有滑杆可从极清透调到完全着色。
- 玻璃是动态材质：控件/导航浮在内容层上方，不遮挡底层内容。
- 只用于控件和导航层，不要用在内容层，不要滥用。
- 常规版（regular）：模糊背景并调整明度，适合文字多的提醒框、弹出框、侧边栏。
- 清透版（clear）：高度半透明，适合浮在照片、视频上的控件；背景太亮时加约 35% 暗色衬层。
- 外观随用户设置变化：透明度偏好、降低透明度、增强对比度都要成立。
- 来源：https://developer.apple.com/design/human-interface-guidelines/materials
  与 https://www.apple.com/newsroom/2026/09/major-updates-for-apples-software-platforms-are-now-available

## 接入步骤

1. 确认项目是 React + antd ^6；不是就先说明框架不匹配，不要硬套。
2. 引入主题层（fork 仓库 `liquid-glass/`，或复制 `src/theme.ts`、`src/glass.css`、
   `src/LiquidGlassProvider.tsx`、`src/LiquidGlassFilter.tsx` 到项目内）。
3. 入口包一层 Provider（上下文提供组件）并引入样式，顺序在 antd reset 之后：

```tsx
import 'antd/dist/reset.css';
import 'antd-liquid-glass/glass.css';
import { LiquidGlassProvider } from 'antd-liquid-glass';

<LiquidGlassProvider appearance="light" variant="regular" tint={0.55}>
  <App />
</LiquidGlassProvider>
```

4. 参数选择：
   - `appearance`：浅色 `light` / 深色 `dark`，跟随应用主题切换。
   - `variant`：默认 `regular`；只有控件浮在照片视频上才用 `clear`。
   - `tint`：玻璃滑杆 0 极清透到 1 完全着色，默认 0.55；给用户暴露时做成滑杆。
   - `reduceTransparency`：降低透明度开关，低端设备或可读性投诉时开启（同时禁用折射）。
   - `engine`：折射引擎 `svg`（默认真折射，Provider 自动挂载、零配置）/
     `webgl`（预留，选中回退 svg 并控制台提示）/ `off`（毛玻璃）；
     `refractionStrength` 调位移强度（默认 72）。以 Chrome（谷歌浏览器）为准。
5. 不要硬改 antd 组件源码；定制走设计令牌（`createLiquidGlassTheme`）加 `glass.css` 覆盖层，
   保持可与上游同步。

## 架构（三层，折射引擎可插拔）

1. 令牌层：`createLiquidGlassTheme` 设计令牌（系统色、圆角、胶囊控件）。
2. 毛玻璃基底：`glass.css` 半透明材质、边缘高光、弹簧动效，关折射时独立成立。
3. 折射引擎：`engine` 参数切换，组件层不动。
   - `svg`（默认）：SVG 位移滤镜真折射。适用于 web Chrome、Tauri Windows
     （WebView2/Chromium 内核）、Electron。
   - `webgl`：预留接口。将来 macOS 客户端（WKWebView）或形状融合动画时补实现；
     当前选中回退 `svg` 并在控制台提示未实现。
   - `off`：关闭折射，只留令牌加毛玻璃。

## 组件映射（玻璃上哪一层）

- 玻璃浮层：Modal、Drawer、Dropdown、Popover、Tooltip、Select 下拉、
  message/notification、Menu、Segmented。
- 玻璃控件：Button、Input、Select、Switch、Slider、Tabs、Tag、Pagination、Alert。
- 标准材质（内容层）：Card、Table、Form 区域。只给轻微半透明，不要强模糊，
  否则长文本和表格数据不可读。
- 已覆盖清单：Button、Input、Select、Switch、Slider、Segmented、Tabs、Menu、Card、
  Modal、Drawer、Dropdown、Popover、Tooltip、Tag、Badge、Table、Form、Pagination、
  Alert、message/notification。

## Do / Don't（该做 / 不该做）

- Do：让背景内容从玻璃下透出，衬托透光；预览页用彩色渐变或照片背景验证。
- Do：主操作保持语义色层级（蓝色主按钮、红色危险操作），玻璃不等于全灰。
- Do：亮暗两套都测；滑杆两端（极清透、完全着色）都测。
- Don't：全屏玻璃化、内容卡片强模糊、玻璃叠玻璃多层嵌套。
- Don't：写死单一透明度；用户滑杆和系统设置会改变外观。
- Do：折射只挂浮层与导航（弹窗、抽屉、下拉、气泡、菜单、分段控件等）；
  输入框、表格、卡片等内容与高频控件不挂，保性能。

## 折射原理与性能（以 Chrome 为准）

- 原理：canvas 按圆角矩形 SDF（有向距离场）生成位移贴图（中心中性、边缘最强），
  经 SVG feDisplacementMap（位移滤镜）+ `backdrop-filter: url(#lg-refraction)`
  作用到背景，三通道不同强度采样形成边缘色散；贴图拉伸适配任意元素尺寸。
- 挂载范围：`.lg-glass` 与弹窗/抽屉/下拉/气泡/提示/菜单/分段控件等浮层导航；
  内容与高频控件不挂。关 `refraction` 或开降低透明度即退回毛玻璃。
- 性能：折射是逐像素位移，大面积或多层浮层同时出现会增加合成开销；
  卡顿先降 `refractionStrength`、关折射或开启降低透明度。
- `prefers-reduced-transparency` 与 `prefers-contrast: more` 已在样式层兜底，
  改样式时不要删。

## 验证清单

- [ ] 构建通过，预览页能打开，控制台无报错。
- [ ] 浅色/深色、常规版/清透版、滑杆两端、降低透明度，四组状态逐项看过。
- [ ] 弹窗、抽屉、下拉、气泡在彩色背景上文字可读，主按钮层级清楚。
- [ ] 表格用 10 行以上真实数据看过，分页与空状态正常。
- [ ] 图标在实际显示尺寸（16px/32px）下看过，亮暗底都清楚。
- [ ] 在 Chrome 里看过折射开关开/关对照（边缘弯折与色散）；说明以 Chrome 为准、性能注意、非官方出品。

细节见 `references/materials.md`。
