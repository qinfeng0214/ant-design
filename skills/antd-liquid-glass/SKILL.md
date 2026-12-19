---
name: antd-liquid-glass
description: 为 React 18/19 + antd 6 应用接入液态玻璃（Liquid Glass）风格时使用。覆盖按需求选组件与材质、本地源码接入与包别名、TSX 编译、Provider 内 App.useApp 示例、单根作用域与 Portal、engine 优先级、off 与降透明的差异、Chrome 与 WebView2 分开验收。用户提到液态玻璃、毛玻璃浮层、antd 玻璃主题时触发。
---

# antd 液态玻璃（Liquid Glass）

## 适用范围

- 适用：React 18/19 函数组件 + antd 6；本地验收覆盖 Chrome 与 WebView2。
- 不适用：Vue/Element、antd 4/5、React Native、原生 App、只换品牌色的换肤。
- 这是风格参考实现，不是任何平台的官方规范或官方实现。设计参照 Apple 材质指南：https://developer.apple.com/design/human-interface-guidelines/materials
  与 iOS 27 材质更新说明：https://www.apple.com/newsroom/2026/09/major-updates-for-apples-software-platforms-are-now-available
- Safari、Firefox、移动端 WebView 未验收，不要承诺效果。

## 前提检查

1. 版本以 `liquid-glass/package.json` 的 peerDependencies 为准：antd `^6`，`react` / `react-dom` `^18 || ^19`。
2. 构建器能编译 `.tsx`：Vite/esbuild 默认支持；webpack 要让 babel 或 ts-loader 的 include 覆盖主题源码目录，`jsx` 用 `react-jsx`。
3. `react`、`react-dom`、`antd` 各只能有一份，否则 Provider 上下文与 `App.useApp` 会断。

## 材质分层

| 层 | 组件 | 材质 |
| --- | --- | --- |
| 内容层 | Card、Table、Form、List、Descriptions、Tag、Badge、Alert | 实色，无玻璃 |
| 文字浮层 | Modal、Drawer、Dropdown、Popover、Tooltip、Select/DatePicker 下拉、message、notification、Menu、Segmented | 常规版，始终 regular |
| 控件 | Button、Input、Select、Switch、Slider、Tabs、Pagination | 部分挂玻璃，见 references |
| 媒体/导航面 | 自定义顶栏、侧栏、压在图像上的控件 | `.lg-glass`，唯一受 clear 影响的面 |

- 主题契约：内容实色、文字浮层恒 regular、clear 只作用于 `.lg-glass`；浮层内部的 Menu / Segmented 退回平面，不叠玻璃。

## 接入

### 方式 A：仓库内直接引用源码

- 导入 `liquid-glass/src/index.ts` 与 `liquid-glass/src/glass.css`，`liquid-glass/preview` 就是这样接的。
- 主题源码在预览根目录之外，`preview/vite.config.js` 用 alias 把 `react`、`react-dom`、`antd` 钉到 `preview/node_modules` 并 `dedupe`；少了这步会出现两份 React/antd。
- 本地预览：`cd liquid-glass/preview; npm install; npm run dev`。

### 方式 B：复制进宿主项目（相对路径，无需别名）

```
src/glass/
  index.ts
  LiquidGlassProvider.tsx
  LiquidGlassFilter.tsx
  theme.ts
  glass.css
```

```tsx
// src/main.tsx
import 'antd/dist/reset.css';
import './glass/glass.css';
import { LiquidGlassProvider } from './glass/index';
// 已配别名时，换成 'antd-liquid-glass' 与 'antd-liquid-glass/glass.css'
```

```tsx
// src/glass/LiquidGlassProvider.tsx 内部保持相对引用
import { LiquidGlassFilter } from './LiquidGlassFilter';
import { createLiquidGlassTheme } from './theme';
```

- 包内部只互相相对引用，`antd` / `react` 照常走包名解析，不改配置即可运行。
- 想用 `antd-liquid-glass` 这样的包名，`tsconfig` 的 `paths` 只解决类型与 IDE 提示，不改变运行时解析；必须同时配打包器 alias，且两边指向同一目录：

```json
// tsconfig.json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "antd-liquid-glass": ["src/glass"],
      "antd-liquid-glass/*": ["src/glass/*"]
    }
  }
}
```

```js
// vite.config.js
import { fileURLToPath, URL } from 'node:url';
export default {
  resolve: {
    alias: { 'antd-liquid-glass': fileURLToPath(new URL('./src/glass', import.meta.url)) },
  },
};
```

- 样式顺序：`antd/dist/reset.css` → `glass.css` → 业务样式。
- 不要让 Node 直接 require 源码，统一交给构建器。

## 用法：Provider + App.useApp

```tsx
import { App, Button } from 'antd';
import 'antd/dist/reset.css';
import './glass/glass.css';
import { LiquidGlassProvider } from './glass/index';

function Actions() {
  const { message, notification, modal } = App.useApp();

  return (
    <div style={{ display: 'flex', gap: 8 }}>
      <Button onClick={() => message.success('已保存')}>轻提示</Button>
      <Button
        onClick={() =>
          modal.confirm({
            title: '删除这张照片？',
            content: '删除后不可恢复。',
            okText: '删除',
            okButtonProps: { danger: true },
          })
        }
      >
        确认框
      </Button>
      <Button
        onClick={() =>
          notification.open({ title: '导出完成', description: '已写入 12 个文件' })
        }
      >
        通知
      </Button>
    </div>
  );
}

export default function Page() {
  // 参数留空取默认值，默认值以 Provider 源码为准
  return (
    <LiquidGlassProvider appearance="light" variant="regular">
      <Actions />
    </LiquidGlassProvider>
  );
}
```

- Provider 内已包 `ConfigProvider` 与 antd `App`，子组件才能用 `App.useApp()`；`useApp` 放到 Provider 外会拿到空对象或报错。
- 不用静态 `message` / `notification` / `modal`：拿不到上下文，主题退回默认。
- notification 用 `title`（`message` 已废弃）；message 的参数就是内容。
- Provider 会渲染一层 antd `App` 容器节点（默认 `div`），满屏布局若依赖根节点高度需自行处理。

## 运行行为

### 单根作用域

- Provider 在 effect 里写 `document.documentElement`：`data-lg-appearance`、`data-lg-variant`、`--lg-tint`、`lg-reduce-transparency`，卸载时清理。
- 一个 document 只挂一个 Provider，多实例互相覆盖；作用域是当前 document，iframe 与新窗口拿不到变量。
- SSR：变量在 effect 里写，首屏用 `:root` 默认值，首帧没玻璃属正常。

### Portal 与 Shadow DOM

- 浮层默认挂 `document.body`；message/notification 取 `getPopupContainer`，没有就用 body。变量在 `html` 上，照常生效。
- 挂进 Shadow DOM 时 CSS 变量能继承，但 `glass.css` 的选择器不穿透 shadow 边界，需要在 shadow root 内注入同款样式。

### engine 优先级

系统 `prefers-reduced-transparency` 与 `reduceTransparency` 任一命中 → 不挂滤镜、走实色；否则取显式 `engine`；未传时 `refraction === false` 取 `off`，其余取 `svg`。即 降透明 > `engine` > `refraction` > 默认 `svg`。

### off 与降透明

- `engine="off"`：只关折射，保留模糊、饱和与描边高光，仍是毛玻璃。
- 降透明：alpha 推到 1 并关掉命中的玻璃面滤镜，结果是实色。
- 浏览器不支持 `backdrop-filter` 时另有接近实色的兜底，不要删。

### webgl 未实现

只有 `svg` 与 `off` 可用。选 `webgl` 会打一条控制台警告，实际仍按 `svg` 渲染，不是 `off`。

## 验收

Chrome 与 WebView2 分开做，结论分开写。WebView2 运行时版本独立，Chrome 通过不代表它通过。

Chrome：

- [ ] `npm run dev` 起得来，控制台无报错（只有故意选 `webgl` 时那条警告）。
- [ ] `regular` / `clear` × 浅色 / 深色四组都看过，`tint` 两端都拉过。
- [ ] 彩色渐变或照片背景上，Modal、Drawer、Dropdown、Popover、Tooltip 文字可读，主按钮语义色没被冲掉。
- [ ] `engine` 切 `off` 只剩模糊、无边缘弯折；开降透明后变实色、无模糊。
- [ ] 内容层 Card、Table 实色；Tag、Badge、Alert 无玻璃。
- [ ] 10 行以上真实表格、分页、空状态、表单校验态正常。
- [ ] 键盘 Tab 焦点可见；`prefers-reduced-motion` 下没有额外位移动效。

WebView2：

- [ ] 单独起 WebView2 应用，重复浮层与内容层项。
- [ ] 记录运行时版本；软件渲染下重点看整层透明、发黑、掉帧。

## 禁止事项

- 不给内容层加玻璃或折射；不全屏玻璃化；不玻璃叠玻璃。
- 不用静态 `message` / `notification` / `modal`。
- 不写死透明度、模糊、强度，走 `--lg-*` 变量与 Provider 参数。
- 动效与对比保持克制（团队偏好，不是平台要求）：不做大面积镜面高光、强色散、夸张回弹。
- 不改 `components/` 下 antd 源码；定制走令牌加 `glass.css`。
- 不声称本实现是 Apple 官方实现或官方规范。

## 快速备忘

```powershell
# 本地预览
cd liquid-glass/preview; npm install; npm run dev

# 找材质挂载点与状态钩子
Get-ChildItem liquid-glass/src -Recurse -Include *.ts,*.tsx,*.css |
  Select-String -Pattern 'lg-refraction|lg-reduce-transparency|data-lg-'
```

变量语义、antd 6 选择器、折射原理、故障排查见 `references/materials.md`。
