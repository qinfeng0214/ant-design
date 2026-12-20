import { useEffect, useMemo, useState } from 'react';
import { Button, Input, Menu, Modal, Select, Table, Tag, theme } from 'antd';
import { AppstoreFilled, SearchOutlined, SettingOutlined, ShoppingOutlined, TagsOutlined, TeamOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';

const rand = (() => {
  let a = 20261220;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
})();
const pick = (list) => list[Math.floor(rand() * list.length)];
const NAMES = ['林清禾', '周牧', '陈亦舟', '沈知夏', '顾南辞', '苏晚', '江砚', '许星野', '秦朗', '简宁'];
const COMPANIES = ['潮汐设计', '青柚科技', '拾光文创', '北辰供应链', '云栖数据', '木棉生活'];
const CHANNELS = ['小程序', '官网', '门店', '企业采购'];
const TONE = { 待付款: 'gold', 待发货: 'blue', 已发货: 'cyan', 已完成: 'green', 已取消: 'default' };
const STATUS_POOL = ['待付款', '待付款', '待发货', '待发货', '待发货', '已发货', '已发货', '已发货', '已完成', '已完成', '已完成', '已完成', '已取消'];
const BASE = dayjs('2026-12-20T10:24:00');
const DATA = Array.from({ length: 10000 }, (_, i) => ({
  id: `SO${110000 - i}`,
  customer: pick(NAMES),
  company: pick(COMPANIES),
  channel: pick(CHANNELS),
  amount: (Math.floor(rand() * 380000) + 9900) / 100,
  status: pick(STATUS_POOL),
  updatedAt: BASE.subtract(i * 13 + Math.floor(rand() * 40), 'minute'),
}));
const NAV = [
  { key: 'work', icon: <AppstoreFilled />, label: '工作台' },
  { key: 'orders', icon: <ShoppingOutlined />, label: '订单管理' },
  { key: 'customers', icon: <TeamOutlined />, label: '客户' },
  { key: 'goods', icon: <TagsOutlined />, label: '商品' },
  { key: 'settings', icon: <SettingOutlined />, label: '设置' },
];
function useNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 760px)');
    const sync = () => setNarrow(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);
  return narrow;
}
export default function Admin() {
  const { token } = theme.useToken();
  const narrow = useNarrow();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [detail, showDetail] = useState(null);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState([]);
  const [removed, setRemoved] = useState(() => new Set());
  const [overrides, setOverrides] = useState({});
  const [tip, setTip] = useState('数据为确定性模拟，仅用于演示');
  const muted = { color: token.colorTextTertiary };
  const statusOf = (row) => overrides[row.id] || row.status;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DATA.filter((row) => {
      if (removed.has(row.id)) return false;
      if (status !== 'all' && (overrides[row.id] || row.status) !== status) return false;
      return !q || `${row.id}${row.customer}${row.company}`.toLowerCase().includes(q);
    });
  }, [query, status, removed, overrides]);
  const rows = filtered.slice((page - 1) * 10, page * 10);
  const count = selected.length;
  const reset = () => {
    setQuery('');
    setStatus('all');
    setPage(1);
    setTip('筛选条件已重置');
  };
  const ship = () => {
    setPage(1);
    setOverrides((prev) => Object.fromEntries([...Object.entries(prev), ...selected.map((id) => [id, '已发货'])]));
    setTip(`已将 ${count} 个订单标记为已发货`);
    setSelected([]);
  };
  const remove = () => {
    setRemoved((prev) => new Set([...prev, ...selected]));
    setTip(`已删除 ${count} 个订单，剩余 ${DATA.length - removed.size - count} 条`);
    setSelected([]);
    setPage(1);
  };

  const columns = [
    { title: '订单号', dataIndex: 'id', width: 100, render: (id) => <span style={{ fontFamily: token.fontFamilyCode, fontSize: 12 }}>{id}</span> },
    {
      title: '客户', dataIndex: 'customer', width: 112,
      render: (name, row) => (
        <div>
          <div>{name}</div>
          <div style={{ fontSize: 11, ...muted }}>{row.company}</div>
        </div>
      ),
    },
    { title: '渠道', dataIndex: 'channel', width: 64, render: (v) => <span style={{ color: token.colorTextSecondary }}>{v}</span> },
    {
      title: '金额', dataIndex: 'amount', width: 86, align: 'right',
      render: (v) => <span style={{ fontVariantNumeric: 'tabular-nums' }}>¥ {v.toFixed(2)}</span>,
    },
    {
      title: '状态', dataIndex: 'status', width: 74,
      render: (_, row) => (
        <Tag color={TONE[statusOf(row)]} style={{ margin: 0 }}>
          {statusOf(row)}
        </Tag>
      ),
    },
    { title: '更新时间', dataIndex: 'updatedAt', width: 94, render: (v) => <span style={{ fontSize: 12, ...muted }}>{v.format('MM-DD HH:mm')}</span> },
    {
      title: '操作', key: 'op', width: 48,
      render: (_, row) => (
        <Button type="link" size="small" style={{ padding: 0, fontSize: 12 }} onClick={() => showDetail(row)}>
          详情
        </Button>
      ),
    },
  ];

  return (
    <div
      style={{
        width: '100%', maxWidth: 860, height: 560, margin: '0 auto', display: 'flex', overflow: 'hidden',
        boxSizing: 'border-box', color: token.colorText, background: token.colorBgContainer,
        border: `1px solid ${token.colorBorderSecondary}`, borderRadius: token.borderRadiusLG,
        boxShadow: token.boxShadowTertiary, fontFamily: token.fontFamily,
      }}
    >
      {!narrow && (
        <aside
          style={{
            flex: '0 0 168px', display: 'flex', flexDirection: 'column', padding: '14px 10px 10px',
            background: token.colorFillQuaternary, borderRight: `1px solid ${token.colorBorderSecondary}`,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '0 8px 14px' }}>
            <div style={{ width: 26, height: 26, display: 'grid', placeItems: 'center', fontSize: 13, borderRadius: 8, color: token.colorBgContainer, background: token.colorText }}>
              <ShoppingOutlined />
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>云订单</div>
              <div style={{ fontSize: 11, ...muted }}>运营后台</div>
            </div>
          </div>
          <Menu mode="inline" selectedKeys={['orders']} items={NAV.map(item => ({ ...item, disabled: item.key !== 'orders' && item.key !== 'settings' }))} onClick={({key}) => { if (key === 'settings') location.hash = 'settings'; }} style={{ flex: 1, border: 0, background: 'transparent', fontSize: 13, overflow: 'hidden' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 8px 0', borderTop: `1px solid ${token.colorBorderSecondary}` }}>
            <div style={{ width: 24, height: 24, display: 'grid', placeItems: 'center', fontSize: 11, borderRadius: '50%', background: token.colorFillSecondary }}>林</div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 12 }}>林清禾</div>
              <div style={{ fontSize: 11, ...muted }}>运营管理员</div>
            </div>
          </div>
        </aside>
      )}

      <main style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', padding: '14px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Input
            size="small" allowClear placeholder="搜索订单号或客户" value={query}
            prefix={<SearchOutlined style={{ color: token.colorTextTertiary }} />}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            style={{ width: 196 }}
          />
          <Select
            size="small" value={status} style={{ width: 106 }}
            onChange={(v) => { setStatus(v); setPage(1); }}
            options={[{ value: 'all', label: '全部状态' }, ...Object.keys(TONE).map((v) => ({ value: v, label: v }))]}
          />
          <Button size="small" onClick={reset}>重置</Button>
          <span style={{ flex: 1, textAlign: 'right', fontSize: 11, ...muted }}>
            筛选结果 {filtered.length.toLocaleString('zh-CN')} 条
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4, margin: '8px 0', minHeight: 24 }}>
          <span style={{ marginRight: 4, fontSize: 12, color: token.colorTextSecondary }}>已选 <b>{count}</b> 项</span>
          <Button size="small" type="text" disabled={!count} onClick={ship}>批量发货</Button>
          <Button size="small" type="text" disabled={!count} onClick={() => { const ids = new Set(selected);
            const orders = DATA.filter(row => ids.has(row.id)).map(row => ({ ...row, status: statusOf(row) }));
            const link = document.createElement('a');
            link.href = URL.createObjectURL(new Blob([JSON.stringify(orders, null, 2)], { type: 'application/json' }));
            link.download = 'orders.json';
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 1000);
            setTip(`已导出 ${count} 个订单`); setSelected([]); }}>导出</Button>
          <Button size="small" type="text" danger disabled={!count} onClick={remove}>删除</Button>
          <span style={{ flex: 1, minWidth: 0, textAlign: 'right', fontSize: 11, ...muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{tip}</span>
        </div>

        <Table
          data-testid="admin-table" size="small" rowKey="id" columns={columns} dataSource={rows}
          rowSelection={{ selectedRowKeys: selected, onChange: setSelected, preserveSelectedRowKeys: true }}
          scroll={{ y: 350, x: 600 }}
          pagination={{
            current: page, pageSize: 10, total: filtered.length, onChange: setPage, showSizeChanger: false,
            showTotal: (t) => `共 ${t.toLocaleString('zh-CN')} 条`, style: { marginBottom: 0 },
          }}
        />
      <Modal title={detail?.id} open={!!detail} footer={null} onCancel={() => showDetail(null)}>
          {detail && <><p>{detail.company} · {detail.customer}</p><p>{detail.channel} · ¥{detail.amount.toFixed(2)} · {statusOf(detail)}</p><p>{detail.updatedAt.format('YYYY-MM-DD HH:mm')}</p></>}
        </Modal>
      </main>
    </div>
  );
}
