import { LiquidGlassTour } from '../../src';
import { Fragment, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Avatar,
  Button,
  Card,
  Checkbox,
  Divider,
  Drawer,
  Empty,
  Flex,
  Input,
  Modal,
  Popconfirm,
  Popover,
  Progress,
  Radio,
  Result,
  Segmented,
  Skeleton,
  Space,
  Spin,
  Switch,
  Tag,
  Tooltip,
  Typography,
  message,
  notification,
} from 'antd';
import {
  DeleteOutlined,
  DownloadOutlined,
  PictureOutlined,
  QuestionCircleOutlined,
  ReloadOutlined,
  SearchOutlined,
  ShareAltOutlined,
} from '@ant-design/icons';

export function AlertDemo() {
  const { Text } = Typography;
  const [variant, setVariant] = useState('outlined');
  const [bannerOpen, setBannerOpen] = useState(true);
  const [closed, setClosed] = useState([]);
  const [note, setNote] = useState('暂无操作');
  const alerts = [
    {
      key: 'quota',
      type: 'warning',
      title: '项目空间即将用尽',
      description: '剩余 2.8 GB，清理缓存可释放约 8 GB。',
    },
    { key: 'sync', type: 'error', title: '3 个素材同步失败', description: '网络恢复后会自动续传。' },
    {
      key: 'backup',
      type: 'success',
      title: '每日备份完成',
      description: '128 张原片已备份到工作室 NAS。',
    },
  ];
  const visible = alerts.filter((item) => !closed.includes(item.key));
  return (
    <Card style={{ maxWidth: 740, margin: '0 auto', maxHeight: 560, overflowY: 'auto' }}>
      <Flex justify="space-between" align="center" gap={12} wrap style={{ marginBottom: 12 }}>
        <Segmented
          aria-label="提醒样式"
          size="small"
          value={variant}
          onChange={setVariant}
          options={[
            { label: '描边', value: 'outlined' },
            { label: '浅底', value: 'filled' },
          ]}
        />
        <Button
          size="small"
          onClick={() => {
            setClosed([]);
            setBannerOpen(true);
            setNote('已恢复全部提醒');
          }}
        >
          恢复提醒
        </Button>
      </Flex>
      <div style={{ maxHeight: 320, overflow: 'auto', display: 'grid', gap: 10 }}>
        {bannerOpen && (
          <Alert
            banner
            type="info"
            showIcon
            title="今晚 22:00 存储维护，导出任务将自动排队。"
            closable={{
              onClose: () => {
                setBannerOpen(false);
                setNote('已关闭维护通知');
              },
            }}
          />
        )}
        {visible.map((item) => (
          <Alert
            key={item.key}
            type={item.type}
            variant={variant}
            showIcon
            title={item.title}
            description={item.description}
            action={
              <Button size="small" type="text" onClick={() => setNote(`正在查看：${item.title}`)}>
                查看
              </Button>
            }
            closable={{
              onClose: () => {
                setClosed((prev) => [...prev, item.key]);
                setNote(`已忽略：${item.title}`);
              },
            }}
          />
        ))}
        {visible.length === 0 && (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="全部提醒已处理" />
        )}
      </div>
      <Text type="secondary" style={{ display: 'block', marginTop: 10 }}>
        最近操作：{note}
      </Text>
    </Card>
  );
}

export function DrawerDemo() {
  const { Text } = Typography;
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const opener = useRef(null);
  const committed = useRef({ preset: 'web', sync: true });
  const [preset, setPreset] = useState('web');
  const [sync, setSync] = useState(true);
  const [saved, setSaved] = useState('尚未保存');
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const dismiss = () => {
    clearTimeout(timer.current);
    setSaving(false);
    setLoading(false);
    setOpen(false);
  };
  const openDrawer = () => {
    setPreset(committed.current.preset);
    setSync(committed.current.sync);
    clearTimeout(timer.current);
    setOpen(true);
    setLoading(true);
    timer.current = setTimeout(() => setLoading(false), 600);
  };
  const save = () => {
    setSaving(true);
    timer.current = setTimeout(() => {
      setSaving(false);
      setOpen(false);
      committed.current = { preset, sync };
      setSaved(`已保存于 ${new Date().toLocaleTimeString('zh-CN', { hour12: false })}`);
    }, 700);
  };
  return (
    <Card style={{ maxWidth: 740, margin: '0 auto', maxHeight: 560, overflowY: 'auto' }}>
      <Flex justify="space-between" align="center" gap={12} wrap>
        <div>
          <Text strong>导出与同步</Text>
          <br />
          <Text type="secondary">调整「2026 春季外拍」的交付预设。</Text>
        </div>
        <Button ref={opener} type="primary" onClick={openDrawer}>
          打开设置
        </Button>
      </Flex>
      <Text type="secondary" style={{ display: 'block', marginTop: 12 }}>
        {saved}
      </Text>
      <Drawer
        title="导出与同步设置"
        open={open}
        onClose={dismiss}
        afterOpenChange={(visible) => {
          if (!visible && document.activeElement === document.body) {
            opener.current?.focus({ preventScroll: true });
          }
        }}
        size="min(420px, 92vw)"
        loading={loading}
        destroyOnHidden
        extra={<Tag>草稿</Tag>}
        footer={
          <Flex justify="flex-end" gap={8}>
            <Button onClick={dismiss}>取消</Button>
            <Button type="primary" disabled={loading} loading={saving} onClick={save}>
              保存设置
            </Button>
          </Flex>
        }
      >
        <div style={{ maxHeight: 360, overflow: 'auto', display: 'grid', gap: 16 }}>
          <div>
            <Text strong>导出预设</Text>
            <Segmented
              aria-label="导出预设"
              block
              value={preset}
              disabled={saving}
              onChange={setPreset}
              style={{ marginTop: 8 }}
              options={[
                { label: 'Web 1080', value: 'web' },
                { label: '打印 300dpi', value: 'print' },
              ]}
            />
          </div>
          <Flex justify="space-between" align="center" gap={12}>
            <div>
              <Text>自动同步到 NAS</Text>
              <br />
              <Text type="secondary">保存后立即上传原片。</Text>
            </div>
            <Switch aria-label="保存后同步" checked={sync} disabled={saving} onChange={setSync} />
          </Flex>
        </div>
      </Drawer>
    </Card>
  );
}

export function ModalDemo() {
  const { Text } = Typography;
  const [modal, holder] = Modal.useModal();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [archive, setArchive] = useState(false);
  const defaultName = '春季外拍 · 交付副本';
  const [fileName, setFileName] = useState(defaultName);
  const [note, setNote] = useState('尚未导出');
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const submit = () => {
    if (saving) return;
    setSaving(true);
    timer.current = setTimeout(() => {
      setSaving(false);
      setOpen(false);
      setNote(`副本已创建 · ${archive ? '原项目已归档' : '保留原项目'}`);
    }, 800);
  };
  return (
    <Card style={{ maxWidth: 740, margin: '0 auto', maxHeight: 560, overflowY: 'auto' }}>
      {holder}
      <Space wrap>
        <Button type="primary" onClick={() => { setArchive(false); setFileName(defaultName); setOpen(true); }}>
          导出项目副本
        </Button>
        <Button
          danger
          onClick={() =>
            modal.confirm({
              title: '删除 3 个选中的素材？',
              content: '删除后 30 天内可在回收站恢复。',
              okText: '删除',
              okButtonProps: { danger: true },
              onOk: () =>
                new Promise((resolve) => setTimeout(resolve, 900)).then(() =>
                  setNote('已删除 3 个素材，可在回收站恢复'),
                ),
            })
          }
        >
          批量删除
        </Button>
      </Space>
      <Text type="secondary" style={{ display: 'block', marginTop: 12 }}>
        {note}
      </Text>
      <Modal
        open={open}
        title="导出项目副本"
        width={{ xs: '92%', sm: 520 }}
        centered
        forceRender
        okButtonProps={{ loading: saving }}
        okText="开始导出"
        cancelText="取消"
        onOk={submit}
        onCancel={() => {
          clearTimeout(timer.current);
          setSaving(false);
          setOpen(false);
        }}
        footer={(_, { OkBtn, CancelBtn }) => (
          <Flex justify="space-between" align="center" gap={12} wrap>
            <Checkbox disabled={saving} checked={archive} onChange={(event) => setArchive(event.target.checked)}>
              导出后归档原项目
            </Checkbox>
            <Space>
              <CancelBtn />
              <OkBtn />
            </Space>
          </Flex>
        )}
      >
        <Text type="secondary">副本包含 48 张修图稿与 6 个工程文件，预计占用 2.4 GB。</Text>
        <Input
          aria-label="副本名称"
          style={{ marginTop: 16 }}
          value={fileName}
          onChange={(event) => setFileName(event.target.value)}
        />
      </Modal>
    </Card>
  );
}

export function PopconfirmDemo() {
  const { Text } = Typography;
  const [items, setItems] = useState([
    { key: 'a', name: 'DSC_7024.ARW', size: '18.2 MB' },
    { key: 'b', name: 'DSC_7028.ARW', size: '21.6 MB' },
    { key: 'c', name: 'DSC_7031.ARW', size: '16.8 MB' },
  ]);
  const [note, setNote] = useState('暂无操作');
  const remove = (item) =>
    new Promise((resolve) => {
      setTimeout(() => {
        setItems((prev) => prev.filter((row) => row.key !== item.key));
        setNote(`已删除 ${item.name}，可在回收站恢复`);
        resolve();
      }, 600);
    });
  return (
    <Card style={{ maxWidth: 740, margin: '0 auto', maxHeight: 560, overflowY: 'auto' }}>
      <Flex justify="space-between" align="center" gap={12} wrap>
        <Text type="secondary">删除后可在回收站恢复 30 天</Text>
        <Popconfirm
          title="移除全部素材？"
          description={`将 ${items.length} 个素材移入回收站，30 天内可恢复。`}
          okText="全部移除"
          cancelText="取消"
          okButtonProps={{ danger: true }}
          disabled={items.length === 0}
          onConfirm={() =>
            new Promise((resolve) =>
              setTimeout(() => {
                setItems([]);
                setNote('已将全部素材移入回收站');
                resolve();
              }, 700),
            )
          }
        >
          <Button danger disabled={items.length === 0}>
            移除全部
          </Button>
        </Popconfirm>
      </Flex>
      <div style={{ maxHeight: 300, overflow: 'auto', marginTop: 12 }}>
        {items.map((item) => (
          <Flex
            key={item.key}
            justify="space-between"
            align="center"
            gap={12}
            style={{ padding: '10px 0' }}
          >
            <div>
              <Text strong>{item.name}</Text>
              <br />
              <Text type="secondary">{item.size}</Text>
            </div>
            <Popconfirm
              title={`删除 ${item.name}？`}
              description="文件会移入回收站，30 天后自动清除。"
              okText="删除"
              okButtonProps={{ danger: true }}
              onConfirm={() => remove(item)}
              onCancel={() => setNote(`已取消删除 ${item.name}`)}
            >
              <Button aria-label={`删除 ${item.name}`} size="small" danger type="text" icon={<DeleteOutlined />}>
                删除
              </Button>
            </Popconfirm>
          </Flex>
        ))}
        {items.length === 0 && <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="没有待移除的素材" />}
      </div>
      <Text type="secondary" style={{ display: 'block', marginTop: 10 }}>
        {note}
      </Text>
    </Card>
  );
}

export function PopoverDemo() {
  const { Text } = Typography;
  const [open, setOpen] = useState(false);
  const [sort, setSort] = useState('time');
  const [draft, setDraft] = useState('time');
  const [note, setNote] = useState('按拍摄时间倒序');
  const rows = [
    { name: 'DSC_7024.ARW', time: '09:12', size: 18.2 },
    { name: 'DSC_7028.ARW', time: '10:47', size: 21.6 },
    { name: 'DSC_7031.ARW', time: '11:05', size: 16.8 },
  ];
  const sorted = [...rows].sort((a, b) =>
    sort === 'time'
      ? b.time.localeCompare(a.time)
      : sort === 'name'
        ? a.name.localeCompare(b.name)
        : b.size - a.size,
  );
  const content = (
    <Space direction="vertical" size={12} style={{ width: 230 }}>
      <Radio.Group
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        options={[
          { label: '按时间', value: 'time' },
          { label: '按名称', value: 'name' },
          { label: '按大小', value: 'size' },
        ]}
      />
      <Flex justify="flex-end" gap={8}>
        <Button
          size="small"
          onClick={() => {
            setDraft('time');
            setSort('time');
            setNote('已恢复默认排序');
            setOpen(false);
          }}
        >
          恢复默认
        </Button>
        <Button
          size="small"
          type="primary"
          onClick={() => {
            setSort(draft);
            setNote(
              draft === 'time' ? '按拍摄时间倒序' : draft === 'name' ? '按文件名排序' : '按文件大小排序',
            );
            setOpen(false);
          }}
        >
          应用
        </Button>
      </Flex>
    </Space>
  );
  return (
    <Card style={{ maxWidth: 740, margin: '0 auto', maxHeight: 560, overflowY: 'auto' }}>
      <Flex justify="space-between" align="center" gap={12} wrap>
        <Text strong>素材列表</Text>
        <Popover
          title="整理方式"
          content={content}
          trigger={['hover', 'click']}
          open={open}
          onOpenChange={(next) => {
            if (next) setDraft(sort);
            setOpen(next);
          }}
          placement="bottomRight"
          arrow={{ pointAtCenter: true }}
        >
          <Button aria-label="整理" aria-expanded={open}>整理</Button>
        </Popover>
      </Flex>
      <Space direction="vertical" size={6} style={{ width: '100%', marginTop: 12 }}>
        {sorted.map((row) => (
          <Flex key={row.name} justify="space-between" gap={12}>
            <Text>{row.name}</Text>
            <Text type="secondary">
              {row.time} · {row.size} MB
            </Text>
          </Flex>
        ))}
      </Space>
      <Text type="secondary" style={{ display: 'block', marginTop: 12 }}>
        当前排序：{note}
      </Text>
    </Card>
  );
}

export function ProgressDemo() {
  const { Text } = Typography;
  const [percent, setPercent] = useState(28);
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState('normal');
  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(
      () => setPercent((value) => Math.min(100, value + 6)),
      480,
    );
    return () => clearInterval(timer);
  }, [running]);
  useEffect(() => {
    if (percent >= 100) {
      setRunning(false);
      setStatus((value) => (value === 'exception' ? value : 'success'));
    }
  }, [percent]);
  const progressStatus =
    status === 'exception' ? 'exception' : percent >= 100 ? 'success' : running ? 'active' : 'normal';
  return (
    <Card style={{ maxWidth: 740, margin: '0 auto', maxHeight: 560, overflowY: 'auto' }}>
      <Flex justify="space-between" align="center" gap={12} wrap>
        <Text strong>批量导出 · 48 张照片</Text>
        <Tag>
          {percent >= 100 ? '已完成' : status === 'exception' ? '已中断' : running ? '导出中' : '已暂停'}
        </Tag>
      </Flex>
      <Flex align="center" wrap gap={20} style={{ marginBlock: 18 }}>
        <Progress type="circle" size={88} percent={percent} status={progressStatus} />
        <Flex vertical gap={8} style={{ flex: '1 1 200px', minWidth: 0 }}>
          <Text role="status" type="secondary" style={{ fontVariantNumeric: 'tabular-nums' }}>
            已导出 {Math.floor(48 * percent / 100)} / 48 张
          </Text>
          <Progress percent={percent} status={progressStatus} size={{ height: 6 }} showInfo={false} />
          <Progress
            percent={percent}
            status={progressStatus}
            steps={10}
            style={{ width: '100%' }}
            styles={{ body: { width: '100%', gap: 4 }, track: { flex: 1, borderRadius: 2 } }}
            strokeLinecap="butt"
            showInfo={false}
          />
        </Flex>
      </Flex>
      <Space wrap>
        <Button
          type="primary"
          onClick={() => {
            setStatus('normal');
            setRunning(true);
          }}
          disabled={running || percent >= 100}
        >
          开始导出
        </Button>
        <Button onClick={() => setRunning(false)} disabled={!running}>
          暂停
        </Button>
        <Button
          danger
          onClick={() => {
            setRunning(false);
            setStatus('exception');
          }}
        >
          模拟失败
        </Button>
        <Button
          onClick={() => {
            setRunning(false);
            setPercent(0);
            setStatus('normal');
          }}
        >
          重置
        </Button>
      </Space>
    </Card>
  );
}

export function ResultDemo() {
  const { Text } = Typography;
  const [status, setStatus] = useState('success');
  const [retrying, setRetrying] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const retry = () => {
    setRetrying(true);
    timer.current = setTimeout(() => {
      setRetrying(false);
      setStatus('success');
      setAttempts((value) => value + 1);
    }, 900);
  };
  const copy = {
    success: { title: '导出完成', subTitle: '24 个素材已写入「交付 / 2026 春季」。' },
    404: { title: '找不到这个项目', subTitle: '链接可能已失效，或项目已被归档。' },
    500: { title: '服务暂时不可用', subTitle: '导出队列未启动，请稍后重试。' },
  }[status];
  return (
    <Card style={{ maxWidth: 740, margin: '0 auto', maxHeight: 560, overflowY: 'auto' }}>
      <Segmented
        aria-label="结果状态"
        value={status}
        onChange={setStatus}
        style={{ marginBottom: 8 }}
        options={[
          { label: '导出成功', value: 'success' },
          { label: '找不到项目', value: '404' },
          { label: '服务异常', value: '500' },
        ]}
      />
      <Result
        status={status}
        title={copy.title}
        subTitle={copy.subTitle}
        extra={
          <Button type="primary" loading={retrying} onClick={retry}>
            {status === 'success' ? '再导出一次' : '重新尝试'}
          </Button>
        }
      >
        <Text type="secondary">
          {status === 'success'
            ? `已写入 24 个文件 · 第 ${attempts + 1} 次导出`
            : `错误码 ${status} · 可联系管理员查看服务日志`}
        </Text>
      </Result>
    </Card>
  );
}

export function SkeletonDemo() {
  const { Text, Paragraph } = Typography;
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(true);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const reload = () => {
    clearTimeout(timer.current);
    setLoading(true);
    timer.current = setTimeout(() => setLoading(false), 1000);
  };
  return (
    <Card style={{ maxWidth: 740, margin: '0 auto', maxHeight: 560, overflowY: 'auto' }}>
      <Flex justify="space-between" align="center" gap={12} wrap>
        <Space>
          <Switch aria-label="显示加载状态" checked={loading} onChange={(next) => { clearTimeout(timer.current); setLoading(next); }} />
          <Text>显示骨架屏</Text>
        </Space>
        <Space wrap>
          <Switch aria-label="骨架呼吸动画" checked={active} onChange={setActive} />
          <Text type="secondary">呼吸动画</Text>
          <Button size="small" icon={<ReloadOutlined />} onClick={reload}>
            重新加载
          </Button>
        </Space>
      </Flex>
      <Divider />
      <div style={{ minHeight: 162 }} aria-busy={loading}>
        <Skeleton
          loading={loading}
          active={active}
          avatar
          title={{ width: '38%' }}
          paragraph={{ rows: 3, width: ['100%', '94%', '68%'] }}
        >
          <Flex gap={12} align="flex-start">
            <Avatar size={44}>林</Avatar>
            <div>
              <Text strong>春日外拍 · 选片清单</Text>
              <div style={{ margin: '6px 0' }}>
                <Tag>RAW</Tag>
                <Tag>48 张</Tag>
              </div>
              <Paragraph type="secondary" style={{ marginBottom: 0 }}>
                已按拍摄时间整理，待审片后导出交付。
              </Paragraph>
            </div>
          </Flex>
        </Skeleton>
      </div>
      <Flex gap={12} wrap align="center" style={{ marginTop: 20 }}>
        <Skeleton.Button active size="small" style={{ width: 92 }} />
        <Skeleton.Input active size="small" style={{ width: 120 }} />
        <Skeleton.Avatar active size="small" />
        <Skeleton.Image active style={{ width: 88, height: 56 }} />
        <Skeleton.Node active style={{ width: 96, height: 56 }}>
          <PictureOutlined style={{ fontSize: 20 }} />
        </Skeleton.Node>
      </Flex>
    </Card>
  );
}

export function SpinDemo() {
  const { Text } = Typography;
  const [spinning, setSpinning] = useState(true);
  const [syncedAt, setSyncedAt] = useState('');
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const sync = () => {
    clearTimeout(timer.current);
    setSpinning(true);
    timer.current = setTimeout(() => {
      setSpinning(false);
      setSyncedAt(new Date().toLocaleTimeString('zh-CN', { hour12: false }));
    }, 2000);
  };
  return (
    <Card style={{ maxWidth: 740, margin: '0 auto', maxHeight: 560, overflowY: 'auto' }}>
      <Spin spinning={spinning} percent="auto" delay={200} description="正在同步 128 张原片…">
        <div aria-busy={spinning} style={{ padding: 16 }}>
          <Flex justify="space-between" align="center" gap={8} wrap>
            <Text strong>工作室 NAS</Text>
            <Tag role="status">{spinning ? '同步中' : '空闲'}</Tag>
          </Flex>
          <Divider style={{ margin: '12px 0' }} />
          <Text type="secondary">{syncedAt ? `上次完成于 ${syncedAt}` : '等待首次同步完成'}</Text>
        </div>
      </Spin>
      <Flex className="lg-sync-actions" gap={8} wrap align="center" style={{ marginTop: 16 }}>
        <Button type="primary" onClick={sync} disabled={spinning}>
          立即同步
        </Button>
        <Button onClick={() => {
          clearTimeout(timer.current);
          setSpinning(false);
        }} disabled={!spinning}>
          停止
        </Button>
        <Spin size="small" />
        <Text type="secondary">局部加载</Text>
      </Flex>
    </Card>
  );
}

export function TooltipDemo() {
  const { Text } = Typography;
  const [placement, setPlacement] = useState('top');
  const [pinned, setPinned] = useState(false);
  const shortcut = useRef(null);
  const dismissShortcut = () => {
    setPinned(false);
    shortcut.current?.focus({ preventScroll: true });
  };
  const [note, setNote] = useState('悬停或聚焦图标查看提示');
  const actions = [
    { key: 'download', icon: <DownloadOutlined />, label: '下载原片' },
    { key: 'share', icon: <ShareAltOutlined />, label: '复制分享链接' },
    { key: 'delete', icon: <DeleteOutlined />, label: '移到回收站' },
  ];
  return (
    <Card style={{ maxWidth: 740, margin: '0 auto', maxHeight: 560, overflowY: 'auto' }}>
      <Flex justify="space-between" align="center" gap={12} wrap>
        <Space>
          <Text type="secondary">气泡方向</Text>
          <Segmented
            aria-label="工具提示位置"
            size="small"
            value={placement}
            onChange={setPlacement}
            options={['top', 'right', 'bottom', 'left']}
          />
        </Space>
        <Tooltip
          trigger="click"
          open={pinned}
          onOpenChange={setPinned}
          title={
            <Space direction="vertical" size={2}>
              <Text>按 ⌘ K 打开命令面板</Text>
              <Button size="small" onClick={dismissShortcut}>
                知道了
              </Button>
            </Space>
          }
        >
          <Button ref={shortcut} aria-expanded={pinned} size="small" icon={<QuestionCircleOutlined />}>
            快捷键
          </Button>
        </Tooltip>
      </Flex>
      <Space style={{ marginTop: 20 }} wrap>
        {actions.map((item) => (
          <Tooltip
            key={item.key}
            title={item.label}
            trigger={['hover', 'focus']}
            placement={placement}
            arrow={{ pointAtCenter: true }}
            mouseEnterDelay={0.1}
          >
            <Button
              icon={item.icon}
              onClick={() => setNote(`已触发：${item.label}`)}
              aria-label={item.label}
            />
          </Tooltip>
        ))}
        <Tooltip title="需要管理员权限">
          <span>
            <Button disabled>管理成员</Button>
          </span>
        </Tooltip>
      </Space>
      <Text type="secondary" style={{ display: 'block', marginTop: 16 }}>
        {note}
      </Text>
    </Card>
  );
}

export function TourDemo() {
  const { Text, Paragraph } = Typography;
  const startRef = useRef(null);
  const searchRef = useRef(null);
  const filterRef = useRef(null);
  const exportRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(0);
  const [finished, setFinished] = useState(false);
  const [exported, setExported] = useState(false);
  const steps = [
    {
      title: '先找到素材',
      description: '输入文件名或拍摄日期，支持关键词与标签组合。',
      target: () => searchRef.current,
      placement: 'bottom',
    },
    {
      title: '按状态筛选',
      description: '只看未导出或待审片的素材，减少来回切换。',
      target: () => filterRef.current,
      placement: 'bottom',
    },
    {
      title: '完成本次导出',
      description: '确认选片后导出，会自动套用上次的预设。',
      target: () => exportRef.current,
      placement: 'top',
    },
  ];
  return (
    <Card style={{ maxWidth: 740, margin: '0 auto', maxHeight: 560, overflowY: 'auto' }}>
      <Flex justify="space-between" align="center" gap={12} wrap>
        <Text strong>素材库</Text>
        <Button
          ref={startRef}
          type="primary"
          onClick={() => {
            setCurrent(0);
            setExported(false);
            setFinished(false);
            setOpen(true);
          }}
        >
          开始导览
        </Button>
      </Flex>
      <Space wrap style={{ marginTop: 16 }}>
        <div ref={searchRef}>
          <Input aria-label="搜索导览素材" prefix={<SearchOutlined />} placeholder="搜索素材" style={{ width: 190 }} />
        </div>
        <div ref={filterRef}>
          <Segmented aria-label="素材状态" options={['全部', '未导出', '待审片']} />
        </div>
        <div ref={exportRef}>
          <Button onClick={() => setExported(true)} disabled={exported}>
            {exported ? '已加入导出队列' : '导出选中'}
          </Button>
        </div>
      </Space>
      <Paragraph type="secondary" style={{ marginTop: 16, marginBottom: 0 }}>
        {finished
          ? '导览已完成，可以从搜索框开始整理素材。'
          : '点击「开始导览」，三步了解素材库的基本操作。'}
      </Paragraph>
      <LiquidGlassTour
        open={open}
        current={current}
        onChange={setCurrent}
        steps={steps}
        type="primary"
        indicatorsRender={(value, total) => (
          <Text type="secondary">
            {value + 1} / {total}
          </Text>
        )}
        onClose={() => {
          setOpen(false);
          startRef.current?.focus({ preventScroll: true });
          setFinished(false);
        }}
        onFinish={() => {
          setOpen(false);
          setFinished(true);
        }}
      />
    </Card>
  );
}

export function MessageDemo() {
  const { Text } = Typography;
  const [api, holder] = message.useMessage({ top: 88, maxCount: 3 });
  const [queue, setQueue] = useState(0);
  const [count, setCount] = useState(12);
  const [last, setLast] = useState('尚未触发提示');
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const archiveTrigger = useRef(null);
  const archive = () => {
    setCount((value) => value + 1);
    setLast('已归档 1 个素材');
    api.open({
      key: 'archive',
      type: 'success',
      duration: 5,
      content: (
        <span>
          已归档 1 个素材
          <Button
            type="link"
            size="small"
            onClick={() => {
              setCount((value) => Math.max(0, value - 1));
              setLast('已撤销归档');
              api.destroy('archive');
              archiveTrigger.current?.focus({ preventScroll: true });
            }}
          >
            撤销
          </Button>
        </span>
      ),
    });
  };
  const pack = () => {
    clearTimeout(timer.current);
    setLast('正在打包');
    api.open({ key: 'pack', type: 'loading', content: '正在打包交付文件…', duration: 0 });
    timer.current = setTimeout(() => {
      api.open({ key: 'pack', type: 'success', content: '打包完成，已开始下载', duration: 2.5 });
      setLast('打包完成');
    }, 1200);
  };
  return (
    <Card style={{ maxWidth: 740, margin: '0 auto', maxHeight: 560, overflowY: 'auto' }}>
      <Fragment key={queue}>{holder}</Fragment>
      <Space wrap>
        <Button ref={archiveTrigger} type="primary" onClick={archive}>
          归档素材
        </Button>
        <Button onClick={pack}>打包交付</Button>
        <Button onClick={() => api.warning('网络波动，请稍后重试')}>警告提示</Button>
        <Button onClick={() => {
          clearTimeout(timer.current);
          // Reset even pending exit animations when a webview is throttled.
          setQueue((value) => value + 1);
          setLast('已清除全部提示');
        }}>清除全部</Button>
      </Space>
      <Divider />
      <Text type="secondary">
        当前已归档 {count} 个素材 · 最近操作：{last}
      </Text>
    </Card>
  );
}

export function NotificationDemo() {
  const { Text } = Typography;
  const [api, holder] = notification.useNotification({ maxCount: 3, showProgress: true });
  const [placement, setPlacement] = useState('topRight');
  const [last, setLast] = useState('暂无通知');
  const syncTrigger = useRef(null);
  const postpone = () => {
    api.destroy('sync');
    setLast('已稍后处理同步提醒');
    syncTrigger.current?.focus({ preventScroll: true });
  };
  const notifyExport = () => {
    setLast('导出完成通知');
    api.open({
      key: 'export',
      type: 'success',
      title: '导出完成',
      description: '24 个素材已写入「交付 / 2026 春季」。',
      placement,
      duration: 6,
      showProgress: true,
      actions: (
        <Button
          size="small"
          onClick={() => {
            api.destroy('export');
            setLast('已打开导出结果');
          }}
        >
          查看结果
        </Button>
      ),
      closable: { onClose: () => setLast('已关闭导出通知') },
    });
  };
  const notifySync = () => {
    setLast('同步空间不足');
    api.open({
      type: 'warning',
      key: 'sync',
      title: '同步空间不足',
      description: '还剩 2.8 GB，清理 2024 年缓存后可继续。',
      placement,
      duration: 0,
      actions: (
        <Space>
          <Button
            size="small"
            onClick={() => {
              api.destroy('sync');
              setLast('已清理缓存');
            }}
          >
            清理缓存
          </Button>
          <Button size="small" type="text" onClick={postpone}>
            稍后
          </Button>
        </Space>
      ),
    });
  };
  return (
    <Card style={{ maxWidth: 740, margin: '0 auto', maxHeight: 560, overflowY: 'auto' }}>
      {holder}
      <Flex justify="space-between" align="center" gap={12} wrap>
        <Space>
          <Text type="secondary">弹出位置</Text>
          <Segmented
            aria-label="通知位置"
            size="small"
            value={placement}
            onChange={setPlacement}
            options={[
              { label: '右上', value: 'topRight' },
              { label: '右下', value: 'bottomRight' },
            ]}
          />
        </Space>
        <Space wrap>
          <Button type="primary" onClick={notifyExport}>
            导出完成
          </Button>
          <Button ref={syncTrigger} onClick={notifySync}>等待处理</Button>
          <Button onClick={() => api.destroy()}>全部关闭</Button>
        </Space>
      </Flex>
      <Text type="secondary" style={{ display: 'block', marginTop: 16 }}>
        <span role="status">最近通知：{last}</span>
      </Text>
    </Card>
  );
}
