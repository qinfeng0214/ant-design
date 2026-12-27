# Ant Design 与 Liquid Glass

- 仅改任务相关文件，保留用户已有改动。
- [主题包](liquid-glass/README.md)与 antd 独立发布。主题改动放在 `liquid-glass/src`，预览站在 `liquid-glass/preview`。
- 组件常规 demo 用绝对路径导入仓库代码，`__tests__` 用相对路径。
- 按改动范围运行测试。桌面验收按[四端规则](liquid-glass/DESKTOP-REPORT.md)分别记录结果和未验证项。
- [视觉基准](liquid-glass/preview/tests/visual.md)须经设计确认才能更新，禁止放宽阈值掩盖差异。
- 临时产物放系统临时目录，清理时保留发布归档、回归测试、基准图和评级表。
- 未经明确授权，不推送、不改写历史、不创建 PR。
