import { useState } from 'react';
import {
  Alert, Badge, Button, Card, Drawer, Dropdown, Form, Input, Menu, Modal,
  Pagination, Popover, Segmented, Select, Slider, Switch, Table, Tabs, Tag,
  Tooltip, message, notification,
} from 'antd';
import {
  AppstoreOutlined, BellOutlined, DeleteOutlined, DownOutlined,
  HomeOutlined, PictureOutlined, SettingOutlined,
} from '@ant-design/icons';
import { LiquidGlassProvider } from '../../src/index.ts';

const rows = Array.from({ length: 12 }, (_, i) => ({
  key: i,
  name: `照片 DSC0${7024 + i}.ARW`,
  size: `${(18 + i * 1.7).toFixed(1)} MB`,
  status: ['已完成', '处理中', '排队中'][i % 3],
}));

const code = `import { LiquidGlassProvider } from 'antd-liquid-glass';
import 'antd-liquid-glass/glass.css';

export default function App() {
  return (
    <LiquidGlassProvider appearance="light" variant="regular" tint={0.55}>
      {/* 你的页面：玻璃只上控件/导航/浮层，内容区保持标准材质 */}
    </LiquidGlassProvider>
  );
}`;

export default function App() {
  const [appearance, setAppearance] = useState('light');
  const [variant, setVariant] = useState('regular');
  const [tint, setTint] = useState(55);
  const [reduce, setReduce] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const dark = appearance === 'dark';

  return (
    <LiquidGlassProvider
      appearance={appearance}
      variant={variant}
      tint={tint / 100}
      reduceTransparency={reduce}
    >
      <div className={`bg${dark ? ' dark' : ''}`}>
        <div className="wrap">
          <header className="hero">
            <h1>Ant Design × iOS 27 Liquid Glass（液态玻璃）</h1>
            <p>
              基于 Apple（苹果）官方材质指南的主题层二次开发：控件与导航浮在内容上方，
              常规版模糊背景并调整明度，清透版高度半透明；玻璃滑杆从极清透到完全着色，
              与 iOS 27 设置里的滑杆对应。内容区保持标准材质，不全屏玻璃化。
            </p>
          </header>

          <section className="controls lg-glass">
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
            <div className="group" style={{ flex: '1 1 260px' }}>
              <span className="label">玻璃滑杆</span>
              <span className="label">极清透</span>
              <Slider value={tint} onChange={setTint} style={{ flex: 1 }} />
              <span className="label">完全着色</span>
            </div>
            <div className="group">
              <span className="label">降低透明度</span>
              <Switch checked={reduce} onChange={setReduce} />
            </div>
          </section>

          <section className="dialog-demo">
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
          </section>

          <div className="grid">
            <Card title="按钮与标签">
              <div className="row">
                <Button type="primary">主要按钮</Button>
                <Button>默认按钮</Button>
                <Button danger>危险按钮</Button>
                <Button type="text">文字按钮</Button>
                <Badge count={5}><Button shape="circle" icon={<BellOutlined />} /></Badge>
              </div>
              <div className="row" style={{ marginTop: 14 }}>
                <Tag color="blue">调色</Tag><Tag color="green">已完成</Tag>
                <Tag color="orange">处理中</Tag><Tag>裁剪</Tag><Tag>风格</Tag>
              </div>
              <div className="row" style={{ marginTop: 14 }}>
                <Dropdown menu={{ items: [{ key: '1', label: '导出' }, { key: '2', label: '分享' }, { key: '3', label: '删除', danger: true }] }}>
                  <Button>更多操作 <DownOutlined /></Button>
                </Dropdown>
                <Popover title="气泡卡片" content="浮层使用常规版玻璃，保证文字可读。">
                  <Button>气泡</Button>
                </Popover>
                <Tooltip title="工具提示也是玻璃浮层"><Button>提示</Button></Tooltip>
              </div>
            </Card>

            <Card title="表单控件">
              <Form layout="vertical">
                <Form.Item label="照片名称"><Input placeholder="DSC07024.ARW" /></Form.Item>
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
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <span>自动保存草稿</span><Switch defaultChecked />
                </div>
                <div className="row" style={{ justifyContent: 'space-between', marginTop: 10 }}>
                  <span>锐化强度</span>
                  <Slider defaultValue={40} style={{ width: 180 }} />
                </div>
              </Form>
            </Card>

            <Card title="导航">
              <Menu
                mode="inline"
                defaultSelectedKeys={['home']}
                items={[
                  { key: 'home', icon: <HomeOutlined />, label: '图库' },
                  { key: 'apps', icon: <AppstoreOutlined />, label: '编辑队列' },
                  { key: 'set', icon: <SettingOutlined />, label: '设置' },
                ]}
              />
              <Tabs
                style={{ marginTop: 8 }}
                items={[
                  { key: '1', label: '全部', children: '全部照片' },
                  { key: '2', label: '收藏', children: '收藏照片' },
                  { key: '3', label: '最近编辑', children: '最近编辑的照片' },
                ]}
              />
            </Card>

            <Card title="反馈与浮层">
              <Alert type="info" showIcon message="草稿已自动保存到本地" style={{ marginBottom: 12 }} />
              <Alert type="warning" showIcon message="队列中有照片尚未导出" style={{ marginBottom: 14 }} />
              <div className="row">
                <Button type="primary" onClick={() => setModalOpen(true)}>打开弹窗</Button>
                <Button onClick={() => setDrawerOpen(true)}>打开抽屉</Button>
                <Button onClick={() => message.success('已加入编辑队列')}>轻提示</Button>
                <Button onClick={() => notification.open({ message: '导出完成', description: 'DSC07024.jpg 已保存。' })}>
                  通知
                </Button>
              </div>
            </Card>
          </div>

          <Card title="表格（内容层：标准材质）">
            <Table
              size="middle"
              pagination={false}
              dataSource={rows}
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
            <div className="row" style={{ justifyContent: 'flex-end', marginTop: 14 }}>
              <Pagination total={120} defaultPageSize={12} showSizeChanger={false} />
            </div>
          </Card>

          <Card title="安装与使用">
            <pre className="code">{code}</pre>
          </Card>

          <footer className="hero">
            <p>
              非 Apple（苹果）或 Ant Design 官方出品；网页端 backdrop-filter（背景模糊滤镜）
              只是近似实现，无真折射透镜效果。大面积玻璃会增加合成开销，低端设备请开启降低透明度。
            </p>
          </footer>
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
