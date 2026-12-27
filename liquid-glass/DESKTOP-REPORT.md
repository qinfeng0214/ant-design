# Liquid Glass 1.1.1 桌面验收

[预览](https://qinfeng0214.github.io/ant-design/#quick-start) · [npm](https://www.npmjs.com/package/antd-liquid-glass/v/1.1.1) · [逐组件记录](preview/tests/ratings-1.1.1.csv) · [视觉回归](preview/tests/visual.md)

## 设计确认

已审查历史远端 123 项差异，保留 105 项，修正 14 项，补齐 4 项。确认 71 个组件和四个场景的明暗外观共 150 张截图作为本版基准。静态设计确认与动态评级分别记录，保留原有评分规则及未通过项。

| 完整验收 | S | A | 动效暂缓 | 交互暂缓 |
| --- | ---: | ---: | ---: | ---: |
| S9 | 56 | 7 | 7 | 1 |
| 本次 | 61 | 9 | 1 | 0 |

Windows 上使用 Chrome 159、Edge 159、Electron（Chromium 138）及 Tauri（WebView2 159）。终版常规、减动各 568 组操作全部通过，最大帧间隔分别为 18.8ms、16.8ms。另有 520 组边界用例、352 组扩展交互、852 组追加并发操作通过。表格危险操作和失败状态的 128 次取色均达到 4.5∶1。测试宿主与设备模拟的结果不替代实体设备证据。

## 评级规则与保留项

1. 业务交互失败则交互暂缓。任一有效独立采样帧间隔达到 50ms 则动效暂缓。WebView2 亮色 Cascader 六级联动三次为 49.9、50.1、49.9ms。首次展开的帧间隔与 GPU 栅格提交重叠，具体触发因素待核查。
2. 并发或边界压力达到 50ms、横向溢出、减动残留或缺少必要设备证据时最高 A。其余适用检查全部通过方可评 S。保留首轮有效异常，复测通过不抹除记录。
3. 暗色首轮 Row 在 Edge 为 68.8ms，Segmented 在 Chrome、Edge 为 56.3、75.1ms，Progress 在 WebView2 为 68.7ms。Progress 首轮八组减动过渡残留已消除。以上三个组件保留 A。
4. Anchor、BackTop、Switch 缺物理触控板验证，Switch 还缺刷新率切换验证。FloatButton 缺非零系统安全区、Image 缺实体触屏手势、QRCode 缺手机实扫证据。六项均保留 A。

## 复测

在 `liquid-glass/preview` 运行 `npm ci`、`npm run build` 与 `npm run preview -- --port 4188 --strictPort`。另开终端，在同一目录执行以下命令。视觉回归默认使用本机 Chrome，`CHANNEL` 用于切换场景、桌面交互和性能脚本的浏览器。

```powershell
npm run test:visual
if ($LASTEXITCODE) { throw "视觉回归失败" }
$previous = $env:CHANNEL
try {
  foreach ($browser in 'chrome', 'msedge') {
    $env:CHANNEL = $browser
    node tests/scenarios.mjs && node tests/desktop-review.mjs && node tests/table-red.mjs && npm run test:perf
    if ($LASTEXITCODE) { throw "$browser 复测失败" }
  }
} finally {
  $env:CHANNEL = $previous
}
```

这些命令覆盖浏览器端的部分检查。复核完整评级还需分别采集 Electron、Tauri / WebView2 的交互与帧间隔数据，并按上面的保留项补充设备证据。
