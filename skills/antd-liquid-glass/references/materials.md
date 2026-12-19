# 材质细节参考

## 文件职责

| 文件 | 职责 | 改动注意 |
| --- | --- | --- |
| `index.ts` | 对外导出 | 增删导出时同步 `package.json` 的 exports |
| `LiquidGlassProvider.tsx` | 参数归一、写根元素、包 `ConfigProvider` 与 `App` | 优先级集中在这里 |
| `LiquidGlassFilter.tsx` | 生成位移贴图、渲染两个 SVG 滤镜、挂 `lg-refraction` | 贴图只生成一次 |
| `theme.ts` | 设计令牌（颜色、圆角、控件形态） | 只改令牌不改类名 |
| `glass.css` | 表面、描边、高光、动效、无障碍兜底 | 全局选择器，新增前先归类 |

## 变量语义

数值属调参，会随主题演进漂移，这里只记名字与语义。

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

改材质只改变量，不要在业务样式里复制色值。

## 状态钩子

| 钩子 | 来源 | 作用 |
| --- | --- | --- |
| `html[data-lg-appearance]` | Provider | 浅色 / 深色表面、文字色、描边、投影 |
| `html[data-lg-variant]` | Provider | clear 只换 `--lg-blur-media` 与 `--lg-media-bg` |
| `html.lg-reduce-transparency` | Provider | 含系统偏好；alpha 推到 1，并对命中的玻璃面关滤镜 |
| `html.lg-refraction` | 滤镜组件 | 浮层与导航切到 `url()` 折射，关掉即毛玻璃 |

都写在 `documentElement` 上，Provider 卸载时会清理。挂进 Shadow DOM 时变量能继承，选择器不穿透边界。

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
| 媒体/导航 | `.lg-glass` | 唯一受 clear 影响，走弱折射 |

- 按钮玻璃只给默认色的 outlined / dashed 变体；solid、text、link、ghost 保留语义色。
- 输入类只给 outlined 变体，外壳与内嵌 input 不重复叠玻璃。
- Switch、Slider、Tabs 只有滑块 / 轨道 / 指示条带高光，Segmented 只有选中块；不是整块控件都模糊。
- 浮层内的 Menu / Segmented 用 `--lg-nested-bg` 退回平面。
- 降透明段用 `:is(...)` 逐个点名，不用通配符，避免误伤。
- antd 类名变化会打断覆盖，升级 antd 后按本节重新核对。

## 折射原理（svg）

- 位移贴图：canvas 按圆角矩形 SDF 生成，中心中性、越靠边位移越强，方向沿边缘法线。
- 滤镜：`feImage` 载入贴图，三个通道分别做 `feDisplacementMap`，再经 `feColorMatrix` 与 `screen` 合成，边缘出现色散。
- 挂载：`backdrop-filter: url(#lg-refraction) ...`；贴图 `preserveAspectRatio="none"`，一张图适配所有尺寸。
- 两个 id：`lg-refraction` 给浮层，`lg-refraction-bar` 给 `.lg-glass` 弱折射，避免全宽条带拉出色带。
- 贴图在 effect 里生成，`document` 不存在时返回 null，SSR 安全。
- 引用失败会让整层失效（透明或发黑）：先看 SVG 是否渲染，再看 `lg-refraction` 是否挂上。

## 主题契约

- 内容实色：Card / Table 用 `rgb(var(--lg-surface))`；Tag / Badge / Alert 不挂玻璃。
- 文字浮层恒 regular：clear 不得降低含正文浮层的可读性。
- 文字令牌为实色并过 WCAG AA，避免半透明叠在玻璃上掉对比。
- 语义色保持：主色、成功、警告、错误按系统色层级；主按钮固定白字并显式给 hover / active。
- 动效与对比克制（团队偏好）：不做大面积镜面高光、强色散、夸张回弹，并尊重 `prefers-reduced-motion`、`prefers-contrast`。

## 故障排查

| 现象 | 先查 | 再查 |
| --- | --- | --- |
| 只有半透明实色，没玻璃 | `glass.css` 是否在 reset 之后引入 | 是否被降透明或系统偏好关掉 |
| 浮层没样式 | 浮层实际 DOM 类名是否在表内 | `html` 上是否有 `data-lg-*` 与 `--lg-tint` |
| 文字发灰看不清 | 是否把 clear 用到了文字浮层 | 浮层是否用了半透明文字令牌 |
| 边缘没有弯折 | `engine` 是否 `off`、是否开降透明 | SVG 是否渲染、`lg-refraction` 是否挂上 |
| 滚动卡顿 | 同时可见的玻璃面积与浮层层数 | 降 `refractionStrength`、改 `off` 或开降透明 |
| 深色下边缘发灰 | `data-lg-appearance` 是否切换 | 深色描边与投影是否生效 |
| `useApp` 拿到空对象 | 调用点是否在 Provider 内 | react / antd 是否被打成双份 |

## 验收记录

结论按内核分开写，至少包含：内核与版本（Chrome、WebView2 运行时）、四态组合与 `tint` 两端、`engine` 三项（svg / off / 降透明）、内容层 Card 与 Table 实色且 Tag / Badge / Alert 无玻璃、未覆盖范围（Safari、Firefox、移动端 WebView）。
