---
name: antd-liquid-glass
description: 为 React 18/19 与 Ant Design 6 桌面 Web、Electron、Tauri WebView2 接入 Liquid Glass 主题。包含独立包、亮暗模式、SVG 折射、动效、四个业务场景、视觉回归和性能验证。
---

# antd 液态玻璃（Liquid Glass）

## 适用范围

- 适用于 React 18/19 与 antd 6 桌面应用。验收覆盖 Chrome、Edge、Electron 和 Windows 上的 Tauri / WebView2。
- 不适用：原生 App、antd 4/5、Vue、移动端 WebView；Safari、Firefox 未验收。
- 本实现是 Web 层风格参考：不调用任何系统材质 API，不是 Apple 原生 Liquid Glass，也不是官方实现。
- 官方依据（桌面优先：先核对 macOS 27，再参考 iOS 27；读设计意图，不读参数）：
  - macOS 27 Figma 社区套件：https://www.figma.com/community/file/1651309434229735362/macos-27
  - iOS / iPadOS 27 Figma 社区套件：https://www.figma.com/community/file/1651309003795292092/ios-and-ipados-27
  - Apple HIG Materials：https://developer.apple.com/design/human-interface-guidelines/materials
  - WWDC25「Meet Liquid Glass」：https://developer.apple.com/videos/play/wwdc2025/219/
  - 官方设计资源：https://developer.apple.com/design/resources/
- 证据分三档，不能互相替代：**库检索**（Community / antd 文档里按名称找组件与令牌，只确认命名与结构）→ **Figma 实测**（经授权在 Figma 中用插件从 Apple 组件库量取尺寸、圆角、内距）→ **Web CSS 实测**（在预览站用 `getComputedStyle` / Playwright 读本项目计算值）。色值、模糊与对比度取 Web CSS 实测值；尺寸与圆角分两套：Web 默认取本项目舒展档，Figma 实测单列为样本参考，不直接当 Web 默认。
- 套件是设计文件，用来核对材质分层、形状、尺寸与交互意图；它给的是组件级数值，**不是一套可直接照抄的页面 CSS**。页面布局仍按本项目内容决定。
- 桌面测量表在线版：https://qinfeng0214.github.io/ant-design/desktop-71.html
- 文档站包含 71 项组件页，演示值与 Figma 量取值分别记录。
- 桌面对照页包括 `#admin`、`#settings`、`#files`、`#workflow`（后台管理、设置、文件、流程编排四类布局）。
  详见仓库 `liquid-glass/DESKTOP-REPORT.md`。设备像素比模拟与 Windows 系统缩放需要分别验证。

## 真实边界

| 能做到 | 做不到 |
| --- | --- |
| `backdrop-filter` 对元素背后的**已合成像素**做模糊、位移、饱和 | 读取页面内容做取色、截图、canvas 回读 |
| 按圆角矩形 SDF 贴图 + `feDisplacementMap` 在边缘弯折与色散 | 与 iOS 原生材质逐像素一致，或调用系统折射 |
| 按纯色背景 / `data-lg-scene` 提示推断明暗 | 识别照片、视频、渐变、canvas 上的明暗 |
| 默认 svg 引擎，可切 `off` | `webgl` 引擎（未实现，选它会告警并回退 svg） |

- 承诺前必须实机看过：Safari/Firefox、移动端 WebView、软件渲染下的 WebView2 均无验收数据。

## 前提检查

1. 版本以 `liquid-glass/package.json` 为准：antd `^6`，react / react-dom `^18 || ^19`。
   当前主题包版本为 `1.1.1`；分发状态见下节「包与分发」。
2. 直接接入源码时，构建器需能编译主题目录的 `.tsx`，`jsx` 用 `react-jsx`。npm 包提供编译好的 JS 与类型声明。
3. react、react-dom、antd 各只能有一份，否则 Provider 上下文与 `App.useApp` 会断。

## 包与分发

安装 `npm install antd@6 antd-liquid-glass@1.1.1`，显式导入 `antd-liquid-glass/glass.css`。
离线分发可取 [同版归档](https://qinfeng0214.github.io/ant-design/antd-liquid-glass-1.1.1.tgz)，用 `npm view antd-liquid-glass@1.1.1 dist.integrity` 校验完整性。

源码开发与离线联调的方式如下。

| 方式 | 做法 | 适用 |
| --- | --- | --- |
| tgz 安装 | `cd liquid-glass; npm pack` 产 `antd-liquid-glass-1.1.1.tgz`，宿主 `npm install /绝对路径/*.tgz` | 首选，跨仓联调 |
| 本地路径 | 宿主 `npm install file:../ant-design/liquid-glass`，需先手动 `npm run build` | 两仓在同机同盘 |
| 源码直引 | 走下面「方式 A / B」从 `liquid-glass/src` 引 | 能编译 TS 的打包器 |

- 包内不引入运行时依赖，只 import `antd` / `react` / `react-dom`，全部走 peer，不要替宿主补装。
- `file:` 安装不走 `prepack`，必须先 `npm run build` 生成 `dist/`，否则装到的包没有入口文件。

`package.json` 指向 `dist/`，产物由 `build.mjs` 生成，`prepack` 自动构建。

| 入口 | 文件 | 用途 |
| --- | --- | --- |
| `exports["."].import` | `dist/index.js` | ESM（Vite / webpack 5 / Node ESM） |
| `exports["."].require` | `dist/index.cjs` | CJS（Node / 旧工具链） |
| `exports["."].types` | `dist/index.d.ts` | TypeScript 类型（同目录含分模块 d.ts） |
| `exports["./glass.css"]` | `dist/glass.css` | 样式，仍需显式引入，不做自动注入 |

- `react` / `react-dom` / `antd` 保持 external，不打进产物；`sideEffects` 保留 `**/*.css`。
- `dist/` 未入库。**不要**只凭 `package.json` 有 `exports` 就断言「装好就能用」——先确认 `dist/` 已构建。
- 只写文档的任务里不要顺手改 `package.json` 的入口字段；要改先跑 `npm run build` 验证产出。
- 用 `npm pack --dry-run` 核对 dist、package.json、README、CHANGELOG、LICENSE 和 `scripts/patch-splitter.mjs`。
  不该含 `preview/`、`node_modules/`、`*.tgz`。
- 受控导览和评分需显式导入 `LiquidGlassTour` 和 `LiquidGlassRate`。宿主如需 Splitter 快速反拖补丁，先核对 antd 版本和本地修改，再按[主题包说明](../../liquid-glass/README.md#splitter-快速反拖兼容补丁)处理。

## 材质分层

| 层 | 组件 | 材质 |
| --- | --- | --- |
| 内容层 | Card、Table、Form、List、Descriptions、Tag、Badge、Alert | 实色，无玻璃 |
| 文字浮层 | Modal、Drawer、Dropdown、Popover、Tooltip、Select/DatePicker 下拉、message、notification、Menu、Segmented | 常规版，恒 regular |
| 控件 | Button、Input、Select、Switch、Slider、Tabs、Pagination | 部分挂玻璃，见 references |
| 媒体/导航面 | 自定义顶栏、侧栏、压在内容上的玻璃面 | `.lg-glass`，唯一受 clear 影响；竖向加 `.lg-glass-vertical` |

- 契约：内容实色、文字浮层恒 regular、clear 只作用于 `.lg-glass`；浮层内 Menu / Segmented 退回平面，不叠玻璃。

## 尺寸与圆角

数据分两套：**Web 默认**是落地值（CSS px，落到 `theme.ts` 令牌），**Figma 套件实测**只作样本参考（设计单位），不直接当 Web 默认。

Web 默认（舒展档）：

| 元素 | 取值（CSS px） | 落点 |
| --- | --- | --- |
| 控件高度 | 常规 36 / 小 28 / 大 44 | `controlHeight` / `controlHeightSM` / `controlHeightLG` |
| 控件字号 | 14 | `fontSize` |
| 按钮、单行输入、选择、日期 | 圆角 10 | 各组件 `borderRadius` / `borderRadiusSM` / `borderRadiusLG` |
| Segmented | 高 36、圆角 10 | 与按钮同档 |
| 表格上下内距 | 12 / 9 / 6（默认 / middle / small） | `Table.cellPaddingBlock` / `MD` / `SM` |
| 菜单项高 | 36 | `Menu.itemHeight`；项圆角 8、菜单面 12 |
| 下拉面板 / Popover / Modal | 圆角 12 / 20 / 18 | 不变 |
| 折射态模糊 | 11 | 只给 DatePicker、Select、Popover，不变 |
| 按钮横向内距 / 单行输入左右内距 | 16 / 12 | `Button.paddingInline` / `Input.paddingInline` |
| Switch | 54×24，把手 20、上下各留 2 | 保持不变 |
| Checkbox / Radio | 16；圆角 5.5（仅 Checkbox） | 保持不变 |
| Modal footer 按钮 | 高 40、圆角 10 | 保持不变，见下 |

- 上一版 Web 默认用 24，被反馈太窄：中文界面里上下内距不到 1px、字号偏小。现在常规 36 让 14px 正文一行不夹字，小 28 / 大 44 同步放大；三档都是 Web 适配，文字按钮和文本框样本高 24，未标注 Compact。
- 圆角 10 只给矩形单行控件，其余元素按表分开取值。下表的 Text Field 左右内距 8 是设计稿样本值。
- 表格 12 / 9 / 6 是上下内距，不是行高；行高随字号和内容走。
- Checkbox 16 由 `controlHeight` 派生，改 36 档时要单独钉住 16；Switch 尺寸已固定，不受影响。

Figma 套件实测（样本参考，不直接当 Web 默认）：

| 元素 | 套件实测（Figma 设计单位） |
| --- | --- |
| 图标按钮 | Medium 24×24、XL 36×36 |
| 文字按钮 | 高 24、圆角 6、横向内距 16 |
| Text Field / Combo Box | 高 24、左右内距 8 |
| Segmented | 高 24、圆角 6 |
| Checkbox / Radio | 16；圆角 5.5（仅 Checkbox） |
| 菜单项 | 24 |
| 下拉面板 / Popover Body | 圆角 12 / 20 |
| Tooltip | 49×18、内距 3/6/2/6 |
| Table Row | 20（样例密度） |
| Switch | 54×24（iOS 套件 64×28） |

- 实测样本用于和 Figma 逐层比对或并排截图；它不进入 Web 默认，也不要倒填回 `theme.ts` 的常规档。需要贴齐设计稿密度时单独做紧凑页，不改全局。
- 圆角按元素分开，不设全局圆角。Modal 圆角 18 来自用户参考图，**与官方 Alert Side-by-side 的 260×152 / r10 区分**：那是单行告警示例的固定尺寸 + 小圆角，不能当弹窗规范；默认圆角变成 10 也不代表 Modal 该改 10。
- 折射态模糊 11 是 Web 值，套件没有对应项：只给 DatePicker、Select、Popover；其他玻璃面（Modal、Drawer、Menu、Tooltip 等）保持现值，不要顺手统一。
- Switch 取桌面 54×24，iOS 的 64×28 不采用，内缩 2、圆把手 20 是 Web 适配值；本轮只改高度、字号、矩形控件圆角与表格内距。
- Tooltip：套件 49×18，内距上 3 / 右 6 / 下 2 / 左 6；Web 中文按约 21 行高适配，底部收紧，英文单行仍按 18。
- Table：Web 用上下 12 / 9 / 6 的内距；Figma 的 20 行高是样例密度，不作为行高令牌。
- 这些尺寸落在 `theme.ts` 令牌、`glass.css` 的浮层圆角与 `--lg-refraction-blur` 上，不在业务样式里写死。

弹窗底部按钮（用户参考适配）：

| 位置 | 参考值（CSS px） |
| --- | --- |
| 按钮高度 | 40 |
| 按钮圆角 | 10 |
| 弹窗内距 | 26 |
| 正文到操作区 | 32 |
| 按钮间距 | 12 |

- footer 的高度 40 与内距 26 / 32 / 12 是用户参考适配，属于例外：不要用常规 36 把它改掉，也不要扩散到全局控件；圆角 10 与 Web 默认一致，但仍由 footer 单独声明。
- 只对弹窗 footer 的默认主按钮做中性强化（`.ant-modal-footer` 与 `.ant-modal-confirm-btns` 同一条收口）；**不要改全局 `colorPrimary`**，全局按钮继续用系统蓝。
- 主按钮两套（桌面 Chrome 实测，1440×960）：
  - 亮色：白底 `#fff` + 深字 `rgba(0, 0, 0, 0.88)`；hover `#fff`、active `rgba(242, 242, 247, 0.96)`。
  - 暗色：统一 `#e5e5ea` 浅中性底 + 深字 `rgba(0, 0, 0, 0.88)`；hover `#ffffff`、active `#c7c7cc`。不要用深底浅字，会和半透明次按钮糊在一起。
  - 文字对比（`rgba(0,0,0,0.88)` 合成后）：暗色静止 13.7:1、hover 16.5:1、active 10.5:1；亮色静止 16.5:1、active 15.2:1。
- 删除类 `Popconfirm` 显式传 `okButtonProps={{ danger: true }}`（`Modal.confirm` 用 `okButtonProps: { danger: true }`），否则 OK 按钮会落回中性主按钮，破坏性语义丢失。
- 这些值只在 `theme.ts` 令牌与 `glass.css` 的 `--lg-popup-*`、`--lg-modal-primary-*` 消费处调整，不在业务样式里写死。

## 选中态层次（Segmented / 导航 / 分页）

亮暗都用「中性轨道 + 实色选中面」分层，不靠抬高大面积对比。色值为桌面 Chrome 实测（1440×960）；尺寸按 Web 默认：高 36、圆角 10（套件样本 24 / 6 只作参考）。

| 位置 | 亮色 | 暗色 | 实测 |
| --- | --- | --- | --- |
| Segmented 轨道 | `rgba(118,118,128,0.2)` | `rgba(118,118,128,0.28)` | 合成后约 `#e4e4e6` / `#4a4a4f` |
| Segmented 选中胶囊 | `#fff` | `#636368` | 与轨道 1.27:1 / 1.47:1，靠实色面 + 细影 + 1px 环区分 |
| Menu / Tabs 选中文字 | `#005FC4` / `#0071E3` | `#6BB6FF` | Menu 5.57:1 / 5.73:1 |
| Menu 选中胶囊 | `#E6F7FF` | `#11365B` | 与浮层底 1.10:1 / 1.15:1 |
| 分页当前页 | `#fff` + `#0071E3` 描边/数字 | `#1C1C1E` + `#0C73DC` 描边、`#6BB6FF` 数字 | 表面 1.00:1 / 1.19:1 |
| 分页禁用 | `#74747A` | `#8E8E93` | 约 4.6:1 |

- Segmented 选中块不要为了凑 3:1 做成高反差块；禁用态更浅且无投影，浮层内退回 `--lg-nested-bg` 平面。
- 亮色分页当前页与普通页同底色（1.00:1），只靠 1px 描边和数字区分，压在有色玻璃面上容易糊，验收时专门看。

## 接入

### 方式 A：仓库内直接引用源码

- 引入 `liquid-glass/src/index.ts` 与 `liquid-glass/src/glass.css`，`liquid-glass/preview` 即如此。
- 主题源码在预览根目录外，`preview/vite.config.js` 用 alias 把 react / react-dom / antd 钉到 `preview/node_modules` 并 `dedupe`；少了这步会出现两份 React/antd。
- 本地预览和回归命令见[快速备忘](#快速备忘)。

### 方式 B：复制进宿主项目

将 `liquid-glass/src/` 的完整内容复制到宿主的 `src/glass/`，保留相对目录结构。入口还会引用导览、评分和弹簧模块，单独复制 Provider 与样式会缺少依赖。

- 包内只互相相对引用，antd / react 走包名解析；样式顺序 `antd/dist/reset.css` → `glass.css` → 业务样式。
- 想用 `antd-liquid-glass` 包名：`tsconfig.paths` 只影响类型，必须同时配打包器 alias，且两边指向同一目录。
- 不要让 Node 直接 require 源码。

### 方式 C：按包名消费（tgz）

- 从文档站安装独立包，或在 `liquid-glass` 目录运行 `npm ci && npm pack` 后安装本地归档。
- 安装后按[包与分发](#包与分发)核对 `import`、`require` 和类型声明入口。
- 样式仍要显式引入：`import 'antd-liquid-glass/glass.css'`，顺序 `reset.css` → `glass.css` → 业务样式。

## 用法

```tsx
import { App, Button } from 'antd';
import 'antd/dist/reset.css';
import './glass/glass.css';
import { LiquidGlassProvider } from './glass/index';

function Actions() {
  const { message, modal } = App.useApp();
  return (
    <Button onClick={() => message.success('已保存')}>
      确认框
    </Button>
  );
}

export default function Page() {
  return (
    <LiquidGlassProvider appearance="auto" variant="regular" tint={0.55}>
      <Actions />
    </LiquidGlassProvider>
  );
}
```

- `appearance`：`'light'`（默认）/ `'dark'` / `'auto'`。`auto` 读 `prefers-color-scheme` 并监听变化；显式传 light/dark 时不受系统影响。SSR 首屏按 light 渲染，挂载后再跟随系统，首帧闪一下属正常。
- 其余参数：`variant` `regular|clear`、`tint` 0–1（Provider 内钳制）、`reduceTransparency`（独立开关）、`engine` `svg|off|webgl`（webgl 未实现，回退 svg 并告警）、`refractionStrength`（默认值以源码为准，以 Chrome 调校）。
- 用 tgz 包名消费时，把上面两行路径换成 `antd-liquid-glass` 与 `antd-liquid-glass/glass.css`；`refraction` 只在省略 `engine` 时生效，显式 `engine` 优先。
- Provider 内已包 `ConfigProvider` + antd `App`，子组件才能用 `App.useApp()`；不要用静态 `message` / `notification` / `modal`。
- Provider 会多渲染一层 antd `App` 容器节点，满屏布局若依赖根节点高度需自行处理。

## 运行行为

### 单根作用域

- Provider 在 effect 里写 `document.documentElement`：`data-lg-appearance`（写入解析后的 light/dark）、`data-lg-variant`、`--lg-tint`、`lg-reduce-transparency`，卸载时清理。
- 一个 document 只挂一个 Provider；作用域是当前 document，iframe 与新窗口拿不到变量。
- 浮层默认挂 body，变量在 `html` 上照常生效；挂进 Shadow DOM 时变量可继承，但 `glass.css` 选择器不穿透边界。

### 指针高光（useGlassInteraction）

- 监听 `pointermove`，用 `closest` 找最近的玻璃面：`.lg-glass`、Modal 容器、Drawer 面板、Popover、Dropdown、Select 下拉、Segmented，以及**只限默认色的描边 / 虚线按钮**（`.ant-btn-color-default.ant-btn-variant-outlined` / `-dashed`）；solid、text、link、ghost 按钮不参与，disabled 面跳过。只给最内层挂光照，避免玻璃叠玻璃。
- 写内联 `--lg-light-x` / `--lg-light-y`（百分比）并加 `data-lg-lit`，rAF 合帧、不触发 React 重渲染；离开、`pointercancel`、窗口失焦、卸载时清掉。
- `prefers-reduced-motion`、降透明、`prefers-contrast: more`、`forced-colors` 任一命中时不挂高光，样式退回 `50% 0%` 的静态高光。
- 只改 CSS 变量，不读背景像素。

### 环境自适应（useGlassEnvironment）

- 只处理 `.lg-glass`（含 `.lg-glass-vertical`），内容层不参与。
- 判定顺序：被覆盖元素或其祖先的 `data-lg-scene="light|dark"` 提示（只认这两个值）→ 玻璃面自身祖先的同类提示（回退）→ 向上合成纯色 `background-color` 求感知亮度。
- 用 `elementsFromPoint` 取玻璃面中心点下方的元素。未标注场景时，遇到 SVG、iframe、图片、视频、canvas、渐变、滤镜或无法解析的颜色，清除 `data-lg-backdrop`，保持中性。采样只读取 DOM 与计算样式。
- 结果写 `data-lg-backdrop="light|dark"`；贴住视口顶部且已滚动的顶栏另写 `data-lg-scrolled`。
- 触发点：滚动（capture）、resize、玻璃面尺寸变化、相关的 class / `data-lg-scene` / `hidden` 变化；另外**按采样节点单独监听 `style`**（独立的轻量 observer，只盯参与采样的节点，不监听全树 style）。rAF 合帧 + 百毫秒级节流，读写分两阶段。卸载时只清自己写的属性。

### engine 与降透明

- `engine` 只有三项：`svg`（默认）、`off`（只留毛玻璃）、`webgl`（预留接口、未实现，选中告警并回退 svg）。
- 降透明是独立开关：系统 `prefers-reduced-transparency` 或 `reduceTransparency` 任一命中 → 不挂滤镜、走实色，并停用动态光照与环境采样。它优先于 `engine`，所以不要把它当作 engine 的第四项。

### off 与降透明

- `engine="off"`：只关折射，保留模糊、饱和与描边高光，仍是毛玻璃。
- 降透明：alpha 推到 1 并关掉命中的玻璃面滤镜，结果是实色；动态光照与环境采样同时停用。
- 浏览器不支持 `backdrop-filter` 时另有接近实色的兜底，不要删。

## 弹簧动效

- `LiquidGlassProvider` 自动管理 Switch、Slider、Segmented。沿用 antd 的受控属性、焦点和键盘事件，业务侧无需添加动画组件或定时器。
- Switch 的把手、Segmented 的选中底在切换时保留当前位置和速度。Slider 拖动位置由 antd 直接控制，弹簧只负责手柄按压和松开反馈。
- Slider 拖动时若出现跳格，先估算每格像素距离 `轨道长度 × step / (max - min)`，并检查初始值是否落在步长上。连续调节示例以每格约 1–2 CSS px 为参考。业务要求离散档位时保留原步长，不对手柄位置叠加缓动。
- SVG 折射与弹簧独立。系统开启 `prefers-reduced-motion: reduce` 后停止弹簧，恢复偏好后自动重新绑定。禁止给同一运动属性再叠 CSS transition。
- 验收时在亮暗模式下快速反向切换、拖动双滑块、切换不等宽分段，并确认停靠后控件几何不漂移。运行 `liquid-glass/preview/tests/springs.mjs`。

## 验收

Chrome、Edge、Electron 和 Tauri / WebView2 分别记录运行时版本及实测结果。以[桌面验收记录](../../liquid-glass/DESKTOP-REPORT.md)和[视觉回归说明](../../liquid-glass/preview/tests/visual.md)核对范围、保留项与基准维护流程。

### 浏览器

- [ ] 按[快速备忘](#快速备忘)启动预览，控制台无报错。选中 `webgl` 时应提示回退。
- [ ] `appearance` 三态：light、dark、auto（改系统明暗后跟随），`tint` 两端都拉过。
- [ ] `regular` / `clear` 在浅色、深色四组都看过。
- [ ] 彩色渐变或照片背景上，Modal、Drawer、Dropdown、Popover、Tooltip 文字可读，主按钮语义色没被冲掉。
- [ ] 首帧：实际触发弹窗、抽屉、下拉后逐帧录制，检查**首个可见帧**的标题与正文不透字，背后内容不应透上来。
- [ ] DatePicker、RangePicker 和 TimePicker 上下展开与重开时，逐帧核对位置和尺寸，不允许缩放导致跳动。
- [ ] Input.Search 默认放大镜与输入区域共用描边，输入聚焦时整组变色，显式 enterButton 保留独立样式。
- [ ] Tour 的 primary 面板使用玻璃前景色。逐步打开，检查标题、正文、关闭图标、箭头和前后操作的亮暗对比。
- [ ] 菜单锚点：Dropdown、Select、Menu 打开时浮层与触发元素对齐，改方向、滚动、缩放后不偏移。
- [ ] 输入框焦点只有一层：outlined 的 Input、Select、DatePicker 聚焦时内嵌 input 与外壳不叠出双描边。
- [ ] 亮暗两套桌面实图各留一张（弹窗 + 按钮 + 表单），确认中性主按钮在亮暗下都可辨认，危险按钮语义色没被冲掉。
- [ ] 暗色弹窗主按钮实测为 `#e5e5ea` 底 + 深字，hover 到 `#fff`、active 到 `#c7c7cc`；亮色仍是白底深字。
- [ ] Segmented 亮暗两套：轨道中性灰、选中胶囊实色面可辨，选中文字对胶囊 ≥ 4.5:1；禁用态更浅且无投影。
- [ ] 导航（Menu / Tabs）选中项与分页当前页在亮暗、浮层内、降透明三种情形下都能一眼分出选中；分页当前页描边与数字同时可见。
- [ ] 删除类 Popconfirm 的 OK 按钮是 danger 外观（`okButtonProps={{ danger: true }}`），不是中性主按钮。
- [ ] 打开降低透明度后回归：弹窗、菜单、输入框仍是实色可读，无残留模糊、高光与透字。
- [ ] 指针扫过浮层与按钮，高光跟随指针，离开后消失；`data-lg-lit` 只出现在最内层。
- [ ] 玻璃顶栏滚动后 `data-lg-scrolled` 出现；纯色深/浅背景上 `data-lg-backdrop` 取值正确；照片背景保持中性、不误判。
- [ ] 顶栏、横条、侧栏三种形状边缘弯折正常，竖向 `.lg-glass-vertical` 没有横向色带。
- [ ] `engine` 切 `off` 只剩模糊、无边缘弯折；开降透明后变实色、无模糊、无高光。
- [ ] `node liquid-glass/preview/tests/optics.mjs` 全绿（含黑白斜纹上的折射边缘 / 中心对照）。
- [ ] 运行 `node liquid-glass/preview/tests/switch.mjs`。开关切换结束后测量圆钮到轨道的上下间隙，检查两端留白。标准、小号、禁用、加载和带文字的开关需分别查看。
- [ ] 在桌面表单中并排检查同尺寸的输入框、数字输入框、下拉框和日期选择器。对照原生 AntD、仅加载主题的页面和预览站，区分组件尺寸、主题覆盖和演示布局引起的偏差。
- [ ] 控件常规高 36、小 28、大 44，字号 14。按钮、单行输入、选择、日期圆角 10，按钮横向内距 16、单行输入左右内距 12，Combo Box 与 Text Field 同高。
- [ ] 同排按钮、输入、选择、日期都是 36 高，不出现 24 与 36 混排；套件样本 24 只在明确对照 Figma 的单独页面查看。
- [ ] Checkbox 16 / 圆角 5.5 与 Radio 16 保持不变且形状易区分；Switch 54×24、圆把手 20、上下各留 2 空隙，两端不偏。
- [ ] 下拉面板圆角 12、Popover Body 20、菜单项高 36；Tooltip 单行 49×18，中文行高约 21 不夹字；Table 上下 12 / 9 / 6 后 10 行数据不挤（Figma 样例行高 20）。
- [ ] 打开 `html.lg-refraction`，DatePicker、Select、Popover 的模糊是 11，其他玻璃面模糊值未变；Modal 圆角仍是 18，没有被 Alert Side-by-side 的 260×152 / r10 顶掉；footer 按钮仍是高 40 / 圆角 10。
- [ ] 亮暗外观下检查滑杆的已选轨道、圆钮和焦点，确认复选框与单选框形状易区分，分页当前页和禁用项可辨认。
- [ ] 内容层 Card、Table 实色；Tag、Badge、Alert 无玻璃。
- [ ] 10 行以上真实表格、分页、空状态、表单校验态正常；键盘 Tab 焦点可见；`prefers-reduced-motion` 下无额外位移。
- [ ] 桌面对照页 `#admin`、`#settings`、`#files`、`#workflow` 各自布局下不出现玻璃叠玻璃，内容层保持实色。

- [ ] 在 `liquid-glass/preview` 运行 `npm run test:visual` 对照 150 张基准，检查报告和差异图。
- [ ] `node liquid-glass/preview/tests/performance.mjs` 性能符合预期。脚本已入库（rAF 帧间隔 p50/p95/p99、
      长帧、进程 CPU、JS 堆、GPU 能力）。在空闲环境下依次以 `CHANNEL=chrome` 和 `CHANNEL=msedge` 跑，分别记录 SVG 和关闭折射两组数据。

### 桌面宿主

- [ ] 分别在 Electron 与 Tauri / WebView2 宿主内复核浮层、内容层、指针高光及相关交互。
- [ ] 记录运行时版本；软件渲染下重点看整层透明、发黑、掉帧。

## 禁止事项

- 不给内容层加玻璃或折射；不全屏玻璃化；不玻璃叠玻璃。
- 不用静态 `message` / `notification` / `modal`；不写死透明度、模糊、强度。
- 不用截图 / canvas 回读 / 图片像素做“页面取色”，背景明暗只走纯色合成与 `data-lg-scene` 提示。
- 动效与对比保持克制（团队偏好，不是平台要求）：不做大面积镜面高光、强色散、夸张回弹。
- 不改 `components/` 下 antd 源码；定制走令牌加 `glass.css`。
- 不声称本实现是 Apple 原生实现或官方规范；未验收的平台不写“已支持”。
- 不把 Figma 量取的设计单位当成 Apple 官方 CSS 规范：套件给的是组件级尺寸与材质分层，页面落地值仍按本项目写。
- 不把库检索或 Web CSS 实测说成“Figma 实测”：色值与对比度标 Web CSS 来源，尺寸与圆角分 Web 默认和 Figma 样本参考两套，不互相顶替。
- 不把 Web 适配值（折射态模糊 11、Tooltip 中文约 21、Switch 把手 20、小 28 / 大 44 两档）写成套件量取值；也不把上一版的紧凑档（常规 24、字号 13）写成 Web 默认，不把 Alert Side-by-side 的 260×152 / r10 当弹窗规范。
- 区分本地打包、Pages 下载与 npm 公开发布，分别检查安装和完整性。
- 跳过的场景不算通过。记录浏览器内核版本、视口、DPR 与实际检查项目。

## 快速备忘

```powershell
# 终端一，从仓库根目录启动构建后的预览站
Set-Location liquid-glass/preview
npm ci && npm run build && npm run preview -- --port 4188 --strictPort

# 终端二，在仓库根目录按改动范围选用
node liquid-glass/preview/tests/scenarios.mjs
node liquid-glass/preview/tests/optics.mjs
node liquid-glass/preview/tests/switch.mjs
npm --prefix liquid-glass/preview run test:visual
npm --prefix liquid-glass/preview run test:perf

# 仅在核对主题包分发内容时执行
npm --prefix liquid-glass ci && npm --prefix liquid-glass pack --dry-run

# 找材质挂载点与状态钩子
Get-ChildItem liquid-glass/src -Recurse -Include *.ts,*.tsx,*.css |
  Select-String -Pattern 'data-lg-|lg-refraction|lg-light'
```

变量语义、antd 6 选择器、折射原理、故障排查见 `references/materials.md`。
