# Liquid Glass 1.0.0 桌面验收

[快速上手](https://qinfeng0214.github.io/ant-design/#quick-start) · [npm](https://www.npmjs.com/package/antd-liquid-glass/v/1.0.0)

## 交互与外观

在 Windows 上以 1440 × 960 CSS 像素检查 [订单后台](https://qinfeng0214.github.io/ant-design/#admin)、[设置](https://qinfeng0214.github.io/ant-design/#settings)、[文件](https://qinfeng0214.github.io/ant-design/#files)和[审批](https://qinfeng0214.github.io/ant-design/#workflow)。Chrome 159、Edge 159、Electron 37.2.6（Chromium 138）和 Tauri 2（WebView2 159）按亮暗外观、DPR 1 / 1.25 / 1.5 采集页面、审批抽屉和确认框，共 144 张。检查了横向溢出、必填项拦截、确认与提交状态，人工对照四端代表截图。DPR 通过 CDP 模拟，未改变 Windows 显示设置。客户端为独立测试宿主，不覆盖第三方应用的自定义标题栏和系统 DPI 切换。

Chrome 在两种外观下验证了订单检索与详情、设置联动、文件详情与列表切换、审批校验与提交。业务示例使用本地模拟数据。另有 71 个组件和 4 个场景的 [150 张 Windows 基准图](preview/tests/baselines)，对比通过。截图只覆盖示例区，动态行为另测，详见[回归说明](preview/tests/visual.md)。

## 性能样本

Windows、NVIDIA RTX 3080、ANGLE D3D11，浏览器无头运行。每页 10 行，数据源 10,000 条。两次拖动分别操作两个手柄，每次 48 步。SVG 对照使用可拖动的玻璃工具栏。每次采样含交互结束后的 240 ms。帧率为 requestAnimationFrame 回调频率，不能代表实际显示器呈现帧率。CPU 为浏览器进程合计秒数，GPU 进程列为其中的 CPU 秒数，无法据此推断 GPU 硬件占用率。内存是动作结束时的 JS 堆。

滚动、拖动和抽屉开合的样本均未出现超过 50 ms 的帧间隔。首次翻页出现长帧，Chrome 最大 143.7 ms，Edge 最大 118.8 ms。另在页面稳定后每组连续翻页 8 次，程序点击至第二次动画帧回调为 12–19 ms。两种测量口径不同，首翻抖动仍需关注。结果仅代表本机，未做低配设备或长时间内存压力验证。

| 浏览器 | 外观 | 操作 | 帧/秒 | P95 ms | 最大 ms | 50 ms 长帧数 | CPU s | GPU 进程 s | 堆 MiB |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| chrome | light | 翻页 | 38.63 | 6.3 | 143.7 | 1 | 0.59 | 0.54 | 17.8 |
| chrome | light | 滚动 | 160 | 6.3 | 6.4 | 0 | 0.32 | 0.2 | 18.3 |
| chrome | light | 打开抽屉 | 148.27 | 6.4 | 31.2 | 0 | 0.59 | 0.41 | 22.5 |
| chrome | light | 关闭抽屉 | 160.01 | 6.3 | 6.4 | 0 | 0.55 | 0.38 | 24.0 |
| chrome | light | 拖动 A | 160.02 | 6.3 | 6.7 | 0 | 0.9 | 0.38 | 14.8 |
| chrome | light | 拖动 B | 158.86 | 6.3 | 12.5 | 0 | 0.82 | 0.36 | 20.5 |
| chrome | light | SVG | 160.01 | 6.3 | 6.4 | 0 | 0.68 | 0.33 | 18.0 |
| chrome | light | 关闭折射 | 159.4 | 6.3 | 12.5 | 0 | 0.47 | 0.23 | 20.3 |
| chrome | dark | 翻页 | 97.43 | 12.5 | 62.5 | 2 | 0.38 | 0.25 | 21.3 |
| chrome | dark | 滚动 | 160.01 | 6.3 | 6.5 | 0 | 0.29 | 0.17 | 21.5 |
| chrome | dark | 打开抽屉 | 160.01 | 6.3 | 6.4 | 0 | 0.47 | 0.27 | 24.3 |
| chrome | dark | 关闭抽屉 | 160.04 | 6.3 | 6.4 | 0 | 0.34 | 0.18 | 25.7 |
| chrome | dark | 拖动 A | 160 | 6.3 | 6.4 | 0 | 0.88 | 0.4 | 30.8 |
| chrome | dark | 拖动 B | 160.01 | 6.3 | 7.9 | 0 | 0.87 | 0.39 | 23.9 |
| chrome | dark | SVG | 160 | 6.3 | 6.4 | 0 | 0.72 | 0.34 | 28.3 |
| chrome | dark | 关闭折射 | 158.82 | 6.3 | 16.5 | 0 | 0.43 | 0.19 | 30.3 |
| msedge | light | 翻页 | 39.12 | 106.2 | 118.8 | 2 | 0.31 | 0.26 | 17.9 |
| msedge | light | 滚动 | 160.01 | 6.3 | 6.4 | 0 | 0.31 | 0.18 | 18.1 |
| msedge | light | 打开抽屉 | 154.14 | 6.3 | 25 | 0 | 0.56 | 0.36 | 22.2 |
| msedge | light | 关闭抽屉 | 158.54 | 6.3 | 12.6 | 0 | 0.39 | 0.22 | 23.8 |
| msedge | light | 拖动 A | 158.87 | 6.4 | 12.5 | 0 | 0.98 | 0.4 | 22.7 |
| msedge | light | 拖动 B | 157.75 | 6.3 | 18.7 | 0 | 0.93 | 0.39 | 15.0 |
| msedge | light | SVG | 159.98 | 6.3 | 6.5 | 0 | 0.72 | 0.35 | 19.9 |
| msedge | light | 关闭折射 | 159.42 | 6.3 | 12.5 | 0 | 0.48 | 0.21 | 22.1 |
| msedge | dark | 翻页 | 103.09 | 18.7 | 43.8 | 0 | 0.35 | 0.22 | 19.8 |
| msedge | dark | 滚动 | 160.01 | 6.3 | 6.4 | 0 | 0.29 | 0.17 | 20.0 |
| msedge | dark | 打开抽屉 | 160.01 | 6.3 | 6.4 | 0 | 0.47 | 0.28 | 22.5 |
| msedge | dark | 关闭抽屉 | 159.99 | 6.3 | 6.4 | 0 | 0.28 | 0.19 | 23.9 |
| msedge | dark | 拖动 A | 159.98 | 6.3 | 6.4 | 0 | 0.89 | 0.36 | 16.0 |
| msedge | dark | 拖动 B | 160.06 | 6.3 | 6.4 | 0 | 0.97 | 0.4 | 21.3 |
| msedge | dark | SVG | 160.02 | 6.3 | 6.5 | 0 | 0.73 | 0.34 | 25.9 |
| msedge | dark | 关闭折射 | 160.01 | 6.3 | 10.1 | 0 | 0.45 | 0.19 | 27.9 |

## 复测

在 `liquid-glass/preview` 运行 `npm ci`、`npm run build` 与 `npm run preview -- --port 4188`，另开终端执行以下命令。

```powershell
node tests/scenarios.mjs
npm run test:visual
$env:CHANNEL = 'chrome'
npm run test:perf
$env:CHANNEL = 'msedge'
npm run test:perf
```

发布归档 SHA-256 为 `8851ee147368bd2a24b18cc9a2b00d56807c8a03e3c8d30a4cc6f9c074112230`，已核对 npm 完整性与 Pages 下载文件。
