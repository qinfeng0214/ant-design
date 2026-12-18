# Ant Design × iOS 27 Liquid Glass（液态玻璃）主题层

把 Ant Design 二次开发成 iOS 27 Liquid Glass（液态玻璃）风格的主题层：
不改上游组件源码，只在 fork（派生仓库）内新增 `liquid-glass/` 目录，
通过设计令牌加材质样式层实现，可与上游持续同步。

- 预览站：https://qinfeng0214.github.io/ant-design/
- Agent skill（智能体技能包）：仓库内 `skills/antd-liquid-glass/SKILL.md`
- 许可：MIT（开放许可），保留上游 Ant Design 的版权与许可声明
- 声明：非 Apple（苹果）官方、非 Ant Design 官方出品，与两家公司无关

## 设计依据

依据 Apple 官方材质指南与 iOS 27 发布说明：

- iOS 27 是 Liquid Glass（液态玻璃）精修：折射更均匀、对比度更高，
  设置新增滑杆，可从极清透调到完全着色。
- 玻璃只用于控件、导航与浮层，浮在内容层上方；内容层用标准材质，
  不要全屏玻璃化，不要滥用。
- 常规版（regular）模糊背景并调整明度，适合文字多的弹框；
  清透版（clear）高度半透明，适合浮在照片、视频上的控件。
- 外观随用户设置变化：透明度偏好、降低透明度、增强对比度都要兜底。

官方来源：

- https://www.apple.com/newsroom/2026/09/major-updates-for-apples-software-platforms-are-now-available
- https://www.apple.com/os/
- https://developer.apple.com/design/human-interface-guidelines/materials

## 使用

```tsx
import { LiquidGlassProvider } from 'antd-liquid-glass';
import 'antd-liquid-glass/glass.css';

export default function App() {
  return (
    <LiquidGlassProvider appearance="light" variant="regular" tint={0.55}>
      {/* 你的页面 */}
    </LiquidGlassProvider>
  );
}
```

参数：

- `appearance`：`light`（浅色）或 `dark`（深色）
- `variant`：`regular`（常规版）或 `clear`（清透版）
- `tint`：玻璃滑杆，0 极清透到 1 完全着色
- `reduceTransparency`：降低透明度兜底开关
- `engine`：折射引擎 `svg`（默认真折射）/ `webgl`（预留）/ `off`（毛玻璃），见下文架构
- `refractionStrength`：位移强度（默认 72），以 Chrome（谷歌浏览器）为准

只想要令牌时可用 `createLiquidGlassTheme(appearance)` 生成
ConfigProvider（全局配置组件）的 theme（主题）对象。

## 架构（三层，折射引擎可插拔）

1. 令牌层：`createLiquidGlassTheme` 设计令牌（系统色、圆角、胶囊控件）。
2. 毛玻璃基底：`glass.css` 半透明材质、边缘高光、弹簧动效，关折射时独立成立。
3. 折射引擎：`engine` 参数切换，组件层不动。
   - `svg`（默认）：SVG 位移滤镜真折射。适用于 web Chrome、Tauri Windows
     （WebView2/Chromium 内核）、Electron。
   - `webgl`：预留接口。将来 macOS 客户端（WKWebView）或形状融合动画时补实现；
     当前选中回退 `svg` 并在控制台提示未实现。
   - `off`：关闭折射，只留令牌加毛玻璃。

## 覆盖组件

Button、Input、Select、Switch、Slider、Segmented、Tabs、Menu、Card、
Modal、Drawer、Dropdown、Popover、Tooltip、Tag、Badge、Table、Form、
Pagination、Alert，以及 message/notification（轻提示/通知）样式。

## 已知限制

- 折射以 Chrome（谷歌浏览器）为准：SDF 位移贴图加 SVG 滤镜实现边缘弯折与色散，
  只挂浮层与导航；关掉 `refraction` 即退回毛玻璃。
- 大面积玻璃与折射会增加浏览器合成开销；低端设备建议开启降低透明度。

## 本地预览

```bash
cd liquid-glass/preview
npm install
npm run dev
```
