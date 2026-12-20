# 材质细节参考

## 官方依据与边界

- macOS 27 Figma 社区套件（桌面优先）：https://www.figma.com/community/file/1651309434229735362/macos-27
- iOS / iPadOS 27 Figma 社区套件（参考）：https://www.figma.com/community/file/1651309003795292092/ios-and-ipados-27
- Apple HIG Materials：https://developer.apple.com/design/human-interface-guidelines/materials
- WWDC25「Meet Liquid Glass」：https://developer.apple.com/videos/play/wwdc2025/219/

引用目的只有一条：确认材质分层与克制原则。先核对 macOS 27 桌面套件，再参考 iOS 27；本目录是 Web 实现，不调用系统材质 API，像素结果与原生不相同；未验收平台（Safari、Firefox、移动端 WebView）不要写成“已支持”。

证据分三档，不能互相替代：

| 手段 | 能拿到 | 本仓库现状 |
| --- | --- | --- |
| 库检索 | 文件、组件与令牌命名、结构 | 做过（antd 源码与社区文件链接） |
| Figma 实测 | 图层尺寸、圆角、内距 | 做过：经授权在 Figma 中用插件从 Apple 组件库（macOS 27）量取；色值仍取 Web CSS 实测 |
| Web CSS 实测 | 本项目渲染出的计算值 | 做过（桌面 Chrome，1440×960） |

下面的色值来自源码与 Web CSS 实测；Web 默认尺寸取本项目舒展档（见下表），Figma 实测单列为样本参考，不直接当 Web 默认。没量过的项不要写“已量取”，Web 适配值（折射态模糊 11、Tooltip 中文约 21、Switch 把手 20）也不要写成套件值。

测量表在线版：https://qinfeng0214.github.io/ant-design/desktop-71.html

## 桌面控件尺寸

### Web 默认（舒展档）

落地值，单位 CSS px，落在 `theme.ts` 令牌：

| 元素 | 取值 | 令牌 |
| --- | --- | --- |
| 控件高度 | 常规 36 / 小 28 / 大 44 | `controlHeight` / `controlHeightSM` / `controlHeightLG` |
| 控件字号 | 14 | `fontSize` |
| 按钮、单行输入、选择、日期 | 圆角 10 | 各组件 `borderRadius` / `borderRadiusSM` / `borderRadiusLG` |
| Segmented | 高 36、圆角 10 | 与按钮同档 |
| 表格上下内距 | 12 / 9 / 6（默认 / middle / small） | `Table.cellPaddingBlock` / `MD` / `SM` |
| 菜单项高 | 36 | `Menu.itemHeight` |
| 下拉面板 / Popover / Modal | 圆角 12 / 20 / 18 | 不变 |
| 按钮横向内距 / 单行输入左右内距 | 16 / 8 | 不变 |
| Switch | 54×24，把手 20、上下各留 2 | 保持不变 |
| Checkbox / Radio | 16；圆角 5.5（仅 Checkbox） | 保持不变 |

- 上一版 Web 默认用 24，被反馈太窄；36 让 14px 中文一行不夹字。三档都是 Web 适配，文字按钮和文本框样本高 24，未标注 Compact。
- 圆角 10 只给矩形单行控件；Segmented 跟按钮同档，其余元素分开声明，不设全局圆角。
- 表格 12 / 9 / 6 是上下内距，不是行高。
- Checkbox 16 由 `controlHeight` 派生，改 36 档时要单独钉住 16；Switch 尺寸已固定，不受影响。

### Figma 套件实测（样本参考）

经授权在 Figma 中用插件从 Apple 组件库（macOS 27）按图层实测，「套件实测」列是 **Figma 设计单位**。只作样本参考，不直接当 Web 默认：

| 元素 | 套件实测（Figma 设计单位） | 说明 |
| --- | --- | --- |
| 图标按钮 | Medium 24×24、XL 36×36 | 样本参考 |
| 文字按钮 | 高 24、圆角 6、横向内距 16 | 按钮基本形态 |
| Text Field | 高 24、左右内距 8 | 与 Combo Box 同高 |
| Combo Box | 高 24 | |
| Segmented | 高 24、圆角 6 | |
| Checkbox | 16、圆角 5.5 | 与 Web 相同 |
| Radio | 16 | 与 Web 相同 |
| Menu Item | 高 24 | |
| Dropdown / Select 下拉面板 | 圆角 12 | 与 Web 相同 |
| Popover Body | 圆角 20 | 与 Web 相同 |
| Switch | 54×24（iOS 套件 64×28） | 与 Web 相同 |
| Tooltip | 49×18、内距 3/6/2/6 | Web 中文约 21 |
| Table Row | 20 | 样例密度，不是行高令牌 |

- 套件样本只用于和 Figma 逐层比对、并排截图或贴齐设计稿密度；不要倒填回 Web 默认，也不要为了对齐它把全局控件改回 24。
- Switch 内部上下留 2、圆把手 20 是 Web 适配，不是套件值；Checkbox 16 / 圆角 5.5 与 Radio 16 保持不变。
- Tooltip 中文行高收紧到约 21 是适配，英文单行仍按 18。

弹窗底部按钮（用户参考适配）：

| 位置 | 参考值（CSS px） |
| --- | --- |
| 按钮高度 | 40 |
| 按钮圆角 | 10 |
| 弹窗内距 | 26 |
| 正文到操作区 | 32 |
| 按钮间距 | 12 |

- Modal 底部按钮的高 40、内距 26 / 32 / 12 是用户参考适配，属于弹窗 footer 的例外；不要用常规 36 改掉它，也不要扩散到全局控件。圆角 10 与 Web 默认一致，但仍由 footer 单独声明。
- 圆角按元素分开，不设全局圆角；Checkbox、下拉面板、Popover、Modal 不在本轮调整内，保持原值。Modal 18 来自用户参考图，官方 Alert Side-by-side 是 260×152、r10 的单行告警示例，固定尺寸 + 小圆角，不能当弹窗规范，也不要因为默认圆角是 10 就把 Modal 改成 10。
- 折射态模糊 11 是 Web 值，套件没有对应项：只给 DatePicker、Select、Popover；其他玻璃面（Modal、Drawer、Menu、Tooltip 等）保持现值，不做统一化。
- 这些尺寸落在 `theme.ts` 令牌与 `glass.css` 的浮层圆角、`--lg-refraction-blur` 上，别在业务样式里写死。

## 文件职责

| 文件 | 职责 | 改动注意 |
| --- | --- | --- |
| `index.ts` | 对外导出 | 增删导出时同步 `package.json` 的 exports |
| `LiquidGlassProvider.tsx` | 参数归一（含 `auto` 明暗）、写根元素、包 `ConfigProvider` 与 `App` | 优先级集中在这里 |
| `LiquidGlassFilter.tsx` | 生成位移贴图、渲染 SVG 滤镜、挂 `lg-refraction` | 贴图只生成一次 |
| `spring.ts` | 二阶阻尼弹簧的位移与速度 | 按秒推进，改目标时保留速度，静止后精确停靠 |
| `useGlassSprings.ts` | 绑定与清理三个控件，监听系统减少动态偏好 | Provider 共享运行时，动态插入的控件自动接入 |
| `switchSpring.ts`、`sliderSpring.ts`、`segmentedSpring.ts` | 各控件的弹性反馈 | 不接管表单值或焦点，不依赖 WebGL |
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
| `--lg-refraction-blur` | 折射态模糊：组内默认 5px，DatePicker / Select / Popover 三处覆盖为 11px，别再统一放大 |
| `--lg-popup-*` | 弹窗与确认框共用的内边距、标题与按钮间距 |
| `--lg-modal-primary-bg` / `--lg-modal-primary-bg-hover` / `--lg-modal-primary-bg-active` / `--lg-modal-primary-fg` | 弹窗 footer 主按钮的底 / hover / active / 文字；暗色为 `#e5e5ea` 浅中性底 + 深字 |
| `--lg-seg-track` / `--lg-seg-thumb-bg` / `--lg-seg-thumb-shadow` | Segmented 轨道浓度、选中胶囊底色与投影 |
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
- 语义色保持：主色、成功、警告、错误按系统色层级；全局主按钮白字，弹窗 footer 主按钮例外——亮色白底深字、暗色 `#e5e5ea` 浅底深字（hover `#fff`、active `#c7c7cc`），都显式给 hover / active。
- 选中态：Segmented 轨道中性灰 + 实色胶囊（亮 `#fff` / 暗 `#636368`），靠明度差与细影分层；Menu 选中文字亮 `#005FC4` / 暗 `#6BB6FF`，Tabs 选中文字亮 `#0071E3` / 暗 `#6BB6FF`；分页当前页文字亮 `#0071E3` / 暗 `#6BB6FF`。亮色当前页与普通页同底色（1.00:1），只靠 1px 描边和数字区分。
- 删除类确认：`Popconfirm` 显式 `okButtonProps={{ danger: true }}`，`Modal.confirm` 用 `okButtonProps: { danger: true }`；不要依赖主题替它变红。
- 尺寸：Web 默认走舒展档，Figma 样本只作参考；圆角按元素分开，不设全局圆角。明细见「桌面控件尺寸」。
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
| 暗色弹窗主按钮发蓝 / 发灰 | `--lg-modal-primary-bg` 是否 `#e5e5ea`、`-fg` 是否深字 | 是否被业务样式覆盖 |
| 删除确认的 OK 不是红的 | 是否显式 `okButtonProps={{ danger: true }}` | 是否被全局 `colorPrimary` 覆盖 |
| Segmented 选中块看不出来 | `--lg-seg-track` / `--lg-seg-thumb-bg` 是否被覆盖 | 浮层内是否退回 `--lg-nested-bg` |
| 分页当前页和普通页糊在一起 | 亮色本来就是同底色，靠描边 + 数字 | 当前页是否压在有色玻璃面上 |
| 下拉面板 / 气泡圆角不对 | 是否被统一成 16 或 999 | 按 12 / 20 分开声明 |
| 折射态背景字影压不住 | 三个浮层是否都是 `--lg-refraction-blur: 11px` | 是否被组内 5px 默认值盖回去 |

## 验收记录

按内核分开写，至少包含：内核与版本（Chrome、WebView2 运行时）、`appearance` 三态与 `tint` 两端、四态组合、`engine` 三项（svg / off / webgl，webgl 未实现且回退 svg）、降透明独立开关（提前于 engine，不当作 engine 的第四项）、三种形状（常规 / 横条 / 竖条 `.lg-glass-vertical`）、指针高光与 `data-lg-scrolled`、`data-lg-backdrop` 在纯色与照片背景上的表现（照片应保持中性）、未覆盖范围（Safari、Firefox、移动端 WebView）。

选中态与按钮（桌面 Chrome 实测，1440×960）：暗色弹窗主按钮 `#e5e5ea` 深字，静止 13.7:1、hover 16.5:1、active 10.5:1；亮色白底深字 16.5:1、active 15.2:1。Segmented 选中胶囊与轨道 1.27:1 / 1.47:1，选中文字 16.8:1 / 5.5:1。Menu 选中文字 5.57:1 / 5.73:1。分页当前页文字 4.70:1 / 7.91:1，亮色当前页与普通页同底色。删除类 `Popconfirm` 要看到 danger OK 按钮。

尺寸与圆角：按「桌面控件尺寸」的舒展档核对控件 36 / 28 / 44、圆角 10、表格 12 / 9 / 6、菜单 36；Switch、Checkbox、Radio 与弹窗 footer 尺寸未变，回归时一并看。紧凑档 24 / 6 不能写成 Web 默认，色值也不能写成“Figma 实测”。

自动化冒烟：先 `npm run dev -- --port 4188` 起预览，再把临时装的 `playwright-core` 指给脚本——`npm i --prefix $env:TEMP\lg-pw playwright-core`，然后 `$env:PLAYWRIGHT_CORE_PATH = "$env:TEMP\lg-pw\node_modules\playwright-core"; node liquid-glass/preview/tests/optics.mjs`（在仓库根目录跑，退出码非 0 即失败）。
