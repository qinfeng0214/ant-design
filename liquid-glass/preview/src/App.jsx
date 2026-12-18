import { useEffect, useMemo, useState } from 'react';
import {
  Alert, Badge, Breadcrumb, Button, Card, Drawer, Dropdown, Form, Input, Menu, Modal,
  Pagination, Popover, Segmented, Select, Slider, Switch, Table, Tabs, Tag,
  Tooltip, message, notification,
} from 'antd';
import {
  AppstoreOutlined, BellOutlined, CodeOutlined, DeleteOutlined, DownOutlined,
  GithubOutlined, HomeOutlined, MoonOutlined, PictureOutlined, SearchOutlined,
  SettingOutlined, SunOutlined,
} from '@ant-design/icons';
import { LiquidGlassProvider } from '../../src/index.ts';

const rows = Array.from({ length: 12 }, (_, i) => ({
  key: i,
  name: `照片 DSC0${7024 + i}.ARW`,
  size: `${(18 + i * 1.7).toFixed(1)} MB`,
  status: ['已完成', '处理中', '排队中'][i % 3],
}));

const installCode = `import { LiquidGlassProvider } from 'antd-liquid-glass';
import 'antd-liquid-glass/glass.css';

export default function App() {
  return (
    <LiquidGlassProvider appearance="light" variant="regular" tint={0.55}>
      {/* 你的页面：玻璃只上控件/导航/浮层，内容区保持标准材质 */}
    </LiquidGlassProvider>
  );
}`;

const SIDEBAR = [
  { group: '开始使用', items: [['quick-start', '快速上手'], ['theme', '主题定制'], ['dialogs', '材质对照']] },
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

const TOC = [
  ['quick-start', '快速上手'],
  ['theme', '主题定制'],
  ['dialogs', '材质对照'],
  ['button', '通用'],
  ['menu', '导航'],
  ['form', '数据录入'],
  ['card', '数据展示'],
  ['modal', '反馈'],
];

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

function SectionTitle({ children }) {
  return <h2 className="section-title">{children}</h2>;
}

export default function App() {
  const [appearance, setAppearance] = useState('light');
  const [variant, setVariant] = useState('regular');
  const [tint, setTint] = useState(55);
  const [reduce, setReduce] = useState(false);
  const [engine, setEngine] = useState('svg');
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [active, setActive] = useState('quick-start');
  const [query, setQuery] = useState('');
  const dark = appearance === 'dark';

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SIDEBAR;
    return SIDEBAR
      .map((g) => ({ ...g, items: g.items.filter(([, label]) => label.toLowerCase().includes(q)) }))
      .filter((g) => g.items.length);
  }, [query]);

  useEffect(() => {
    const els = document.querySelectorAll('[data-spy]');
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: '-90px 0px -65% 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const go = (id) => (e) => {
    e.preventDefault();
    setActive(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.history.replaceState(null, '', `#${id}`);
  };

  const sideLink = ([id, label]) =>
    id.startsWith('http') ? (
      <a key={id} href={id} target="_blank" rel="noreferrer" className="side-link">
        {label}
      </a>
    ) : (
      <a key={id} href={`#${id}`} onClick={go(id)} className={active === id ? 'side-link active' : 'side-link'}>
        {label}
      </a>
    );

  return (
    <LiquidGlassProvider
      appearance={appearance}
      variant={variant}
      tint={tint / 100}
      reduceTransparency={reduce}
      engine={engine}
    >
      <div className={`bg${dark ? ' dark' : ''}`}>
        <header className="topbar lg-glass">
          <a className="brand" href="#quick-start" onClick={go('quick-start')}>
            <span className="logo-mark" aria-hidden="true">A</span>
            <span className="brand-name">Ant Design <span className="brand-x">×</span> Liquid Glass</span>
          </a>
          <nav className="top-nav" aria-label="主导航">
            <a href="#dialogs" onClick={go('dialogs')}>设计</a>
            <a href="#button" onClick={go('button')} className="active">组件</a>
            <a href="#theme" onClick={go('theme')}>主题</a>
            <a href="#quick-start" onClick={go('quick-start')}>资源</a>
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
                if (first) go(first[0])({ preventDefault() {} });
              }}
              allowClear
            />
            <Tag className="version-tag">6.7.4</Tag>
            <Button
              type="text"
              shape="circle"
              icon={dark ? <SunOutlined /> : <MoonOutlined />}
              aria-label="切换亮暗外观"
              onClick={() => setAppearance(dark ? 'light' : 'dark')}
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
          {SIDEBAR.flatMap((g) => g.items).map(sideLink)}
        </nav>

        <div className="layout">
          <main className="main">
            <Breadcrumb
              className="crumb"
              items={[{ title: '组件' }, { title: '液态玻璃主题' }]}
            />
            <h1 className="page-title">Ant Design × iOS 27 Liquid Glass（液态玻璃）</h1>
            <p className="page-intro">
              基于 Apple（苹果）官方材质指南的主题层二次开发：控件与导航浮在内容上方，
              常规版模糊背景并调整明度，清透版高度半透明；玻璃滑杆从极清透到完全着色，
              与 iOS 27 设置里的滑杆对应。内容区保持标准材质，不全屏玻璃化。
              本页排版沿用官方文档站骨架，顶栏与侧边栏为液态玻璃材质。
            </p>

            <SectionTitle>开始使用</SectionTitle>

            <DemoCard
              id="quick-start"
              title="快速上手"
              desc="在应用根部包一层主题提供组件并引入材质样式即可，组件用法与官方完全一致。"
              code={installCode}
            >
              <ol className="steps">
                <li>引入 <code>LiquidGlassProvider</code>（主题提供组件）与 <code>glass.css</code>（材质样式）。</li>
                <li>用 <code>appearance</code>（外观）、<code>variant</code>（材质变体）、<code>tint</code>（着色程度）控制玻璃。</li>
                <li>玻璃只上控件、导航和浮层，内容区保持标准材质。</li>
              </ol>
            </DemoCard>

            <section className="demo-card theme-card" id="theme" data-spy>
              <div className="demo-head">
                <h3>主题定制</h3>
                <p>对应官方主题编辑器与 iOS 27 的玻璃滑杆：调整后整页控件与浮层实时生效。折射引擎对照：SVG（矢量图形）真折射、WebGL（网页图形库，预留接口，选中回退 SVG）、关闭即普通毛玻璃；以 Chrome（谷歌浏览器）为准。</p>
              </div>
              <div className="demo-body">
                <div className="controls">
                  <div className="group">
                    <span className="label">外观</span>
                    <Segmented
                      value={appearance}
                      onChange={setAppearance}
                      options={[{ label: '浅色', value: 'light' }, { label: '深色', value: 'dark' }]}
                    />
                  </div>
                  <div className="group">
                    <span className="label">材质</span>
                    <Segmented
                      value={variant}
                      onChange={setVariant}
                      options={[{ label: '常规版', value: 'regular' }, { label: '清透版', value: 'clear' }]}
                    />
                  </div>
                  <div className="group slider-group">
                    <span className="label">玻璃滑杆</span>
                    <span className="label">极清透</span>
                    <Slider value={tint} onChange={setTint} style={{ flex: 1 }} />
                    <span className="label">完全着色</span>
                    <span className="label tint-value">{tint}</span>
                  </div>
                  <div className="group">
                    <span className="label">折射引擎</span>
                    <Segmented
                      value={engine}
                      onChange={setEngine}
                      options={[
                        { label: 'SVG 真折射', value: 'svg' },
                        { label: 'WebGL（预留）', value: 'webgl' },
                        { label: '关闭（毛玻璃）', value: 'off' },
                      ]}
                    />
                  </div>
                  <div className="group">
                    <span className="label">降低透明度</span>
                    <Switch checked={reduce} onChange={setReduce} />
                  </div>
                </div>
              </div>
              <div className="demo-codebar">
                <pre className="code">{`<LiquidGlassProvider appearance="${appearance}" variant="${variant}" tint={${(tint / 100).toFixed(2)}} engine="${engine}" reduceTransparency={${reduce}} />`}</pre>
              </div>
            </section>

            <DemoCard
              id="dialogs"
              title="材质对照：传统风与 iOS 27 风"
              desc="左为传统实色卡片加分组列表，右为液态玻璃常规版，背景透出并被模糊，靠边缘高光与浮起感分层。"
            >
              <div className="dialog-demo">
                <div className="fake-dialog traditional">
                  <div className="head-row">
                    <div className="thumb" />
                    <div>
                      <h3>发现未完成的编辑草稿</h3>
                      <div className="sub" style={{ margin: 0 }}>上次编辑的本地参数尚未保存，是否继续？</div>
                    </div>
                  </div>
                  <div className="grouped">
                    <div className="line"><span>照片文件</span><b>DSC07024.ARW</b></div>
                    <div className="line"><span>保存时间</span><b>12/18 23:27</b></div>
                    <div className="line"><span>包含调整</span><span><Tag color="blue">调色</Tag><Tag>裁剪</Tag><Tag>风格</Tag></span></div>
                  </div>
                  <div className="foot-row">
                    <Button type="text" danger>丢弃草稿</Button>
                    <div className="row">
                      <Button>继续当前照片</Button>
                      <Button type="primary">恢复草稿</Button>
                    </div>
                  </div>
                  <p className="sub" style={{ marginTop: 12 }}>传统 Apple（苹果）风：实色卡片加分组列表加系统语义色。</p>
                </div>

                <div className="fake-dialog lg-glass">
                  <div className="head-row">
                    <Badge count="1"><Button shape="circle" icon={<PictureOutlined />} /></Badge>
                    <div>
                      <h3>编辑所选照片</h3>
                      <div className="sub" style={{ margin: 0 }}>已有编辑队列，将这 1 张照片加入现有队列，或替换当前队列。</div>
                    </div>
                  </div>
                  <div className="foot-row" style={{ justifyContent: 'flex-end' }}>
                    <Button>取消</Button>
                    <Button>加入</Button>
                    <Button type="primary">替换</Button>
                  </div>
                  <p className="sub" style={{ marginTop: 12 }}>
                    iOS 27 风：液态玻璃常规版，背景透出并被模糊，靠边缘高光与浮起感分层。
                  </p>
                </div>
              </div>
            </DemoCard>

            <SectionTitle>通用</SectionTitle>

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
                <Dropdown menu={{ items: [{ key: '1', label: '导出' }, { key: '2', label: '分享' }, { key: '3', label: '删除', danger: true }] }}>
                  <Button>更多操作 <DownOutlined /></Button>
                </Dropdown>
              </div>
            </DemoCard>

            <DemoCard
              id="tag"
              title="标签 Tag"
              desc="语义色保留官方色板，底色带玻璃透明度。"
              code={`<Tag color="blue">调色</Tag>\n<Tag color="green">已完成</Tag>`}
            >
              <div className="row">
                <Tag color="blue">调色</Tag><Tag color="green">已完成</Tag>
                <Tag color="orange">处理中</Tag><Tag>裁剪</Tag><Tag>风格</Tag>
              </div>
            </DemoCard>

            <SectionTitle>导航</SectionTitle>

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
              <Pagination total={120} defaultPageSize={12} showSizeChanger={false} />
            </DemoCard>

            <SectionTitle>数据录入</SectionTitle>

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
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <span>锐化强度</span>
                <Slider defaultValue={40} style={{ width: 220 }} />
              </div>
            </DemoCard>

            <SectionTitle>数据展示</SectionTitle>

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
                    render: (s) => <Tag color={s === '已完成' ? 'green' : s === '处理中' ? 'orange' : 'default'}>{s}</Tag>,
                  },
                  {
                    title: '操作',
                    render: () => <Button type="text" danger icon={<DeleteOutlined />}>移除</Button>,
                  },
                ]}
              />
            </DemoCard>

            <SectionTitle>反馈</SectionTitle>

            <DemoCard
              id="modal"
              title="弹窗 Modal"
              desc="弹窗使用常规版液态玻璃，背景被模糊并调整明度，文字保持可读。"
              code={`<Modal title="编辑所选照片" open={open}>…</Modal>`}
            >
              <div className="row">
                <Button type="primary" onClick={() => setModalOpen(true)}>打开弹窗</Button>
                <Button onClick={() => message.success('已加入编辑队列')}>轻提示</Button>
                <Button onClick={() => notification.open({ message: '导出完成', description: 'DSC07024.jpg 已保存。' })}>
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
              desc="提示条保留语义色，底色为半透明玻璃。"
              code={`<Alert type="info" showIcon message="草稿已自动保存到本地" />`}
            >
              <Alert type="info" showIcon message="草稿已自动保存到本地" style={{ marginBottom: 12 }} />
              <Alert type="warning" showIcon message="队列中有照片尚未导出" />
            </DemoCard>

            <DemoCard
              id="install"
              title="安装与使用"
              desc="完整接入代码如下，主题层不改上游组件源码，可随上游同步更新。"
            >
              <pre className="code">{installCode}</pre>
            </DemoCard>

            <footer className="page-footer">
              <p>
                上游 Ant Design 采用 MIT（宽松开源）许可，本主题层保留其许可声明；
                非 Apple（苹果）或 Ant Design 官方出品。折射以 Chrome（谷歌浏览器）为准：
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
                className={active === id ? 'toc-link active' : 'toc-link'}
              >
                {label}
              </a>
            ))}
          </aside>
        </div>
      </div>

      <Modal
        title="编辑所选照片"
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        footer={[
          <Button key="cancel" onClick={() => setModalOpen(false)}>取消</Button>,
          <Button key="join" onClick={() => setModalOpen(false)}>加入</Button>,
          <Button key="replace" type="primary" onClick={() => setModalOpen(false)}>替换</Button>,
        ]}
      >
        已有编辑队列，将这 1 张照片加入现有队列，或替换当前队列。弹窗使用常规版液态玻璃，
        背景被模糊并调整明度，文字保持可读。
      </Modal>
      <Drawer title="编辑参数" open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        <Form layout="vertical">
          <Form.Item label="曝光"><Slider defaultValue={50} /></Form.Item>
          <Form.Item label="对比度"><Slider defaultValue={35} /></Form.Item>
          <Form.Item label="饱和度"><Slider defaultValue={60} /></Form.Item>
          <Button type="primary" block>应用调整</Button>
        </Form>
      </Drawer>
    </LiquidGlassProvider>
  );
}
