import { useRef, useState } from 'react';
import {
  Affix,
  Anchor,
  BackTop,
  BorderBeam,
  Button,
  Card,
  Col,
  Divider,
  Flex,
  FloatButton,
  Input,
  Layout,
  Menu,
  Masonry,
  Row,
  Segmented,
  Slider,
  Space,
  Splitter,
  Steps,
  Switch,
  Tag,
  theme,
  Typography,
  Watermark,
} from 'antd';
import {
  AppstoreOutlined,
  BellOutlined,
  CheckOutlined,
  CloseOutlined,
  CustomerServiceOutlined,
  FileTextOutlined,
  MailOutlined,
  PhoneOutlined,
  PlusOutlined,
  TeamOutlined,
} from '@ant-design/icons';

export function AffixDemo() {
  const { token } = theme.useToken();
  const [affixed, setAffixed] = useState(false);
  const scrollRef = useRef(null);
  const panel = {
    maxWidth: 740,
    width: '100%',
    boxSizing: 'border-box',
    padding: 20,
    background: token.colorBgContainer,
    color: token.colorText,
    borderRadius: token.borderRadiusLG,
  };
  return (
    <div style={panel}>
      <Flex justify="space-between" align="center" style={{ marginBottom: 12 }}>
        <Typography.Text strong>合同审阅</Typography.Text>
        <Tag color={affixed ? 'blue' : undefined}>{affixed ? '工具栏已吸顶' : '随内容滚动'}</Tag>
      </Flex>
      <div
        ref={scrollRef}
        style={{
          height: 230,
          overflow: 'auto',
          padding: 12,
          background: token.colorFillQuaternary,
          borderRadius: token.borderRadius,
        }}
      >
        <Affix offsetTop={8} target={() => scrollRef.current} onChange={setAffixed}>
          <Flex
            justify="space-between"
            align="center"
            style={{
              padding: '8px 12px',
              background: token.colorBgContainer,
              border: `1px solid ${token.colorBorderSecondary}`,
              borderRadius: token.borderRadius,
              boxShadow: affixed ? token.boxShadowSecondary : 'none',
            }}
          >
            <Typography.Text>采购合同 · V3</Typography.Text>
            <Button size="small" type="primary" icon={<CheckOutlined />}>
              通过
            </Button>
          </Flex>
        </Affix>
        {Array.from({ length: 6 }, (_, index) => (
          <Typography.Paragraph key={index} type="secondary" style={{ marginTop: 12 }}>
            第 {index + 1} 条：乙方应在约定周期内完成交付，并提供完整的验收材料。
          </Typography.Paragraph>
        ))}
      </div>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        向下滚动容器即可查看吸顶效果。
      </Typography.Text>
    </div>
  );
}

export function AnchorDemo() {
  const { token } = theme.useToken();
  const [active, setActive] = useState('#ex3-anchor-basic');
  const scrollRef = useRef(null);
  const sections = [
    {
      id: 'ex3-anchor-basic',
      title: '基础用法',
      body: '将导航与阅读区分离，适合设置页、帮助中心等长文档场景。',
    },
    {
      id: 'ex3-anchor-target',
      title: '容器滚动',
      body: '通过 getContainer 指定局部滚动容器，页面本身不会被带动。',
    },
    {
      id: 'ex3-anchor-faq',
      title: '常见问题',
      body: '偏移距离由 targetOffset 控制，可与吸顶导航配合使用。',
    },
  ];
  const panel = {
    maxWidth: 740,
    width: '100%',
    boxSizing: 'border-box',
    padding: 20,
    background: token.colorBgContainer,
    color: token.colorText,
    borderRadius: token.borderRadiusLG,
  };
  return (
    <div style={panel}>
      <Flex gap={24} align="flex-start" wrap="wrap">
        <div
          ref={scrollRef}
          style={{ flex: '1 1 320px', minWidth: 0, height: 240, overflow: 'auto', paddingRight: 12 }}
        >
          {sections.map((section) => (
            <div key={section.id} id={section.id} style={{ minHeight: 140 }}>
              <Typography.Title level={5}>{section.title}</Typography.Title>
              <Typography.Paragraph type="secondary">{section.body}</Typography.Paragraph>
            </div>
          ))}
        </div>
        <div style={{ width: 132, flex: 'none' }}>
          <Anchor
            affix={false}
            replace
            targetOffset={12}
            getContainer={() => scrollRef.current ?? window}
            onChange={setActive}
            items={sections.map((section) => ({
              key: section.id,
              href: `#${section.id}`,
              title: section.title,
            }))}
          />
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            当前：{sections.find((section) => `#${section.id}` === active)?.title ?? '基础用法'}
          </Typography.Text>
        </div>
      </Flex>
    </div>
  );
}

export function BackTopDemo() {
  const { token } = theme.useToken();
  const [container, setContainer] = useState(null);
  const [percent, setPercent] = useState(0);
  const panel = {
    maxWidth: 740,
    width: '100%',
    boxSizing: 'border-box',
    padding: 20,
    background: token.colorBgContainer,
    color: token.colorText,
    borderRadius: token.borderRadiusLG,
  };
  return (
    <div style={panel}>
      <Flex justify="space-between" align="center" style={{ marginBottom: 12 }}>
        <Typography.Text strong>版本发布记录</Typography.Text>
        <Typography.Text type="secondary">阅读进度 {percent}%</Typography.Text>
      </Flex>
      <div style={{ position: 'relative' }}>
        <div
          ref={setContainer}
          onScroll={(event) => {
            const el = event.currentTarget;
            setPercent(
              Math.round((el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight)) * 100),
            );
          }}
          style={{
            height: 220,
            overflow: 'auto',
            padding: 12,
            background: token.colorFillQuaternary,
            borderRadius: token.borderRadius,
          }}
        >
          {Array.from({ length: 12 }, (_, index) => (
            <Typography.Paragraph key={index} style={{ marginBottom: 10 }}>
              {`v6.${12 - index}.0 · 优化桌面端浮层与局部滚动容器的交互细节`}
            </Typography.Paragraph>
          ))}
        </div>
        <BackTop
          target={() => container}
          visibilityHeight={80}
          duration={300}
          style={{ position: 'absolute', insetInlineEnd: 12, bottom: 12 }}
        />
      </div>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        滚动超过 80px 后出现回到顶部按钮。
      </Typography.Text>
    </div>
  );
}

export function BorderBeamDemo() {
  const { token } = theme.useToken();
  const [count, setCount] = useState(2);
  const [running, setRunning] = useState(true);
  const beams = Array.from({ length: count }, (_, index) => ({
    color: token.colorPrimary,
    lineWidth: index ? 1 : 2,
    size: 72 - index * 8,
  }));
  const panel = {
    maxWidth: 740,
    width: '100%',
    boxSizing: 'border-box',
    padding: 20,
    background: token.colorBgContainer,
    color: token.colorText,
    borderRadius: token.borderRadiusLG,
  };
  return (
    <div style={panel}>
      <Flex gap={12} wrap="wrap" align="center" style={{ marginBottom: 16 }}>
        <Segmented size="small" value={count} onChange={setCount} options={[1, 2, 3]} />
        <Space size={6}>
          <Switch size="small" checked={running} onChange={setRunning} />
          <Typography.Text type="secondary">运行光带</Typography.Text>
        </Space>
      </Flex>
      <BorderBeam duration={6} items={running ? beams : []}>
        <Card size="small" title="桌面端预览包构建">
          <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>
            正在打包主题与示例资源，完成后自动通知负责人。
          </Typography.Paragraph>
          <Tag color="processing">{running ? '构建中' : '已暂停'}</Tag>
        </Card>
      </BorderBeam>
    </div>
  );
}

export function ColDemo() {
  const { token } = theme.useToken();
  const [mode, setMode] = useState('default');
  const tile = {
    padding: 16,
    background: token.colorFillQuaternary,
    border: `1px solid ${token.colorBorderSecondary}`,
    borderRadius: token.borderRadius,
  };
  const panel = {
    maxWidth: 740,
    width: '100%',
    boxSizing: 'border-box',
    padding: 20,
    background: token.colorBgContainer,
    color: token.colorText,
    borderRadius: token.borderRadiusLG,
  };
  return (
    <div style={panel}>
      <Segmented
        size="small"
        value={mode}
        onChange={setMode}
        style={{ marginBottom: 16 }}
        options={[
          { label: '响应式', value: 'default' },
          { label: '偏移', value: 'offset' },
          { label: '弹性', value: 'flex' },
        ]}
      />
      {mode === 'default' && (
        <Row gutter={[12, 12]}>
          {[8, 8, 8].map((span, index) => (
            <Col key={index} xs={24} sm={12} md={span}>
              <div style={tile}>xs=24 / sm=12 / md={span}</div>
            </Col>
          ))}
        </Row>
      )}
      {mode === 'offset' && (
        <Row gutter={[12, 12]}>
          <Col span={8}>
            <div style={tile}>span=8</div>
          </Col>
          <Col span={8} offset={8}>
            <div style={tile}>span=8 offset=8</div>
          </Col>
        </Row>
      )}
      {mode === 'flex' && (
        <Row gutter={[12, 12]}>
          <Col flex="1 1 200px">
            <div style={tile}>flex=1 1 200px</div>
          </Col>
          <Col flex="0 0 160px">
            <div style={tile}>flex=0 0 160px</div>
          </Col>
        </Row>
      )}
    </div>
  );
}

export function DividerDemo() {
  const { token } = theme.useToken();
  const [variant, setVariant] = useState('solid');
  const [placement, setPlacement] = useState('start');
  const [plain, setPlain] = useState(false);
  const panel = {
    maxWidth: 740,
    width: '100%',
    boxSizing: 'border-box',
    padding: 20,
    background: token.colorBgContainer,
    color: token.colorText,
    borderRadius: token.borderRadiusLG,
  };
  return (
    <div style={panel}>
      <Space wrap style={{ marginBottom: 8 }}>
        <Segmented
          size="small"
          value={variant}
          onChange={setVariant}
          options={[
            { label: '实线', value: 'solid' },
            { label: '虚线', value: 'dashed' },
            { label: '点线', value: 'dotted' },
          ]}
        />
        <Segmented
          size="small"
          value={placement}
          onChange={setPlacement}
          options={[
            { label: '左', value: 'start' },
            { label: '中', value: 'center' },
            { label: '右', value: 'end' },
          ]}
        />
        <Space size={6}>
          <Switch size="small" checked={plain} onChange={setPlain} />
          <Typography.Text type="secondary">plain</Typography.Text>
        </Space>
      </Space>
      <Divider variant={variant} titlePlacement={placement} plain={plain}>
        账户安全
      </Divider>
      <Typography.Paragraph type="secondary">
        开启双重验证后，新设备登录需要额外确认。
      </Typography.Paragraph>
      <Divider variant="dashed" plain>
        登录方式
      </Divider>
      <Flex align="center" gap={8} wrap="wrap">
        <Typography.Text>邮箱登录</Typography.Text>
        <Divider orientation="vertical" />
        <Typography.Text>手机号登录</Typography.Text>
        <Divider orientation="vertical" />
        <Typography.Text>扫码登录</Typography.Text>
      </Flex>
    </div>
  );
}

export function FlexDemo() {
  const { token } = theme.useToken();
  const [justify, setJustify] = useState('flex-start');
  const [align, setAlign] = useState('center');
  const [vertical, setVertical] = useState(false);
  const panel = {
    maxWidth: 740,
    width: '100%',
    boxSizing: 'border-box',
    padding: 20,
    background: token.colorBgContainer,
    color: token.colorText,
    borderRadius: token.borderRadiusLG,
  };
  return (
    <div style={panel}>
      <Flex gap={12} wrap="wrap" style={{ marginBottom: 16 }}>
        <Segmented
          size="small"
          value={justify}
          onChange={setJustify}
          options={[
            { label: '左', value: 'flex-start' },
            { label: '中', value: 'center' },
            { label: '右', value: 'flex-end' },
            { label: '两端', value: 'space-between' },
          ]}
        />
        <Segmented
          size="small"
          value={align}
          onChange={setAlign}
          options={[
            { label: '上', value: 'flex-start' },
            { label: '中', value: 'center' },
            { label: '下', value: 'flex-end' },
          ]}
        />
        <Space size={6}>
          <Switch size="small" checked={vertical} onChange={setVertical} />
          <Typography.Text type="secondary">纵向</Typography.Text>
        </Space>
      </Flex>
      <Flex
        vertical={vertical}
        justify={justify}
        align={align}
        gap={12}
        wrap={!vertical}
        style={{
          minHeight: 180,
          padding: 16,
          background: token.colorFillQuaternary,
          borderRadius: token.borderRadius,
        }}
      >
        {['需求评审', '视觉走查', '联调完成'].map((label, index) => (
          <div
            key={label}
            style={{
              width: 140,
              padding: 12,
              background: token.colorBgContainer,
              border: `1px solid ${token.colorBorderSecondary}`,
              borderRadius: token.borderRadius,
            }}
          >
            <Typography.Text strong>{label}</Typography.Text>
            <div>
              <Typography.Text
                type="secondary"
                style={{ fontSize: 12 }}
              >{`${index + 1} 个任务`}</Typography.Text>
            </div>
          </div>
        ))}
      </Flex>
    </div>
  );
}

export function FloatButtonDemo() {
  const { token } = theme.useToken();
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState('暂无操作');
  const panel = {
    maxWidth: 740,
    width: '100%',
    boxSizing: 'border-box',
    padding: 20,
    background: token.colorBgContainer,
    color: token.colorText,
    borderRadius: token.borderRadiusLG,
  };
  return (
    <div style={panel}>
      <Typography.Text strong>工单详情 · #2048</Typography.Text>
      <Typography.Paragraph type="secondary" style={{ margin: '8px 0 12px' }}>
        浮层按钮限制在面板内展示，不会遮挡文档站点。
      </Typography.Paragraph>
      <div
        style={{
          position: 'relative',
          height: 200,
          padding: 16,
          background: token.colorFillQuaternary,
          borderRadius: token.borderRadius,
          overflow: 'hidden',
        }}
      >
        <Typography.Text type="secondary">最近操作：{action}</Typography.Text>
        <FloatButton.Group
          trigger="click"
          open={open}
          onOpenChange={setOpen}
          type="primary"
          icon={open ? <CloseOutlined /> : <CustomerServiceOutlined />}
          style={{ position: 'absolute', insetInlineEnd: 20, bottom: 20 }}
        >
          <FloatButton
            icon={<MailOutlined />}
            tooltip="发送邮件"
            onClick={() => {
              setAction('已打开邮件');
              setOpen(false);
            }}
          />
          <FloatButton
            icon={<PhoneOutlined />}
            tooltip="电话联系"
            onClick={() => {
              setAction('正在呼叫支持');
              setOpen(false);
            }}
          />
        </FloatButton.Group>
        <FloatButton
          icon={<BellOutlined />}
          badge={{ count: 3 }}
          tooltip="3 条待处理提醒"
          onClick={() => setAction('查看提醒')}
          style={{ position: 'absolute', insetInlineEnd: 80, bottom: 20 }}
        />
      </div>
    </div>
  );
}

export function LayoutDemo() {
  const { token } = theme.useToken();
  const [collapsed, setCollapsed] = useState(false);
  const [selected, setSelected] = useState('overview');
  const [dark, setDark] = useState(false);
  const detail = { overview: '本周完成 12 个页面。', docs: '共 36 篇文档。', team: '12 位成员在线。' }[
    selected
  ];
  const panel = {
    maxWidth: 740,
    width: '100%',
    boxSizing: 'border-box',
    background: token.colorBgContainer,
    color: token.colorText,
    borderRadius: token.borderRadiusLG,
    overflow: 'hidden',
    border: `1px solid ${token.colorBorderSecondary}`,
  };
  return (
    <div style={panel}>
      <Layout style={{ minHeight: 300 }}>
        <Layout.Sider
          collapsible
          collapsed={collapsed}
          onCollapse={setCollapsed}
          onBreakpoint={setCollapsed}
          width={168}
          collapsedWidth={64}
          breakpoint="sm"
          theme={dark ? 'dark' : 'light'}
        >
          <div style={{ padding: 16 }}>
            <Typography.Text
              strong
              style={{ color: dark ? token.colorTextLightSolid : token.colorText }}
            >
              {collapsed ? '云' : '云栖工作台'}
            </Typography.Text>
          </div>
          <Menu
            mode="inline"
            theme={dark ? 'dark' : 'light'}
            selectedKeys={[selected]}
            onClick={({ key }) => setSelected(key)}
            style={{ borderInlineEnd: 0, background: 'transparent' }}
            items={[
              { key: 'overview', icon: <AppstoreOutlined />, label: '概览' },
              { key: 'docs', icon: <FileTextOutlined />, label: '文档' },
              { key: 'team', icon: <TeamOutlined />, label: '成员' },
            ]}
          />
        </Layout.Sider>
        <Layout style={{ background: token.colorBgContainer }}>
          <Layout.Header
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              height: 52,
              padding: '0 16px',
              background: token.colorBgContainer,
              borderBottom: `1px solid ${token.colorBorderSecondary}`,
            }}
          >
            <Typography.Text strong>团队空间</Typography.Text>
            <Switch
              size="small"
              checked={dark}
              onChange={setDark}
              checkedChildren="暗"
              unCheckedChildren="亮"
            />
          </Layout.Header>
          <Layout.Content style={{ padding: 16 }}>
            <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
              {detail}
            </Typography.Paragraph>
          </Layout.Content>
        </Layout>
      </Layout>
    </div>
  );
}

export function MasonryDemo() {
  const { token } = theme.useToken();
  const texts = [
    '把筛选器收进抽屉，减少横向占用。',
    '表格行高统一为 44px，兼顾密度与点击。',
    '浮层动画时长控制在 200ms 以内。',
    '暗色模式下提升边框对比度。',
  ];
  const [columns, setColumns] = useState(3);
  const [items, setItems] = useState(() =>
    Array.from({ length: 7 }, (_, index) => ({
      key: `note-${index}`,
      data: {
        title: `灵感 ${index + 1}`,
        body: texts[index % texts.length],
        tag: ['交互', '视觉', '规范'][index % 3],
      },
    })),
  );
  const add = () =>
    setItems((prev) => [
      ...prev,
      {
        key: `note-${Date.now()}`,
        data: {
          title: `灵感 ${prev.length + 1}`,
          body: '新增便签会参与瀑布流排布，并自动补齐到最短列。',
          tag: '新增',
        },
      },
    ]);
  const panel = {
    maxWidth: 740,
    width: '100%',
    boxSizing: 'border-box',
    padding: 20,
    background: token.colorBgContainer,
    color: token.colorText,
    borderRadius: token.borderRadiusLG,
  };
  return (
    <div style={panel}>
      <Flex justify="space-between" align="center" wrap="wrap" gap={8} style={{ marginBottom: 12 }}>
        <Typography.Text strong>灵感便签墙</Typography.Text>
        <Space>
          <Segmented size="small" value={columns} onChange={setColumns} options={[2, 3, 4]} />
          <Button size="small" icon={<PlusOutlined />} onClick={add}>
            新增
          </Button>
        </Space>
      </Flex>
      <Masonry
        columns={{ xs: 1, sm: 2, md: columns }}
        gutter={[12, 12]}
        items={items}
        itemRender={({ data, key }) => (
          <Card
            size="small"
            title={data.title}
            extra={
              <Button
                type="text"
                size="small"
                icon={<CloseOutlined />}
                onClick={() => setItems((prev) => prev.filter((item) => item.key !== key))}
              />
            }
          >
            <Typography.Paragraph type="secondary" style={{ marginBottom: 8 }}>
              {data.body}
            </Typography.Paragraph>
            <Tag>{data.tag}</Tag>
          </Card>
        )}
      />
    </div>
  );
}

export function RowDemo() {
  const { token } = theme.useToken();
  const [align, setAlign] = useState('top');
  const [gutter, setGutter] = useState(16);
  const panel = {
    maxWidth: 740,
    width: '100%',
    boxSizing: 'border-box',
    padding: 20,
    background: token.colorBgContainer,
    color: token.colorText,
    borderRadius: token.borderRadiusLG,
  };
  return (
    <div style={panel}>
      <Flex gap={12} wrap="wrap" align="center" style={{ marginBottom: 16 }}>
        <Segmented
          size="small"
          value={align}
          onChange={setAlign}
          options={[
            { label: '顶部', value: 'top' },
            { label: '居中', value: 'middle' },
            { label: '底部', value: 'bottom' },
          ]}
        />
        <Space size={8}>
          <Typography.Text type="secondary">间距</Typography.Text>
          <Slider min={8} max={32} value={gutter} onChange={setGutter} style={{ width: 120 }} />
        </Space>
      </Flex>
      <Row
        gutter={[gutter, gutter]}
        align={align}
        style={{
          minHeight: 180,
          padding: 16,
          background: token.colorFillQuaternary,
          borderRadius: token.borderRadius,
        }}
      >
        <Col xs={24} sm={8}>
          <Card size="small" style={{ height: 88 }}>
            待审核 12
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card size="small" style={{ height: 120 }}>
            进行中 4
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card size="small" style={{ height: 72 }}>
            已完成 128
          </Card>
        </Col>
      </Row>
    </div>
  );
}

export function SpaceDemo() {
  const { token } = theme.useToken();
  const [size, setSize] = useState('middle');
  const [vertical, setVertical] = useState(false);
  const [wrap, setWrap] = useState(true);
  const [keyword, setKeyword] = useState('');
  const [recent, setRecent] = useState(['设计规范', '组件清单']);
  const add = () => {
    const next = keyword.trim();
    if (!next) return;
    setRecent((prev) => [next, ...prev].slice(0, 4));
    setKeyword('');
  };
  const panel = {
    maxWidth: 740,
    width: '100%',
    boxSizing: 'border-box',
    padding: 20,
    background: token.colorBgContainer,
    color: token.colorText,
    borderRadius: token.borderRadiusLG,
  };
  return (
    <div style={panel}>
      <Flex gap={12} wrap="wrap" style={{ marginBottom: 16 }}>
        <Segmented
          size="small"
          value={size}
          onChange={setSize}
          options={[
            { label: '小', value: 'small' },
            { label: '中', value: 'middle' },
            { label: '大', value: 'large' },
          ]}
        />
        <Space size={6}>
          <Switch size="small" checked={vertical} onChange={setVertical} />
          <Typography.Text type="secondary">纵向</Typography.Text>
        </Space>
        <Space size={6}>
          <Switch size="small" checked={wrap} onChange={setWrap} />
          <Typography.Text type="secondary">换行</Typography.Text>
        </Space>
      </Flex>
      <Space
        size={size}
        vertical={vertical}
        wrap={wrap}
        separator={vertical ? undefined : <Divider orientation="vertical" />}
      >
        {recent.map((item) => (
          <Tag key={item}>{item}</Tag>
        ))}
      </Space>
      <Divider />
      <Space.Compact block>
        <Input
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          onPressEnter={add}
          placeholder="输入关键词后回车"
        />
        <Space.Addon>关键词</Space.Addon>
        <Button type="primary" onClick={add}>
          添加
        </Button>
      </Space.Compact>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        最近关键词：{recent.join('、') || '暂无'}
      </Typography.Text>
    </div>
  );
}

export function SplitterDemo() {
  const { token } = theme.useToken();
  const [sizes, setSizes] = useState(['30%', '70%']);
  const [file, setFile] = useState('theme.ts');
  const panel = {
    maxWidth: 740,
    width: '100%',
    boxSizing: 'border-box',
    padding: 20,
    background: token.colorBgContainer,
    color: token.colorText,
    borderRadius: token.borderRadiusLG,
  };
  return (
    <div style={panel}>
      <Flex justify="space-between" align="center" style={{ marginBottom: 12 }}>
        <Typography.Text strong>素材工作台</Typography.Text>
        <Button size="small" onClick={() => setSizes(['30%', '70%'])}>
          重置比例
        </Button>
      </Flex>
      <Splitter
        style={{
          height: 220,
          border: `1px solid ${token.colorBorderSecondary}`,
          borderRadius: token.borderRadius,
          overflow: 'hidden',
        }}
        onResize={setSizes}
        collapsible={{ motion: true }}
      >
        <Splitter.Panel size={sizes[0]} min="20%" collapsible>
          <div style={{ padding: 12 }}>
            {['theme.ts', 'tokens.json', 'icon-list.md'].map((name) => (
              <div
                key={name}
                onClick={() => setFile(name)}
                style={{
                  padding: '8px 10px',
                  borderRadius: token.borderRadius,
                  cursor: 'pointer',
                  background: file === name ? token.colorFillSecondary : 'transparent',
                }}
              >
                {name}
              </div>
            ))}
          </div>
        </Splitter.Panel>
        <Splitter.Panel size={sizes[1]} min="30%">
          <div style={{ padding: 12 }}>
            <Typography.Text strong>{file}</Typography.Text>
            <pre
              style={{ margin: '8px 0 0', fontSize: 12, color: token.colorTextSecondary }}
            >{`export const radius = ${token.borderRadiusLG};\nexport const primary = '${token.colorPrimary}';`}</pre>
          </div>
        </Splitter.Panel>
      </Splitter>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        拖动分隔条调整宽度，点击箭头可折叠左侧面板。
      </Typography.Text>
    </div>
  );
}

export function StepsDemo() {
  const { token } = theme.useToken();
  const [current, setCurrent] = useState(1);
  const items = [
    { title: '提交订单', content: '核对商品与收货信息。' },
    { title: '审核', content: '运营确认库存与价格。' },
    { title: '发货', content: '仓库打包并生成物流单。' },
    { title: '完成', content: '用户确认收货。' },
  ];
  const panel = {
    maxWidth: 740,
    width: '100%',
    boxSizing: 'border-box',
    padding: 20,
    background: token.colorBgContainer,
    color: token.colorText,
    borderRadius: token.borderRadiusLG,
  };
  return (
    <div style={panel}>
      <Steps
        type="navigation"
        size="small"
        current={current}
        onChange={setCurrent}
        items={items.map((item, index) => ({
          ...item,
          status: index < current ? 'finish' : index === current ? 'process' : 'wait',
        }))}
      />
      <div style={{ marginTop: 24 }}>
        <Typography.Title level={5} style={{ marginTop: 0 }}>
          {items[current].title}
        </Typography.Title>
        <Typography.Paragraph type="secondary">{items[current].content}</Typography.Paragraph>
        <Space>
          <Button disabled={current === 0} onClick={() => setCurrent((value) => Math.max(0, value - 1))}>
            上一步
          </Button>
          <Button
            type="primary"
            disabled={current === items.length - 1}
            onClick={() => setCurrent((value) => Math.min(items.length - 1, value + 1))}
          >
            下一步
          </Button>
        </Space>
      </div>
      <Divider />
      <Steps
        type="dot"
        size="small"
        current={current}
        items={items.map((item) => ({ title: item.title }))}
      />
    </div>
  );
}

export function TypographyDemo() {
  const { token } = theme.useToken();
  const [title, setTitle] = useState('桌面端设计规范');
  const [note, setNote] = useState('待补充：动效时长统一为 200ms。');
  const panel = {
    maxWidth: 740,
    width: '100%',
    boxSizing: 'border-box',
    padding: 20,
    background: token.colorBgContainer,
    color: token.colorText,
    borderRadius: token.borderRadiusLG,
  };
  return (
    <div style={panel}>
      <Typography.Title
        level={4}
        editable={{ tooltip: '编辑标题', onChange: setTitle }}
        style={{ marginTop: 0 }}
      >
        {title}
      </Typography.Title>
      <Typography.Paragraph copyable={{ text: '桌面端设计规范 · 2026' }} type="secondary">
        点击右侧图标可复制当前文档标识。
      </Typography.Paragraph>
      <Typography.Paragraph ellipsis={{ rows: 2, expandable: 'collapsible', symbol: '展开全文' }}>
        间距、字号与圆角遵循统一的 token 体系；在窄屏下信息密度自动降低，卡片间距从 24 收缩到
        12，保证关键操作始终在首屏可见。
      </Typography.Paragraph>
      <Space wrap separator={<Divider orientation="vertical" />}>
        <Typography.Text strong>加粗</Typography.Text>
        <Typography.Text mark>标记</Typography.Text>
        <Typography.Text code>token</Typography.Text>
        <Typography.Text keyboard>⌘ K</Typography.Text>
        <Typography.Text delete>废弃</Typography.Text>
        <Typography.Text underline>下划线</Typography.Text>
        <Typography.Text type="secondary">次要信息</Typography.Text>
      </Space>
      <Divider />
      <Typography.Text editable={{ tooltip: '编辑备注', onChange: setNote }}>{note}</Typography.Text>
    </div>
  );
}

export function WatermarkDemo() {
  const { token } = theme.useToken();
  const [content, setContent] = useState('内部资料');
  const [rotate, setRotate] = useState(-22);
  const [visible, setVisible] = useState(true);
  const panel = {
    maxWidth: 740,
    width: '100%',
    boxSizing: 'border-box',
    padding: 20,
    background: token.colorBgContainer,
    color: token.colorText,
    borderRadius: token.borderRadiusLG,
  };
  const preview = (
    <div
      style={{
        minHeight: 180,
        padding: 16,
        background: token.colorFillQuaternary,
        borderRadius: token.borderRadius,
      }}
    >
      <Typography.Title level={5} style={{ marginTop: 0 }}>
        季度复盘 · 草稿
      </Typography.Title>
      <Typography.Paragraph type="secondary">
        水印随容器尺寸重新绘制，调整倾斜角会立即生效。
      </Typography.Paragraph>
    </div>
  );
  return (
    <div style={panel}>
      <Flex gap={16} wrap="wrap" align="center" style={{ marginBottom: 12 }}>
        <Segmented
          size="small"
          value={content}
          onChange={setContent}
          options={['内部资料', '仅限预览']}
        />
        <Space size={8}>
          <Typography.Text type="secondary">倾斜</Typography.Text>
          <Slider min={-45} max={0} value={rotate} onChange={setRotate} style={{ width: 120 }} />
        </Space>
        <Space size={6}>
          <Switch size="small" checked={visible} onChange={setVisible} />
          <Typography.Text type="secondary">显示水印</Typography.Text>
        </Space>
      </Flex>
      {visible ? (
        <Watermark
          rotate={rotate}
          gap={[100, 100]}
          font={{ color: token.colorTextDescription }}
          content={[
            { text: content, font: { fontSize: 16 } },
            { text: '林知远 · 2026-12-20', font: { fontSize: 12 } },
          ]}
        >
          {preview}
        </Watermark>
      ) : (
        preview
      )}
    </div>
  );
}
