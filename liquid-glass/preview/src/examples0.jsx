import { useState } from 'react';
import {
  Button,
  Calendar,
  ConfigProvider,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Segmented,
  Select,
  Slider,
  Switch,
  Table,
  Tag,
  TimePicker,
  theme,
} from 'antd';
import {
  AppstoreOutlined,
  ClockCircleOutlined,
  DeleteOutlined,
  DownloadOutlined,
  FileTextOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';
import zhCN from 'antd/locale/zh_CN';

export function ButtonDemo() {
  const { token } = theme.useToken();
  const [note, setNote] = useState('点击主要按钮开始导出');
  const panel = { maxWidth: 800, margin: '0 auto', color: token.colorText };
  const sizes = ['small', undefined, 'large'];
  return (
    <div style={panel}>
      <div style={{ fontSize: 14, fontWeight: 600 }}>按钮 Button</div>
      <div style={{ fontSize: 12, color: token.colorTextSecondary, marginTop: 4 }}>
        三种尺寸，普通 / 主要 / 危险 / 禁用。
      </div>
      {sizes.map((size) => (
        <div
          key={String(size)}
          style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', marginTop: 18 }}
        >
          <span style={{ width: 66 }}>
            {size === 'small' ? '小号' : size === 'large' ? '大号' : '默认'}
          </span>
          <Button size={size} onClick={() => setNote('已选择普通按钮')}>
            普通
          </Button>
          <Button
            size={size}
            type="primary"
            icon={<DownloadOutlined />}
            onClick={() => setNote('已开始导出 3 个文件')}
          >
            主要
          </Button>
          <Button size={size} danger onClick={() => setNote('危险操作需要二次确认')}>
            危险
          </Button>
          <Button size={size} disabled>
            禁用
          </Button>
        </div>
      ))}
      <div style={{ fontSize: 12, color: token.colorTextSecondary, marginTop: 10 }}>{note}</div>
    </div>
  );
}

export function InputDemo() {
  const { token } = theme.useToken();
  const [keyword, setKeyword] = useState('');
  const [note, setNote] = useState('');
  const files = ['品牌手册_v3.pdf', '首页改版.fig', '发布清单.xlsx', '图标规范.pdf'];
  const results = files.filter((name) => name.includes(keyword.trim()));
  const panel = { maxWidth: 800, margin: '0 auto', color: token.colorText };
  return (
    <div style={panel}>
      <div style={{ fontSize: 14, fontWeight: 600 }}>输入框 Input</div>
      <div style={{ fontSize: 12, color: token.colorTextSecondary, marginTop: 4 }}>
        搜索素材文件名，支持一键清空。
      </div>
      <Input.Search
        allowClear
        value={keyword}
        aria-label="搜索文件名"
        placeholder="搜索文件名"
        onChange={(event) => setKeyword(event.target.value)}
        onSearch={(value) => setKeyword(value.trim())}
        style={{ marginTop: 12 }}
      />
      <div role="status" style={{ marginTop: 8, fontSize: 12, color: token.colorTextSecondary }}>
        {keyword.trim() ? `找到 ${results.length} 个文件` : `共 ${files.length} 个文件`}
      </div>
      <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
        {results.map((name) => (
          <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
            <FileTextOutlined style={{ color: token.colorTextSecondary }} />
            {name}
          </div>
        ))}
      </div>
      <Input
        allowClear
        showCount
        maxLength={30}
        value={note}
        onChange={(event) => setNote(event.target.value)}
        aria-label="导出备注"
        placeholder="为本次导出添加备注"
        style={{ marginTop: 12 }}
      />
    </div>
  );
}

export function InputNumberDemo() {
  const { token } = theme.useToken();
  const [qty, setQty] = useState(2);
  const [price, setPrice] = useState(149.9);
  const total = (qty ?? 0) * Math.round((price ?? 0) * 100) / 100;
  const panel = { maxWidth: 800, margin: '0 auto', color: token.colorText };
  return (
    <div style={panel}>
      <div style={{ fontSize: 14, fontWeight: 600 }}>数字输入框 InputNumber</div>
      <div style={{ fontSize: 12, color: token.colorTextSecondary, marginTop: 4 }}>
        调整数量与单价，合计实时更新。
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 12 }}>
        <div style={{ flex: '1 1 180px' }}>
          <div style={{ fontSize: 12, marginBottom: 6 }}>数量</div>
          <InputNumber
            min={1}
            max={99}
            precision={0}
            suffix="件"
            aria-label="数量"
            aria-valuetext={qty == null ? undefined : `${qty} 件`}
            inputMode="numeric"
            value={qty}
            onChange={setQty}
            style={{ width: '100%' }}
          />
        </div>
        <div style={{ flex: '1 1 180px' }}>
          <div style={{ fontSize: 12, marginBottom: 6 }}>单价</div>
          <InputNumber
            min={0}
            step={10}
            precision={2}
            prefix="¥"
            aria-label="单价"
            aria-valuetext={price == null ? undefined : `${price.toFixed(2)} 元`}
            inputMode="decimal"
            value={price}
            onChange={setPrice}
            style={{ width: '100%' }}
          />
        </div>
      </div>
      <div
        style={{
          marginTop: 12,
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          gap: 8,
        }}
      >
        <span role="status" aria-atomic="true" style={{ fontSize: 22, fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
          ¥ {total.toLocaleString('zh-CN', { minimumFractionDigits: 2 })}
        </span>
        <span style={{ fontSize: 12, color: token.colorTextSecondary }}>
          {qty > 5 ? '数量较多，提交后需审批' : '预计 2 个工作日发货'}
        </span>
      </div>
    </div>
  );
}

export function DatePickerDemo() {
  const { token } = theme.useToken();
  const [range, setRange] = useState(() => [dayjs().subtract(6, 'day'), dayjs()]);
  const [due, setDue] = useState(null);
  const days = range?.[0] && range?.[1] ? range[1].diff(range[0], 'day') + 1 : 0;
  const presets = [
    { label: '最近 7 天', value: () => [dayjs().subtract(6, 'day'), dayjs()] },
    { label: '本月', value: () => [dayjs().startOf('month'), dayjs().endOf('month')] },
  ];
  const panel = { maxWidth: 800, margin: '0 auto', color: token.colorText };
  return (
    <ConfigProvider locale={zhCN}>
      <div style={panel}>
        <div style={{ fontSize: 14, fontWeight: 600 }}>日期选择 DatePicker</div>
        <div style={{ fontSize: 12, color: token.colorTextSecondary, marginTop: 4 }}>
          选择报表周期，快速预设可一键套用。
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 12 }}>
          <div style={{ flex: '1 1 260px' }}>
            <div style={{ fontSize: 12, marginBottom: 6 }}>报表周期</div>
            <DatePicker.RangePicker
              aria-label="项目日期范围"
              presets={presets}
              value={range}
              onChange={setRange}
              allowClear
              style={{ width: '100%' }}
            />
          </div>
          <div style={{ flex: '1 1 200px' }}>
            <div style={{ fontSize: 12, marginBottom: 6 }}>交付日期</div>
            <DatePicker
              aria-label="交付日期"
              value={due}
              onChange={setDue}
              format="YYYY年M月D日"
              allowClear
              disabledDate={(current) => current && current < dayjs().startOf('day')}
              style={{ width: '100%' }}
            />
          </div>
        </div>
        <div style={{ marginTop: 10, fontSize: 12, color: token.colorTextSecondary }}>
          {range?.[0] && range?.[1]
            ? `已选 ${days} 天${due ? `，交付日 ${due.format('M月D日')}` : ''}`
            : '请选择报表周期'}
        </div>
      </div>
    </ConfigProvider>
  );
}

export function TimePickerDemo() {
  const { token } = theme.useToken();
  const [start, setStart] = useState(() => dayjs().hour(9).minute(0).second(0));
  const [end, setEnd] = useState(() => dayjs().hour(10).minute(30).second(0));
  const minutes = start && end && end.isAfter(start) ? end.diff(start, 'minute') : 0;
  const endDisabledTime = () => ({
    disabledHours: () => (start ? Array.from({ length: start.hour() }, (_, hour) => hour) : []),
    disabledMinutes: (hour) =>
      start && hour === start.hour()
        ? Array.from({ length: start.minute() + 1 }, (_, minute) => minute)
        : [],
  });
  const panel = { maxWidth: 800, margin: '0 auto', color: token.colorText };
  return (
    <ConfigProvider locale={zhCN}>
      <div style={panel}>
        <div style={{ fontSize: 14, fontWeight: 600 }}>时间选择 TimePicker</div>
        <div style={{ fontSize: 12, color: token.colorTextSecondary, marginTop: 4 }}>
          安排会议时段，结束时间会避开更早的选项。
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 12 }}>
          <div style={{ flex: '1 1 160px' }}>
            <div style={{ fontSize: 12, marginBottom: 6 }}>开始</div>
            <TimePicker
              aria-label="会议开始时间"
              value={start}
              onChange={(next) => {
                setStart(next);
                if (next && end && !end.isAfter(next, 'minute')) setEnd(null);
              }}
              format="HH:mm"
              minuteStep={5}
              allowClear
              style={{ width: '100%' }}
            />
          </div>
          <div style={{ flex: '1 1 160px' }}>
            <div style={{ fontSize: 12, marginBottom: 6 }}>结束</div>
            <TimePicker
              aria-label="会议结束时间"
              value={end}
              onChange={setEnd}
              format="HH:mm"
              minuteStep={5}
              allowClear
              disabledTime={endDisabledTime}
              style={{ width: '100%' }}
            />
          </div>
        </div>
        <div style={{ marginTop: 10, fontSize: 12, color: token.colorTextSecondary }}>
          {minutes > 0
            ? `会议时长 ${Math.floor(minutes / 60)} 小时 ${minutes % 60} 分钟`
            : '请选择晚于开始时间的结束时间'}
        </div>
      </div>
    </ConfigProvider>
  );
}

export function CalendarDemo() {
  const { token } = theme.useToken();
  const [value, setValue] = useState(() => dayjs());
  const [byDate, setByDate] = useState({});
  const day = value.format('YYYY-MM-DD');
  const done = byDate[day] ?? {};
  const tasks = [
    { id: '版本评审', time: '09:30' },
    { id: '客户回访', time: '14:00' },
    { id: '设计走查', time: '16:30' },
  ];
  const panel = { maxWidth: 800, margin: '0 auto', color: token.colorText };
  return (
    <ConfigProvider locale={zhCN}>
      <div style={panel}>
        <div style={{ fontSize: 14, fontWeight: 600 }}>
          日历 Calendar
          <span
            style={{ marginLeft: 8, fontSize: 12, fontWeight: 400, color: token.colorTextSecondary }}
          >
            选择日期查看排期，点按可标记完成
          </span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 8 }}>
          <Calendar
            fullscreen={false}
            value={value}
            onSelect={setValue}
            style={{ flex: '1 1 240px', maxWidth: 360, minWidth: 0 }}
          />
          <div style={{ flex: '1 1 200px', minWidth: 0 }}>
            <div role="status" style={{ fontSize: 13, fontWeight: 500 }}>{value.format('M月D日')} 排期</div>
            <div style={{ maxHeight: 176, overflow: 'auto', marginTop: 8 }}>
              {tasks.map((task) => (
                <div
                  key={task.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 0',
                    borderBottom: `1px solid ${token.colorBorderSecondary}`,
                  }}
                >
                  <span style={{ fontSize: 12, color: token.colorTextSecondary }}>{task.time}</span>
                  <span
                    style={{
                      flex: 1,
                      fontSize: 13,
                      textDecoration: done[task.id] ? 'line-through' : 'none',
                    }}
                  >
                    {task.id}
                  </span>
                  <Button
                    size="small"
                    type="text"
                    aria-pressed={!!done[task.id]}
                    aria-label={`${task.id}完成状态`}
                    onClick={() => setByDate((prev) => ({
                      ...prev,
                      [day]: { ...prev[day], [task.id]: !prev[day]?.[task.id] },
                    }))}
                  >
                    {done[task.id] ? '已完成' : '完成'}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </ConfigProvider>
  );
}

export function TableDemo() {
  const { token } = theme.useToken();
  const initial = [
    { key: '1', name: '品牌手册_v3.pdf', size: '12.4 MB', status: '已完成' },
    { key: '2', name: '首页改版.fig', size: '48.2 MB', status: '处理中' },
    { key: '3', name: '用户访谈纪要.docx', size: '2.1 MB', status: '已完成' },
    { key: '4', name: '图标库_2026.sketch', size: '86.7 MB', status: '待审核' },
    { key: '5', name: '发布清单.xlsx', size: '0.8 MB', status: '失败' },
  ];
  const [rows, setRows] = useState(initial);
  const [removedRows, setRemovedRows] = useState([]);
  const undo = () => {
    const removed = removedRows.at(-1);
    if (!removed) return;
    const remaining = new Set(rows.map((row) => row.key));
    remaining.add(removed.key);
    setRows(initial.filter((item) => remaining.has(item.key)));
    setRemovedRows((previous) => previous.slice(0, -1));
  };
  const colors = { 已完成: 'success', 处理中: 'processing', 待审核: 'warning', 失败: 'error' };
  const columns = [
    {
      title: '文件',
      dataIndex: 'name',
      render: (name) => (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
          <FileTextOutlined style={{ color: token.colorTextSecondary }} />{name}
        </span>
      ),
    },
    {
      title: '大小',
      dataIndex: 'size',
      width: 110,
      align: 'right',
      sorter: (a, b) => parseFloat(a.size) - parseFloat(b.size),
    },
    {
      title: '状态',
      align: 'center',
      dataIndex: 'status',
      width: 100,
      render: (status) => (
        <Tag variant="filled" color={colors[status]} style={{ marginInlineEnd: 0 }}>
          {status}
        </Tag>
      ),
    },
    {
      title: '操作',
      align: 'center',
      width: 100,
      render: (_, row) => (
        <Button
          type="link"
          danger
          size="small"
          icon={<DeleteOutlined />}
          aria-label={`移除 ${row.name}`}
          onClick={() => {
            setRemovedRows((previous) => [...previous, row]);
            setRows((prev) => prev.filter((item) => item.key !== row.key));
          }}
        >
          移除
        </Button>
      ),
    },
  ];
  const panel = { maxWidth: 800, margin: '0 auto', color: token.colorText };
  return (
    <ConfigProvider locale={zhCN}>
      <div style={panel}>
        <div style={{ fontSize: 14, fontWeight: 600 }}>表格 Table</div>
        <div style={{ fontSize: 12, color: token.colorTextSecondary, marginTop: 4 }}>
          点击大小排序，可按顺序逐次撤销移除。
        </div>
        <Table
          aria-label="文件清单"
          rowKey="key"
          rowSelection={{ columnWidth: 40 }}
          dataSource={rows}
          columns={columns}
          pagination={false}
          scroll={{ x: 560 }}
          style={{ marginTop: 12 }}
        />
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            marginTop: 8,
            fontSize: 12,
            color: token.colorTextSecondary,
          }}
        >
          <span role="status">
            {rows.length ? `剩余 ${rows.length} 个文件` : '清单已清空'}
            {removedRows.length > 0 && <Button type="link" size="small" onClick={undo}>撤销移除</Button>}
          </span>
          <Button type="link" size="small" onClick={() => { setRows(initial); setRemovedRows([]); }}>
            恢复示例
          </Button>
        </div>
      </div>
    </ConfigProvider>
  );
}

export function FormDemo() {
  const { token } = theme.useToken();
  const [form] = Form.useForm();
  const [saved, setSaved] = useState(null);
  const panel = { maxWidth: 800, margin: '0 auto', color: token.colorText };
  return (
    <ConfigProvider locale={zhCN}>
      <div style={panel}>
        <div style={{ fontSize: 14, fontWeight: 600 }}>表单 Form</div>
        <div style={{ fontSize: 12, color: token.colorTextSecondary, marginTop: 4 }}>
          提交前校验必填项，成功后显示摘要。
        </div>
        <Form
          form={form}
          layout="vertical"
          requiredMark="optional"
          scrollToFirstError={{ focus: true, block: 'nearest' }}
          style={{ marginTop: 12, maxWidth: 420 }}
          onValuesChange={() => setSaved(null)}
          onFinish={setSaved}
        >
          <Form.Item
            label="项目名称"
            name="name"
            rules={[
              { required: true, message: '请输入项目名称' },
              { max: 20, message: '名称不超过 20 个字' },
            ]}
          >
            <Input placeholder="例如：春季新品主视觉" maxLength={20} allowClear />
          </Form.Item>
          <Form.Item
            label="归属团队"
            name="team"
            rules={[{ required: true, message: '请选择归属团队' }]}
          >
            <Select
              placeholder="选择团队"
              options={[
                { value: 'design', label: '设计组' },
                { value: 'rd', label: '研发组' },
                { value: 'ops', label: '运营组' },
              ]}
            />
          </Form.Item>
          <Form.Item label="交付日期" name="due" rules={[{ required: true, message: '请选择交付日期' }]}>
            <DatePicker style={{ width: '100%' }} placeholder="选择日期" />
          </Form.Item>
          <Form.Item label="备注" name="note">
            <Input.TextArea rows={2} showCount maxLength={60} placeholder="可留空" />
          </Form.Item>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <Button type="primary" htmlType="submit">
              提交
            </Button>
            <Button
              onClick={() => {
                form.resetFields();
                setSaved(null);
              }}
            >
              重置
            </Button>
            {saved ? (
              <span style={{ fontSize: 12, color: token.colorTextSecondary }}>
                已保存：{saved.name} · {saved.due.format('M月D日')}
              </span>
            ) : null}
          </div>
        </Form>
      </div>
    </ConfigProvider>
  );
}

export function SelectDemo() {
  const { token } = theme.useToken();
  const [members, setMembers] = useState(['lin']);
  const options = [
    { value: 'lin', label: '林可 · 视觉设计' },
    { value: 'zhou', label: '周颖 · 交互设计' },
    { value: 'chen', label: '陈默 · 前端开发' },
    { value: 'wu', label: '吴桐 · 测试' },
  ];
  const panel = { maxWidth: 800, margin: '0 auto', color: token.colorText };
  return (
    <div style={panel}>
      <div style={{ fontSize: 14, fontWeight: 600 }}>选择器 Select</div>
      <div style={{ fontSize: 12, color: token.colorTextSecondary, marginTop: 4 }}>
        搜索并指派协作者，最多 3 人，可随时清空。
      </div>
      <Select
        maxTagCount="responsive"
        mode="multiple"
        maxCount={3}
        allowClear
        showSearch
        optionFilterProp="label"
        value={members}
        onChange={setMembers}
        options={options}
        aria-label="选择协作者"
        placeholder="搜索姓名或角色"
        style={{ width: '100%', marginTop: 12 }}
      />
      <div style={{ fontSize: 12, color: token.colorTextSecondary, marginTop: 8 }}>
        {members.length >= 3 ? '已达 3 人上限，移除一位后可继续添加' : `已选 ${members.length}/3 人`}
      </div>
    </div>
  );
}

export function SwitchDemo() {
  const { token } = theme.useToken();
  const [settings, setSettings] = useState({ auto: true, nightly: true, wifi: false });
  const update = (key) => (checked) =>
    setSettings((prev) => {
      const next = { ...prev, [key]: checked };
      if (key === 'auto' && !checked) {
        next.nightly = false;
        next.wifi = false;
      }
      if (key === 'nightly' && !checked) next.wifi = false;
      return next;
    });
  const rows = [
    { key: 'auto', title: '自动保存草稿', desc: '每 30 秒保存到本地' },
    { key: 'nightly', title: '夜间自动同步', desc: '仅在充电时执行', disabled: !settings.auto },
    {
      key: 'wifi',
      title: '仅 Wi-Fi 同步',
      desc: '移动网络下暂停上传',
      small: true,
      disabled: !settings.nightly,
    },
  ];
  const panel = { maxWidth: 800, margin: '0 auto', color: token.colorText };
  return (
    <div style={panel}>
      <div style={{ fontSize: 14, fontWeight: 600 }}>开关 Switch</div>
      <div style={{ fontSize: 12, color: token.colorTextSecondary, marginTop: 4 }}>
        关闭自动保存后，依赖它的同步选项会一并失效。
      </div>
      {rows.map((row) => (
        <div
          key={row.key}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '10px 0',
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
          }}
        >
          <div style={{ opacity: row.disabled ? 0.72 : 1 }}>
            <div style={{ fontSize: 13, fontWeight: 500 }}>{row.title}</div>
            <div style={{ fontSize: 12, color: token.colorTextSecondary }}>{row.desc}</div>
          </div>
          <Switch
            aria-label={row.title}
            aria-description={row.desc}
            size={row.small ? 'small' : undefined}
            checked={settings[row.key]}
            disabled={row.disabled}
            onChange={update(row.key)}
          />
        </div>
      ))}
      <div style={{ fontSize: 12, color: token.colorTextSecondary, marginTop: 10 }}>
        已开启 {Object.values(settings).filter(Boolean).length} 项
      </div>
    </div>
  );
}

export function SliderDemo() {
  const { token } = theme.useToken();
  const [quality, setQuality] = useState(82);
  const [range, setRange] = useState([60, 95]);
  const panel = { maxWidth: 800, margin: '0 auto', color: token.colorText };
  const formatPercent = (value) => `${Number(value.toFixed(1))}%`;
  return (
    <div style={panel}>
      <div style={{ fontSize: 14, fontWeight: 600 }}>滑块 Slider</div>
      <div style={{ fontSize: 12, color: token.colorTextSecondary, marginTop: 4 }}>
        调整导出质量，拖动时数值实时反馈。
      </div>
      <div style={{ marginTop: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
          <span>压缩质量</span>
          <output style={{ color: token.colorText, fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>
            {formatPercent(quality)}
          </output>
        </div>
        <Slider
          min={40}
          max={100}
          step={0.1}
          ariaLabelForHandle="压缩质量"
          ariaValueTextFormatterForHandle={formatPercent}
          value={quality}
          onChange={setQuality}
          tooltip={{ formatter: formatPercent }}
          marks={{ 40: '标准', 70: '高清', 100: '无损' }}
        />
      </div>
      <div style={{ marginTop: 26 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
          <span>输出尺寸范围</span>
          <span style={{ color: token.colorTextSecondary }}>
            {formatPercent(range[0])} – {formatPercent(range[1])}
          </span>
        </div>
        <Slider
          range
          min={20}
          max={100}
          step={0.1}
          ariaValueTextFormatterForHandle={[formatPercent, formatPercent]}
          ariaLabelForHandle={['最小输出尺寸', '最大输出尺寸']}
          value={range}
          onChange={setRange}
          tooltip={{ formatter: formatPercent }}
        />
      </div>
      <Button
        size="small"
        style={{ marginTop: 12 }}
        onClick={() => {
          setQuality(82);
          setRange([60, 95]);
        }}
      >
        恢复默认
      </Button>
    </div>
  );
}

export function SegmentedDemo() {
  const { token } = theme.useToken();
  const [view, setView] = useState('list');
  const [size, setSize] = useState('medium');
  const [density, setDensity] = useState('标准');
  const views = [
    { value: 'list', label: '列表', icon: <UnorderedListOutlined /> },
    { value: 'grid', label: '网格', icon: <AppstoreOutlined /> },
    { value: 'timeline', label: '时间线', icon: <ClockCircleOutlined /> },
  ];
  const detail = {
    list: '12 个素材按更新时间排列，适合批量勾选。',
    grid: '缩略图平铺，一行四个，便于快速浏览。',
    timeline: '按交付节点分组，共 3 个里程碑。',
  };
  const panel = { maxWidth: 800, margin: '0 auto', color: token.colorText };
  return (
    <div style={panel}>
      <div style={{ fontSize: 14, fontWeight: 600 }}>分段控制器 Segmented</div>
      <div style={{ fontSize: 12, color: token.colorTextSecondary, marginTop: 4 }}>
        切换视图与尺寸，内容会即时更新。
      </div>
      <Segmented aria-label="视图布局" block value={view} onChange={setView} options={views} style={{ marginTop: 12 }} />
      <div role="status" style={{ marginTop: 12, fontSize: 13, color: token.colorTextSecondary }}>{detail[view]}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 14, alignItems: 'center' }}>
        <Segmented
          aria-label="控件尺寸"
          value={size}
          onChange={setSize}
          options={[
            { label: '小', value: 'small' },
            { label: '中', value: 'medium' },
            { label: '大', value: 'large' },
          ]}
        />
        <Segmented
          aria-label="内容密度"
          size={size}
          shape="round"
          value={density}
          onChange={setDensity}
          options={['紧凑', '标准', '宽松']}
        />
      </div>
    </div>
  );
}
