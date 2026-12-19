# Ant Design × iOS 27 Liquid Glass（液态玻璃）主题层

把 Ant Design 二次开发成 iOS 27 Liquid Glass（液态玻璃）风格的主题层：
不改上游组件源码，只在 fork（派生仓库）内新增 `liquid-glass/` 目录，
通过设计令牌加材质样式层实现，可与上游持续同步。

- 预览站：https://qinfeng0214.github.io/ant-design/
- Agent skill（智能体技能包）：仓库内 `skills/antd-liquid-glass/SKILL.md`
- 许可：MIT，保留上游 Ant Design 的版权与许可声明
- 声明：这是 Web 层风格参考，不调用任何系统材质 API，不是 Apple 或 Ant Design 官方实现，与两家公司无关

## 设计依据与真实边界

官方来源（只用于理解设计意图，不是实现依据）：

- Apple HIG Materials：https://developer.apple.com/design/human-interface-guidelines/materials
- WWDC25「Meet Liquid Glass」：https://developer.apple.com/videos/play/wwdc2025/219/
- iOS 页面：https://www.apple.com/os/ios/

边界：

- `backdrop-filter` 只处理元素**背后的已合成像素**，不做截图、canvas 回读或图片取色。
- 材质参数是本项目的调参结果，与 iOS 原生材质不逐像素一致。
- 验收范围：桌面 Chrome、Tauri Windows（WebView2）。Safari、Firefox、移动端 WebView 未验收。
- `webgl` 引擎只是预留接口，选中会告警并回退 `svg`。

## 使用

```tsx
import { LiquidGlassProvider } from 'antd-liquid-glass';
import 'antd-liquid-glass/glass.css';

export default function App() {
  return (
    <LiquidGlassProvider appearance="auto" variant="regular" tint={0.55}>
      {/* 你的页面 */}
    </LiquidGlassProvider>
  );
}
```

参数：

- `appearance`：`light`（默认）/ `dark` / `auto`（跟随系统 `prefers-color-scheme` 并实时响应）
- `variant`：`regular`（常规版）或 `clear`（清透版）
- `tint`：玻璃滑杆，0 极清透到 1 完全着色
- `reduceTransparency`：降低透明度兜底开关
- `engine`：折射引擎 `svg`（默认真折射）/ `webgl`（预留）/ `off`（毛玻璃）
- `refractionStrength`：位移强度（默认 72），以 Chrome 为准，`<= 0` 时不挂滤镜

只想要令牌时可用 `createLiquidGlassTheme(appearance)` 生成 ConfigProvider 的 theme 对象。

## 架构（令牌 + 材质 + 折射）

1. 令牌层：`createLiquidGlassTheme` 设计令牌（系统色、圆角、胶囊控件）。
2. 材质层：`glass.css` 半透明表面、边缘高光、环境自适应、弹簧动效，关折射时独立成立。
3. 折射引擎：`engine` 参数切换，组件层不动。
   - `svg`（默认）：SDF 位移贴图 + `feDisplacementMap`，按形状分三档——
     常规（浮层）、横条（顶栏）、竖条（侧栏 `.lg-glass-vertical`）。
   - `webgl`：预留接口，当前回退 `svg` 并在控制台提示。
   - `off`：关闭折射，只留令牌加毛玻璃。

## 交互与自适应

- 动态光照：`useGlassInteraction` 在指针移动时给最近的玻璃面写 `data-lg-lit` 与
  `--lg-light-x` / `--lg-light-y`（百分比），rAF 合帧，不触发 React 重渲染；
  减少动态、降透明、强对比、强制色下自动停用；disabled 控件跳过。
- 环境明暗：`useGlassEnvironment` 采样 `.lg-glass` 中心点重叠的纯色背景，写
  `data-lg-backdrop="light|dark"`；贴顶导航滚动后写 `data-lg-scrolled`。
  照片、视频、渐变、canvas 无法推断，需要宿主给 `data-lg-scene="light|dark"` 提示。
- 两者都不读图片像素、不截图、不轮询样式。

## 覆盖组件

- 控件和导航包括 Button、Input、InputNumber、Select、Switch、Slider、Segmented、Tabs、Menu 和 Pagination。
- 浮层包括 Modal、Drawer、Dropdown、Popover、Popconfirm、Tooltip、DatePicker、ColorPicker、Tour、message 和 notification。ColorPicker 只在外层气泡使用玻璃。
- Card 和 Table 保持实色。Form、List、Tag、Badge 和 Alert 的内容不叠加玻璃。
- 其他组件继承全局设计令牌。自定义导航可使用 `.lg-glass`，竖向侧栏同时加上 `.lg-glass-vertical`。

## 已知限制

- 折射以 Chrome 为准。使用 `engine="off"` 保留毛玻璃。只有省略 `engine` 时，`refraction={false}` 才生效。
- 背景明暗只认纯色合成与 `data-lg-scene`，照片/视频/渐变上保持中性。
- 大面积玻璃与折射会增加浏览器合成开销；低端设备建议开启降低透明度。

## 本地预览

```bash
cd liquid-glass/preview
npm install
npm run dev
```
