# Ant Design 与 Liquid Glass 开发指南

## Liquid Glass 主题包

- 主题包位于 [liquid-glass](liquid-glass/README.md)，包名为 `antd-liquid-glass`，预览站位于 `liquid-glass/preview`。上游 `antd` 与主题包独立发布。
- 预览依赖和主题包分别使用各自的锁文件。需要构建时分别执行 `npm ci` 和 `npm run build`。
- 预览改动在 Chrome、Edge、Electron、Tauri / WebView2 分端记录。沿用[桌面验收规则](liquid-glass/DESKTOP-REPORT.md)，保留未通过项及必要设备证据缺口。
- [视觉基准](liquid-glass/preview/tests/visual.md)仅在设计确认后切换。不要用更新截图或提高允许差异比例来处理失败。

## 上游组件库

- React 组件库，发布为 npm 包 `antd`
- 使用 TypeScript 和 React 开发
- 采用 CSS-in-JS 架构（基于 `@ant-design/cssinjs`）
- 支持 Design Token 主题系统、暗色模式、RTL 布局、SSR、国际化（150+ 语言）

## 通用编码规范

- 判断数据类型时，优先使用 `@rc-component/util` 中的 `isNonNullable`、`isReactRenderable`，或 `components/_util/is.ts` 中已有的方法，例如 `isNumber`、`isString`、`isPlainObject`、`isFunction`、`isThenable`、`isPrimitive`。
- 仅当 `components/_util/is.ts` 中没有合适方法，或当前场景需要更严格、更特殊的判断逻辑时，再使用内联 `typeof`、`instanceof` 等判断方式。
- CSS-in-JS 样式覆盖使用类选择器。没有父选择器时，拼接组件类名应写完整选择器（如 `` `${componentCls}-placement-left` ``）。`&-suffix` 仅用于父选择器以可拼接的类名结尾的嵌套规则。

## 样式优先级规范

- 当组件根节点同时支持 ConfigProvider 的 `styles.root`、ConfigProvider 的 `style`、组件自身的 `styles.root` 和组件自身的 `style` 时，优先级从低到高为：ConfigProvider `styles.root` -> ConfigProvider `style` -> 组件 `styles.root` -> 组件 `style`；如在 util 层预合并根节点样式，预合并结果内部应保持前三者的同样顺序，组件自身 `style` 保持最终最高优先级。

---

## Demo 导入规范

- 常规 `components/**/demo/` 文件在引入 Ant Design 组件、组件内部模块、工具方法、变量、类型定义时，一律使用绝对路径导入，不使用相对路径导入。
- `components/**/demo/_semantic*.tsx` 属于语义文档专用 demo，是例外场景：允许通过相对路径引用 `.dumi/hooks/useLocale`、`.dumi/theme/common/*` 等站点侧辅助模块。
- `.dumi/` 目录内部的站点实现文件可按现有目录结构使用相对路径引用本目录模块；当引用仓库内 Ant Design 组件入口时，优先使用项目公开入口或已配置别名。
- 允许的导入形式应优先使用项目公开入口或已配置别名，例如：`antd`、`antd/es/*`、`antd/lib/*`、`antd/locale/*`、`@@/*`。
- `.dumi/*` 不是仓库通用的 TS 路径别名；如需引用 `.dumi` 内部模块，请按文件位置使用相对路径。
- 常规 demo 文件中，禁止使用 `..`、`../xxx`、`../../xxx`、`./xxx` 这类相对路径去引用组件实现、内部模块、方法、变量、类型，包含跨 demo、跨目录复用的场景。
- 常规 demo 与 `.dumi` 文件之间不要互相相对引用（`_semantic*.tsx` 等站点语义 demo 复用 `.dumi` 辅助模块除外）。如果需要复用少量逻辑，优先内联，或提取到可通过绝对路径访问的公共位置。

## Test 导入规范

- 本规范适用于 `components/**/__tests__/` 下的测试文件。
- 在这些目录下引入 Ant Design 组件，或引入组件内部模块、工具方法、变量、类型定义时，一律使用相对路径导入，不使用绝对路径导入。
- 测试文件应优先从当前组件目录、相邻内部模块或共享测试工具目录通过相对路径引用，例如：`..`、`../index`、`../xxx`、`../../_util/*`、`../../../tests/shared/*`。
- 禁止在 `__tests__` 目录下使用 `antd`、`antd/es/*`、`antd/lib/*`、`antd/locale/*`、`.dumi/*`、`@@/*` 这类绝对路径或别名路径去引用仓库内代码。
- 如需引用仓库外第三方依赖，仍按依赖包名正常导入，例如 `react`、`@testing-library/react`、`dayjs`。

## 站点代码测试规范

- 在 `.dumi/` 目录下新增或修改站点代码时，无需新增任何测试用例。

## 国际化规范

- 本地化配置文件：`components/locale/`，命名如 `zh_CN.ts`、`en_US.ts`
- 添加或修改本地化配置时，需同时修改所有语言文件
- 类型入口：`components/locale/index.tsx`

修改组件文档时按[API 表格与锚点规则](docs/agent-notes/documentation.md)核对双语页面。编写更新日志时使用[Changelog 规范](docs/agent-notes/changelog.md)，版本收集和写入流程见 [changelog-collect](.agents/skills/changelog-collect/SKILL.md)。

## PR 规范

### 标题与内容

- PR 标题始终使用英文，格式：`类型: 简短描述`
- PR 内容默认使用英文，可根据用户语言习惯决定使用中文或英文

### PR 模板（必须使用）

- 英文模板：`.github/PULL_REQUEST_TEMPLATE.md`
- 中文模板：`.github/PULL_REQUEST_TEMPLATE_CN.md`
- 使用 `gh pr create` 创建 PR 时，必须手动填充模板内容

### 分支策略

- 新特性开发需基于 `feature` 分支，PR 目标分支也需为 `feature`
- 其余提交至 `master` 分支
- 当前 PR 的目标分支为 `master` 时，必须先基于最新的 `feature` 分支进行一次模拟合并，并结合当前 PR 的 diff 逐项判断冲突来源；仅当当前 PR 的改动内容与 `feature` 存在冲突时，才将 PR 目标分支改为 `feature`，按下条规则清理提交历史并解决相关冲突；若无冲突，或冲突仅来自 `master` 与 `feature` 之间与当前 PR 无关的改动，则保持目标分支为 `master`。不得仅因存在冲突，或冲突文件与 PR 改动文件相同，就改投 `feature`。
- PR 的原目标分支为 `master` 时，若需更改目标分支为 `feature` 或 `next`，必须先对 PR 源分支进行 rebase 清理，仅将当前 PR 的相关提交重放到新目标分支的最新版本上，保持提交历史干净；不得带入 `master` 上与当前 PR 无关的他人提交或改动。清理后需检查相对新目标分支的提交列表和 diff，确认仅包含当前 PR 的预期改动。
- 分支命名规范：
  - 功能开发：`feat/description-of-feature`
  - 问题修复：`fix/issue-number-or-description`
  - 文档更新：`docs/what-is-changed`
  - 代码重构：`refactor/what-is-changed`

准备 PR 时按 [create-pr](.agents/skills/create-pr/SKILL.md) 检查完整差异、模板与目标仓库。模拟合并须隔离工作区。未经明确授权不改写历史、不推送、不创建 PR。

## 验证范围

先用本地代码、类型、现有测试和用户要求核实疑问。仅在关键信息缺失且影响结果时提问。保持改动最小，保留无关变更。组件行为用相关用例验证，样式按涉及的主题和方向核对渲染。说明检查范围与未覆盖项。

## 参考资源

- [API Naming Rules](https://github.com/ant-design/ant-design/wiki/API-Naming-rules) - API 命名规范
- [轮值规则和版本发布流程](https://github.com/ant-design/ant-design/wiki/%E8%BD%AE%E5%80%BC%E8%A7%84%E5%88%99%E5%92%8C%E7%89%88%E6%9C%AC%E5%8F%91%E5%B8%83%E6%B5%81%E7%A8%8B) - 版本发布流程
- [Unique Panel Component](https://github.com/ant-design/ant-design/wiki/Unique-Panel-Component) - 独立面板组件规范
