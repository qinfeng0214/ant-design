# 材质细节参考

## 变量体系（glass.css）

- `--lg-tint`：玻璃滑杆 0 到 1，由 Provider 写入根元素。
- `--lg-alpha` / `--lg-alpha-strong`：由滑杆推导的玻璃不透明度；
  清透版整体更低，常规版更高以保证文字可读。
- `--lg-blur`：背景模糊半径，常规版 22px，清透版 14px。
- `--lg-border` / `--lg-highlight` / `--lg-edge-dark`：边缘描边与高光，
  模拟 iOS 27 更深的边缘加更亮的镜面高光。
- 深色外观通过 `html[data-lg-appearance='dark']` 切换表面色与阴影。

## 令牌要点（theme.ts）

- 主色用 iOS 系统蓝：浅色 #007AFF，深色 #0A84FF；成功/警告/错误同理用系统色。
- 圆角：控件 12，卡片 20，弹窗 24，按钮与分段控件胶囊形。
- 容器背景用半透明色，配合 backdrop-filter 才有透光感；
  只改令牌不引入 glass.css 只会得到半透明实色，没有玻璃材质。
- 字体栈以 -apple-system 开头，中文落到 PingFang SC（苹方）。

## 常见问题

- 弹窗没玻璃效果：检查 glass.css 是否在 antd reset 之后引入；
  弹窗渲染在 body 下的浮层容器，靠根元素变量生效，不要把变量只写在局部容器上。
- 文字看不清：先把 tint 调高或切常规版；清透版只给照片视频上的少量控件。
- 滚动卡顿：减少同时可见的玻璃面积，表格与长列表保持标准材质。
- 深色下边缘发灰：确认 `data-lg-appearance` 已切换，深色描边更淡、阴影更重。
