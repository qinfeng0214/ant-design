# 材质细节参考

## 官方依据与边界

- Apple HIG Materials：https://developer.apple.com/design/human-interface-guidelines/materials
- WWDC25「Meet Liquid Glass」：https://developer.apple.com/videos/play/wwdc2025/219/
- iOS 页面：https://www.apple.com/os/ios/

引用目的只有一条：确认材质分层与克制原则。本目录是 Web 实现，不调用系统材质 API，像素结果与 iOS 原生不相同；未验收平台（Safari、Firefox、移动端 WebView）不要写成“已支持”。

## 文件职责

| 文件 | 职责 | 改动注意 |
| --- | --- | --- |
| `index.ts` | 对外导出 | 增删导出时同步 `package.json` 的 exports |
| `LiquidGlassProvider.tsx` | 参数归一（含 `auto` 明暗）、写根元素、包 `ConfigProvider` 与 `App` | 优先级集中在这里 |
| `LiquidGlassFilter.tsx` | 生成位移贴图、渲染 SVG 滤镜、挂 `lg-refraction` | 贴图只生成一次 |
| `useGlassInteraction.ts` | 指针高光：命中面 + `data-lg-lit` + `--lg-light-x/y` | 只写内联变量，不触发重渲染 |
| `useGlassEnvironment.ts` | 环境明暗：`.lg-glass` 中心点采样、写 `data-lg-backdrop` / `data-lg-scrolled` | 不截图、不读图片像素 |
| `theme.ts` | 设计令牌（颜色、圆角、控件形态） | 只改令牌不改类名 |
| `glass.css` | 表面、描边、高光、动效、无障碍兜底 | 全局选择器，新增前先归类 |

## 变量语义

| 变量 | 含义 |
| --- | --- |
| `--lg-tint` | 玻璃滑杆 0–1，Provider 写入并钳制，1 即完全不透明 |
| `--lg-alpha` / `--lg-alpha-strong` | 常规版表面不透明度，文字浮层恒用这一套 |
| `--lg-alpha-clear` | 清透版不透明度，**只被 `.lg-glass` 使用** |
| `--lg-blur` / `--lg-blur-media` | 通用模糊半径 / 媒体导航面模糊半径，clear 只换后者 |
| `--lg-saturate` | 背景饱和度 |
| `--lg-surface` | 表面基色，RGB 三元组，配合 `rgb(... / alpha)` |
| `--lg-fg` / `--lg-fg-strong` | 玻璃面上的文字色 |
| `--lg-border` / `--lg-highlight` / `--lg-edge-dark` / `--lg-shadow` | 描边、镜面高光、边缘暗部、投影 |
| `--lg-glass-bg` / `--lg-glass-bg-strong` | 预组合表面色 |
| `--lg-media-bg` | `.lg-glass` 专用表面色，clear 与降透明都改它 |
| `--lg-nested-bg` | 浮层内部次级面，用于避免叠玻璃 |
| `--lg-popup-*` | 弹窗与确认框共用的内边距、标题与按钮间距 |
| `--lg-light-x` / `--lg-light-y` | 指针高光位置，百分比，宿主写在带 `data-lg-lit` 的面上 |
| `--lg-light-alpha` / `--lg-light` | 高光强度与径向渐变本体 |
| `--lg-scrim` / `--lg-brightness` / `--lg-contrast` | 环境压暗层、折射下的明度与对比微调 |

改材质只改变量，不要在业务样式里复制色值。

## 状态钩子

| 钩子 | 来源 | 作用 |
| --- | --- | --- |
| `html[data-lg-appearance]` | Provider | 解析后的浅色 / 深色表面、文字色、描边、投影 |
| `html[data-lg-variant]` | Provider | clear 只换 `--lg-blur-media` 与 `--lg-media-bg` |
| `html.lg-reduce-transparency` | Provider | 独立开关（含系统偏好），优先于 `engine`；alpha 推到 1，并对命中的玻璃面关滤镜 |
| `html.lg-refraction` | 滤镜组件 | 浮层与导航切到 `url()` 折射，关掉即毛玻璃 |
| `[data-lg-lit]` | `useGlassInteraction` | 该面正在被指针照亮，读 `--lg-light-x/y` |
| `[data-lg-backdrop]` | `useGlassEnvironment` | 按纯色背景合成估算的背景下层明暗（`light` / `dark`），不是外观，也不是像素采样 |
| `[data-lg-scrolled]` | `useGlassEnvironment` | 贴顶导航已滚动，内容从下方滑过 |
| `[data-lg-scene]` | 宿主 | 场景提示，只认 `light` / `dark`；优先于纯色推断 |

- 全局钩子都写在 `documentElement` 上，Provider 卸载时清理；`data-lg-lit` / `data-lg-backdrop` / `data-lg-scrolled` 写在玻璃面自身。
- 挂进 Shadow DOM 时变量能继承，选择器不穿透边界。

## 环境自适应（useGlassEnvironment）

- 采样位：`.lg-glass` 元素中心的视口坐标，`elementsFromPoint` 取命中栈，跳过自身子树与上层元素。
- 判定顺序：被覆盖元素（或其祖先）的 `data-lg-scene` → 玻璃面自身的祖先（回退）→ 向上合成纯色 `background-color` 求感知亮度。
- 未显式标注场景时，采样遇到媒体元素、SVG、iframe、背景图、渐变、滤镜或无法解析的颜色，保持中性并清除 `data-lg-backdrop`。中心点命中测试有局限，例如它可能跳过 `pointer-events: none` 的背景。宿主明确知道明暗时可标注 `data-lg-scene`。
- 全透明到底时退回 `data-lg-appearance` 声明的基色，避免整页无判定。
- 触发：capture 阶段 `scroll`、`resize`、`ResizeObserver`（只看玻璃面）、`MutationObserver`（childList、class、`data-lg-scene`、`hidden`、`data-lg-appearance`）；采样节点的 `style` 变化由**独立的轻量 observer 按节点单独监听**，不全树监听 style。rAF 合帧 + 百毫秒级节流，先读后写。
- 明确不做：截图、canvas 回读、读图片像素、全树 `style` 监听。照片/视频/渐变背景上的明暗无法推断，此时保持中性（不写 `data-lg-backdrop`），需要宿主给 `data-lg-scene`。

```tsx
<header className="lg-glass" data-lg-scene="dark">…</header>
```

## 指针高光（useGlassInteraction）

- 命中面：`.lg-glass`、`.ant-modal-container`、`.ant-drawer-section`、`.ant-popover-container`、`.ant-dropdown-menu`、`.ant-select-dropdown`、`.ant-segmented`，以及默认色的描边 / 虚线按钮 `.ant-btn-color-default.ant-btn-variant-outlined` / `.ant-btn-color-default.ant-btn-variant-dashed`；solid、text、link、ghost 按钮不在命中面内，disabled 面（`[disabled]`、`[aria-disabled="true"]`、`.ant-btn-disabled`）跳过。`closest` 取最内层。
- 写 `--lg-light-x` / `--lg-light-y` 为百分比并加 `data-lg-lit=""`；切换命中面先清旧面，避免残留。
- 关闭条件：`prefers-reduced-motion: reduce`、`prefers-reduced-transparency: reduce`、`prefers-contrast: more`、`forced-colors: active`；此时样式停在 `50% 0%` 的静态高光。
- 触屏/手写笔走同一路径，由 `pointerleave` / `pointercancel` / 窗口失焦收尾。

## antd 6 选择器

`glass.css` 同时保留旧类名做跨版本兼容，新代码按左列写。

| 组件 | antd 6 | 兼容旧类名 |
| --- | --- | --- |
| Modal | `.ant-modal-container` | `.ant-modal-content` |
| Drawer | `.ant-drawer-section`（贴边侧按方位收角） | `.ant-drawer-content` |
| Popover | `.ant-popover-container` | `.ant-popover-inner` |
| Tooltip | `.ant-tooltip-container`（文字色改 `--lg-fg`） | `.ant-tooltip-inner` |
| message / notification | `.ant-message-notice` / `.ant-notification-notice` | — |
| Dropdown / Select / DatePicker | `.ant-dropdown-menu` / `.ant-select-dropdown` / `.ant-picker-panel-container` | — |
| Menu / Segmented | `.ant-menu.ant-menu-root` / `.ant-segmented` | — |

分组职责：

| 组 | 成员 | 说明 |
| --- | --- | --- |
| 浮层 | 上表全部 | 表面 + 描边 + 高光，恒常规版 |
| 折射 | 浮层 + Tooltip | 仅 `html.lg-refraction` 下生效 |
| 控件 | Button、Input、Select、Switch、Slider、Segmented、Pagination | 部分挂玻璃，见下 |
| 内容 | Card、Table、Tag、Badge、Alert | Card / Table 实色；Tag / Badge / Alert 无玻璃 |
| 媒体/导航 | `.lg-glass`（竖条加 `.lg-glass-vertical`） | 唯一受 clear 影响，走弱折射 |

- 按钮玻璃只给默认色的 outlined / dashed 变体；solid、text、link、ghost 保留语义色。
- 输入类只给 outlined 变体，外壳与内嵌 input 不重复叠玻璃。
- Switch、Slider、Tabs 只有滑块 / 轨道 / 指示条带高光，Segmented 只有选中块。
- 浮层内的 Menu / Segmented 用 `--lg-nested-bg` 退回平面。
- 降透明段用 `:is(...)` 逐个点名，不用通配符，避免误伤。
- antd 类名变化会打断覆盖，升级 antd 后按本节重新核对。

## 折射原理（svg）

- 位移贴图：canvas 按圆角矩形 SDF 生成，中心中性、越靠边位移越强，方向沿边缘法线；两路位移——主位移 + 略弱位移——再 `screen` 合成，得到克制的边缘色散。
- 按形状出三档贴图，避免全宽 / 全高条带被拉伸后拉出色带：

| 滤镜 ID | 设计比例 | 用途 |
| --- | --- | --- |
| `#lg-refraction` | 1:1 | 浮层、弹窗、抽屉 |
| `#lg-refraction-bar` | 8:1 | 顶栏、横向条带 |
| `#lg-refraction-side` | 1:8 | 侧栏、竖向 `.lg-glass-vertical` |

- 条带两档的位移强度低于常规档，具体倍率以 `PROFILES` 为准，不要抄进业务样式。
- 挂载：`backdrop-filter: url(#…) blur() saturate() brightness() contrast()`；贴图 `preserveAspectRatio="none"`，按比例拉伸到元素。
- `feImage` 不显式写百分比 `x` / `y` / `width` / `height`：本 SVG 是 0×0 的隐藏容器，百分比会按零尺寸视口解析，贴图被算成 0 或错位尺寸，整块面跟着位移；省略后走滤镜图元默认区域，铺满 `-10% / 120%` 的滤镜区。
- 回归看法：黑白斜纹背景（`repeating-linear-gradient`）上开关 `html.lg-refraction`，边缘应有差异、中心应无位移；`optics.mjs` 就按这个对照逐像素比对红通道。
- 合成区比元素外扩一档（`x/y` 取负、宽高大于 100%），只为给后续 blur 留背景余量，位移仍向内采样。
- 贴图在 effect 里生成并按模块缓存，`document` 不存在时返回 null，SSR 安全；强度不为正时不挂滤镜。
- 引用失败会让整层失效（透明或发黑）：先看 SVG 是否渲染，再看 `lg-refraction` 类名是否挂上、对应 id 是否生成。

## 主题契约

- 内容实色：Card / Table 用 `rgb(var(--lg-surface))`；Tag / Badge / Alert 不挂玻璃。
- 文字浮层恒 regular：clear 不得降低含正文浮层的可读性。
- 正文使用实色令牌。分别检查亮暗外观、不同背景与着色两端的实际文字对比度，不能由令牌色值推断整页符合 WCAG AA。
- 语义色保持：主色、成功、警告、错误按系统色层级；主按钮固定白字并显式给 hover / active。
- 动效与对比克制（团队偏好），并尊重 `prefers-reduced-motion`、`prefers-contrast`、`forced-colors`。

## 故障排查

| 现象 | 先查 | 再查 |
| --- | --- | --- |
| 只有半透明实色，没玻璃 | `glass.css` 是否在 reset 之后引入 | 是否被降透明或系统偏好关掉 |
| 浮层没样式 | 浮层实际 DOM 类名是否在表内 | `html` 上是否有 `data-lg-*` 与 `--lg-tint` |
| 文字发灰看不清 | 是否把 clear 用到了文字浮层 | 浮层是否用了半透明文字令牌 |
| 边缘没有弯折 | `engine` 是否 `off`、是否开降透明 | SVG 是否渲染、对应 `#lg-refraction*` 是否生成 |
| 整块面整体位移 / 贴图尺寸为 0 | `feImage` 是否被写了百分比 `x/y/width/height` | 滤镜区是否仍是 `-10% / 120%` |
| 竖向条带横向色带 | 是否漏了 `.lg-glass-vertical` | 该形状是否该用 `#lg-refraction-side` |
| 高光不跟随 | 面是否在命中面选择器内 | 是否命中 reduced-motion / 降透明 / forced-colors |
| 背景明暗不更新 | 背景是否为纯色；是否给了 `data-lg-scene` | 玻璃面是否在视口内、是否只有一张玻璃面 |
| 背景是图片 / 视频 / 渐变 | 保持中性属预期，不能推断明暗 | 需要确定性时由宿主补 `data-lg-scene` |
| 滚动卡顿 | 同时可见的玻璃面积与浮层层数 | 降 `refractionStrength`、改 `off` 或开降透明 |
| `useApp` 拿到空对象 | 调用点是否在 Provider 内 | react / antd 是否被打成双份 |

## 验收记录

按内核分开写，至少包含：内核与版本（Chrome、WebView2 运行时）、`appearance` 三态与 `tint` 两端、四态组合、`engine` 三项（svg / off / webgl，webgl 未实现且回退 svg）、降透明独立开关（提前于 engine，不当作 engine 的第四项）、三种形状（常规 / 横条 / 竖条 `.lg-glass-vertical`）、指针高光与 `data-lg-scrolled`、`data-lg-backdrop` 在纯色与照片背景上的表现（照片应保持中性）、未覆盖范围（Safari、Firefox、移动端 WebView）。

自动化冒烟：先 `npm run dev -- --port 4188` 起预览，再把临时装的 `playwright-core` 指给脚本——`npm i --prefix $env:TEMP\lg-pw playwright-core`，然后 `$env:PLAYWRIGHT_CORE_PATH = "$env:TEMP\lg-pw\node_modules\playwright-core"; node liquid-glass/preview/tests/optics.mjs`（在仓库根目录跑，退出码非 0 即失败）。
