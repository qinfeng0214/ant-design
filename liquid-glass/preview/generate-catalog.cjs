#!/usr/bin/env node
/**
 * 生成 liquid-glass/preview/src/catalog.json
 *
 * - 组件清单与分组、中文名、slug、常用 API 优先级全部内置，不依赖仓库外部数据。
 * - 元信息（名称/描述）与 API 表说明、类型、默认值读取仓库 components/<dir>/index.zh-CN.md。
 * - 仅使用 Node.js 内置模块。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT_FILE = path.join(__dirname, 'src', 'catalog.json');
const ALLOWED_GROUPS = ['通用', '布局', '导航', '数据录入', '数据展示', '反馈', '其他'];

/** 文档表格中个别表述需要人工修正的字段。 */
const PROP_OVERRIDES = {
  'Anchor.items': { type: '{ key, href, title, target, children }[]' },
  'Badge.count': { zh: '展示的数字，大于 overflowCount 时显示为 overflowCount+，为 0 时隐藏' },
  'DatePicker.showTime': { def: '-' },
  'DatePicker.format': {
    zh: '设置日期格式，为数组时支持多格式匹配，展示以第一个为准，配置参考 dayjs 的 format 规则',
    def: '-',
  },
  'Watermark.font': { def: '-' },
  'Form.labelCol': { zh: 'label 标签布局，同 Col 组件，设置 span、offset 值，如 {span: 3, offset: 12} 或 sm: {span: 3, offset: 12}' },
  'Collapse.items': { type: 'ItemType[]' },
  'Dropdown.trigger': { type: "('click' | 'hover' | 'contextMenu')[]" },
  'Mentions.options': { type: 'Option[]' },
  'Popover.open': { zh: '用于手动控制浮层显隐' },
  'Popover.mouseEnterDelay': { zh: '鼠标移入后延时多少才显示气泡，单位：秒' },
  'Steps.items': { type: 'StepItem[]' },
  'Tabs.items': { type: 'TabItemType[]' },
  'Tooltip.open': { zh: '用于手动控制浮层显隐' },
  'Tree.checkedKeys': {
    zh: '（受控）选中复选框的树节点。注意父子节点有关联：传入父节点 key 时子节点自动选中，子节点 key 都传入时父节点也自动选中；设置 checkable 与 checkStrictly 时，它是一个包含 checked 和 halfChecked 属性的对象，父子节点选中与否不再关联',
  },
  'Tag.href': { zh: '点击跳转的地址，指定此属性 Tag 组件会渲染成 a 标签' },
  'Upload.accept': { zh: '接受上传的文件类型，详见 input 的 accept 属性' },
  'Upload.fileList': { zh: '已经上传的文件列表（受控）' },
  'Upload.onChange': { zh: '上传文件改变时的回调，上传每个阶段都会触发该事件' },
};

/** 71 个组件，顺序与 apple27-source/web-metrics.json 的 light 键一致（清单内置）。 */
const COMPONENTS = [
  { name: 'Affix', zh: '固钉', group: '其他', slug: 'affix', dir: 'affix', picks: ['offsetTop', 'offsetBottom', 'target', 'onChange'] },
  { name: 'Alert', zh: '警告提示', group: '反馈', slug: 'alert', dir: 'alert', picks: ['type', 'title', 'description', 'showIcon', 'closable', 'banner', 'action', 'icon'] },
  { name: 'Anchor', zh: '锚点', group: '导航', slug: 'anchor', dir: 'anchor', picks: ['items', 'direction', 'offsetTop', 'targetOffset', 'affix', 'getContainer', 'onChange'] },
  { name: 'AutoComplete', zh: '自动完成', group: '数据录入', slug: 'auto-complete', dir: 'auto-complete', picks: ['options', 'value', 'onChange', 'onSelect', 'placeholder', 'allowClear', 'disabled', 'defaultActiveFirstOption'] },
  { name: 'Avatar', zh: '头像', group: '数据展示', slug: 'avatar', dir: 'avatar', picks: ['src', 'size', 'shape', 'icon', 'srcSet', 'alt', 'gap', 'onError'] },
  {
    name: 'BackTop',
    zh: '回到顶部',
    group: '其他',
    slug: 'back-top',
    dir: 'back-top',
    desc: '返回页面顶部的操作按钮，滚动到一定高度后显示。',
    props: [
      ['visibilityHeight', '滚动高度达到此参数值才出现回到顶部按钮', 'number', '400'],
      ['target', '设置需要监听其滚动事件的元素', '() => HTMLElement | Window | Document', '-'],
      ['duration', '回到顶部所需时间（毫秒）', 'number', '450'],
      ['onClick', '点击按钮时的回调', '(event) => void', '-'],
    ],
  },
  { name: 'Badge', zh: '徽标数', group: '数据展示', slug: 'badge', dir: 'badge', picks: ['count', 'dot', 'status', 'text', 'color', 'overflowCount', 'showZero', 'size'] },
  { name: 'BorderBeam', zh: '边框流光', group: '其他', slug: 'border-beam', dir: 'border-beam', picks: ['color', 'size', 'count', 'duration', 'lineWidth', 'items', 'outset'], extraProps: [['children', '边框内需要渲染的内容', 'ReactNode', '-']] },
  { name: 'Breadcrumb', zh: '面包屑', group: '导航', slug: 'breadcrumb', dir: 'breadcrumb', picks: ['items', 'separator', 'itemRender', 'params', 'dropdownIcon'] },
  { name: 'Button', zh: '按钮', group: '通用', slug: 'button', dir: 'button', picks: ['type', 'size', 'onClick', 'disabled', 'loading', 'icon', 'danger', 'variant'] },
  { name: 'Calendar', zh: '日历', group: '数据展示', slug: 'calendar', dir: 'calendar', picks: ['value', 'defaultValue', 'onChange', 'onSelect', 'cellRender', 'fullscreen', 'disabledDate', 'mode'] },
  { name: 'Card', zh: '卡片', group: '数据展示', slug: 'card', dir: 'card', picks: ['title', 'extra', 'cover', 'actions', 'hoverable', 'loading', 'variant', 'size'] },
  { name: 'Carousel', zh: '走马灯', group: '数据展示', slug: 'carousel', dir: 'carousel', picks: ['autoplay', 'dots', 'arrows', 'effect', 'speed', 'autoplaySpeed', 'infinite', 'adaptiveHeight'] },
  { name: 'Cascader', zh: '级联选择', group: '数据录入', slug: 'cascader', dir: 'cascader', picks: ['options', 'value', 'defaultValue', 'onChange', 'placeholder', 'allowClear', 'showSearch', 'disabled'] },
  { name: 'Checkbox', zh: '多选框', group: '数据录入', slug: 'checkbox', dir: 'checkbox', picks: ['checked', 'onChange', 'disabled', 'indeterminate', 'defaultChecked', 'options', 'value'] },
  { name: 'Col', zh: '栅格列', group: '布局', slug: 'col', dir: 'grid', section: 'Col', keepZh: true, desc: '24 栅格系统的列容器，用于按比例划分列宽并支持响应式配置。', picks: ['span', 'offset', 'flex', 'order', 'push', 'pull', 'xs', 'md'] },
  { name: 'Collapse', zh: '折叠面板', group: '数据展示', slug: 'collapse', dir: 'collapse', picks: ['items', 'activeKey', 'defaultActiveKey', 'accordion', 'onChange', 'ghost', 'expandIcon', 'size'] },
  { name: 'ColorPicker', zh: '颜色选择器', group: '数据录入', slug: 'color-picker', dir: 'color-picker', picks: ['value', 'defaultValue', 'onChange', 'onChangeComplete', 'presets', 'showText', 'disabled', 'format'] },
  { name: 'DatePicker', zh: '日期选择框', group: '数据录入', slug: 'date-picker', dir: 'date-picker', picks: ['value', 'defaultValue', 'onChange', 'format', 'placeholder', 'disabled', 'allowClear', 'showTime'] },
  { name: 'Descriptions', zh: '描述列表', group: '数据展示', slug: 'descriptions', dir: 'descriptions', picks: ['items', 'title', 'column', 'bordered', 'layout', 'extra', 'size', 'colon'] },
  { name: 'Divider', zh: '分割线', group: '布局', slug: 'divider', dir: 'divider', picks: ['orientation', 'dashed', 'plain', 'vertical', 'variant', 'size', 'titlePlacement'], extraProps: [['children', '嵌套的标题内容', 'ReactNode', '-']] },
  { name: 'Drawer', zh: '抽屉', group: '反馈', slug: 'drawer', dir: 'drawer', picks: ['open', 'onClose', 'title', 'placement', 'size', 'footer', 'extra', 'closable'] },
  { name: 'Dropdown', zh: '下拉菜单', group: '导航', slug: 'dropdown', dir: 'dropdown', picks: ['menu', 'trigger', 'placement', 'open', 'onOpenChange', 'arrow', 'disabled', 'popupRender'] },
  { name: 'Empty', zh: '空状态', group: '数据展示', slug: 'empty', dir: 'empty', picks: ['description', 'image'], extraProps: [['children', '自定义空状态的内容，传入后优先于 image 与 description 展示', 'ReactNode', '-']] },
  { name: 'Flex', zh: '弹性布局', group: '布局', slug: 'flex', dir: 'flex', picks: ['vertical', 'wrap', 'justify', 'align', 'gap', 'flex', 'component', 'orientation'] },
  { name: 'FloatButton', zh: '悬浮按钮', group: '通用', slug: 'float-button', dir: 'float-button', picks: ['type', 'icon', 'content', 'tooltip', 'shape', 'href', 'badge', 'onClick'] },
  { name: 'Form', zh: '表单', group: '数据录入', slug: 'form', dir: 'form', picks: ['layout', 'onFinish', 'onFinishFailed', 'initialValues', 'labelCol', 'wrapperCol', 'disabled', 'variant'] },
  { name: 'Image', zh: '图片', group: '数据展示', slug: 'image', dir: 'image', picks: ['src', 'preview', 'width', 'height', 'placeholder', 'fallback', 'alt', 'onError'] },
  { name: 'Input', zh: '输入框', group: '数据录入', slug: 'input', dir: 'input', fallbacks: { placeholder: ['输入框占位文本', 'string', '-'] }, picks: ['value', 'onChange', 'placeholder', 'disabled', 'allowClear', 'prefix', 'suffix', 'maxLength'] },
  { name: 'InputNumber', zh: '数字输入框', group: '数据录入', slug: 'input-number', dir: 'input-number', picks: ['value', 'onChange', 'min', 'max', 'step', 'precision', 'disabled', 'formatter'] },
  { name: 'Layout', zh: '布局', group: '布局', slug: 'layout', dir: 'layout', picks: ['hasSider', 'collapsible', 'collapsed', 'width', 'breakpoint', 'theme', 'trigger', 'onCollapse'] },
  { name: 'List', zh: '列表', group: '数据展示', slug: 'list', dir: 'list', picks: ['dataSource', 'renderItem', 'header', 'footer', 'bordered', 'split', 'loading', 'pagination'] },
  { name: 'Listy', zh: '虚拟列表', group: '数据展示', slug: 'listy', dir: 'listy', picks: ['items', 'itemRender', 'height', 'virtual', 'rowKey', 'group', 'sticky', 'onScroll'] },
  { name: 'Masonry', zh: '瀑布流', group: '布局', slug: 'masonry', dir: 'masonry', desc: '瀑布流布局，按列错落排列高度不一的内容。', picks: ['items', 'itemRender', 'columns', 'gutter', 'fresh', 'onLayoutChange'] },
  { name: 'Mentions', zh: '提及', group: '数据录入', slug: 'mentions', dir: 'mentions', fallbacks: { placeholder: ['输入框占位文本', 'string', '-'] }, picks: ['options', 'value', 'defaultValue', 'onChange', 'onSelect', 'onSearch', 'placeholder', 'prefix'] },
  { name: 'Menu', zh: '导航菜单', group: '导航', slug: 'menu', dir: 'menu', picks: ['items', 'mode', 'selectedKeys', 'defaultSelectedKeys', 'openKeys', 'onClick', 'theme', 'inlineCollapsed'] },
  { name: 'Modal', zh: '对话框', group: '反馈', slug: 'modal', dir: 'modal', picks: ['open', 'title', 'onOk', 'onCancel', 'footer', 'okText', 'cancelText', 'confirmLoading'] },
  { name: 'Pagination', zh: '分页', group: '导航', slug: 'pagination', dir: 'pagination', picks: ['current', 'total', 'pageSize', 'onChange', 'showSizeChanger', 'pageSizeOptions', 'showQuickJumper', 'showTotal'] },
  { name: 'Popconfirm', zh: '气泡确认框', group: '反馈', slug: 'popconfirm', dir: 'popconfirm', picks: ['title', 'description', 'okText', 'cancelText', 'onConfirm', 'onCancel', 'okType', 'showCancel'] },
  { name: 'Popover', zh: '气泡卡片', group: '数据展示', slug: 'popover', dir: 'popover', extraDocs: ['components/tooltip/shared/sharedProps.zh-CN.md'], picks: ['content', 'title', 'placement', 'trigger', 'open', 'arrow', 'onOpenChange', 'mouseEnterDelay'] },
  { name: 'Progress', zh: '进度条', group: '反馈', slug: 'progress', dir: 'progress', picks: ['percent', 'type', 'status', 'showInfo', 'strokeColor', 'railColor', 'format', 'success'] },
  { name: 'QRCode', zh: '二维码', group: '数据展示', slug: 'qr-code', dir: 'qr-code', picks: ['value', 'size', 'type', 'icon', 'iconSize', 'color', 'bgColor', 'errorLevel'] },
  { name: 'Radio', zh: '单选框', group: '数据录入', slug: 'radio', dir: 'radio', picks: ['options', 'value', 'defaultValue', 'onChange', 'optionType', 'disabled', 'buttonStyle', 'name'] },
  { name: 'Rate', zh: '评分', group: '数据录入', slug: 'rate', dir: 'rate', picks: ['value', 'defaultValue', 'count', 'allowHalf', 'allowClear', 'character', 'disabled', 'tooltips'] },
  { name: 'Result', zh: '结果', group: '反馈', slug: 'result', dir: 'result', picks: ['status', 'title', 'subTitle', 'extra', 'icon'] },
  { name: 'Row', zh: '栅格行', group: '布局', slug: 'row', dir: 'grid', section: 'Row', keepZh: true, desc: '24 栅格系统的基础行容器，用于控制列的水平排列、间隔与换行。', picks: ['gutter', 'align', 'justify', 'wrap'] },
  { name: 'Segmented', zh: '分段控制器', group: '数据展示', slug: 'segmented', dir: 'segmented', picks: ['options', 'value', 'defaultValue', 'onChange', 'block', 'size', 'disabled', 'orientation'] },
  { name: 'Select', zh: '选择器', group: '数据录入', slug: 'select', dir: 'select', picks: ['options', 'value', 'defaultValue', 'onChange', 'placeholder', 'mode', 'allowClear', 'showSearch'] },
  { name: 'Skeleton', zh: '骨架屏', group: '反馈', slug: 'skeleton', dir: 'skeleton', picks: ['loading', 'active', 'avatar', 'paragraph', 'title', 'round'] },
  { name: 'Slider', zh: '滑动输入条', group: '数据录入', slug: 'slider', dir: 'slider', picks: ['value', 'defaultValue', 'onChange', 'min', 'max', 'step', 'range', 'marks'] },
  { name: 'Space', zh: '间距', group: '布局', slug: 'space', dir: 'space', picks: ['size', 'orientation', 'align', 'wrap', 'separator', 'vertical'] },
  { name: 'Spin', zh: '加载中', group: '反馈', slug: 'spin', dir: 'spin', picks: ['spinning', 'size', 'delay', 'indicator', 'percent', 'description'] },
  { name: 'Splitter', zh: '分隔面板', group: '布局', slug: 'splitter', dir: 'splitter', picks: ['orientation', 'vertical', 'lazy', 'onResize', 'onResizeEnd', 'onCollapse'] },
  { name: 'Statistic', zh: '统计数值', group: '数据展示', slug: 'statistic', dir: 'statistic', picks: ['title', 'value', 'precision', 'prefix', 'suffix', 'formatter', 'decimalSeparator', 'loading'] },
  { name: 'Steps', zh: '步骤条', group: '导航', slug: 'steps', dir: 'steps', picks: ['items', 'current', 'status', 'orientation', 'size', 'type', 'onChange', 'percent'] },
  { name: 'Switch', zh: '开关', group: '数据录入', slug: 'switch', dir: 'switch', picks: ['checked', 'defaultChecked', 'onChange', 'checkedChildren', 'unCheckedChildren', 'disabled', 'loading', 'size'] },
  { name: 'Table', zh: '表格', group: '数据展示', slug: 'table', dir: 'table', picks: ['columns', 'dataSource', 'rowKey', 'pagination', 'loading', 'onChange', 'rowSelection', 'scroll'] },
  { name: 'Tabs', zh: '标签页', group: '导航', slug: 'tabs', dir: 'tabs', picks: ['items', 'activeKey', 'defaultActiveKey', 'onChange', 'type', 'size', 'tabPlacement', 'destroyOnHidden'] },
  { name: 'Tag', zh: '标签', group: '数据展示', slug: 'tag', dir: 'tag', picks: ['color', 'closable', 'onClose', 'icon', 'variant', 'href', 'target'] },
  { name: 'TimePicker', zh: '时间选择框', group: '数据录入', slug: 'time-picker', dir: 'time-picker', picks: ['value', 'defaultValue', 'onChange', 'format', 'placeholder', 'disabled', 'allowClear', 'hourStep'] },
  { name: 'Timeline', zh: '时间轴', group: '数据展示', slug: 'timeline', dir: 'timeline', picks: ['items', 'mode', 'orientation', 'reverse', 'variant', 'titleSpan'] },
  { name: 'Tooltip', zh: '文字提示', group: '数据展示', slug: 'tooltip', dir: 'tooltip', extraDocs: ['components/tooltip/shared/sharedProps.zh-CN.md'], picks: ['title', 'placement', 'trigger', 'open', 'arrow', 'color', 'mouseEnterDelay', 'zIndex'] },
  { name: 'Tour', zh: '漫游式引导', group: '数据展示', slug: 'tour', dir: 'tour', picks: ['open', 'steps', 'current', 'onChange', 'onClose', 'onFinish', 'placement', 'mask'] },
  { name: 'Transfer', zh: '穿梭框', group: '数据录入', slug: 'transfer', dir: 'transfer', picks: ['dataSource', 'targetKeys', 'selectedKeys', 'onChange', 'titles', 'showSearch', 'filterOption', 'render'] },
  { name: 'Tree', zh: '树形控件', group: '数据展示', slug: 'tree', dir: 'tree', picks: ['treeData', 'checkable', 'checkedKeys', 'defaultExpandAll', 'expandedKeys', 'onSelect', 'onCheck', 'showLine'] },
  { name: 'TreeSelect', zh: '树选择', group: '数据录入', slug: 'tree-select', dir: 'tree-select', picks: ['treeData', 'value', 'defaultValue', 'onChange', 'placeholder', 'multiple', 'allowClear', 'showSearch'] },
  { name: 'Typography', zh: '排版', group: '通用', slug: 'typography', dir: 'typography', picks: ['type', 'strong', 'italic', 'underline', 'delete', 'code', 'copyable', 'ellipsis'] },
  { name: 'Upload', zh: '上传', group: '数据录入', slug: 'upload', dir: 'upload', picks: ['action', 'fileList', 'onChange', 'beforeUpload', 'customRequest', 'multiple', 'accept', 'listType'] },
  { name: 'Watermark', zh: '水印', group: '反馈', slug: 'watermark', dir: 'watermark', picks: ['content', 'image', 'font', 'gap', 'offset', 'rotate', 'zIndex', 'onRemove'] },
  { name: 'message', zh: '全局提示', group: '反馈', slug: 'message', dir: 'message', picks: ['content', 'duration', 'icon', 'pauseOnHover', 'onClose', 'onClick'] },
  { name: 'notification', zh: '通知提醒框', group: '反馈', slug: 'notification', dir: 'notification', picks: ['title', 'description', 'duration', 'placement', 'actions', 'icon', 'closable', 'onClose'] },
];

/* ------------------------------------------------------------------ */
/* Markdown / 表格解析                                                  */
/* ------------------------------------------------------------------ */

function stripBom(text) {
  return text.replace(/^\uFEFF/, '');
}

function readDoc(relPath) {
  const abs = path.join(ROOT, relPath);
  if (!fs.existsSync(abs)) return null;
  return stripBom(fs.readFileSync(abs, 'utf8'));
}

function parseFrontmatter(md) {
  const match = md.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const body = match[1];
  const field = (key) => {
    const m = body.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'));
    return m ? m[1].trim().replace(/^['"]|['"]$/g, '') : '';
  };
  return { title: field('title'), subtitle: field('subtitle'), description: field('description') };
}

/** 去掉 Markdown 链接（兼容链接文字中带 [] 的情况，如 [ItemType[]](#itemtype)）。 */
function stripLinks(input) {
  const text = String(input);
  let out = '';
  let i = 0;
  while (i < text.length) {
    if (text[i] === '[') {
      let depth = 0;
      let close = i;
      for (; close < text.length; close += 1) {
        if (text[close] === '[') depth += 1;
        else if (text[close] === ']') {
          depth -= 1;
          if (depth === 0) break;
        }
      }
      if (close < text.length && text[close + 1] === '(') {
        let paren = 0;
        let end = close + 2;
        for (; end < text.length; end += 1) {
          if (text[end] === '(') paren += 1;
          else if (text[end] === ')') {
            if (paren === 0) break;
            paren -= 1;
          }
        }
        if (end < text.length) {
          out += stripLinks(text.slice(i + 1, close));
          i = end + 1;
          continue;
        }
      }
    }
    out += text[i];
    i += 1;
  }
  return out;
}

function decodeEntities(text) {
  return text
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

/** 清理行内 Markdown / 链接 / HTML，用于说明文字。 */
function cleanText(value) {
  if (!value) return '';
  let text = String(value);
  text = text.replace(/<!--[\s\S]*?-->/g, ' ');
  text = stripLinks(text);
  text = text.replace(/<\/?[A-Za-z][^>]*>/g, ' ');
  text = text.replace(/~~/g, '');
  text = text.replace(/`/g, '');
  text = text.replace(/\*\*/g, '');
  text = text.replace(/\$\{([^}]*)\}/g, '$1');
  text = text.replace(/\\([\\[\]`])/g, '$1');
  text = decodeEntities(text);
  return text.replace(/\s+/g, ' ').trim();
}

/** 清理类型，保留 TypeScript 泛型的尖括号。 */
function cleanType(value) {
  if (!value) return '';
  let text = String(value);
  text = stripLinks(text);
  text = text.replace(/`/g, '');
  text = text.replace(/~~/g, '');
  text = text.replace(/\*\*/g, '');
  text = text.replace(/<br\s*\/?>/gi, '|');
  text = text.replace(/\|\s*\|/g, '|');
  text = decodeEntities(text);
  text = text.replace(/\s*\|\s*/g, ' | ');
  return text.replace(/\s+/g, ' ').trim();
}

/** 清理默认值：移除链接、反引号；纯 JSX 默认值保留组件名。 */
function cleanDefault(value) {
  if (!value) return '';
  let text = String(value);
  text = stripLinks(text);
  text = text.replace(/`/g, '');
  text = text.replace(/~~/g, '');
  text = text.replace(/\*\*/g, '');
  text = decodeEntities(text);
  text = text.replace(/<br\s*\/?>/gi, ' ');
  text = text.replace(/<\/?([A-Za-z][\w.]*)[^>]*>/g, '$1');
  text = text.replace(/\s*\|\s*/g, ' | ');
  text = text.replace(/\s+/g, ' ').trim();
  return text;
}

function splitTableRow(line) {
  const s = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  const cells = [];
  let cell = '';
  let escaped = false;
  for (const ch of s) {
    if (escaped) {
      cell += ch === '|' ? '|' : ch;
      escaped = false;
      continue;
    }
    if (ch === '\\') {
      escaped = true;
      continue;
    }
    if (ch === '|') {
      cells.push(cell);
      cell = '';
      continue;
    }
    cell += ch;
  }
  cells.push(cell);
  return cells.map((item) => item.trim());
}

function isSeparatorRow(cells) {
  return cells.every((cell) => /^:?-{2,}:?$/.test(cell.replace(/\s/g, '')));
}

function cleanHeading(text) {
  return cleanText(text.replace(/\{#[\w-]+\}/g, ''));
}

function parseTables(md) {
  const lines = md.split(/\r?\n/);
  const tables = [];
  let section = '';
  let table = null;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    const heading = line.match(/^(#{2,4})\s+(.*)$/);
    if (heading) {
      section = cleanHeading(heading[2]);
      table = null;
      continue;
    }
    if (line.startsWith('|')) {
      const cells = splitTableRow(line);
      if (isSeparatorRow(cells)) continue;
      if (!table) {
        table = { section, header: cells, rows: [] };
        tables.push(table);
        continue;
      }
      table.rows.push(cells);
    } else {
      table = null;
    }
  }
  return tables;
}

function columnIndex(header, patterns) {
  for (let i = 0; i < header.length; i += 1) {
    const cell = cleanText(header[i]);
    if (patterns.some((pattern) => pattern.test(cell))) return i;
  }
  return -1;
}

function collectRows(tables) {
  const rows = [];
  for (const table of tables) {
    const nameIdx = columnIndex(table.header, [/^(参数|属性|名称|Property|Prop|Name)$/]);
    const descIdx = columnIndex(table.header, [/^(说明|描述|Description)$/]);
    const typeIdx = columnIndex(table.header, [/^(类型|Type)$/]);
    const defaultIdx = columnIndex(table.header, [/^(默认值|Default)$/]);
    if (nameIdx < 0) continue;
    for (const cells of table.rows) {
      const rawName = cells[nameIdx] || '';
      if (!rawName || /~~/.test(rawName)) continue;
      const name = cleanText(rawName).replace(/\s+/g, '');
      if (!/^[A-Za-z_$][\w.$]*$/.test(name)) continue;
      if (/^(className|style|classNames|styles|key|children|id|ref)$/.test(name)) continue;
      rows.push({
        name,
        desc: cleanText(descIdx >= 0 ? cells[descIdx] : ''),
        type: cleanType(typeIdx >= 0 ? cells[typeIdx] : ''),
        def: cleanDefault(defaultIdx >= 0 ? cells[defaultIdx] : ''),
        section: table.section,
      });
    }
  }
  return rows;
}

/* ------------------------------------------------------------------ */
/* 组装                                                                */
/* ------------------------------------------------------------------ */

function buildEntry(entry, warnings) {
  const docPath = `components/${entry.dir}/index.zh-CN.md`;
  const md = readDoc(docPath);
  let description = '';
  const rows = [];

  if (md) {
    const meta = parseFrontmatter(md);
    description = cleanText(meta.description);
    const tables = parseTables(md);
    if (entry.extraDocs) {
      for (const extra of entry.extraDocs) {
        const extraMd = readDoc(extra);
        if (extraMd) tables.push(...parseTables(extraMd));
      }
    }
    let parsed = collectRows(tables);
    if (entry.section) parsed = parsed.filter((row) => row.section === entry.section);
    rows.push(...parsed);
    if (!entry.keepZh && meta.subtitle && meta.subtitle !== entry.zh) {
      warnings.push(`${entry.name}: 文档中文名为「${meta.subtitle}」，清单为「${entry.zh}」`);
    }
  } else if (!entry.desc) {
    warnings.push(`${entry.name}: 未找到 ${docPath}，使用内置描述`);
  }

  const props = [];
  const used = new Set();
  const pushProp = (name, zh, type, def) => {
    if (props.length >= 8 || used.has(name) || !zh) return;
    const override = PROP_OVERRIDES[`${entry.name}.${name}`] || {};
    props.push([name, override.zh || zh, override.type || type || '-', override.def || def || '-']);
    used.add(name);
  };

  if (Array.isArray(entry.props)) {
    for (const prop of entry.props) pushProp(...prop);
  } else {
    for (const name of entry.picks || []) {
      const row = rows.find((item) => item.name === name && item.desc);
      if (row) pushProp(row.name, row.desc, row.type, row.def);
      else if (entry.fallbacks && entry.fallbacks[name]) {
        pushProp(name, ...entry.fallbacks[name]);
      } else {
        warnings.push(`${entry.name}: 文档中未找到常用 API「${name}」`);
      }
    }
    for (const extra of entry.extraProps || []) pushProp(...extra);
    if (props.length < 3) {
      for (const row of rows) {
        if (props.length >= 3) break;
        if (!row.desc) continue;
        pushProp(row.name, row.desc, row.type, row.def);
      }
    }
  }

  let finalDescription = entry.desc || description || `${entry.zh}组件。`;
  if (!/[。！？.!?]$/.test(finalDescription)) finalDescription += '。';

  return {
    name: entry.name,
    zh: entry.zh,
    group: entry.group,
    description: finalDescription,
    slug: entry.slug,
    props,
  };
}

/** 让每个 API 元组保持单行，便于阅读与 diff。 */
function formatCatalog(entries) {
  const lines = ['['];
  entries.forEach((entry, index) => {
    lines.push('  {');
    lines.push(`    "name": ${JSON.stringify(entry.name)},`);
    lines.push(`    "zh": ${JSON.stringify(entry.zh)},`);
    lines.push(`    "group": ${JSON.stringify(entry.group)},`);
    lines.push(`    "description": ${JSON.stringify(entry.description)},`);
    lines.push(`    "slug": ${JSON.stringify(entry.slug)},`);
    lines.push('    "props": [');
    entry.props.forEach((prop, propIndex) => {
      const comma = propIndex === entry.props.length - 1 ? '' : ',';
      lines.push(`      [${prop.map((cell) => JSON.stringify(cell)).join(', ')}]${comma}`);
    });
    lines.push('    ]');
    lines.push(`  }${index === entries.length - 1 ? '' : ','}`);
  });
  lines.push(']');
  return lines.join('\n');
}

function main() {
  const warnings = [];
  const entries = COMPONENTS.map((entry) => buildEntry(entry, warnings));

  const errors = [];
  if (entries.length !== 71) errors.push(`组件数量为 ${entries.length}，期望 71`);
  const slugs = new Set();
  for (const item of entries) {
    if (!ALLOWED_GROUPS.includes(item.group)) errors.push(`${item.name}: 非法分组 ${item.group}`);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug)) errors.push(`${item.name}: slug 非 kebab-case`);
    if (slugs.has(item.slug)) errors.push(`${item.name}: slug 重复 ${item.slug}`);
    slugs.add(item.slug);
    if (item.props.length < 3 || item.props.length > 8) {
      errors.push(`${item.name}: API 数量 ${item.props.length} 不在 3-8 范围`);
    }
    if (!item.description) errors.push(`${item.name}: 描述为空`);
    if (!item.zh) errors.push(`${item.name}: 中文名为空`);
    for (const prop of item.props) {
      if (prop.length !== 4 || prop.some((cell) => typeof cell !== 'string' || !cell)) {
        errors.push(`${item.name}: API 字段不完整 ${JSON.stringify(prop)}`);
      }
      if (/`|\]\(|<\/?[A-Za-z][^>]*>/.test(prop[1])) {
        errors.push(`${item.name}.${prop[0]}: 说明含 Markdown 残留`);
      }
      if (/`|\]\(/.test(prop[2])) {
        errors.push(`${item.name}.${prop[0]}: 类型含 Markdown 残留`);
      }
    }
    if (/`|\]\(|<\/?[A-Za-z][^>]*>/.test(item.description)) {
      errors.push(`${item.name}: 描述含 Markdown 残留`);
    }
  }

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, `${formatCatalog(entries)}\n`, 'utf8');

  const groupCount = {};
  for (const item of entries) groupCount[item.group] = (groupCount[item.group] || 0) + 1;
  console.log(`已写入 ${path.relative(ROOT, OUT_FILE)}`);
  console.log(`组件数: ${entries.length}，分组: ${JSON.stringify(groupCount)}`);
  console.log(`API 总数: ${entries.reduce((sum, item) => sum + item.props.length, 0)}`);
  if (warnings.length) {
    console.log(`\n提示 (${warnings.length}):`);
    warnings.forEach((message) => console.log(` - ${message}`));
  }
  if (errors.length) {
    console.error(`\n校验失败 (${errors.length}):`);
    errors.forEach((message) => console.error(` - ${message}`));
    process.exitCode = 1;
  }
}

main();
