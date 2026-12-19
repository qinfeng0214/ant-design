import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, App as AntdApp, Badge, Breadcrumb, Button, Card, Drawer, Dropdown, Form, Input,
  Menu, Modal, Pagination, Popover, Segmented, Select, Slider, Switch, Table, Tabs, Tag,
  Tooltip,
} from 'antd';
import {
  AimOutlined, AppstoreOutlined, BellOutlined, CodeOutlined, DeleteOutlined, DownOutlined,
  ExclamationCircleFilled, GithubOutlined, HolderOutlined, HomeOutlined, MinusOutlined, MoonOutlined,
  PictureOutlined, PlusOutlined, SearchOutlined, SettingOutlined, StarFilled, StarOutlined,
  SunOutlined,
} from '@ant-design/icons';
import { LiquidGlassProvider } from '../../src/index.ts';

const rows = Array.from({ length: 12 }, (_, i) => ({
  key: i,
  name: `照片 DSC0${7024 + i}.ARW`,
  size: `${(18 + i * 1.7).toFixed(1)} MB`,
  status: ['已完成', '处理中', '排队中'][i % 3],
}));

const installCode = `// 复制时请复制整个 liquid-glass/src 目录（含 index.ts），保持相对导入
import 'antd/dist/reset.css';
import './liquid-glass/src/glass.css'; // 顺序在 antd reset 之后
import { LiquidGlassProvider } from './liquid-glass/src';

export default function App() {
  return (
    <LiquidGlassProvider appearance="light" variant="regular" tint={0.55}>
      {/* 玻璃只上控件/导航/浮层，内容区保持标准材质 */}
    </LiquidGlassProvider>
  );
}`;

const SIDEBAR = [
  {
    group: '开始使用',
    items: [['quick-start', '快速上手'], ['theme', '主题定制'], ['dialogs', '弹窗示例'], ['install', '安装与使用']],
  },
  { group: '通用', items: [['button', '按钮 Button'], ['tag', '标签 Tag']] },
  { group: '导航', items: [['menu', '菜单 Menu'], ['tabs', '页签 Tabs'], ['pagination', '分页 Pagination']] },
  {
    group: '数据录入',
    items: [['form', '表单 Form'], ['select', '选择器 Select'], ['switch', '开关 Switch'], ['slider', '滑杆 Slider']],
  },
  { group: '数据展示', items: [['card', '卡片 Card'], ['table', '表格 Table']] },
  {
    group: '反馈',
    items: [['modal', '弹窗 Modal'], ['drawer', '抽屉 Drawer'], ['popover', '气泡 Popover'], ['alert', '提示 Alert']],
  },
  {
    group: '资源',
    items: [['https://developer.apple.com/design/human-interface-guidelines/materials', 'Apple 人机界面指南·材质 ↗']],
  },
];

const SECTIONS = {
  general: ['button', 'tag'],
  nav: ['menu', 'tabs', 'pagination'],
  input: ['form', 'select', 'switch', 'slider'],
  display: ['card', 'table'],
  feedback: ['modal', 'drawer', 'popover', 'alert'],
};

const TOC = [
  ['quick-start', '快速上手'],
  ['theme', '主题定制'],
  ['dialogs', '弹窗示例'],
  ['general', '通用'],
  ['nav', '导航'],
  ['input', '数据录入'],
  ['display', '数据展示'],
  ['feedback', '反馈'],
  ['install', '安装与使用'],
];

const sectionOf = (id) => Object.keys(SECTIONS).find((key) => SECTIONS[key].includes(id)) ?? id;

/** 固定顶栏与窄屏目录条的实际高度，用于锚点定位时留出安全距离。 */
function fixedOffset() {
  const topbar = document.querySelector('.topbar');
  const mobileNav = document.querySelector('.mobile-nav');
  let offset = (topbar?.getBoundingClientRect().height ?? 64) + 12;
  if (mobileNav && window.getComputedStyle(mobileNav).display !== 'none') {
    offset += mobileNav.getBoundingClientRect().height;
  }
  return offset;
}

function scrollToId(id, smooth) {
  const target = document.getElementById(id);
  if (!target) return;
  const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - fixedOffset());
  window.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' });
}

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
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
      id: e.pointerId, x: e.clientX, y: e.clientY, base: posRef.current,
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
      ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step],
    }[e.key];
    if (!delta) return;
    e.preventDefault();
    applyPos({ x: posRef.current.x + delta[0], y: posRef.current.y + delta[1] }, true);
  };

  return (
    <div className="optics">
      <div className="optics-bar-row">
        <Segmented
          value={scene}
          onChange={setScene}
          options={SCENES}
          aria-label="演示背景明暗"
        />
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
            <Button type="text" icon={<HomeOutlined />} aria-label="玻璃居中" onClick={() => applyPos(homePos(), true)} />
          </Tooltip>
        </div>
      </div>

      <p className="optics-note">
        拖动玻璃条或用方向键移动，观察边缘折射。切换背景可比较不同光线下的可读性。
      </p>
    </div>
  );
}

function DemoCard({ id, title, desc, code, children }) {
  const [showCode, setShowCode] = useState(false);
  return (
    <section className="demo-card" id={id} data-spy>
      <div className="demo-head">
        <h3>{title}</h3>
        {desc ? <p>{desc}</p> : null}
      </div>
      <div className="demo-body">{children}</div>
      {code ? (
        <div className="demo-codebar">
          <Button type="text" size="small" icon={<CodeOutlined />} onClick={() => setShowCode((v) => !v)}>
            {showCode ? '收起代码' : '显示代码'}
          </Button>
          {showCode ? <pre className="code">{code}</pre> : null}
        </div>
      ) : null}
    </section>
  );
}

function SectionTitle({ id, children }) {
  return (
    <h2 className="section-title" {...(id ? { id, 'data-spy': '' } : {})}>
      {children}
    </h2>
  );
}

/**
 * 弹窗标题：圆形感叹号图标绝对定位在标题区左侧，标题文字与正文统一左缩进，
 * 两者左边缘对齐；图标顶部与标题顶部齐平，标题文字下移 4px。
 */
function DialogHead({ children }) {
  return (
    <div className="dialog-head">
      <span className="dialog-badge" aria-hidden="true"><ExclamationCircleFilled /></span>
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
  );
}

function Preview({
  appearance, resolvedAppearance, onAppearance,
  variant, onVariant,
  tint, onTint,
  reduce, onReduce,
  engine, onEngine,
}) {
  const { message, notification } = AntdApp.useApp();
  const narrow = useMediaQuery('(max-width: 560px)');
  const [modalOpen, setModalOpen] = useState(false);
  const [draftOpen, setDraftOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [active, setActive] = useState('quick-start');
  const [query, setQuery] = useState('');
  const dark = resolvedAppearance === 'dark';

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SIDEBAR;
    return SIDEBAR
      .map((g) => ({ ...g, items: g.items.filter(([, label]) => label.toLowerCase().includes(q)) }))
      .filter((g) => g.items.length);
  }, [query]);

  // 首屏直开 #hash 时，浏览器可能在 React 渲染前就尝试滚动，这里在挂载后按固定栏高度重新定位。
  useEffect(() => {
    const jump = () => {
      let id = '';
      try {
        id = decodeURIComponent(window.location.hash.replace(/^#/, ''));
      } catch {
        // 无效的百分号编码（如 #%E0%A4%A）直接忽略，避免解码抛错中断渲染
        return;
      }
      if (!id || !document.getElementById(id)) return;
      setActive(id);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => scrollToId(id, false));
      });
    };
    jump();
    window.addEventListener('hashchange', jump);
    return () => window.removeEventListener('hashchange', jump);
  }, []);

  useEffect(() => {
    const els = document.querySelectorAll('[data-spy]');
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: '-96px 0px -60% 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const go = (id) => (e) => {
    e?.preventDefault();
    setActive(id);
    scrollToId(id, !prefersReducedMotion());
    window.history.replaceState(null, '', `#${id}`);
  };

  const topActive =
    active === 'theme' ? 'theme'
      : active === 'dialogs' ? 'dialogs'
        : active === 'quick-start' || active === 'install' ? 'quick-start'
          : 'button';

  const sideActive = SECTIONS[active]?.[0] ?? active;
  const tocActive = sectionOf(active);

  const sideLink = ([id, label]) =>
    id.startsWith('http') ? (
      <a key={id} href={id} target="_blank" rel="noreferrer" className="side-link">
        {label}
      </a>
    ) : (
      <a
        key={id}
        href={`#${id}`}
        onClick={go(id)}
        className={sideActive === id ? 'side-link active' : 'side-link'}
        aria-current={sideActive === id ? 'true' : undefined}
      >
        {label}
      </a>
    );

  return (
    <>
      <div className={`bg${dark ? ' dark' : ''}`}>
        <header className="topbar lg-glass">
          <a className="brand" href="#quick-start" onClick={go('quick-start')}>
            <span className="logo-mark" aria-hidden="true">A</span>
            <span className="brand-name">Ant Design <span className="brand-x">×</span> Liquid Glass</span>
          </a>
          <nav className="top-nav" aria-label="主导航">
            <a href="#quick-start" onClick={go('quick-start')} className={topActive === 'quick-start' ? 'active' : undefined}>
              快速上手
            </a>
            <a href="#theme" onClick={go('theme')} className={topActive === 'theme' ? 'active' : undefined}>主题</a>
            <a href="#dialogs" onClick={go('dialogs')} className={topActive === 'dialogs' ? 'active' : undefined}>
              弹窗示例
            </a>
            <a href="#button" onClick={go('button')} className={topActive === 'button' ? 'active' : undefined}>组件</a>
          </nav>
          <div className="top-actions">
            <Input
              className="top-search"
              size="small"
              prefix={<SearchOutlined />}
              placeholder="搜索组件"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onPressEnter={() => {
                const first = groups.flatMap((g) => g.items).find(([id]) => !id.startsWith('http'));
                if (first) go(first[0])();
              }}
              allowClear
            />
            <Tag className="version-tag">6.7.4</Tag>
            <Button
              type="text"
              shape="circle"
              icon={dark ? <SunOutlined /> : <MoonOutlined />}
              aria-label="切换亮暗外观"
              onClick={() => onAppearance(dark ? 'light' : 'dark')}
            />
            <Button
              type="text"
              shape="circle"
              icon={<GithubOutlined />}
              aria-label="GitHub 仓库"
              href="https://github.com/qinfeng0214/ant-design/tree/feat/liquid-glass-ios27"
              target="_blank"
            />
          </div>
        </header>

        <aside className="sidebar lg-glass" aria-label="组件目录">
          {groups.length === 0 ? <div className="side-empty">没有匹配的组件</div> : null}
          {groups.map((g) => (
            <div className="side-group" key={g.group}>
              <div className="side-group-title">{g.group}</div>
              {g.items.map(sideLink)}
            </div>
          ))}
        </aside>

        <nav className="mobile-nav lg-glass" aria-label="组件目录（窄屏）">
          {groups.length === 0 ? <span className="side-empty">没有匹配的组件</span> : null}
          {groups.flatMap((g) => g.items).map(sideLink)}
        </nav>

        <div className="layout">
          <main className="main">
            <Breadcrumb
              className="crumb"
              items={[{ title: '组件' }, { title: '液态玻璃主题' }]}
            />
            <h1 className="page-title">Ant Design × iOS 27 Liquid Glass（液态玻璃）</h1>
            <p className="page-intro">
              基于 Apple（苹果）官方材质指南实现的主题层：控件与导航浮在内容上方，
              常规版模糊背景并调整明度，清透版高度半透明；玻璃滑杆从极清透到完全着色，
              与 iOS 27 设置里的滑杆对应。内容区保持标准材质，不全屏玻璃化。
              本页排版沿用官方文档站骨架，顶栏与侧边栏为液态玻璃材质。
            </p>

            <SectionTitle>开始使用</SectionTitle>

            <DemoCard
              id="quick-start"
              title="快速上手"
              desc="主题层位于仓库 liquid-glass/src，暂未发布到 npm：复制时请复制整个目录并保持相对导入。组件用法与官方完全一致。"
              code={installCode}
            >
              <ol className="steps">
                <li>引入 <code>glass.css</code>（在 antd reset 之后）与 <code>LiquidGlassProvider</code>（上下文提供组件）。</li>
                <li>用 <code>appearance</code>、<code>variant</code>、<code>tint</code> 控制外观、材质变体与着色程度。</li>
                <li>复制整个 <code>liquid-glass/src</code> 目录（含 <code>index.ts</code>），保持相对导入。</li>
              </ol>
            </DemoCard>

            <p className="optics-note">
              尺寸对照以 macOS 27 桌面为先，iOS 27 作交叉参考；本项目为 Web 适配。
              <a href={`${import.meta.env.BASE_URL}desktop-71.html`} target="_blank" rel="noreferrer">
                桌面 71 项尺寸对照
              </a>
            </p>

            <section className="demo-card theme-card" id="theme" data-spy>
              <div className="demo-head">
                <h3>主题定制</h3>
                <p>
                  调整外观、材质与玻璃滑杆，整页控件和浮层实时生效；清透版只作用于
                  <code>.lg-glass</code> 玻璃层。下方可拖动玻璃条观察真实折射。
                </p>
              </div>
              <div className="demo-body">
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
                      options={[{ label: '常规版', value: 'regular' }, { label: '清透版', value: 'clear' }]}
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
                          { value: 'webgl', label: 'WebGL' },
                          { value: 'off', label: '毛玻璃' },
                        ]}
                      />
                    ) : (
                      <Segmented
                        value={engine}
                        onChange={onEngine}
                        options={[
                          { label: 'SVG 真折射', value: 'svg' },
                          { label: 'WebGL（预留）', value: 'webgl' },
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
              </div>
              <div className="demo-codebar">
                <pre className="code">{`<LiquidGlassProvider appearance="${appearance}" variant="${variant}" tint={${(tint / 100).toFixed(2)}} engine="${engine}" reduceTransparency={${reduce}} />`}</pre>
              </div>
            </section>

            <DemoCard
              id="dialogs"
              title="弹窗示例：恢复草稿与编辑照片"
              desc="两个入口都打开真实弹窗，共用同一套标题区：左侧圆形感叹号图标，标题与正文左对齐，底部按钮右对齐，主次操作一眼可分。"
            >
              <div className="dialog-demo">
                <section className="dialog-entry" aria-labelledby="dialog-draft-title">
                  <div className="entry-head">
                    <span className="entry-icon" aria-hidden="true"><PictureOutlined /></span>
                    <div>
                      <h4 id="dialog-draft-title">恢复未保存的草稿</h4>
                      <p>上次编辑的本地参数尚未保存。恢复后可继续调整，丢弃草稿则清空这些参数。</p>
                    </div>
                  </div>
                  <ul className="entry-meta">
                    <li><span>照片文件</span><b>DSC07024.ARW</b></li>
                    <li><span>保存时间</span><b>12/18 23:27</b></li>
                    <li>
                      <span>包含调整</span>
                      <span className="entry-tags"><Tag color="blue">调色</Tag><Tag>裁剪</Tag><Tag>风格</Tag></span>
                    </li>
                  </ul>
                  <div className="entry-foot">
                    <Button type="primary" onClick={() => setDraftOpen(true)}>打开恢复草稿弹窗</Button>
                  </div>
                </section>

                <section className="dialog-entry" aria-labelledby="dialog-edit-title">
                  <div className="entry-head">
                    <span className="entry-icon" aria-hidden="true"><PictureOutlined /></span>
                    <div>
                      <h4 id="dialog-edit-title">编辑所选照片</h4>
                      <p>已有编辑队列。将这 1 张照片加入现有队列，或替换当前队列；替换会丢弃尚未导出的调整。</p>
                    </div>
                  </div>
                  <ul className="entry-meta">
                    <li><span>所选照片</span><b>1 张</b></li>
                    <li><span>当前队列</span><b>3 张待导出</b></li>
                    <li><span>推荐操作</span><b>加入现有队列</b></li>
                  </ul>
                  <div className="entry-foot">
                    <Button type="primary" onClick={() => setModalOpen(true)}>打开编辑照片弹窗</Button>
                  </div>
                </section>
              </div>
            </DemoCard>

            <SectionTitle id="general">通用</SectionTitle>

            <DemoCard
              id="button"
              title="按钮 Button"
              desc="胶囊形控件浮在内容上方，主按钮用系统蓝，次级按钮为玻璃材质。"
              code={`<Button type="primary">主要按钮</Button>\n<Button>默认按钮</Button>\n<Button danger>危险按钮</Button>`}
            >
              <div className="row">
                <Button type="primary">主要按钮</Button>
                <Button>默认按钮</Button>
                <Button danger>危险按钮</Button>
                <Button type="text">文字按钮</Button>
                <Badge count={5}><Button shape="circle" icon={<BellOutlined />} /></Badge>
                <Dropdown
                  trigger={['click']}
                  menu={{ items: [{ key: '1', label: '导出' }, { key: '2', label: '分享' }, { key: '3', label: '删除', danger: true }] }}
                >
                  <Button>更多操作 <DownOutlined /></Button>
                </Dropdown>
              </div>
            </DemoCard>

            <DemoCard
              id="tag"
              title="标签 Tag"
              desc="标签属于语义内容标记，不挂模糊与折射，只保留语义色和轻微底色。"
              code={`<Tag color="blue">调色</Tag>\n<Tag color="green">已完成</Tag>`}
            >
              <div className="row">
                <Tag color="blue">调色</Tag><Tag color="green">已完成</Tag>
                <Tag color="orange">处理中</Tag><Tag>裁剪</Tag><Tag>风格</Tag>
              </div>
            </DemoCard>

            <SectionTitle id="nav">导航</SectionTitle>

            <DemoCard
              id="menu"
              title="菜单 Menu"
              desc="导航层使用液态玻璃，选中项以高光胶囊标示。"
              code={`<Menu mode="inline" defaultSelectedKeys={['home']} items={items} />`}
            >
              <Menu
                mode="inline"
                defaultSelectedKeys={['home']}
                items={[
                  { key: 'home', icon: <HomeOutlined />, label: '图库' },
                  { key: 'apps', icon: <AppstoreOutlined />, label: '编辑队列' },
                  { key: 'set', icon: <SettingOutlined />, label: '设置' },
                ]}
              />
            </DemoCard>

            <DemoCard
              id="tabs"
              title="页签 Tabs"
              desc="页签条为浮起的玻璃胶囊组。"
              code={`<Tabs items={[{ key: '1', label: '全部', children: '全部照片' }]} />`}
            >
              <Tabs
                items={[
                  { key: '1', label: '全部', children: '全部照片' },
                  { key: '2', label: '收藏', children: '收藏照片' },
                  { key: '3', label: '最近编辑', children: '最近编辑的照片' },
                ]}
              />
            </DemoCard>

            <DemoCard
              id="pagination"
              title="分页 Pagination"
              desc="页码控件为玻璃胶囊，当前页系统蓝填充。"
              code={`<Pagination total={120} defaultPageSize={12} showSizeChanger={false} />`}
            >
              <Pagination
                total={120}
                defaultPageSize={12}
                showSizeChanger={false}
                responsive
                simple={narrow}
              />
            </DemoCard>

            <SectionTitle id="input">数据录入</SectionTitle>

            <DemoCard
              id="form"
              title="表单 Form"
              desc="输入控件为内嵌玻璃面，标签与说明保持标准材质可读性。"
              code={`<Form layout="vertical">\n  <Form.Item label="照片名称"><Input placeholder="DSC07024.ARW" /></Form.Item>\n</Form>`}
            >
              <Form layout="vertical">
                <Form.Item label="照片名称"><Input placeholder="DSC07024.ARW" /></Form.Item>
              </Form>
            </DemoCard>

            <DemoCard
              id="select"
              title="选择器 Select"
              desc="下拉浮层使用常规版玻璃，文字多的场景保证对比度。"
              code={`<Select defaultValue="jpeg" options={options} />`}
            >
              <Form layout="vertical">
                <Form.Item label="导出格式">
                  <Select
                    defaultValue="jpeg"
                    options={[
                      { value: 'jpeg', label: 'JPEG（通用图片格式）' },
                      { value: 'png', label: 'PNG（无损图片格式）' },
                      { value: 'tiff', label: 'TIFF（高保真图片格式）' },
                    ]}
                  />
                </Form.Item>
              </Form>
            </DemoCard>

            <DemoCard
              id="switch"
              title="开关 Switch"
              desc="开关轨道沿用 iOS 语义色与胶囊形状。"
              code={`<Switch defaultChecked />`}
            >
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <span>自动保存草稿</span><Switch defaultChecked />
              </div>
            </DemoCard>

            <DemoCard
              id="slider"
              title="滑杆 Slider"
              desc="滑杆拇指为玻璃圆钮，拖动时浮起。"
              code={`<Slider defaultValue={40} />`}
            >
              <div className="row slider-row">
                <span>锐化强度</span>
                <Slider defaultValue={40} />
              </div>
            </DemoCard>

            <SectionTitle id="display">数据展示</SectionTitle>

            <DemoCard
              id="card"
              title="卡片 Card"
              desc="卡片属于内容层，按官方材质指南保持标准材质，不玻璃化。"
              code={`<Card title="编辑队列">队列中有 3 张照片待导出。</Card>`}
            >
              <div className="card-row">
                <Card title="编辑队列" size="small">队列中有 3 张照片待导出。</Card>
                <Card title="最近导出" size="small">DSC07024.jpg 已保存到本地。</Card>
              </div>
            </DemoCard>

            <DemoCard
              id="table"
              title="表格 Table（内容层：标准材质）"
              desc="表格是内容层，保持标准材质与细边框，保证长列表可读。"
              code={`<Table dataSource={rows} columns={columns} pagination={false} />`}
            >
              <Table
                size="middle"
                pagination={false}
                dataSource={rows}
                scroll={{ x: 560 }}
                columns={[
                  { title: '文件', dataIndex: 'name' },
                  { title: '大小', dataIndex: 'size' },
                  {
                    title: '状态', dataIndex: 'status',
                    render: (s) => <Tag color={s === '已完成' ? 'success' : s === '处理中' ? 'warning' : 'default'}>{s}</Tag>,
                  },
                  {
                    title: '操作',
                    render: () => <Button type="text" danger icon={<DeleteOutlined />}>移除</Button>,
                  },
                ]}
              />
            </DemoCard>

            <SectionTitle id="feedback">反馈</SectionTitle>

            <DemoCard
              id="modal"
              title="弹窗 Modal"
              desc="弹窗使用常规版液态玻璃：标题左侧是圆形感叹号图标，正文与标题左对齐，底部按钮右对齐；替换保持危险语义。"
              code={`<Modal title="编辑所选照片" width={520} open={open} centered>…</Modal>`}
            >
              <div className="row">
                <Button type="primary" onClick={() => setModalOpen(true)}>打开弹窗</Button>
                <Button onClick={() => message.success('已加入编辑队列')}>轻提示</Button>
                <Button onClick={() => notification.open({ title: '导出完成', description: 'DSC07024.jpg 已保存到本地。' })}>
                  通知
                </Button>
              </div>
            </DemoCard>

            <DemoCard
              id="drawer"
              title="抽屉 Drawer"
              desc="抽屉为贴边玻璃面，边缘带高光描边。"
              code={`<Drawer title="编辑参数" open={open}>…</Drawer>`}
            >
              <Button onClick={() => setDrawerOpen(true)}>打开抽屉</Button>
            </DemoCard>

            <DemoCard
              id="popover"
              title="气泡 Popover 与提示 Tooltip"
              desc="浮层使用常规版玻璃，保证文字可读。"
              code={`<Popover title="气泡卡片" content="…"><Button>气泡</Button></Popover>`}
            >
              <div className="row">
                <Popover title="气泡卡片" content="浮层使用常规版玻璃，保证文字可读。">
                  <Button>气泡</Button>
                </Popover>
                <Tooltip title="工具提示也是玻璃浮层"><Button>提示</Button></Tooltip>
              </div>
            </DemoCard>

            <DemoCard
              id="alert"
              title="提示 Alert"
              desc="提示条属于语义内容，不做玻璃模糊与折射，直接沿用语义色和标准底色以保证可读。"
              code={`<Alert type="info" showIcon title="草稿已自动保存到本地" />`}
            >
              <Alert type="info" showIcon title="草稿已自动保存到本地" style={{ marginBottom: 12 }} />
              <Alert type="warning" showIcon title="队列中有照片尚未导出" />
            </DemoCard>

            <DemoCard
              id="install"
              title="安装与使用"
              desc="完整接入代码如下：复制整个 liquid-glass/src 目录并保持相对导入；不改上游组件源码，可随上游同步更新。"
            >
              <pre className="code">{installCode}</pre>
            </DemoCard>

            <footer className="page-footer">
              <p>
                上游 Ant Design 采用 MIT（宽松开源）许可，本主题层保留其许可声明；
                并非 Apple（苹果）或 Ant Design 官方出品。折射以 Chrome（谷歌浏览器）为准：
                位移贴图加 SVG（可缩放矢量图形）滤镜实现边缘弯折与色散。大面积玻璃会增加合成开销，
                低端设备请开启降低透明度。
              </p>
              <p>
                本主题依据 Apple（苹果）官方
                <a href="https://developer.apple.com/design/human-interface-guidelines/materials" target="_blank" rel="noreferrer">
                  人机界面指南·材质（iOS 27 Liquid Glass 液态玻璃）
                </a>
                实现：玻璃只用于控件与导航层，常规版与清透版两种变体，透明度可调。
              </p>
              <p>
                <a href="https://github.com/qinfeng0214/ant-design/tree/feat/liquid-glass-ios27" target="_blank" rel="noreferrer">
                  GitHub 仓库 qinfeng0214/ant-design（分支 feat/liquid-glass-ios27）
                </a>
              </p>
            </footer>
          </main>

          <aside className="toc" aria-label="本页目录">
            <div className="toc-title">本页目录</div>
            {TOC.map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                onClick={go(id)}
                className={tocActive === id ? 'toc-link active' : 'toc-link'}
                aria-current={tocActive === id ? 'true' : undefined}
              >
                {label}
              </a>
            ))}
          </aside>
        </div>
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
          <Button key="cancel" autoInsertSpace={false} onClick={() => setDraftOpen(false)}>取消</Button>,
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
          <Button key="discard" danger onClick={() => setDraftOpen(false)}>丢弃草稿</Button>,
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
          <Button key="cancel" autoInsertSpace={false} onClick={() => setModalOpen(false)}>取消</Button>,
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

      <Drawer title="编辑参数" open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        <Form layout="vertical">
          <Form.Item label="曝光"><Slider defaultValue={50} /></Form.Item>
          <Form.Item label="对比度"><Slider defaultValue={35} /></Form.Item>
          <Form.Item label="饱和度"><Slider defaultValue={60} /></Form.Item>
          <Button type="primary" block>应用调整</Button>
        </Form>
      </Drawer>
    </>
  );
}
