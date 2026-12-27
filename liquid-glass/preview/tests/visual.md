# 桌面截图差异回归

`tests/visual.mjs` 用真实 Chrome 在 **1440×960、DPR 1** 下逐页截取 `.canvas`，亮 / 暗两套外观分别与基准图做像素比较。用于发现组件或场景页的布局、颜色、字体渲染回归。

## 覆盖范围

- `src/catalog.json` 中的 **71 个组件页**，定位到 `#<slug> .canvas`；
- 四个场景页：`#admin`、`#settings`、`#files`、`#workflow`，同样要求存在 `.canvas`；
- 每页都跑 `light` 与 `dark` 两套外观，共 75 路由 × 2 = 150 张图。

每个路由应提供唯一可见且有内容的 `.canvas`。截图只覆盖此元素，顶栏、侧栏和页面其余部分不进入基准图。视口尺寸用于决定页面布局。

## 运行

在 `liquid-glass/preview` 目录执行以下命令。使用与 CI 一致的 Node.js 24 和本机 Chrome。

```bash
npm ci
npm run build
npm run preview -- --port 4188 --strictPort
```

- 使用本机已安装的 **Chrome 或 Edge**，不需要 `npx playwright install`，也不需要 `@playwright/test`；
- `pngjs` 负责读写 PNG，`pixelmatch` 负责逐像素比对；
- 脚本按 `playwright-core`、`pngjs`、`pixelmatch` 包名解析依赖，找不到时以退出码 2 提示安装命令；
- 与仓库其它测试一致，可用 `PLAYWRIGHT_CORE_PATH` 指向仓库外的 `playwright-core`。

另开终端，在同一目录执行检查。脚本默认访问 `http://localhost:4188/ant-design/`，端口由上面的启动命令指定。

```bash
npm run test:visual
```

检查只读基准图，报告与差异图写入 `tests/diffs/`。需要保留上次报告时，请先复制到独立目录。生成候选图的步骤见[基准维护](#基准维护)。

## 环境变量

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `BASE_URL` | `http://localhost:4188/ant-design/` | 预览站地址，保留项目路径和末尾斜杠 |
| `CHROME_PATH` | 自动探测 | Chrome / Edge 可执行文件；缺省依次探测常见安装路径，找不到时用 `channel: 'chrome'` |
| `PLAYWRIGHT_CORE_PATH` | 包名解析 | 仓库外 `playwright-core` 的目录或入口 |
| `BASELINE_DIR` | `tests/baselines` | 读取或写入基准的目录。自定义相对路径从命令的工作目录解析 |
| `MAX_DIFF_RATIO` | `0` | 允许的差异像素比例；默认任意像素不同即失败 |

## 稳定性措施

差异回归的噪声主要来自动画、字体与时间，脚本分别处理：

- **动画**：`prefers-reduced-motion: reduce`，截图时 `animations: 'disabled'`，并冻结 Spin 循环动画，将定时器驱动的 SVG 进度弧固定为 25% 以便比对，保留实际页面行为，等待有限动画结束；
- **稳定帧**：等待字体、图片和两次动画帧回调后截图。每隔 120 ms 复拍一次，连续两帧相同即返回，最多复拍三次，仍有变化时取最后一帧。
- **系统字体**：拦截并拒绝所有 webfont 请求，只使用宿主系统字体，避免网络字体加载时序造成差异；
- **固定环境**：视口 1440×960、DPR 1、`zh-CN`、`Asia/Shanghai`；`page.clock.setFixedTime('2024-06-18T10:24:00+08:00')` 固定日期与倒计时示例；
- **渲染参数**：`--force-color-profile=srgb`、`--font-render-hinting=none`、`--disable-lcd-text`、`--hide-scrollbars`，并注入样式隐藏滚动条与光标。

基准图与操作系统字体和 Chrome 版本有关。换环境后出现差异，先记录浏览器版本和字体，在同一环境对照已审定构建和当前构建。保留仓库基准用于复核。

## 判定与产物

检查模式对每张图：

1. 尺寸不同 → 失败，输出基准与实拍上下拼接图；
2. 尺寸相同 → `pixelmatch`（threshold 0.1）统计差异像素，比例超过 `MAX_DIFF_RATIO` → 失败；
3. 缺少单张基准图时记录失败并保存实拍图，先核对检出内容和 `BASELINE_DIR`；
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

检查和更新都会清空 `tests/diffs/`，仅检查模式生成报告。全部通过返回 0，截图或比对失败返回 1，参数、脚本依赖、目录或组件清单校验失败返回 2。

## 基准维护

仓库的 150 张 PNG 和 GitHub Actions 固定的参照提交共同标识一版设计。日常回归不改图。外观调整按以下顺序处理。

1. 先在 Windows 的 Chrome 上运行本地回归，保存差异报告。仅在有意变更设计时生成候选图。以下 PowerShell 7 命令在独立目录采图并复测，结束后恢复原环境变量。直接运行 `visual:update` 且未指定目录会覆盖仓库基准。

   ```powershell
   $previous = $env:BASELINE_DIR
   $candidate = Join-Path $env:TEMP "lg-candidate-$([guid]::NewGuid())"
   try {
     $env:BASELINE_DIR = $candidate
     npm run visual:update && npm run test:visual
   } finally {
     $env:BASELINE_DIR = $previous
   }
   ```

2. 完成人工审查并获得设计确认后，将审定截图放入 `tests/baselines/`。确认未设置 `BASELINE_DIR`，运行 `npm run test:visual`，要求亮暗各 75 张通过。将审定截图与对应源码、锁文件一起提交。
3. 在下一次提交中将[工作流](../../../.github/workflows/liquid-glass-visual.yml)的第二个 checkout 固定到上一步提交的完整 SHA。两次提交一并推送，避免参照指向旧设计。
4. CI 先逐字节核对本地与参照提交的 150 张 PNG，再在同一台 Windows 运行器中分别渲染已审查构建和当前构建，执行场景测试与截图对照。临时参照图用后删除，差异报告由 Actions 保存。

对照使用相同系统字体和浏览器，pixelmatch 阈值为 0.1，允许差异比例为 0。静态截图通过不改变[四端评级](../../DESKTOP-REPORT.md)。

## 已知限制

- 只截 `.canvas`，顶栏、侧栏、页面标题等区域的变化不会被捕获；
- 视口固定 1440×960，不覆盖窄屏与移动端；
- 基准图与宿主系统字体、Chrome 版本强相关，跨平台对比没有意义；
- 场景页 `#admin`、`#settings`、`#files`、`#workflow` 必须已经实现并提供 `.canvas`，否则检查会失败；
- 依赖 `page.clock`（较新的 `playwright-core`）；版本过旧时会打印警告并跳过固定时钟，日期类示例可能不稳定。
