---
name: changelog-collect
description: 收集 ant-design 两个版本之间的 PR 信息并整理 changelog 草稿，更新到 CHANGELOG.zh-CN.md 和 CHANGELOG.en-US.md 时使用。适用于收集 changelog、生成 changelog、更新 changelog、版本对比等场景。
---

# Changelog 收集工具

只读比较和草稿默认在内存中整理，以下临时文件格式也适用于内存记录。只读时不 fetch、不改文件、不变更版本。正式发布整理或要求续做且允许写入时才使用临时文件。先核对已有内容和版本范围，不覆盖他人文件。只有明确确认双语预览及写入范围才执行阶段三。版本、提交、标签、推送另行授权。
格式和 Emoji 以[项目 Changelog 规范](../../../docs/agent-notes/changelog.md)为准。

## 核心流程

### 阶段一：通过 gh CLI 收集 PR 信息

使用 GitHub CLI 直接收集两个版本/分支之间的 PR 信息。

#### 1.1 获取可用的 Tags

本地用 git tag 查看标签。需要且允许同步时才执行 git fetch --tags。

```bash
git tag --list | grep -v -E '(experimental|alpha|resource)' | sort -V | tail -20
```

过滤规则：

- 排除包含 `experimental`、`alpha`、`resource` 的 tag
- 保留最近的 20 个有效版本 tag

#### 1.2 选择起始版本和目标分支

复用用户指定的起点和目标，缺失且无法从发布上下文确定时再询问。

#### 1.3 确定版本号

仅在正式整理时需要版本号。已明确指定则直接使用，否则按以下选项确认。

根据起始版本自动计算新版本（默认按 minor 升级）：

```
当前选择: 6.3.1 → master

请确认版本号：
- [minor] 升级到 6.4.0（次版本号）
- [patch] 升级到 6.3.2（修订版本号）
- [自定义] 输入具体版本号
```

仅在临时文件模式初始化本次 ~changelog.md，续做时核对后跳过已有 PR。

```markdown
# Changelog Temp File

# Version: 6.4.0

# Generated: 2026-03-09T...

---
```
#### 1.4 获取 commit 列表

```bash
git log <from-tag>..<to-branch> --oneline
```

解析每个 commit，提取 PR 编号（匹配 `#12345` 格式）。

#### 1.5 读取 PR 详情

按编号去重，逐项记录缺失或失败，按限流情况分批读取。可用本地材料时无需联网。远程查询须有相应访问权限。

```bash
gh pr view <pr-number> --json title,body,author,number
```

返回字段：

- `title`: PR 标题
- `body`: PR 描述（可能包含中英文 changelog）
- `author`: 提交者
- `number`: PR 编号

临时文件模式下每处理完一个 PR 即追加记录，保留中断恢复能力。

追加写入内容：

```markdown
## abc1234

- PR: 56976
- Committer: zombieJ
- Commit: fix: Select height issue
- Category: Select
- English: Fix Select incorrect height when value is empty
- Chinese: 修复 Select value 为空时高度不正确的问题
```

##### 从 PR body 提取并校验中英文描述

**PR body 中的 changelog 作为参考，以实际改动为准。** PR 作者的描述可能不准确，需结合实际改动判断，必要时重新撰写。

PR body 中提取 changelog 的模式：

```
🇺🇸 English
- Fix Select incorrect height when value is empty

🇨🇳 Chinese
- 修复 Select value 为空时高度不正确的问题
```

或者：

```
English:
- Fix Select incorrect height when value is empty

Chinese:
- 修复 Select value 为空时高度不正确的问题
```

提取规则：

- 识别 `🇺🇸 English` 或 `English:` 标记后的 `- ` 行作为英文描述
- 识别 `🇨🇳 Chinese` 或 `Chinese:` 标记后的 `- ` 行作为中文描述

**提取后必须按照 antd changelog 规范进行校验，不合规则改写**（见下方"Changelog 合规校验"）。

**如果 PR body 中没有 changelog 内容**，则根据 PR title、body 描述和 commit 信息自动生成符合规范的描述（见下方"无 changelog 时自动生成"）。

##### 过滤规则：哪些 PR 不写入 changelog

以下改动**不应出现**在 changelog 中（用户无感知）：

- 纯内部重构（不影响 API 和行为）
- 纯测试更新（新增/修改测试用例，无功能变更）
- CI/工具链/依赖升级（与组件无关）
- 文档/站点样式微调（不影响组件本身）
- chore、build、ci 类型的 commit

依赖升级默认跳过，但不能机械按 `chore` 跳过。遇到 `rc-component`、`@ant-design/icons` 或其他运行时依赖升级时，必须额外核查是否带来以下用户可感知影响；如果有，必须保留并解释影响：

- 组件新增能力、行为变化或可访问性变化
- TypeScript 定义外露变化（例如 antd props 继承到的新属性、回调参数或语义化类型）
- 包体积收益或运行时代码减少
- 默认图标、样式或交互变化

遇到上述类型，在 `~changelog.md` 中标记 `Skip: true`，最终写入时过滤掉。

##### Changelog 合规校验

对从 PR body 提取的描述，逐条检查以下规范，不符合的**必须改写**：

| 规则 | 正确示例 | 错误示例 |
| --- | --- | --- |
| Emoji 必须在**行首** | `🐞 Fix Select height` | `Fix Select height 🐞` |
| 必须以动作动词开头（Emoji 之后） | `🐞 修复 Select ...` / `🆕 新增 Button ...` | `Select 修复...` |
| 正文必须包含**组件名** | `🐞 Fix Select height issue` | `🐞 Fix height issue` |
| 组件名**不加反引号** | `Fix Select height` | `Fix \`Select\` height` |
| **属性名/API 用反引号** | `Fix Select \`value\` prop` | `Fix Select value prop` |
| 组件名后**不加冒号** | `🐞 Fix Select height` | `🐞 Fix Select: height` |
| 中文与英文/数字之间保留空格 | `修复 Select 在暗色主题的问题` | `修复Select在暗色主题的问题` |
| 每条只选一个 Emoji，不叠加 | `🐞 Fix Select ...` | `🐞🆕 Fix Select ...` |
| 描述开发者影响，不描述实现细节 | `Fix Select height when empty` | `Remove minHeight CSS property` |
| **新组件必须描述功能用途** | `🔥 Add BorderBeam component for animated border beam effect along container edges.` | `🔥 Add BorderBeam component.` |
| **新属性必须说明用途或效果** | `🆕 Add Input \`allowClear.disabled\` prop to disable the clear button while keeping it visible.` | `🆕 Add Input \`allowClear.disabled\` support.` |
| **从用户/开发者视角描述效果** | `📖 Improve AI agent support for ant.design.` | `📖 Add .well-known metadata.` |
| **Token 改动列出具体 token** | `🆕 Add Collapse \`headerPaddingSM\` and \`contentPaddingSM\` tokens.` | `🆕 Add Collapse size tokens.` |

文案校验时逐条追问："用户或开发者看到的变化是什么？" 如果答案只是"传递某配置"、"修改某 runtime"、"增加某 metadata"、"调整内部结构"，说明文案仍是实现视角，必须改写为可感知效果。

Emoji 见[项目 Changelog 规范](../../../docs/agent-notes/changelog.md)。下表仅作候选，依赖升级按实际影响复核。

**commit 类型 → Emoji / 动词 映射**：

| commit 前缀                | 中文动词   | 英文动词            | Emoji        |
| -------------------------- | ---------- | ------------------- | ------------ |
| `fix:` / `bug:`            | 修复       | Fix                 | 🐞           |
| `feat:` / `feature:`       | 新增       | Add                 | 🆕           |
| `style:` / `ui:`           | 优化       | Improve             | 💄           |
| `refactor:`                | 重构       | Refactor            | 🛠           |
| `perf:`                    | 提升性能   | Improve performance | ⚡️           |
| `docs:`                    | 更新文档   | Update docs         | 📝           |
| `i18n:` / `locale:`        | 更新国际化 | Update i18n         | 🇺🇸           |
| `deprecate:`               | 废弃       | Deprecate           | 🗑           |
| `chore:` / `test:` / `ci:` | —          | —                   | 跳过，不写入 |

##### 无 changelog 时自动生成

当 PR body 中没有 changelog 内容（无 English/Chinese 标记）时，根据以下信息生成：

1. 优先使用 **PR title**（经过格式标准化，不能原文照抄）
2. 参考 **PR body 的描述内容**（提取关键改动点，描述对开发者的影响）
3. 如有必要，查看 `git show <hash>` 的 diff 内容辅助理解改动

生成规则：

- 根据 PR title 前缀或内容判断动作类型（fix/feat/style 等）
- Emoji 置于**行首**，选择对应的 Emoji 和动词
- 格式：`Emoji 动词 组件名 改动描述`（中英文各一条）
- 描述"对开发者的影响"，而非"具体的实现细节"

**示例**：

```
PR title: fix(Select): fix height issue when value is empty
↓ 自动生成
English: 🐞 Fix Select incorrect height when value is empty
Chinese: 🐞 修复 Select value 为空时高度不正确的问题
```

##### 识别组件 Category

从 PR title 和 body 中识别组件名：

```typescript
const componentNames = [
  'Button',
  'Checkbox',
  'Radio',
  'Switch',
  'Input',
  'Select',
  'TreeSelect',
  'Cascader',
  'DatePicker',
  'TimePicker',
  'Calendar',
  'Upload',
  'Modal',
  'Drawer',
  'Message',
  'Notification',
  'Popconfirm',
  'Tooltip',
  'Popover',
  'Table',
  'List',
  'Tree',
  'Tabs',
  'Steps',
  'Progress',
  'Spin',
  'Avatar',
  'Badge',
  'Tag',
  'Card',
  'Collapse',
  'Carousel',
  'Breadcrumb',
  'Pagination',
  'Menu',
  'Dropdown',
  'Form',
  'Descriptions',
  'Skeleton',
  'Empty',
  'Result',
  'Alert',
  'Typography',
  'Layout',
  'Grid',
  'Space',
  'Flex',
  'ConfigProvider',
  'App',
  'Watermark',
  'ColorPicker',
  'QRCode',
  'Segmented',
];
```

匹配规则：大小写不敏感，包含匹配。

### 阶段二：过滤与核对

从内存或本次临时文件读取，应用[项目 Changelog 规范](../../../docs/agent-notes/changelog.md)。

**临时文件格式：**

```markdown
# Changelog Temp File

# Version: 6.4.0

# Generated: 2026-03-09T...

---

## abc1234

- PR: 56976
- Committer: zombieJ
- Commit: fix: Select height issue
- Category: Select
- English: Fix Select incorrect height when value is empty
- Chinese: 修复 Select value 为空时高度不正确的问题
```

#### 过滤规则

- 跳过 `chore:`、`test:`、`ci:`、`build:` 类型的 commit
- 跳过纯文档/站点改动（不影响组件 API 和行为的）
- 跳过纯测试更新和工具链升级
- 依赖升级默认跳过；但 `rc-component`、`@ant-design/icons` 或其他运行时依赖升级如果带来组件能力、运行时行为、可访问性、TypeScript 外露类型或包体积收益，必须保留并写清用户/开发者影响

#### 发布重点提炼

正式发布版本 changelog 不只是 PR 列表，必须先提炼跨版本亮点并放在普通组件条目前面。优先寻找并置顶这些类型：

- 影响产品定位或使用方式的跨版本能力，例如 `DESIGN.md`、AI 设计工具支持、agent discovery、LLMs/MCP/CLI 能力
- 用户能直接感知的重要视觉资产或内置能力，例如新增 Icon 集合，并列出具体新增图标
- 明确的包体积、性能或运行时收益
- 多个 PR 共同构成的一项能力，合并成一条重点说明，并列出相关 PR

重点条目可以使用 `🔥`，但每条仍只能选择一个 Emoji。

#### 体积分析流程

当发布版本出现明显 size-limit 变化，或依赖升级可能影响体积时，必须先分析再写 changelog：

1. 拉取当前 release PR 和上一个 release PR 的 size-limit 评论，记录最终 `antd.min.js`、`antd-with-locales.min.js` 等关键包体积数值。
2. 计算相对上个版本的最终差值，不只记录单个 PR 的增减。
3. 扫描本版本区间内各 PR 的 size-limit 评论，定位主要增减来源。
4. 检查 `package.json` 运行时依赖升级，尤其是 `rc-component`、`@ant-design/icons`、picker/select/upload/icon 相关包。
5. 必要时对比 npm 包或构建产物，避免把全部收益错误归因给某个单独 PR（例如只写 Icon，而忽略 picker 精简运行时代码）。
6. Changelog 里写最终用户/开发者能理解的收益和主要来源，例如"完整包体积下降，主要来自 DatePicker/TimePicker runtime 精简与 Icon/Upload 默认图标优化"。

#### 分组逻辑

- **分组必须以最终有效 changelog 条目数量为准**：同一组件最终有 2 条及以上时，才使用 `- 组件名` 分组；最终只有 1 条时，必须输出为顶层单行条目，即使组件名已出现在条目正文中，也不单独写 `- 组件名` 分组行。
- 完成过滤、合并、移动条目后，必须重新统计每个分组；移动到 Icon、跨组件、TypeScript、文档/网站等分类后的原组件也要重新统计，拆平所有只剩 1 条的组件分组。
- 组件分组排序按有效条目数降序排列；条目数相同再按重要性和现有 changelog 风格排序。
- 发布版本整体排序按影响优先：跨版本重点变化最前，其次是条目较多或影响较大的组件分组，再是普通单行条目。

**示例（多条）**：

```markdown
- Select
  - 🐞 Fix Select incorrect height when value is empty. [#56976](https://github.com/ant-design/ant-design/pull/56976) [@zombieJ](https://github.com/zombieJ)
  - 💄 Improve Select dropdown animation. [#56980](https://github.com/ant-design/ant-design/pull/56980) [@afc163](https://github.com/afc163)
- 🐞 Fix Button style in Safari. [#56901](https://github.com/ant-design/ant-design/pull/56901) [@li](https://github.com/li)
```

#### 描述与署名补充规则

- Emoji 在行首，动词紧跟其后
- 组件名不加反引号；属性名、API 名用反引号
- 描述"对开发者的影响"，而非"具体实现细节"
- 每条 changelog 统一补充 **PR 链接** 和 **PR 作者链接**，顺序为先 PR 后作者（如 `[#56976](https://github.com/ant-design/ant-design/pull/56976) [@username](https://github.com/username)`），不区分是否团队成员

#### 写入前确认

先展示双语预览与版本，核对分组数、PR 链接、作者及两种语言的一致性。未获写入确认时止于草稿。不要自动执行 npm version。

### 写入确认（交互式）

**预览确认**：

```
请确认以下内容即将写入 CHANGELOG.zh-CN.md 和 CHANGELOG.en-US.md：

版本: 6.4.0
日期: 2026-03-09
条目数: 12

[预览完整内容] [直接写入] [取消]
```
### 阶段三：写入文件并校验

在 `---` front matter 之后、第一个版本标题之前插入新内容：

1. 读取 CHANGELOG.zh-CN.md
2. 找到 `---` 之后的位置
3. 插入生成的中文 changelog
4. 写入文件

同样流程处理 CHANGELOG.en-US.md

**写入后必须运行 lint 校验**：

```bash
npm run lint:changelog
```

只修正本次条目引入的问题并复验。遇到已有错误或环境阻塞时报告原因。确认写入和校验成功后，仅清理本次新建且不再需要的临时文件。

## 注意事项

- 使用 gh 远程查询时需已认证
- 写入前必须预览确认
- 保持中英文同步更新
- 描述以动作开头，并保证正文包含组件名（如 `修复 Select ...`、`Fix Select ...`）
- 统一添加 PR 作者链接（不区分是否团队成员）
- PR body 有 changelog 时，以 PR body 为准，但必须校验并按 antd 规范改写不合规内容
- PR body 无 changelog 时，根据 PR title/body/diff 自动生成，不能只用 PR title 原文照抄
