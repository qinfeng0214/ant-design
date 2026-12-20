import { memo, useCallback, useDeferredValue, useMemo, useState } from 'react';
import { Button, Input, Modal, Pagination, Select, Table } from 'antd';
import { DownloadOutlined, SearchOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import './admin.css';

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
const NAMES = [
  '林清禾',
  '周牧',
  '陈亦舟',
  '沈知夏',
  '顾南辞',
  '苏晚',
  '江砚',
  '许星野',
  '秦朗',
  '简宁',
];
const COMPANIES = ['潮汐设计', '青柚科技', '拾光文创', '北辰供应链', '云栖数据', '木棉生活'];
const CHANNELS = ['小程序', '官网', '门店', '企业采购'];
/** 状态与状态点在亮暗两套外观下的色相，键名与 admin.css 的 data-tone 对应 */
const STATUS = [
  ['待付款', 'gold'],
  ['待发货', 'blue'],
  ['已发货', 'teal'],
  ['已完成', 'green'],
  ['已取消', 'gray'],
];
const TONE = Object.fromEntries(STATUS);
const STATUS_OPTIONS = [
  { value: 'all', label: '全部状态' },
  ...STATUS.map(([value]) => ({ value, label: value })),
];
const STATUS_POOL = [
  '待付款',
  '待付款',
  '待发货',
  '待发货',
  '待发货',
  '已发货',
  '已发货',
  '已发货',
  '已完成',
  '已完成',
  '已完成',
  '已完成',
  '已取消',
];
const BASE = dayjs('2026-12-20T10:24:00');
const PAGE_SIZE = 10;
const DATA = Array.from({ length: 10000 }, (_, i) => ({
  id: `SO${110000 - i}`,
  customer: pick(NAMES),
  company: pick(COMPANIES),
  channel: pick(CHANNELS),
  amount: (Math.floor(rand() * 380000) + 9900) / 100,
  status: pick(STATUS_POOL),
  updatedAt: BASE.subtract(i * 13 + Math.floor(rand() * 40), 'minute'),
}));
const currency = new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' });
const money = (value) => currency.format(value);

/** 单行客户单元格：姓名 + 公司，两段都可截断，绝不换行 */
const CustomerCell = memo(function CustomerCell({ name, company }) {
  return (
    <span className="adm-customer">
      <span className="adm-name">{name}</span>
      <span className="adm-company">{company}</span>
    </span>
  );
});

/** 状态：小圆点 + 文字，颜色只由 data-tone 决定 */
const StatusText = memo(function StatusText({ status }) {
  return (
    <span className="adm-status" data-tone={TONE[status] ?? 'gray'}>
      <span className="adm-dot" aria-hidden="true" />
      {status}
    </span>
  );
});

const DetailButton = memo(function DetailButton({ row, onOpen }) {
  return (
    <button type="button" className="adm-detail" onClick={() => onOpen(row)}>
      详情
    </button>
  );
});

export default function Admin() {
  const [query, setQuery] = useState('');
  // 输入框立即回显，1 万条过滤延后到空闲帧，避免每个键都阻塞输入
  const deferredQuery = useDeferredValue(query);
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState([]);
  const [removed, setRemoved] = useState(() => new Set());
  const [overrides, setOverrides] = useState({});
  const [detail, setDetail] = useState(null);
  const [tip, setTip] = useState('示例数据');

  const statusOf = useCallback((row) => overrides[row.id] || row.status, [overrides]);

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return DATA.filter((row) => {
      if (removed.has(row.id)) return false;
      if (status !== 'all' && (overrides[row.id] || row.status) !== status) return false;
      return !q || `${row.id}${row.customer}${row.company}`.toLowerCase().includes(q);
    });
  }, [deferredQuery, status, removed, overrides]);

  const rows = useMemo(
    () => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filtered, page],
  );
  const count = selected.length;

  const openDetail = useCallback((row) => setDetail(row), []);
  const closeDetail = useCallback(() => setDetail(null), []);
  const search = useCallback((event) => {
    setQuery(event.target.value);
    setPage(1);
  }, []);
  const filterStatus = useCallback((value) => {
    setStatus(value);
    setPage(1);
  }, []);
  const reset = useCallback(() => {
    setQuery('');
    setStatus('all');
    setPage(1);
    setTip('筛选条件已重置');
  }, []);
  const selectRows = useCallback((keys) => setSelected(keys), []);

  const ship = useCallback(() => {
    setOverrides((previous) => {
      const next = { ...previous };
      selected.forEach((id) => {
        next[id] = '已发货';
      });
      return next;
    });
    setTip(`已将 ${count} 个订单标记为已发货`);
    setSelected([]);
    setPage(1);
  }, [count, selected]);

  const remove = useCallback(() => {
    setRemoved((previous) => {
      const next = new Set(previous);
      selected.forEach((id) => next.add(id));
      return next;
    });
    setTip(`已删除 ${count} 个订单，剩余 ${DATA.length - removed.size - count} 条`);
    setSelected([]);
    setPage(1);
  }, [count, removed]);

  // 有选中时导出选中，否则导出当前筛选结果
  const exportOrders = useCallback(() => {
    const ids = selected.length ? new Set(selected) : null;
    const source = ids ? DATA.filter((row) => ids.has(row.id) && !removed.has(row.id)) : filtered;
    const orders = source.map((row) => ({ ...row, status: overrides[row.id] || row.status }));
    const link = document.createElement('a');
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(orders, null, 2)], { type: 'application/json' }),
    );
    link.download = 'orders.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    setTip(`已导出 ${orders.length} 个订单`);
    setSelected([]);
  }, [filtered, overrides, removed, selected]);

  const columns = useMemo(
    () => [
      {
        title: '订单号',
        dataIndex: 'id',
        width: 'var(--adm-col-id)',
        render: (id) => <span className="adm-id">{id}</span>,
      },
      {
        title: '客户',
        dataIndex: 'customer',
        render: (_, row) => <CustomerCell name={row.customer} company={row.company} />,
      },
      {
        title: <span>渠道</span>,
        dataIndex: 'channel',
        className: 'adm-col-channel',
        width: 'var(--adm-col-channel)',
        render: (value) => <span className="adm-muted">{value}</span>,
      },
      {
        title: '金额',
        dataIndex: 'amount',
        width: 'var(--adm-col-amount)',
        align: 'right',
        render: (value) => <span className="adm-amount">{money(value)}</span>,
      },
      {
        title: '状态',
        dataIndex: 'status',
        width: 'var(--adm-col-status)',
        render: (_, row) => <StatusText status={statusOf(row)} />,
      },
      {
        title: '操作',
        key: 'detail',
        width: 'var(--adm-col-detail)',
        align: 'right',
        render: (_, row) => <DetailButton row={row} onOpen={openDetail} />,
      },
    ],
    [openDetail, statusOf],
  );

  const rowSelection = useMemo(
    () => ({
      selectedRowKeys: selected,
      onChange: selectRows,
      preserveSelectedRowKeys: true,
      columnWidth: 'var(--adm-col-select)',
    }),
    [selectRows, selected],
  );

  return (
    <div className="lg-admin">
      <div className="adm-frame">
        <header className="adm-head">
          <h2 className="adm-title">订单</h2>
          <span
            className="adm-count"
            title="筛选结果"
            aria-label={`筛选结果 ${filtered.length} 条`}
          >
            {filtered.length.toLocaleString('zh-CN')}
          </span>
          <Button
            icon={<DownloadOutlined />}
            disabled={!count && !filtered.length}
            onClick={exportOrders}
          >
            导出
          </Button>
        </header>

        <div className="adm-toolbar">
          <Input
            className="adm-search"
            variant="filled"
            allowClear
            placeholder="搜索订单号、客户或公司"
            aria-label="搜索订单"
            prefix={<SearchOutlined />}
            value={query}
            onChange={search}
          />
          <Select
            className="adm-filter"
            variant="filled"
            value={status}
            onChange={filterStatus}
            aria-label="状态筛选"
            options={STATUS_OPTIONS}
            popupMatchSelectWidth={false}
          />
          {(query.trim() || status !== 'all') && (
            <Button type="text" className="adm-reset" onClick={reset}>
              重置
            </Button>
          )}
          {count > 0 && (
            <div className="adm-batch">
              <span className="adm-selected">已选 {count} 项</span>
              <Button type="text" onClick={ship}>
                批量发货
              </Button>
              <Button type="text" danger onClick={remove}>
                删除
              </Button>
            </div>
          )}
        </div>

        <Table
          className="adm-table"
          data-testid="admin-table"
          size="middle"
          tableLayout="fixed"
          rowKey="id"
          columns={columns}
          dataSource={rows}
          rowSelection={rowSelection}
          pagination={false}
        />

        <footer className="adm-foot">
          <span className="adm-tip" aria-live="polite">
            {tip}
          </span>
          <Pagination
            current={page}
            pageSize={PAGE_SIZE}
            total={filtered.length}
            showSizeChanger={false}
            showTotal={(total) => `共 ${total.toLocaleString('zh-CN')} 条`}
            onChange={setPage}
          />
        </footer>
      </div>

      <Modal
        className="lg-order-modal"
        title="订单详情"
        open={!!detail}
        footer={null}
        width={420}
        centered
        onCancel={closeDetail}
      >
        {detail && (
          <div className="adm-detail-body">
            <div className="adm-detail-head">
              <span className="adm-detail-id">{detail.id}</span>
              <StatusText status={statusOf(detail)} />
            </div>
            <dl className="adm-detail-grid">
              <dt>客户</dt>
              <dd>{detail.customer}</dd>
              <dt>公司</dt>
              <dd>{detail.company}</dd>
              <dt>渠道</dt>
              <dd>{detail.channel}</dd>
              <dt>金额</dt>
              <dd className="adm-detail-amount">{money(detail.amount)}</dd>
              <dt>更新时间</dt>
              <dd>{detail.updatedAt.format('YYYY-MM-DD HH:mm')}</dd>
            </dl>
          </div>
        )}
      </Modal>
    </div>
  );
}
