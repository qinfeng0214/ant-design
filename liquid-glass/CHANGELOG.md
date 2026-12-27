# 更新日志

## 1.1.0

- 新增受控导览组件 `LiquidGlassTour`，多个导览共用默认容器的页面滚动锁。
- 新增 `LiquidGlassRate`，改善桌面端整星和半星选择的指针定位。
- 改进桌面控件、浮层和弹簧动效，保留 Table 删除及失败状态的鲜红色。
- 组件库与预览使用 antd 6.7.5。提供可选的 Splitter 快速反拖补丁，支持已核验的 6.7.4 与 6.7.5 构建，宿主使用方法见 README。

## 1.0.0

- 首次提供 ESM、CommonJS、TypeScript 声明和独立的 `antd-liquid-glass/glass.css` 入口。
- 适配 Ant Design 6 桌面控件、导航与浮层，支持亮色、暗色、跟随系统和降低透明度。
- 默认采用 SVG 折射，`engine="off"` 保留毛玻璃。Switch、Slider 和 Segmented 支持弹簧动效与减少动态效果。
- 预览站收录 71 个组件和管理后台、系统设置、文件管理、审批表单四个交互场景。新增亮暗截图回归与桌面性能测试。
