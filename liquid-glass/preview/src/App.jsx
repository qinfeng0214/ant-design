import { version as glassVersion } from '../../package.json';
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  App as AntdApp,
  Button,
  ConfigProvider,
  Input,
  Modal,
  Segmented,
  Select,
  Slider,
  Switch,
  Tag,
  Tooltip,
  version,
} from 'antd';
import {
  AimOutlined,
  CopyOutlined,
  ExclamationCircleFilled,
  GithubOutlined,
  HolderOutlined,
  HomeOutlined,
  MenuOutlined,
  MinusOutlined,
  MoonOutlined,
  PictureOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  StarFilled,
  StarOutlined,
  SunOutlined,
} from '@ant-design/icons';
import zhCN from 'antd/locale/zh_CN';
import 'dayjs/locale/zh-cn';
import { LiquidGlassProvider } from '../../src/index.ts';
import entries from './catalog.json';

const repo = 'https://github.com/qinfeng0214/ant-design/tree/feat/liquid-glass-ios27/liquid-glass';
const guides = [
  [
    'quick-start',
    '快速上手',
    '在 React 项目中使用 Liquid Glass 主题，保留 Ant Design 的组件接口和交互方式。',
  ],
  ['theme', '主题配置', '调整外观和材质。设置会应用到本站所有组件，刷新后恢复默认值。'],
  ['dialogs', '确认弹窗', '在照片编辑场景中预览多操作弹窗。示例只演示交互，不会修改文件。'],
  ['components', '组件总览', '按用途查找组件，查看交互示例、源代码和常用属性。'],
].map(([slug, zh, description]) => ({ slug, zh, description, group: '指南' }));
const order = ['通用', '布局', '导航', '数据录入', '数据展示', '反馈', '其他'];
const catalog = [...entries].sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));
const scenes = [
  ['admin', '后台管理', '在一万条模拟记录中筛选、翻页和批量处理数据。', lazy(() => import('./Admin.jsx'))],
  ['settings', '系统设置', '在设置面板中体验开关、分段控制器和滑块的联动。', lazy(() => import('./Settings.jsx'))],
  ['files', '文件管理', '在缩略图和列表之间切换，右键打开操作菜单。', lazy(() => import('./Files.jsx'))],
  ['workflow', '申请表单', '填写申请并检查校验、抽屉和二次确认。', lazy(() => import('./Workflow.jsx'))],
].map(([slug,zh,description,Scene])=>({slug,zh,description,Scene,group:'桌面示例'}));
const pages = [...guides, ...scenes, ...catalog];
const groups = [...new Set(pages.map((x) => x.group))];
const modules = import.meta.glob('./examples*.jsx', { eager: true });
const sources = import.meta.glob('./examples*.jsx', { eager: true, query: '?raw', import: 'default' });
const demos = {};
for (const [file, mod] of Object.entries(modules)) {
  const raw = sources[file].replaceAll('\r', '');
  for (const [key, Demo] of Object.entries(mod)) {
    const start = raw.indexOf('export function ' + key + '(');
    // Include module-level demo data when copying the example into a standalone project.
    const marker = '// @example ' + key + '\n';
    const prelude = raw.lastIndexOf(marker, start);
    const body = raw.slice(prelude < 0 ? start : prelude + marker.length, raw.indexOf('\n}', start) + 2);
    const imports = [...raw.matchAll(/^import\s+([^;]+?)\s+from\s+(['"][^'"]+['"]);?/gm)]
      .map(([, spec, path]) => {
        const named = spec.includes('{');
        const used = spec
          .replace(/[{}]/g, '')
          .split(',')
          .map((x) => x.trim())
          .filter((x) => x && new RegExp('\\b' + x.split(' as ').pop() + '\\b').test(body));
        if (!used.length) return '';
        const source = path.slice(1, -1) === '../../src' ? "'antd-liquid-glass'" : path;
        return 'import ' + (named ? '{ ' + used.join(', ') + ' }' : used[0]) + ' from ' + source + ';';
      })
      .filter(Boolean)
      .join('\n');
    demos[key.toLowerCase()] = {
      Demo,
      code:
        imports +
        (imports.includes("from 'dayjs'") ? "\nimport 'dayjs/locale/zh-cn';" : '') +
        '\n\n' +
        body,
    };
  }
}

function Code({ code, children }) {
  const { message } = AntdApp.useApp();
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      message.success('已复制');
    } catch {
      message.error('复制失败，请手动选取代码');
    }
  }
  return (
    <div className="snippet">
      <div className="tools">
        {children || 'JSX'}
        <Button type="text" aria-label="复制代码" icon={<CopyOutlined />} onClick={copy} />
      </div>
      <pre>
        {code
          .split(/('[^'\n]*'|"[^"\n]*"|\b(?:import|from|export|default|function|return|const)\b)/g)
          .map((v, i) =>
            i % 2 ? (
              <span className={/^['"]/.test(v) ? 'string' : 'keyword'} key={i}>
                {v}
              </span>
            ) : (
              v
            ),
          )}
      </pre>
    </div>
  );
}

function Example({ Demo, code }) {
  const [tab, setTab] = useState('预览');
  const [key, reset] = useState(0);
  return (
    <div className="example">
      <div className="tools">
        <Segmented options={['预览', '代码']} value={tab} onChange={setTab} />
        <Button
          type="text"
          aria-label="重置示例"
          icon={<ReloadOutlined />}
          onClick={() => {
            reset(key + 1);
            setTab('预览');
          }}
        />
      </div>
      {tab === '预览' ? (
        <div className="canvas">
          <Demo key={key} />
        </div>
      ) : (
        <Code code={code} />
      )}
    </div>
  );
}

const setup = `import 'antd/dist/reset.css';
import 'antd-liquid-glass/glass.css';
import { Button, Input, Space } from 'antd';
import { LiquidGlassProvider } from 'antd-liquid-glass';

export default function App() {
  return (
    <LiquidGlassProvider appearance="auto">
      <Space wrap>
        <Input placeholder="项目名称" allowClear />
        <Button type="primary">新建项目</Button>
      </Space>
    </LiquidGlassProvider>
  );
}`;
function Start() {
  const [manager, setManager] = useState('npm');
  return (
    <>
      <h2>安装依赖</h2>
      <p>
        在已有的 React + TypeScript 项目中安装 Ant Design 6、图标库和{' '}
        <a href="https://www.npmjs.com/package/antd-liquid-glass">
          <code>antd-liquid-glass</code>
        </a> 主题。
      </p>
      <Code code={manager + (manager === 'npm' ? ' install' : ' add') + ' antd@6 @ant-design/icons@6 antd-liquid-glass@' + glassVersion}>
        <Segmented options={['npm', 'pnpm', 'yarn']} value={manager} onChange={setManager} />
      </Code>
      <p>
        请使用版本一致的 <code>react</code> 和 <code>react-dom</code>，支持 React 18 和 19。
      </p>
      <h2>接入主题</h2>
      <p>
        在 <code>src/App.tsx</code> 中引入样式并包裹应用。使用 <code>auto</code> 跟随系统切换亮暗外观。
      </p>
      <Code code={setup} />
      <h2>桌面示例</h2>
      <div className="directory">{scenes.map(c=><a key={c.slug} href={'#'+c.slug}>{c.zh} →</a>)}</div>
      <h2>下一步</h2>
      <p>
        前往 <a href="#theme">主题配置</a> 调整透明度和折射效果，或浏览{' '}
        <a href="#components">{catalog.length} 个组件</a> 的使用示例。
      </p>
    </>
  );
}
function Overview() {
  return groups.slice(2).map((group) => (
    <section key={group}>
      <h2>{group}</h2>
      <div className="directory">
        {catalog
          .filter((c) => c.group === group)
          .map((c) => (
            <a key={c.slug} href={'#' + c.slug}>
              {c.name} <small>{c.zh}</small>
            </a>
          ))}
      </div>
    </section>
  ));
}
const motionNotes = {
  Switch: '在把手移动时再次切换，观察它如何从当前位置减速、反向并停靠。',
  Slider: '拖动手柄调整数值，松手后手柄回弹。双滑块的两个端点可以单独操作。',
  Segmented: '连续切换多个选项，选中背景会沿当前位置滑向最后一次选择。',
};

function Reference({ item }) {
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const example = demos[item.name.toLowerCase() + 'demo'];
  return (
    <>
      <h2>基础用法</h2>
      <Example {...example} />
      {motionNotes[item.name] && (
        <p>
          {reduced ? '系统已开启减少动态效果，弹簧动效已暂停。' : motionNotes[item.name]}
        </p>
      )}
      <h2>常用属性</h2>
      <div className="api">
        <table>
          <thead>
            <tr>
              {['属性', '说明', '类型', '默认值'].map((x) => (
                <th key={x}>{x}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {item.props.map(([key, desc, type, value], i) => (
              <tr key={i}>
                <td>{key}</td>
                <td>{desc}</td>
                <td>{type}</td>
                <td>{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** 窄屏（默认 ≤560px）时切换更紧凑的控件，避免固定宽度撑出横向滚动。 */
function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = (e) => setMatches(e.matches);
    setMatches(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

/** 跟随系统外观：Provider 自身支持 auto；这里只读取系统结果，供预览判断暗色 class 与图标。 */
function useSystemDark() {
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false,
  );
  useEffect(() => {
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemDark(e.matches);
    setSystemDark(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);
  return systemDark;
}

const SCENES = [
  { label: '明亮', value: 'light' },
  { label: '暗色', value: 'dark' },
  { label: '彩色', value: 'color' },
];

/**
 * 光学演示：真实 .lg-glass 悬浮工具栏 + 可拖动玻璃 + 内容层对照。
 * 指针高光由主题的 useGlassInteraction 写在 [data-lg-lit] 上，这里不复刻。
 * 场景容器用 data-lg-scene 标注真实明暗（light / dark / color），背景由 preview.css 提供。
 */
function OpticsDemo({ reduceTransparency }) {
  const sceneRef = useRef(null);
  const barRef = useRef(null);
  const dragRef = useRef(null);
  const posRef = useRef({ x: 24, y: 28 });
  const [scene, setScene] = useState('color');
  const [pos, setPos] = useState({ x: 24, y: 28 });
  const [dragging, setDragging] = useState(false);
  const [starred, setStarred] = useState(false);
  const [drift, setDrift] = useState(false);
  const [zoom, setZoom] = useState(1);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const systemReduceTransparency = useMediaQuery('(prefers-reduced-transparency: reduce)');
  // 降透明时玻璃转实色、折射关闭，漂移动效没有意义，一并停用
  const calm = reducedMotion || reduceTransparency || systemReduceTransparency;

  /** 按场景与工具栏的实际尺寸算出可放位置：水平居中，纵向压在色彩交界处 */
  const homePos = () => {
    const rect = sceneRef.current?.getBoundingClientRect();
    const bar = barRef.current?.getBoundingClientRect();
    if (!rect || !bar) return { x: 24, y: 28 };
    return {
      x: Math.max(10, (rect.width - bar.width) / 2),
      y: Math.max(10, Math.min(rect.height * 0.5 - bar.height / 2, rect.height - bar.height - 10)),
    };
  };

  const applyPos = (next, commit) => {
    const rect = sceneRef.current?.getBoundingClientRect();
    const bar = barRef.current?.getBoundingClientRect();
    let target = next;
    if (rect && bar) {
      target = {
        x: Math.min(Math.max(10, next.x), Math.max(10, rect.width - bar.width - 10)),
        y: Math.min(Math.max(10, next.y), Math.max(10, rect.height - bar.height - 10)),
      };
    }
    posRef.current = target;
    // 拖动过程只写样式，指针抬起时才提交 React 状态
    if (barRef.current) {
      barRef.current.style.left = `${target.x}px`;
      barRef.current.style.top = `${target.y}px`;
    }
    if (commit) setPos(target);
    return target;
  };

  // 首次进入与窗口变化都按实际宽度重新限制位置
  useLayoutEffect(() => {
    applyPos(homePos(), true);
    const onResize = () => applyPos(posRef.current, true);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const onDown = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      base: posRef.current,
    };
    setDragging(true);
  };
  const onMove = (e) => {
    const d = dragRef.current;
    if (d?.id !== e.pointerId) return;
    applyPos({ x: d.base.x + e.clientX - d.x, y: d.base.y + e.clientY - d.y }, false);
  };
  const onUp = (e) => {
    if (dragRef.current?.id !== e.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    setPos(posRef.current);
  };

  // 键盘微调：方向键 8px，Shift + 方向键 24px
  const onKeyDown = (e) => {
    const step = e.shiftKey ? 24 : 8;
    const delta = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }[e.key];
    if (!delta) return;
    e.preventDefault();
    applyPos({ x: posRef.current.x + delta[0], y: posRef.current.y + delta[1] }, true);
  };

  return (
    <div className="optics">
      <div className="optics-bar-row">
        <Segmented value={scene} onChange={setScene} options={SCENES} aria-label="演示背景明暗" />
        <div className="optics-top-actions">
          <Button
            size="small"
            icon={<MinusOutlined />}
            aria-label="缩小场景图案"
            disabled={zoom <= 0.7}
            onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))}
          />
          <Button
            size="small"
            icon={<PlusOutlined />}
            aria-label="放大场景图案"
            disabled={zoom >= 1.6}
            onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
          />
          <Button
            size="small"
            icon={<AimOutlined />}
            aria-pressed={drift}
            disabled={calm}
            onClick={() => setDrift((v) => !v)}
          >
            {drift ? '停止漂移' : '漂移背景'}
          </Button>
        </div>
      </div>

      <div
        ref={sceneRef}
        className={`optics-scene${drift && !calm ? ' is-drifting' : ''}${dragging ? ' is-dragging' : ''}`}
        data-lg-scene={scene}
        style={{ '--optics-zoom': zoom }}
      >
        <div className="optics-art" aria-hidden="true">
          <span className="art-ribbon art-r1" />
          <span className="art-ribbon art-r2" />
          <span className="art-ribbon art-r3" />
          <span className="art-ridge art-m1" />
          <span className="art-ridge art-m2" />
          <span className="art-lines" />
        </div>

        <span className="optics-layer">内容层</span>

        <div
          ref={barRef}
          className="optics-toolbar lg-glass"
          role="toolbar"
          aria-label="光学演示玻璃工具栏"
          style={{ left: pos.x, top: pos.y }}
        >
          <Button
            className="optics-handle"
            type="text"
            icon={<HolderOutlined />}
            aria-label="拖动玻璃工具栏，方向键微调"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onKeyDown={onKeyDown}
          />
          <span className="optics-sep" aria-hidden="true" />
          <Tooltip title={starred ? '取消收藏' : '收藏'}>
            <Button
              type="text"
              icon={starred ? <StarFilled /> : <StarOutlined />}
              aria-label="收藏"
              aria-pressed={starred}
              onClick={() => setStarred((v) => !v)}
            />
          </Tooltip>
          <Tooltip title="玻璃居中">
            <Button
              type="text"
              icon={<HomeOutlined />}
              aria-label="玻璃居中"
              onClick={() => applyPos(homePos(), true)}
            />
          </Tooltip>
        </div>
      </div>

      <p className="optics-note">
        拖动玻璃条或用方向键移动，观察边缘折射。切换背景可比较不同光线下的可读性。
      </p>
    </div>
  );
}
function DialogHead({ children }) {
  return (
    <div className="dialog-head">
      <span className="dialog-badge" aria-hidden="true">
        <ExclamationCircleFilled />
      </span>
      <span className="dialog-head-title">{children}</span>
    </div>
  );
}

/** 主题参数在 Provider 外维护，页面主体渲染在 Provider 的 App 内，才能拿到 App.useApp() 的 message/notification。 */
export default function App() {
  const [appearance, setAppearance] = useState('light');
  const systemDark = useSystemDark();
  const [variant, setVariant] = useState('regular');
  const [tint, setTint] = useState(55);
  const [reduce, setReduce] = useState(false);
  const [engine, setEngine] = useState('svg');
  // Provider 自身支持 auto；resolvedAppearance 只给预览自己判断暗色 class 与图标
  const resolvedAppearance = appearance === 'auto' ? (systemDark ? 'dark' : 'light') : appearance;

  return (
    <ConfigProvider locale={zhCN} button={{ autoInsertSpace: false }}>
      <LiquidGlassProvider
        appearance={appearance}
        variant={variant}
        tint={tint / 100}
        reduceTransparency={reduce}
        engine={engine}
      >
        <Preview
          appearance={appearance}
          resolvedAppearance={resolvedAppearance}
          onAppearance={setAppearance}
          variant={variant}
          onVariant={setVariant}
          tint={tint}
          onTint={setTint}
          reduce={reduce}
          onReduce={setReduce}
          engine={engine}
          onEngine={setEngine}
        />
      </LiquidGlassProvider>
    </ConfigProvider>
  );
}

function Preview({
  appearance,
  resolvedAppearance,
  onAppearance,
  variant,
  onVariant,
  tint,
  onTint,
  reduce,
  onReduce,
  engine,
  onEngine,
}) {
  const { message } = AntdApp.useApp();
  const narrow = useMediaQuery('(max-width: 560px)');
  const [modalOpen, setModalOpen] = useState(false);
  const [draftOpen, setDraftOpen] = useState(false);
  const [hash, change] = useState(location.hash);
  const [query, search] = useState('');
  const [open, toggle] = useState(false);
  const input = useRef();
  const current =
    pages.find((c) => '#' + c.slug === hash) || (hash && hash !== '#install' ? guides[3] : guides[0]);
  const { slug, zh, name, description, Scene } = current;
  const index = pages.indexOf(current);
  const matches = pages.filter((c) =>
    [c.name, c.zh, c.slug, c.group].join(' ').toLowerCase().includes(query.trim().toLowerCase()),
  );
  const dark = resolvedAppearance === 'dark';
  useEffect(() => {
    const route = () => {
      change(location.hash);
      toggle(false);
      search('');
      setDraftOpen(false);
      setModalOpen(false);
    };
    function key(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        toggle(true);
        requestAnimationFrame(() => input.current?.focus());
      }
      if (e.key === 'Escape') toggle(false);
    }
    window.addEventListener('hashchange', route);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('hashchange', route);
      window.removeEventListener('keydown', key);
    };
  }, []);
  useLayoutEffect(() => {
    document.title = [name, zh, '· Liquid Glass'].filter(Boolean).join(' ');
    document.querySelector('.sidenav [aria-current]')?.scrollIntoView({ block: 'nearest' });
    window.scrollTo(0, 0);
  }, [slug]);
  return (
    <div className="docs">
      <header className="topbar lg-glass">
        <div className="top-inner">
          <Button
            className="mobile-nav"
            type="text"
            icon={<MenuOutlined />}
            aria-label="切换目录"
            onClick={() => toggle(!open)}
          />
          <a className="brand" href="#quick-start">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 32 32"
              width="32"
              height="32"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinejoin="round"
              strokeLinecap="round"
            >
              <path d="M3 11 16 4 29 11 16 18Z M3 16.5 16 23.5 29 16.5 M3 22 16 29 29 22" />
            </svg>{' '}
            Liquid Glass <small>{glassVersion}　/　Ant Design {version}</small>
          </a>
          <nav>
            <a href="#quick-start">指南</a>
            <a href="#components">组件</a>
          </nav>
          <Button
            type="text"
            aria-label="切换亮暗外观"
            aria-pressed={dark}
            icon={dark ? <SunOutlined /> : <MoonOutlined />}
            onClick={() => onAppearance(dark ? 'light' : 'dark')}
          />
          <Button type="text" icon={<GithubOutlined />} aria-label="GitHub" href={repo} />
        </div>
      </header>
      <div className="layout">
        <aside aria-label="组件目录" className={'sidebar lg-glass sidenav ' + (open ? 'open' : '')}>
          <div className="search">
            <Input
              ref={input}
              allowClear
              placeholder="搜索组件"
              aria-label="搜索组件"
              prefix={<SearchOutlined />}
              suffix={!query && <kbd>Ctrl K</kbd>}
              value={query}
              onChange={(e) => search(e.target.value)}
              onPressEnter={() => {
                if (matches.length) {
                  location.hash = matches[0].slug;
                  toggle(false);
                  search('');
                }
              }}
            />
          </div>
          {groups.map((group) => {
            const items = matches.filter((c) => c.group === group);
            return (
              items.length > 0 && (
                <div key={group}>
                  <h3>{group}</h3>
                  {items.map((c) => (
                    <a
                      key={c.slug}
                      aria-current={c === current ? 'page' : undefined}
                      href={'#' + c.slug}
                      onClick={() => {
                        toggle(false);
                        search('');
                      }}
                    >
                      {c.name || c.zh}{' '}
                      <small>{c.name ? c.zh : c.slug === 'components' ? catalog.length : ''}</small>
                    </a>
                  ))}
                </div>
              )
            );
          })}
          {!matches.length && <p>没有找到匹配的组件</p>}
          {!query && (
            <>
              <h3>资源</h3>
              <a href="./desktop-71.html">桌面尺寸对照 ↗</a>
            </>
          )}
        </aside>
        <main className="article" key={slug} id={slug}>
          <div className="category">
            {name ? (
              <>
                <a href="#components">组件</a>　/　
              </>
            ) : null}
            {current.group}
          </div>
          <h1>
            {name || zh} {name && <span>{zh}</span>}
          </h1>
          <p className="intro">{description}</p>
          {slug === 'quick-start' && <Start />}
          {slug === 'components' && <Overview />}
          {slug === 'theme' && (
            <>
              <h2>实时预览</h2>
              <div className="controls">
                <div className="group">
                  <span className="label">外观</span>
                  <Segmented
                    value={appearance}
                    onChange={onAppearance}
                    options={[
                      { label: '浅色', value: 'light' },
                      { label: '深色', value: 'dark' },
                      { label: '跟随系统', value: 'auto' },
                    ]}
                  />
                </div>
                <div className="group">
                  <span className="label">材质</span>
                  <Segmented
                    value={variant}
                    onChange={onVariant}
                    options={[
                      { label: '常规版', value: 'regular' },
                      { label: '清透版', value: 'clear' },
                    ]}
                  />
                </div>
                <div className="group slider-group">
                  <span className="label">玻璃滑杆</span>
                  <span className="label">极清透</span>
                  <Slider value={tint} onChange={onTint} style={{ flex: 1 }} />
                  <span className="label">完全着色</span>
                  <span className="label tint-value">{tint}</span>
                </div>
                <div className="group">
                  <span className="label">折射引擎</span>
                  {narrow ? (
                    <Select
                      size="small"
                      value={engine}
                      onChange={onEngine}
                      style={{ width: 120 }}
                      options={[
                        { value: 'svg', label: '真折射' },
                        { value: 'off', label: '毛玻璃' },
                      ]}
                    />
                  ) : (
                    <Segmented
                      value={engine}
                      onChange={onEngine}
                      options={[
                        { label: 'SVG 真折射', value: 'svg' },
                        { label: '关闭（毛玻璃）', value: 'off' },
                      ]}
                    />
                  )}
                </div>
                <div className="group">
                  <span className="label">降低透明度</span>
                  <Switch checked={reduce} onChange={onReduce} />
                </div>
              </div>
              <OpticsDemo reduceTransparency={reduce} />
              <h2>当前配置</h2>
              <Code
                code={`<LiquidGlassProvider appearance="${appearance}" variant="${variant}" tint={${tint / 100}} engine="${engine}" reduceTransparency={${reduce}}>
  <App />
</LiquidGlassProvider>`}
              />
            </>
          )}
          {slug === 'dialogs' && (
            <div className="dialog-demo">
              <section className="dialog-entry" aria-labelledby="dialog-draft-title">
                <div className="entry-head">
                  <span className="entry-icon" aria-hidden="true">
                    <PictureOutlined />
                  </span>
                  <div>
                    <h4 id="dialog-draft-title">恢复未保存的草稿</h4>
                    <p>上次编辑的本地参数尚未保存。恢复后可继续调整，丢弃草稿则清空这些参数。</p>
                  </div>
                </div>
                <ul className="entry-meta">
                  <li>
                    <span>照片文件</span>
                    <b>DSC07024.ARW</b>
                  </li>
                  <li>
                    <span>保存时间</span>
                    <b>12/18 23:27</b>
                  </li>
                  <li>
                    <span>包含调整</span>
                    <span className="entry-tags">
                      <Tag color="blue">调色</Tag>
                      <Tag>裁剪</Tag>
                      <Tag>风格</Tag>
                    </span>
                  </li>
                </ul>
                <div className="entry-foot">
                  <Button type="primary" onClick={() => setDraftOpen(true)}>
                    打开恢复草稿弹窗
                  </Button>
                </div>
              </section>

              <section className="dialog-entry" aria-labelledby="dialog-edit-title">
                <div className="entry-head">
                  <span className="entry-icon" aria-hidden="true">
                    <PictureOutlined />
                  </span>
                  <div>
                    <h4 id="dialog-edit-title">编辑所选照片</h4>
                    <p>
                      已有编辑队列。将这 1 张照片加入现有队列，或替换当前队列；替换会丢弃尚未导出的调整。
                    </p>
                  </div>
                </div>
                <ul className="entry-meta">
                  <li>
                    <span>所选照片</span>
                    <b>1 张</b>
                  </li>
                  <li>
                    <span>当前队列</span>
                    <b>3 张待导出</b>
                  </li>
                  <li>
                    <span>推荐操作</span>
                    <b>加入现有队列</b>
                  </li>
                </ul>
                <div className="entry-foot">
                  <Button type="primary" onClick={() => setModalOpen(true)}>
                    打开编辑照片弹窗
                  </Button>
                </div>
              </section>
            </div>
          )}
          {Scene && <Suspense fallback={<p>正在加载示例…</p>}><div className="canvas scene"><Scene appearance={appearance} onAppearance={onAppearance} /></div></Suspense>}
          {name && <Reference item={current} />}
          <footer>
            {[index - 1, index + 1].map((i) => (
              <span key={i}>
                {pages[i] && (
                  <a href={'#' + pages[i].slug}>
                    {i < index ? '← ' : ''}
                    {pages[i].name || pages[i].zh}
                    {i > index ? ' →' : ''}
                  </a>
                )}
              </span>
            ))}
          </footer>
        </main>
      </div>
      {/* 恢复草稿：常规版液态玻璃弹窗，与编辑照片共用图标、标题与正文布局 */}
      <Modal
        className="dialog-modal"
        width={520}
        title={<DialogHead>恢复草稿</DialogHead>}
        open={draftOpen}
        centered
        onCancel={() => setDraftOpen(false)}
        footer={[
          <Button key="cancel" autoInsertSpace={false} onClick={() => setDraftOpen(false)}>
            取消
          </Button>,
          <Button
            key="restore"
            type="primary"
            onClick={() => {
              setDraftOpen(false);
              message.success('草稿已恢复');
            }}
          >
            恢复草稿
          </Button>,
          <Button key="discard" danger onClick={() => setDraftOpen(false)}>
            丢弃草稿
          </Button>,
        ]}
      >
        <div className="dialog-body">
          <p className="dialog-hint">DSC07024.ARW · 12/18 23:27 · 调色、裁剪、风格</p>
          <p className="dialog-hint">恢复将覆盖当前调整。丢弃将删除本地草稿。</p>
        </div>
      </Modal>

      {/* 编辑照片：常规版液态玻璃弹窗，底部右对齐取消、加入、替换 */}
      <Modal
        className="dialog-modal"
        width={520}
        title={<DialogHead>编辑所选照片</DialogHead>}
        open={modalOpen}
        centered
        onCancel={() => setModalOpen(false)}
        footer={[
          <Button key="cancel" autoInsertSpace={false} onClick={() => setModalOpen(false)}>
            取消
          </Button>,
          <Button
            key="join"
            type="primary"
            autoInsertSpace={false}
            onClick={() => {
              setModalOpen(false);
              message.success('已加入编辑队列');
            }}
          >
            加入
          </Button>,
          <Button
            key="replace"
            danger
            autoInsertSpace={false}
            onClick={() => {
              setModalOpen(false);
              message.info('演示：替换会丢弃未导出的调整');
            }}
          >
            替换
          </Button>,
        ]}
      >
        <div className="dialog-body">
          <p className="dialog-hint">
            已有编辑队列。将这 1 张照片加入现有队列，或替换当前队列。替换会丢失未导出的调整。
          </p>
        </div>
      </Modal>
    </div>
  );
}
