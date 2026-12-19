import { useRef, useState } from 'react';
import {
  Avatar,
  Badge,
  Breadcrumb,
  Button,
  Card,
  Carousel,
  Collapse,
  Descriptions,
  Empty,
  Image,
  Input,
  List,
  Listy,
  QRCode,
  Segmented,
  Space,
  Statistic,
  Switch,
  Tag,
  Timeline,
  Tooltip,
  Tree,
  theme,
} from 'antd';
import {
  ArrowLeftOutlined,
  ArrowUpOutlined,
  BellOutlined,
  ClockCircleOutlined,
  DeleteOutlined,
  ExclamationCircleOutlined,
  FileImageOutlined,
  FolderOutlined,
  HomeOutlined,
  InboxOutlined,
  LeftOutlined,
  MoreOutlined,
  PictureOutlined,
  PlusOutlined,
  ReloadOutlined,
  RightOutlined,
  SearchOutlined,
  StarFilled,
  StarOutlined,
  TeamOutlined,
  UserAddOutlined,
  UserOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';

export function AvatarDemo() {
  const { token } = theme.useToken();
  const [size, setSize] = useState('default');
  const [square, setSquare] = useState(false);
  const [team, setTeam] = useState(['林清和', '陈屿', '苏晚', '周序', '何知']);
  const panel = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 20,
    borderRadius: 16,
    background: token.colorBgContainer,
    border: `1px solid ${token.colorBorderSecondary}`,
    color: token.colorText,
    boxSizing: 'border-box',
  };
  return (
    <div style={panel}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
        <span style={{ fontWeight: 600, marginRight: 'auto' }}>协作成员</span>
        <Segmented
          size="small"
          value={size}
          onChange={setSize}
          options={[
            { label: '小', value: 'small' },
            { label: '中', value: 'default' },
            { label: '大', value: 'large' },
          ]}
        />
        <span style={{ fontSize: 13, color: token.colorTextSecondary }}>方形</span>
        <Switch size="small" checked={square} onChange={setSquare} />
        <Button
          size="small"
          icon={<UserAddOutlined />}
          onClick={() => setTeam([...team, `新成员 ${team.length - 4}`])}
        >
          邀请
        </Button>
      </div>
      <Avatar.Group
        size={size}
        shape={square ? 'square' : 'circle'}
        max={{ count: 4, popover: { title: `全部 ${team.length} 位` } }}
      >
        {team.map((name, index) => (
          <Tooltip key={`${name}-${index}`} title={name}>
            <Avatar style={{ background: token.colorFillSecondary, color: token.colorText }}>
              {name.slice(0, 1)}
            </Avatar>
          </Tooltip>
        ))}
      </Avatar.Group>
      <div style={{ marginTop: 16, fontSize: 13, color: token.colorTextSecondary }}>
        头像组自动收纳第 5 位之后的成员，邀请后会即时更新。
      </div>
    </div>
  );
}

export function BadgeDemo() {
  const { token } = theme.useToken();
  const [unread, setUnread] = useState(8);
  const [dot, setDot] = useState(true);
  const panel = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 20,
    borderRadius: 16,
    background: token.colorBgContainer,
    border: `1px solid ${token.colorBorderSecondary}`,
    color: token.colorText,
    boxSizing: 'border-box',
  };
  return (
    <div style={panel}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
        <span style={{ fontWeight: 600, marginRight: 'auto' }}>消息中心</span>
        <span style={{ fontSize: 13, color: token.colorTextSecondary }}>红点</span>
        <Switch size="small" checked={dot} onChange={setDot} />
        <Button size="small" onClick={() => setUnread(0)}>
          全部已读
        </Button>
        <Button size="small" icon={<PlusOutlined />} onClick={() => setUnread(unread + 1)}>
          收到一条
        </Button>
      </div>
      <Space size={20} wrap align="center" style={{ marginBottom: 18 }}>
        <Badge count={unread} overflowCount={99}>
          <Avatar
            shape="square"
            icon={<BellOutlined />}
            style={{ background: token.colorFillSecondary, color: token.colorText }}
          />
        </Badge>
        <Badge count={unread} size="small" showZero>
          <Tag>私信</Tag>
        </Badge>
        <Badge dot={dot}>
          <span style={{ color: token.colorTextSecondary }}>新动态</span>
        </Badge>
      </Space>
      <Badge.Ribbon text="本周推荐" color="blue">
        <div style={{ padding: '12px 14px', borderRadius: 10, background: token.colorFillQuaternary }}>
          <div style={{ fontSize: 13, fontWeight: 600 }}>春季外拍 · 精修套系</div>
          <div style={{ marginTop: 4, fontSize: 12, color: token.colorTextTertiary }}>
            含 30 张精修与 3 段调色短片
          </div>
        </div>
      </Badge.Ribbon>
      <Space direction="vertical" size={8} style={{ marginTop: 20 }}>
        <Badge status="processing" text="正在渲染 12 张预览图" />
        <Badge status="success" text="精修已完成" />
        <Badge status="error" text="存储空间不足" />
      </Space>
    </div>
  );
}

export function BreadcrumbDemo() {
  const { token } = theme.useToken();
  const [trail, setTrail] = useState(['素材库', '2026 春', '婚礼跟拍']);
  const folders = {
    素材库: ['2026 春', '2025 冬'],
    '2026 春': ['婚礼跟拍', '产品图'],
    婚礼跟拍: ['RAW 原片', '精修成片'],
  };
  const items = [
    { title: <HomeOutlined aria-label="根目录" />, onClick: () => setTrail([]) },
    ...trail.map((name, index) => ({
      title: name,
      onClick: index < trail.length - 1 ? () => setTrail(trail.slice(0, index + 1)) : undefined,
    })),
  ];
  const panel = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 20,
    borderRadius: 16,
    background: token.colorBgContainer,
    border: `1px solid ${token.colorBorderSecondary}`,
    color: token.colorText,
    boxSizing: 'border-box',
  };
  return (
    <div style={panel}>
      <div style={{ fontWeight: 600, marginBottom: 14 }}>文件路径</div>
      <div
        style={{
          padding: '10px 12px',
          borderRadius: 10,
          background: token.colorFillQuaternary,
          overflowX: 'auto',
          marginBottom: 14,
        }}
      >
        <Breadcrumb items={items} separator="›" />
      </div>
      <Space size={8} wrap>
        <Button
          size="small"
          icon={<ArrowLeftOutlined />}
          disabled={!trail.length}
          onClick={() => setTrail(trail.slice(0, -1))}
        >
          上一级
        </Button>
        {(folders[trail[trail.length - 1]] ?? []).map((name) => (
          <Button
            key={name}
            size="small"
            icon={<FolderOutlined />}
            onClick={() => setTrail([...trail, name])}
          >
            {name}
          </Button>
        ))}
      </Space>
      <div style={{ marginTop: 14, fontSize: 12, color: token.colorTextTertiary }}>
        当前路径：{trail.join(' / ') || '根目录'}，点击面包屑任意层级可回退。
      </div>
    </div>
  );
}

export function CardDemo() {
  const { token } = theme.useToken();
  const [tab, setTab] = useState('overview');
  const [starred, setStarred] = useState(true);
  const [archived, setArchived] = useState(false);
  return (
    <div style={{ width: '100%', maxWidth: 740, margin: '0 auto' }}>
      <Card
        hoverable
        tabList={[
          { key: 'overview', label: '概览' },
          { key: 'members', label: '成员' },
        ]}
        activeTabKey={tab}
        onTabChange={setTab}
        tabBarExtraContent={
          <Tag color={archived ? 'default' : 'blue'}>{archived ? '已归档' : '进行中'}</Tag>
        }
        actions={[
          <Tooltip key="star" title={starred ? '取消收藏' : '收藏'}>
            <span onClick={() => setStarred(!starred)}>
              {starred ? <StarFilled style={{ color: token.colorPrimary }} /> : <StarOutlined />}
            </span>
          </Tooltip>,
          <Tooltip key="members" title="查看成员">
            <TeamOutlined onClick={() => setTab('members')} />
          </Tooltip>,
          <Tooltip key="archive" title={archived ? '恢复项目' : '归档项目'}>
            <InboxOutlined onClick={() => setArchived(!archived)} />
          </Tooltip>,
        ]}
      >
        <Card.Meta
          avatar={
            <Avatar
              shape="square"
              style={{ background: token.colorFillSecondary, color: token.colorText }}
            >
              春
            </Avatar>
          }
          title="2026 春季品牌外拍"
          description="杭州 · 12 位成员 · 更新于 2 小时前"
        />
        <div style={{ marginTop: 16, fontSize: 13, lineHeight: 1.8, color: token.colorTextSecondary }}>
          {tab === 'overview'
            ? '本周完成品牌形象与产品静物两组拍摄，精修进度 72%，预计 3 月 30 日交付。'
            : '林清和（摄影指导）、苏晚（修图师）、陈屿（制片）、周序（灯光）已加入项目。'}
        </div>
      </Card>
    </div>
  );
}

export function CarouselDemo() {
  const { token } = theme.useToken();
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(true);
  const ref = useRef(null);
  const slides = [
    { title: '春季外拍排期', desc: '3 月 21 日 · 杭州 · 12 位成员', tag: '已确认' },
    { title: '婚礼跟拍流程', desc: '3 月 28 日 · 莫干山 · 双机位', tag: '待勘景' },
    { title: '素材归档提醒', desc: '拍摄后 24 小时内完成双备份', tag: '本周' },
  ];
  const panel = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 20,
    borderRadius: 16,
    background: token.colorBgContainer,
    border: `1px solid ${token.colorBorderSecondary}`,
    color: token.colorText,
    boxSizing: 'border-box',
  };
  return (
    <div style={panel}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        <span style={{ fontWeight: 600, marginRight: 'auto' }}>
          拍摄排期 · {index + 1}/{slides.length}
        </span>
        <span style={{ fontSize: 13, color: token.colorTextSecondary }}>自动播放</span>
        <Switch size="small" checked={auto} onChange={setAuto} />
        <Button
          size="small"
          icon={<LeftOutlined />}
          aria-label="上一张"
          onClick={() => ref.current?.prev()}
        />
        <Button
          size="small"
          icon={<RightOutlined />}
          aria-label="下一张"
          onClick={() => ref.current?.next()}
        />
      </div>
      <Carousel ref={ref} autoplay={auto} dotPlacement="bottom" afterChange={setIndex}>
        {slides.map((slide) => (
          <div key={slide.title}>
            <div
              style={{
                height: 220,
                padding: 28,
                borderRadius: 12,
                background: token.colorFillQuaternary,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                boxSizing: 'border-box',
              }}
            >
              <Tag style={{ alignSelf: 'flex-start', marginBottom: 10 }}>{slide.tag}</Tag>
              <div style={{ fontSize: 22, fontWeight: 600 }}>{slide.title}</div>
              <div style={{ marginTop: 8, color: token.colorTextSecondary }}>{slide.desc}</div>
            </div>
          </div>
        ))}
      </Carousel>
    </div>
  );
}

export function CollapseDemo() {
  const { token } = theme.useToken();
  const [accordion, setAccordion] = useState(false);
  const [activeKey, setActiveKey] = useState(['export']);
  const panel = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 20,
    borderRadius: 16,
    background: token.colorBgContainer,
    border: `1px solid ${token.colorBorderSecondary}`,
    color: token.colorText,
    boxSizing: 'border-box',
  };
  const items = [
    {
      key: 'export',
      label: '导出设置',
      extra: <Tag>常用</Tag>,
      children: '默认输出 16 位 TIFF，同时保留一份 JPEG 预览图，方便客户在手机上确认。',
    },
    {
      key: 'naming',
      label: '命名规则',
      extra: <Tag>DSC_</Tag>,
      children: '文件名格式为 项目代号_场景_序号，序号从 0001 开始，避免重复覆盖。',
    },
    {
      key: 'delivery',
      label: '交付与备份',
      extra: <Tag>30 天</Tag>,
      children: '成片通过对象存储交付，原始素材本地与异地各保留一份，30 天后转入冷备。',
    },
  ];
  return (
    <div style={panel}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        <span style={{ fontWeight: 600, marginRight: 'auto' }}>导出偏好</span>
        <span style={{ fontSize: 13, color: token.colorTextSecondary }}>手风琴</span>
        <Switch
          size="small"
          checked={accordion}
          onChange={(checked) => {
            setAccordion(checked);
            if (checked) setActiveKey(activeKey.slice(0, 1));
          }}
        />
        <Button
          size="small"
          onClick={() => setActiveKey(activeKey.length ? [] : items.map((item) => item.key))}
        >
          {activeKey.length ? '全部收起' : '全部展开'}
        </Button>
      </div>
      <div style={{ maxHeight: 300, overflowY: 'auto', overscrollBehavior: 'contain' }}>
        <Collapse
          items={items}
          activeKey={activeKey}
          onChange={setActiveKey}
          accordion={accordion}
          expandIconPlacement="end"
        />
      </div>
    </div>
  );
}

export function DescriptionsDemo() {
  const { token } = theme.useToken();
  const [layout, setLayout] = useState('horizontal');
  const [bordered, setBordered] = useState(true);
  const panel = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 20,
    borderRadius: 16,
    background: token.colorBgContainer,
    border: `1px solid ${token.colorBorderSecondary}`,
    color: token.colorText,
    boxSizing: 'border-box',
  };
  const items = [
    { key: 'order', label: '订单号', children: 'OD-2026-0314-08' },
    { key: 'client', label: '客户', children: '陈屿工作室' },
    { key: 'date', label: '拍摄日期', children: '2026-03-21 至 03-23' },
    { key: 'status', label: '状态', children: <Tag color="blue">进行中</Tag> },
    {
      key: 'note',
      label: '备注',
      span: 2,
      children: '场地尾款需在拍摄前 3 天确认，精修交付周期为 10 个工作日。',
    },
  ];
  return (
    <div style={panel}>
      <div
        style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}
      >
        <span style={{ fontWeight: 600, marginRight: 'auto' }}>交付单详情</span>
        <Segmented
          size="small"
          value={layout}
          onChange={setLayout}
          options={[
            { label: '水平', value: 'horizontal' },
            { label: '垂直', value: 'vertical' },
          ]}
        />
        <span style={{ fontSize: 13, color: token.colorTextSecondary }}>边框</span>
        <Switch size="small" checked={bordered} onChange={setBordered} />
      </div>
      <Descriptions
        items={items}
        layout={layout}
        bordered={bordered}
        column={{ xs: 1, sm: 2 }}
        size="small"
      />
    </div>
  );
}

export function EmptyDemo() {
  const { token } = theme.useToken();
  const [items, setItems] = useState([]);
  const panel = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 20,
    borderRadius: 16,
    background: token.colorBgContainer,
    border: `1px solid ${token.colorBorderSecondary}`,
    color: token.colorText,
    boxSizing: 'border-box',
  };
  const add = () => setItems(['DSC_7031.ARW', '春季精修_01.jpg']);
  return (
    <div style={panel}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 14 }}>
        <span style={{ fontWeight: 600, marginRight: 'auto' }}>回收站</span>
        <Space size={8}>
          <Button size="small" icon={<PlusOutlined />} onClick={add}>
            移入素材
          </Button>
          <Button size="small" disabled={!items.length} onClick={() => setItems([])}>
            清空
          </Button>
        </Space>
      </div>
      {items.length ? (
        <List
          size="small"
          dataSource={items}
          renderItem={(item) => (
            <List.Item
              actions={[
                <Button
                  key="restore"
                  type="text"
                  size="small"
                  onClick={() => setItems(items.filter((name) => name !== item))}
                >
                  恢复
                </Button>,
              ]}
            >
              {item}
            </List.Item>
          )}
        />
      ) : (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={
            <span style={{ color: token.colorTextSecondary }}>回收站为空，删除的素材会保留 30 天</span>
          }
        >
          <Button type="primary" icon={<PlusOutlined />} onClick={add}>
            移入示例素材
          </Button>
        </Empty>
      )}
    </div>
  );
}

export function ImageDemo() {
  const { token } = theme.useToken();
  const [picked, setPicked] = useState([0]);
  const art = (bg, shape) =>
    `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200"><rect width="320" height="200" fill="${bg}"/>${shape}</svg>`)}`;
  const photos = [
    {
      title: '晨雾山谷',
      src: art(
        '#dfe7ec',
        '<path d="M0 200 L110 80 L200 200 Z" fill="#93a5b0"/><path d="M130 200 L230 120 L320 200 Z" fill="#b7c4cc"/><circle cx="260" cy="54" r="24" fill="#e8c46a"/>',
      ),
    },
    {
      title: '潮汐海岸',
      src: art(
        '#e4ebe7',
        '<rect y="110" width="320" height="90" fill="#a9c0b8"/><circle cx="84" cy="62" r="24" fill="#e9c27a"/><path d="M0 140 Q60 128 120 140 T240 140 T320 140" stroke="#c9d9d3" stroke-width="5" fill="none"/>',
      ),
    },
    {
      title: '窗边绿植',
      src: art(
        '#e8ede4',
        '<rect x="128" y="116" width="64" height="52" rx="6" fill="#c4a484"/><path d="M160 116 C160 80 130 70 114 62 C124 96 140 110 160 116 Z" fill="#8fae8b"/><path d="M160 116 C160 78 186 64 204 56 C198 90 180 110 160 116 Z" fill="#a5bfa0"/>',
      ),
    },
  ];
  const panel = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 20,
    borderRadius: 16,
    background: token.colorBgContainer,
    border: `1px solid ${token.colorBorderSecondary}`,
    color: token.colorText,
    boxSizing: 'border-box',
  };
  return (
    <div style={panel}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 14 }}>
        <span style={{ fontWeight: 600, marginRight: 'auto' }}>精选样片 · 已选 {picked.length}</span>
        <Button size="small" disabled={!picked.length} onClick={() => setPicked([])}>
          清除选择
        </Button>
      </div>
      <Image.PreviewGroup>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 12,
          }}
        >
          {photos.map((photo, index) => (
            <div key={photo.title}>
              <Image
                src={photo.src}
                alt={photo.title}
                width="100%"
                height={140}
                style={{ display: 'block', objectFit: 'cover', borderRadius: 10 }}
              />
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  marginTop: 6,
                }}
              >
                <span style={{ fontSize: 13 }}>{photo.title}</span>
                <Tag
                  color={picked.includes(index) ? 'blue' : undefined}
                  style={{ cursor: 'pointer', marginInlineEnd: 0 }}
                  onClick={() =>
                    setPicked(
                      picked.includes(index)
                        ? picked.filter((item) => item !== index)
                        : [...picked, index],
                    )
                  }
                >
                  {picked.includes(index) ? '已选' : '选择'}
                </Tag>
              </div>
            </div>
          ))}
        </div>
      </Image.PreviewGroup>
    </div>
  );
}

export function ListDemo() {
  const { token } = theme.useToken();
  const [tasks, setTasks] = useState([
    { id: 1, title: '整理春季外拍 RAW 原片', owner: '林清和', done: false },
    { id: 2, title: '输出品牌形象图 12 张精修版', owner: '苏晚', done: false },
    { id: 3, title: '确认产品静物棚拍场地', owner: '陈屿', done: true },
    { id: 4, title: '剪辑幕后花絮 60 秒短片', owner: '何知', done: false },
  ]);
  const panel = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 20,
    borderRadius: 16,
    background: token.colorBgContainer,
    border: `1px solid ${token.colorBorderSecondary}`,
    color: token.colorText,
    boxSizing: 'border-box',
  };
  const toggle = (id) =>
    setTasks(tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task)));
  return (
    <div style={panel}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}>
        <span style={{ fontWeight: 600, marginRight: 'auto' }}>待办交付</span>
        <span style={{ fontSize: 12, color: token.colorTextTertiary }}>
          已完成 {tasks.filter((task) => task.done).length} / {tasks.length}
        </span>
      </div>
      <List
        size="small"
        dataSource={tasks}
        pagination={{ pageSize: 3, size: 'small', showSizeChanger: false }}
        renderItem={(task) => (
          <List.Item
            actions={[
              <Button key="toggle" type="text" size="small" onClick={() => toggle(task.id)}>
                {task.done ? '撤销' : '完成'}
              </Button>,
              <Button
                key="delete"
                type="text"
                size="small"
                danger
                icon={<DeleteOutlined />}
                onClick={() => setTasks(tasks.filter((item) => item.id !== task.id))}
              />,
            ]}
          >
            <List.Item.Meta
              avatar={
                <Avatar
                  size={30}
                  icon={<UserOutlined />}
                  style={{ background: token.colorFillSecondary, color: token.colorText }}
                />
              }
              title={
                <span
                  style={{
                    textDecoration: task.done ? 'line-through' : 'none',
                    color: task.done ? token.colorTextTertiary : token.colorText,
                  }}
                >
                  {task.title}
                </span>
              }
              description={
                <span style={{ fontSize: 12, color: token.colorTextTertiary }}>
                  {task.owner} · 截止 03-25
                </span>
              }
            />
          </List.Item>
        )}
      />
    </div>
  );
}

export function ListyDemo() {
  const { token } = theme.useToken();
  const ref = useRef(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(1);
  const messages = [
    { id: 1, group: '今天', from: '陈屿', text: '品牌方确认了春季外拍排期' },
    { id: 2, group: '今天', from: '苏晚', text: '精修第一版已上传，共 12 张' },
    { id: 3, group: '昨天', from: '林清和', text: '勘景改到 14:00，东门集合' },
    { id: 4, group: '昨天', from: '何知', text: '花絮短片换成了授权音乐' },
    { id: 5, group: '更早', from: '周序', text: '棚拍场地定金已付，合同回传' },
  ];
  const data = messages.filter(
    (message) => message.text.includes(query) || message.from.includes(query),
  );
  const panel = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 20,
    borderRadius: 16,
    background: token.colorBgContainer,
    border: `1px solid ${token.colorBorderSecondary}`,
    color: token.colorText,
    boxSizing: 'border-box',
  };
  return (
    <div style={panel}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        <Input
          size="small"
          allowClear
          prefix={<SearchOutlined />}
          placeholder="搜索项目消息"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          style={{ flex: 1, minWidth: 160 }}
        />
        <Button size="small" icon={<ArrowUpOutlined />} onClick={() => ref.current?.scrollTo(0)}>
          顶部
        </Button>
      </div>
      <div
        style={{
          border: `1px solid ${token.colorBorderSecondary}`,
          borderRadius: 10,
          overflow: 'hidden',
        }}
      >
        <Listy
          ref={ref}
          items={data}
          rowKey="id"
          height={240}
          sticky
          styles={{ item: { padding: 0, borderBottom: 'none' } }}
          group={{
            key: (item) => item.group,
            title: (group, items) => (
              <span>
                {group} · {items.length} 条
              </span>
            ),
          }}
          itemRender={(message) => (
            <div
              onClick={() => setActive(message.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '9px 12px',
                cursor: 'pointer',
                background: active === message.id ? token.colorPrimaryBg : 'transparent',
                borderBottom: `1px solid ${token.colorBorderSecondary}`,
              }}
            >
              <Avatar size={26} style={{ background: token.colorFillSecondary, color: token.colorText }}>
                {message.from[0]}
              </Avatar>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13 }}>{message.from}</div>
                <div
                  style={{
                    fontSize: 12,
                    color: token.colorTextTertiary,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {message.text}
                </div>
              </div>
            </div>
          )}
        />
      </div>
    </div>
  );
}

export function QRCodeDemo() {
  const { token } = theme.useToken();
  const [status, setStatus] = useState('active');
  const [code, setCode] = useState('8F2K');
  const [bordered, setBordered] = useState(true);
  const value = `ANT-INVITE-${code}-2026`;
  const panel = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 20,
    borderRadius: 16,
    background: token.colorBgContainer,
    border: `1px solid ${token.colorBorderSecondary}`,
    color: token.colorText,
    boxSizing: 'border-box',
  };
  return (
    <div style={panel}>
      <div
        style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}
      >
        <span style={{ fontWeight: 600, marginRight: 'auto' }}>邀请协作</span>
        <span style={{ fontSize: 13, color: token.colorTextSecondary }}>边框</span>
        <Switch size="small" checked={bordered} onChange={setBordered} />
        <Button
          size="small"
          icon={<ReloadOutlined />}
          onClick={() => {
            setCode(Math.random().toString(36).slice(2, 6).toUpperCase());
            setStatus('active');
          }}
        >
          换一个
        </Button>
      </div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 20,
          flexWrap: 'wrap',
          padding: 16,
          borderRadius: 12,
          background: token.colorFillQuaternary,
        }}
      >
        <QRCode
          value={value}
          size={132}
          status={status}
          onRefresh={() => setStatus('active')}
          bordered={bordered}
        />
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ fontSize: 12, color: token.colorTextTertiary }}>邀请码</div>
          <div style={{ fontSize: 18, fontWeight: 600, letterSpacing: 1 }}>INV-{code}</div>
          <div
            style={{
              marginTop: 6,
              fontSize: 12,
              color: token.colorTextTertiary,
              wordBreak: 'break-all',
            }}
          >
            {value}
          </div>
          <Segmented
            size="small"
            value={status}
            onChange={setStatus}
            options={[
              { label: '有效', value: 'active' },
              { label: '过期', value: 'expired' },
              { label: '加载中', value: 'loading' },
              { label: '已扫描', value: 'scanned' },
            ]}
            style={{ marginTop: 14 }}
          />
        </div>
      </div>
      <div style={{ marginTop: 12, fontSize: 12, color: token.colorTextTertiary }}>
        邀请链接 7 天后失效，过期后可点击二维码中央的刷新按钮重新生成。
      </div>
    </div>
  );
}

export function StatisticDemo() {
  const { token } = theme.useToken();
  const [loading, setLoading] = useState(false);
  const [deadline, setDeadline] = useState(() => Date.now() + 5 * 60 * 1000);
  const [ended, setEnded] = useState(false);
  const panel = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 20,
    borderRadius: 16,
    background: token.colorBgContainer,
    border: `1px solid ${token.colorBorderSecondary}`,
    color: token.colorText,
    boxSizing: 'border-box',
  };
  return (
    <div style={panel}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <span style={{ fontWeight: 600, marginRight: 'auto' }}>本月概览</span>
        <span style={{ fontSize: 13, color: token.colorTextSecondary }}>加载中</span>
        <Switch size="small" checked={loading} onChange={setLoading} />
      </div>
      <div
        style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}
      >
        <Statistic title="素材总数" value={1286} prefix={<PictureOutlined />} loading={loading} />
        <Statistic title="存储占用" value={18.6} precision={1} suffix="TB" loading={loading} />
        <Statistic title="交付完成率" value={92.4} precision={1} suffix="%" loading={loading} />
      </div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          flexWrap: 'wrap',
          marginTop: 18,
          paddingTop: 16,
          borderTop: `1px solid ${token.colorBorderSecondary}`,
        }}
      >
        <Statistic.Timer
          type="countdown"
          value={deadline}
          format="mm:ss"
          title="限时导出通道"
          prefix={<ClockCircleOutlined />}
          onFinish={() => setEnded(true)}
        />
        <Button
          size="small"
          icon={<ReloadOutlined />}
          onClick={() => {
            setDeadline(Date.now() + 5 * 60 * 1000);
            setEnded(false);
          }}
        >
          重置
        </Button>
        {ended && <Tag>通道已关闭</Tag>}
      </div>
    </div>
  );
}

export function TagDemo() {
  const { token } = theme.useToken();
  const [selected, setSelected] = useState(['原片', '外景']);
  const [tags, setTags] = useState(['精修', '待审']);
  const [variant, setVariant] = useState('filled');
  const panel = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 20,
    borderRadius: 16,
    background: token.colorBgContainer,
    border: `1px solid ${token.colorBorderSecondary}`,
    color: token.colorText,
    boxSizing: 'border-box',
  };
  return (
    <div style={panel}>
      <div
        style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}
      >
        <span style={{ fontWeight: 600, marginRight: 'auto' }}>素材标签</span>
        <Segmented
          size="small"
          value={variant}
          onChange={setVariant}
          options={[
            { label: '填充', value: 'filled' },
            { label: '描边', value: 'outlined' },
          ]}
        />
      </div>
      <Tag.CheckableTagGroup
        multiple
        options={['原片', '精修', '待审', '已交付', '婚纱', '产品', '外景', '棚拍']}
        value={selected}
        onChange={setSelected}
      />
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
          marginTop: 16,
          paddingTop: 14,
          borderTop: `1px solid ${token.colorBorderSecondary}`,
        }}
      >
        {tags.map((tag) => (
          <Tag
            key={tag}
            closable
            variant={variant}
            onClose={() => setTags(tags.filter((item) => item !== tag))}
          >
            {tag}
          </Tag>
        ))}
        <Button
          size="small"
          icon={<PlusOutlined />}
          onClick={() =>
            setTags([
              ...tags,
              ['已交付', '婚纱', '产品'].find((item) => !tags.includes(item)) ??
                `标签 ${tags.length + 1}`,
            ])
          }
        >
          添加
        </Button>
      </div>
      <div style={{ marginTop: 10, fontSize: 12, color: token.colorTextTertiary }}>
        已选 {selected.length} 个筛选项，关闭标签会立即移除。
      </div>
    </div>
  );
}

export function TimelineDemo() {
  const { token } = theme.useToken();
  const [reverse, setReverse] = useState(false);
  const [items, setItems] = useState([
    { title: '03-14 09:20', content: '精修第一版已上传，共 12 张', color: 'blue', loading: true },
    { title: '03-13 18:02', content: '拍摄排期更新，新增产品静物场景', color: 'green' },
    { title: '03-13 10:45', content: '外景勘景完成，场地尾款待确认', color: 'gray' },
    {
      title: '03-12 16:30',
      content: '客户新增 3 张场景图需求',
      color: 'red',
      icon: <ExclamationCircleOutlined />,
    },
  ]);
  const panel = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 20,
    borderRadius: 16,
    background: token.colorBgContainer,
    border: `1px solid ${token.colorBorderSecondary}`,
    color: token.colorText,
    boxSizing: 'border-box',
  };
  return (
    <div style={panel}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
        <span style={{ fontWeight: 600, marginRight: 'auto' }}>交付动态</span>
        <span style={{ fontSize: 13, color: token.colorTextSecondary }}>倒序</span>
        <Switch size="small" checked={reverse} onChange={setReverse} />
        <Button
          size="small"
          icon={<PlusOutlined />}
          onClick={() =>
            setItems([
              { title: dayjs().format('MM-DD HH:mm'), content: '追加了一条项目记录', color: 'blue' },
              ...items,
            ])
          }
        >
          追加
        </Button>
      </div>
      <div style={{ maxHeight: 300, overflowY: 'auto', overscrollBehavior: 'contain' }}>
        <Timeline items={items} reverse={reverse} />
      </div>
    </div>
  );
}

export function TreeDemo() {
  const { token } = theme.useToken();
  const [query, setQuery] = useState('');
  const [checked, setChecked] = useState(['wedding']);
  const [expanded, setExpanded] = useState(['root', 'spring']);
  const treeData = [
    {
      key: 'root',
      title: '素材库',
      icon: <FolderOutlined />,
      children: [
        {
          key: 'spring',
          title: '2026 春',
          icon: <FolderOutlined />,
          children: [
            {
              key: 'wedding',
              title: '婚礼跟拍',
              icon: <FolderOutlined />,
              children: [
                { key: 'raw', title: 'RAW 原片（86 张）', icon: <FileImageOutlined /> },
                { key: 'jpg', title: 'JPEG 导出（40 张）', icon: <FileImageOutlined /> },
              ],
            },
            { key: 'product', title: '产品图（72 张）', icon: <FileImageOutlined /> },
          ],
        },
      ],
    },
  ];
  const filter = (nodes) =>
    nodes.flatMap((node) => {
      const children = node.children ? filter(node.children) : undefined;
      return node.title.includes(query) || children?.length ? [{ ...node, children }] : [];
    });
  const data = query ? filter(treeData) : treeData;
  const panel = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 20,
    borderRadius: 16,
    background: token.colorBgContainer,
    border: `1px solid ${token.colorBorderSecondary}`,
    color: token.colorText,
    boxSizing: 'border-box',
  };
  return (
    <div style={panel}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
        <span style={{ fontWeight: 600, marginRight: 'auto' }}>素材目录 · 已选 {checked.length}</span>
        <Input
          size="small"
          allowClear
          prefix={<SearchOutlined />}
          placeholder="搜索目录"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          style={{ width: 180 }}
        />
        <Button
          size="small"
          onClick={() => setChecked(checked.length ? [] : ['raw', 'jpg', 'product', 'wedding'])}
        >
          {checked.length ? '清空勾选' : '全选'}
        </Button>
      </div>
      <div
        style={{
          maxHeight: 280,
          overflowY: 'auto',
          overscrollBehavior: 'contain',
          padding: 8,
          border: `1px solid ${token.colorBorderSecondary}`,
          borderRadius: 10,
        }}
      >
        <Tree
          treeData={data}
          showIcon
          showLine={{ showLeafIcon: false }}
          blockNode
          checkable
          checkedKeys={checked}
          onCheck={(keys) => setChecked(keys)}
          expandedKeys={expanded}
          onExpand={setExpanded}
        />
      </div>
    </div>
  );
}
