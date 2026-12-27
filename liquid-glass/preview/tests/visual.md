# 桌面截图差异回归

`tests/visual.mjs` 用真实 Chrome 在 **1440×960、DPR 1** 下逐页截取 `.canvas`，亮 / 暗两套外观分别与基准图做像素比较。用于发现组件或场景页的布局、颜色、字体渲染回归。

## 覆盖范围

- `src/catalog.json` 中完整的 **71 个组件页**：`#<slug>` 内的第一个 `.canvas`；
- 四个场景页：`#admin`、`#settings`、`#files`、`#workflow`，同样要求存在 `.canvas`；
- 每页都跑 `light` 与 `dark` 两套外观，共 75 路由 × 2 = 150 张图。

截图目标是最外层 `.canvas` 元素，顶栏、侧栏和页面其余部分不进入基准图；视口尺寸只用于决定页面布局。若某页有多个 `.canvas`，只取第一个（当前所有组件页均只有一个）。

## 依赖

```bash
npm ci
```

- 使用本机已安装的 **Chrome 或 Edge**，不需要 `npx playwright install`，也不需要 `@playwright/test`；
- `pngjs` 负责读写 PNG，`pixelmatch` 负责逐像素比对；
- 脚本按 `playwright-core`、`pngjs`、`pixelmatch` 包名解析依赖，找不到时以退出码 2 提示安装命令；
- 与仓库其它测试一致，可用 `PLAYWRIGHT_CORE_PATH` 指向仓库外的 `playwright-core`。

## 运行

先启动预览站（例如 `npm run dev`，默认 `http://localhost:4188/ant-design/`），然后：

```bash
# 检查：与 tests/baselines 比较，差异图与报告写入 tests/diffs
node tests/visual.mjs

# 更新：重新生成 tests/baselines，不做比较
node tests/visual.mjs --update
```

两种模式互斥：检查模式不会改基准，更新模式不做比对。有意变更外观时，使用独立目录生成候选图，审阅后再更新仓库基准。

## 环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `BASE_URL` | `http://localhost:4188/ant-design/` | 预览站地址，末尾斜杠会自动补齐 |
| `CHROME_PATH` | 自动探测 | Chrome / Edge 可执行文件；缺省依次探测常见安装路径，找不到时用 `channel: 'chrome'` |
| `PLAYWRIGHT_CORE_PATH` | 包名解析 | 仓库外 `playwright-core` 的目录或入口 |
| `BASELINE_DIR` | `tests/baselines` | 基准目录，相对路径以 preview 根目录为基准 |
| `MAX_DIFF_RATIO` | `0` | 允许的差异像素比例；默认任意像素不同即失败 |

## 稳定性措施

差异回归的噪声主要来自动画、字体与时间，脚本分别处理：

- **动画**：`prefers-reduced-motion: reduce`，截图时 `animations: 'disabled'`，并冻结 Spin 循环动画，将定时器驱动的 SVG 进度弧固定为 25% 以便比对，保留实际页面行为，等待有限动画结束；
- **稳定帧**：字体 `document.fonts.ready`、图片 `decode()`、双 rAF 之后，连续截两帧，字节一致才落盘（最多重试三次）；
- **系统字体**：拦截并拒绝所有 webfont 请求，只使用宿主系统字体，避免网络字体加载时序造成差异；
- **固定环境**：视口 1440×960、DPR 1、`zh-CN`、`Asia/Shanghai`；`page.clock.setFixedTime('2024-06-18T10:24:00+08:00')` 固定日期与倒计时示例；
- **渲染参数**：`--force-color-profile=srgb`、`--font-render-hinting=none`、`--disable-lcd-text`、`--hide-scrollbars`，并注入样式隐藏滚动条与光标。

因此基准图绑定 **生成时的操作系统字体与 Chrome 版本**。换机器、换 Chrome 大版本或调整系统字体后，应重新 `--update` 并在评审中确认差异来源。

## 判定与产物

检查模式对每张图：

1. 尺寸不同 → 失败，输出基准与实拍上下拼接图；
2. 尺寸相同 → `pixelmatch`（threshold 0.1）统计差异像素，比例超过 `MAX_DIFF_RATIO` → 失败；
3. 基准不存在 → 失败并提示先运行 `--update`；
4. 路由缺少 `.canvas`、页面脚本报错 → 失败。

产物结构：

```
tests/
├── baselines/
│   ├── light/<slug>.png
│   └── dark/<slug>.png
└── diffs/
    ├── report.md                 # 汇总表：通过 / 差异 / 缺基准 / 错误
    └── <mode>/<slug>.diff.png    # 像素差异图
        <mode>/<slug>.actual.png  # 实拍图（失败时）
        <mode>/<slug>.size.png    # 尺寸变化时的上下拼接图
```

`tests/diffs` 每次运行前会被清空。有任何失败时进程退出码为 **1**，全部通过为 0，参数或依赖错误为 2。

## 基准维护

仓库的 150 张 PNG 和 GitHub Actions 固定的参照提交共同标识一版设计。日常回归不改图。外观调整按以下顺序处理。

1. 先在 Windows 的 Chrome 上运行本地回归。记录外观、尺寸、像素与交互差异。设置 `BASELINE_DIR` 到独立目录，用 `npm run visual:update` 生成候选图，再次采图检验重复性。
2. 完成人工审查并获得设计确认后，把审定截图与对应源码、锁文件一起提交。清除 `BASELINE_DIR`，运行 `npm run test:visual`，要求亮暗各 75 张通过。
3. 在下一次提交中将[工作流](../../../.github/workflows/liquid-glass-visual.yml)的第二个 checkout 固定到上一步提交的完整 SHA。两次提交一并推送，避免参照指向旧设计。
4. CI 先逐字节核对本地与参照提交的 150 张 PNG，再在同一台 Windows 运行器中分别渲染已审查构建和当前构建，执行场景测试与截图对照。临时参照图用后删除，差异报告由 Actions 保存。

对照使用相同系统字体和浏览器，pixelmatch 阈值为 0.1，允许差异比例为 0。静态截图通过不改变[四端评级](../../DESKTOP-REPORT.md)。

## 已知限制

- 只截 `.canvas`，顶栏、侧栏、页面标题等区域的变化不会被捕获；
- 视口固定 1440×960，不覆盖窄屏与移动端；
- 基准图与宿主系统字体、Chrome 版本强相关，跨平台对比没有意义；
- 场景页 `#admin`、`#settings`、`#files`、`#workflow` 必须已经实现并提供 `.canvas`，否则检查会失败；
- 依赖 `page.clock`（较新的 `playwright-core`）；版本过旧时会打印警告并跳过固定时钟，日期类示例可能不稳定。
