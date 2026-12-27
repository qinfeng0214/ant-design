# Ant Design × iOS 27 Liquid Glass（液态玻璃）主题层

`antd-liquid-glass` 为 Ant Design 6 提供桌面主题、材质样式和 SVG 折射效果。主题包独立发布，宿主项目继续使用自己的 React 和 antd。

- 包名：`antd-liquid-glass@1.1.1`
- 预览站：https://qinfeng0214.github.io/ant-design/
- Agent skill（智能体技能包）：仓库内 `skills/antd-liquid-glass/SKILL.md`
- 许可：MIT，保留上游 Ant Design 的版权与许可声明
- 声明：这是 Web 层风格参考，不调用任何系统材质 API，不是 Apple 或 Ant Design 官方实现，与两家公司无关

## Splitter 快速反拖兼容补丁

主题包的开发依赖和预览站分别锁定 antd 6.7.5。在 `liquid-glass` 或 `liquid-glass/preview` 执行 `npm ci` 时，`prepare` 会修复当前目录下 antd 的 `es` 和 `lib` 两个入口。使用 `--ignore-scripts` 时，在对应目录手动执行 `npm run prepare`。按住分隔条沿调整方向移动后，下一次按下可立即反向拖动。静止双击仍走原有的 300 ms 判断。

主题包仍将 antd 作为 peer。项目使用本版主题包且本地直接安装了 antd 6.7.4 或 6.7.5 时，可在项目根目录运行 `node node_modules/antd-liquid-glass/scripts/patch-splitter.mjs`，或把这条命令纳入本项目的安装流程。请先保留已有的本地改动。脚本仅接受已核对的版本和文件内容，不会自动调整外部项目的依赖。升级 antd 前需确认上游是否已修复并重新验证快速反拖与双击。

## 桌面交互组件

从 `antd-liquid-glass` 导入 `LiquidGlassTour` 和 `LiquidGlassRate`。导览由宿主管理 `open` 和 `onClose`，评分支持 `allowHalf`。这两个组件需要在使用处显式引入。

## 设计依据与真实边界

官方来源（只用于理解设计意图，不是实现依据）：

- Apple HIG Materials：https://developer.apple.com/design/human-interface-guidelines/materials
- WWDC25「Meet Liquid Glass」：https://developer.apple.com/videos/play/wwdc2025/219/
- iOS 页面：https://www.apple.com/os/ios/

边界：

- `backdrop-filter` 只处理元素**背后的已合成像素**，不做截图、canvas 回读或图片取色。
- 材质参数是本项目的调参结果，与 iOS 原生材质不逐像素一致。
- 验收范围：桌面 Chrome、Edge、Electron、Tauri Windows（WebView2）。Safari、Firefox、移动端 WebView 未验收。
- `webgl` 引擎只是预留接口，选中会告警并回退 `svg`。

## 环境要求

| 项 | 要求 |
| --- | --- |
| antd | `^6.0.0`（peerDependency） |
| react / react-dom | `^18.0.0 \|\| ^19.0.0`（peerDependency） |
| 构建器 | npm 包提供编译好的 JS 和类型声明。直接引用源码时，构建器需能编译 `liquid-glass/src` 下的 `.tsx`，JSX 使用 `react-jsx` |
| 依赖去重 | react、react-dom、antd 各只能有一份，否则 Provider 上下文与 `App.useApp` 会断（Vite 用 `resolve.dedupe`，webpack 用 `resolve.alias`） |

## 安装

### 安装 1.1.1

包已发布到 npm：[antd-liquid-glass](https://www.npmjs.com/package/antd-liquid-glass)。在宿主项目根目录按所用包管理器安装：

```bash
# npm
npm install antd@6 @ant-design/icons@6 antd-liquid-glass@1.1.1

# pnpm
pnpm add antd@6 @ant-design/icons@6 antd-liquid-glass@1.1.1

# yarn
yarn add antd@6 @ant-design/icons@6 antd-liquid-glass@1.1.1
```

- `antd@6` 满足主题层 `peerDependencies` 要求的 `antd ^6.0.0`；宿主项目提供相同版本的 `react` 和 `react-dom`，支持 18 和 19。
- `@ant-design/icons@6` 供示例中的图标使用，主题层本身不依赖它。
- 不需要额外安装运行时依赖：包内只 import `antd` / `react` / `react-dom`，全部走 peer。

### 发布形态与类型

`package.json` 配置为**双模块 + 类型**，产物由 `npm run build`（`build.mjs`）生成到 `dist/`，
`npm pack` 会通过 `prepack` 自动先构建：

| 入口 | 文件 | 用途 |
| --- | --- | --- |
| `exports["."].import` | `dist/index.js` | ESM（Vite / webpack 5 / Node ESM） |
| `exports["."].require` | `dist/index.cjs` | CJS（Node / 旧工具链） |
| `exports["."].types` | `dist/index.d.ts` | TypeScript 类型（同目录含分模块 d.ts） |
| `exports["./glass.css"]` | `dist/glass.css` | 样式文件（需显式引入，不做自动注入） |

- `react` / `react-dom` / `antd` 不打进产物，保持外部依赖，与 `peerDependencies` 一致。
- `files` 包含 `dist`、可选的 Splitter 补丁脚本、更新日志和许可证；`sideEffects` 保留 `**/*.css`，避免打包器把样式摇掉。
- 源码仓库不提交 dist，npm pack 自动构建。
- 发布前用 `npm pack --dry-run` 核对文件清单。

## 快速开始

```tsx
import { App, Button } from 'antd';
import 'antd/dist/reset.css';
import 'antd-liquid-glass/glass.css';
import { LiquidGlassProvider } from 'antd-liquid-glass';

function Actions() {
  const { message } = App.useApp();
  return <Button onClick={() => message.success('已保存')}>确认框</Button>;
}

export default function Page() {
  return (
    <LiquidGlassProvider appearance="auto" variant="regular" tint={0.55}>
      <Actions />
    </LiquidGlassProvider>
  );
}
```

- 样式顺序固定为 `antd/dist/reset.css` → `glass.css` → 业务样式，顺序错了玻璃面会被覆盖。
- 直接引用仓库源码时，按调用文件的位置分别指向 `liquid-glass/src/index.ts` 和 `liquid-glass/src/glass.css`。
- Provider 内已包 `ConfigProvider` + antd `App`，子组件只能用 `App.useApp()`，**不要**用静态
  `message` / `notification` / `modal`，否则拿不到主题上下文。
- Provider 会多渲染一层 antd `App` 容器节点；满屏布局若依赖根节点高度需自行处理。

## API

### `<LiquidGlassProvider>`

| 参数 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| appearance | 明暗外观；`auto` 读 `prefers-color-scheme` 并监听变化 | `'light' \| 'dark' \| 'auto'` | `'light'` |
| variant | 材质档位；`clear` 更清透，只作用于 `.lg-glass` | `'regular' \| 'clear'` | `'regular'` |
| tint | 玻璃着色滑杆，Provider 内钳制到 0–1 | number | `0.55` |
| reduceTransparency | 此项或系统降低透明度偏好开启时，停用折射与背景模糊 | boolean | `false` |
| refraction | 是否启用折射；仅当省略 `engine` 时生效 | boolean | `true` |
| engine | 折射引擎；`webgl` 未实现，选中告警并回退 `svg` | `'svg' \| 'webgl' \| 'off'` | `'svg'` |
| refractionStrength | 位移强度，`<= 0` 时不挂滤镜 | number | `72` |
| children | 子树 | `ReactNode` | - |

- `appearance="auto"` 下 SSR 首屏按 light 渲染，挂载后再跟随系统，首帧闪一下属正常。
- 显式传 `light` / `dark` 时不受系统影响。
- 一个 document 只挂一个 Provider；作用域是当前 document，iframe 与新窗口拿不到这些变量。
- 卸载时会清掉自己写入的全局状态，不会污染后续页面。

### 其他导出

| 导出 | 说明 |
| --- | --- |
| `createLiquidGlassTheme(appearance)` | 只取令牌时用，返回可传给 `ConfigProvider` 的 `ThemeConfig` |
| `<LiquidGlassFilter enabled strength />` | 折射滤镜层，Provider 已自动挂载；手写 `ConfigProvider` 时才需自己放 |
| `LiquidGlassTour` / `LiquidGlassTourProps` | 受控导览组件及其属性类型 |
| `LiquidGlassRate` | 支持整星和半星选择的评分组件 |
| `LG_REFRACTION_FILTER_ID` | 默认（常规浮层）滤镜 id：`lg-refraction` |
| 类型 `LiquidGlassAppearance` / `LiquidGlassVariant` / `LiquidGlassEngine` / `LiquidGlassProviderProps` / `LiquidGlassFilterProps` | TypeScript 类型 |

- 另外两个滤镜 id 在实现内部使用，未从入口导出：`lg-refraction-bar`（顶栏横条）、`lg-refraction-side`（侧栏竖条）。
- 想只拿令牌、自己接管滤镜与材质时用 `createLiquidGlassTheme`，但 `glass.css` 仍需引入。

## 架构（令牌 + 材质 + 折射）

1. 令牌层：`createLiquidGlassTheme` 设计令牌（系统色、圆角、胶囊控件）。
2. 材质层：`glass.css` 半透明表面、边缘高光、环境自适应、弹簧动效，关折射时独立成立。
3. 折射引擎：`engine` 参数切换，组件层不动。
   - `svg`（默认）：SDF 位移贴图 + `feDisplacementMap`，按形状分三档——
     常规（浮层）、横条（顶栏）、竖条（侧栏 `.lg-glass-vertical`）。
   - `webgl`：预留接口，当前回退 `svg` 并在控制台提示。
   - `off`：关闭折射，只留令牌加毛玻璃。

尺寸基线（桌面 Web 舒展档，落在 `theme.ts` 令牌）：

| 元素 | 取值（CSS px） |
| --- | --- |
| 控件高度 | 常规 36 / 小 28 / 大 44 |
| 控件字号 | 14 |
| 圆角 | 常规 10 / 小 8 / 大 12 |
| 按钮横向内距 / 单行输入左右内距 | 16 / 12 |
| Checkbox / Radio | 16（Checkbox 圆角 5.5） |
| Switch | 54×24，把手 20 |
| Modal / Card 圆角 | 18 / 20 |
| 菜单项高 / 项圆角 | 36 / 8 |
| 折射态模糊 | 11（只给 DatePicker、Select、Popover） |

## 材质分层

| 层 | 组件 | 材质 |
| --- | --- | --- |
| 内容层 | Card、Table、Form、List、Descriptions、Tag、Badge、Alert | 实色，无玻璃 |
| 文字浮层 | Modal、Drawer、Dropdown、Popover、Tooltip、Select/DatePicker 下拉、message、notification、Menu、Segmented | 常规版，恒 regular |
| 控件 | Button、Input、Select、Switch、Slider、Tabs、Pagination | 部分挂玻璃 |
| 媒体/导航面 | 自定义顶栏、侧栏、压在内容上的玻璃面 | `.lg-glass`，唯一受 clear 影响；竖向加 `.lg-glass-vertical` |

契约：内容实色、文字浮层恒 regular、clear 只作用于 `.lg-glass`；浮层内 Menu / Segmented 退回平面，不叠玻璃。

## 覆盖组件

- 控件和导航包括 Button、Input、InputNumber、Select、Switch、Slider、Segmented、Tabs、Menu 和 Pagination。
- 浮层包括 Modal、Drawer、Dropdown、Popover、Popconfirm、Tooltip、DatePicker、ColorPicker、Tour、message 和 notification。ColorPicker 只在外层气泡使用玻璃。
- Card 和 Table 保持实色。Form、List、Tag、Badge 和 Alert 的内容不叠加玻璃。
- 其他组件继承全局设计令牌。自定义导航可使用 `.lg-glass`，竖向侧栏同时加上 `.lg-glass-vertical`。

## 交互与自适应

- 动态光照：`useGlassInteraction` 在指针移动时给最近的玻璃面写 `data-lg-lit` 与
  `--lg-light-x` / `--lg-light-y`（百分比），rAF 合帧，不触发 React 重渲染；
  减少动态、降透明、强对比、强制色下自动停用；disabled 控件跳过。
- 环境明暗：`useGlassEnvironment` 采样 `.lg-glass` 中心点重叠的纯色背景，写
  `data-lg-backdrop="light|dark"`；贴顶导航滚动后写 `data-lg-scrolled`。
  照片、视频、渐变、canvas 无法推断，需要宿主给 `data-lg-scene="light|dark"` 提示。
- 两者都不读图片像素、不截图、不轮询样式。

### 全局状态钩子

| 来源 | 名称 | 取值 |
| --- | --- | --- |
| Provider 写入 `html` | `data-lg-appearance` | `light` / `dark`（已解析） |
| Provider 写入 `html` | `data-lg-variant` | `regular` / `clear` |
| Provider 写入 `html` | `--lg-tint` | 0–1 字符串 |
| Provider 写入 `html` | `.lg-reduce-transparency` | class 开关 |
| 环境采样写入玻璃面 | `data-lg-backdrop` | `light` / `dark` |
| 环境采样写入贴顶导航 | `data-lg-scrolled` | 存在即已滚动 |
| 高光写入玻璃面 | `data-lg-lit`、`--lg-light-x/y` | 百分比 |
| 宿主提供 | `data-lg-scene` | `light` / `dark`，只认这两个值 |

- 弹簧与滑杆另有内部钩子：`data-lg-switch-spring`、`data-lg-seg-spring`、`data-lg-seg-motion`、
  `data-lg-slider`、`data-lg-slider-active`。这些是实现细节，样式可读、业务不要写死依赖。

### 弹簧动效

`LiquidGlassProvider` 自动管理 Switch、Slider、Segmented 的弹簧，沿用 antd 的受控属性、焦点和键盘事件，
业务侧无需添加动画组件或定时器。系统开启 `prefers-reduced-motion: reduce` 后停止弹簧，恢复偏好后自动重新绑定；
禁止给同一运动属性再叠 CSS transition。

## 本地预览

从仓库根目录进入预览项目。CI 使用 Node.js 24。预览直接引用主题源码，无需先生成主题包的 `dist/`。

```bash
cd liquid-glass/preview
npm ci
npm run dev -- --port 4188 --strictPort
```

- 打开 [本地预览](http://localhost:4188/ant-design/#quick-start)。端口被占用时可改用其他端口，并同步设置测试的 `BASE_URL`。
- 预览站是 hash 路由：`#quick-start`、`#theme`、`#components`、`#dialogs` 等，顶栏与侧栏跨页常驻。
- `preview` 的 `vite.config.js` 用 alias 把 react / react-dom / antd 钉到 `preview/node_modules` 并 `dedupe`，
  少了这步会出现两份 React/antd。
- 桌面测量表在线版：https://qinfeng0214.github.io/ant-design/desktop-71.html
- 桌面示例页：`#admin`、`#settings`、`#files`、`#workflow`。
  这四页覆盖后台管理、设置、文件与流程编排四类真实桌面布局，路由已在 `preview/src/App.jsx` 注册。
  四个场景的测试范围与限制见仓库 `liquid-glass/DESKTOP-REPORT.md`。

## 测试与验收

1.1.1 采用审定后的 150 张亮暗截图。四端评级为 61 个 S、9 个 A、1 个动效暂缓。完整判定与保留项见[桌面验收记录](https://github.com/qinfeng0214/ant-design/blob/feat/liquid-glass-ios27/liquid-glass/DESKTOP-REPORT.md)。

在 `liquid-glass/preview` 安装依赖后，停止开发服务器，执行 `npm run build` 和 `npm run preview -- --port 4188 --strictPort`。另开终端在同一目录按需运行以下命令。

```powershell
node tests/scenarios.mjs
node tests/desktop-review.mjs
node tests/optics.mjs
npm run test:visual
npm run test:perf
```

| `preview/tests/` 下的脚本 | 覆盖内容 |
| --- | --- |
| `scenarios.mjs`、`catalog.mjs` | 四个桌面场景、组件示例变体、目录与示例代码。前者调用 `demo-coverage.mjs` |
| `desktop-review.mjs`、`desktop-actions.mjs`、`desktop-states.mjs` | 明暗模式下的组件展示、操作与状态变化 |
| `desktop-controls.mjs`、`table-red.mjs` | 桌面控件交互、导览前景色、表格危险操作与失败状态的对比度 |
| `optics.mjs`、`switch.mjs`、`springs.mjs` | 玻璃材质与折射、开关几何、弹簧反向切换与停靠 |
| `desktop-motion.mjs`、`desktop-regressions.mjs`、`frame-budget.mjs` | 逐帧动效、交互回归与帧间隔 |
| `visual.mjs` | 71 个组件和 4 个场景的亮暗截图。基准维护见 `preview/tests/visual.md` |
| `performance.mjs`、`pagination.mjs` | 帧间隔、长任务、CPU、内存和 GPU 能力，以及分页对照采样 |

上面命令默认访问 `http://localhost:4188/ant-design/`。`scenarios.mjs`、`desktop-review.mjs` 和 `test:perf` 可用 `CHANNEL=msedge` 切到 Edge。`optics.mjs` 和 `test:visual` 用 `CHROME_PATH` 指定浏览器可执行文件。`pagination.mjs` 自行启动 4397 端口。`ci.mjs` 需要工作流提供的参照构建。

视觉报告写入 `preview/tests/diffs/`，性能数据默认写入 `preview/tests/performance-<channel>.json`。复查后可清理这两类输出。Chrome、Edge、Electron 和 Tauri / WebView2 分别记录验收结论。

## 已知限制

- 折射以 Chrome 为准。使用 `engine="off"` 保留毛玻璃。只有省略 `engine` 时，`refraction={false}` 才生效。
- 背景明暗只认纯色合成与 `data-lg-scene`，照片/视频/渐变上保持中性。
- 大面积玻璃与折射会增加浏览器合成开销；低端设备建议开启降低透明度。
- 浏览器不支持 `backdrop-filter` 时走接近实色的兜底，不要删。
- 浮层默认挂 body，变量在 `html` 上照常生效；挂进 Shadow DOM 时变量可继承，但 `glass.css` 选择器不穿透边界。

## 故障排查

| 现象 | 先查 |
| --- | --- |
| 玻璃面没效果 | 样式顺序是否为 `reset.css` → `glass.css` → 业务样式；组件是否在 Provider 内 |
| `App.useApp()` 返回空 | 是否用了静态 `message` / `modal`；是否有两份 antd |
| 折射整片模糊、无边缘 | `engine` 是否为 `off`；`refractionStrength` 是否 `<= 0`；控制台是否有 `webgl` 回退告警 |
| 顶栏明暗不跟随 | 背景是否纯色；照片/渐变需宿主给 `data-lg-scene` |
| 高光不出现 | 指针是否落在参与高光的面上；是否命中降透明 / 减少动态 / 强对比 |

## 许可

MIT。保留上游 Ant Design 的版权与许可声明。本实现与 Apple、Ant Design 官方无关。
