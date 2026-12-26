import { LiquidGlassRate as Rate } from '../../src';
import { useEffect, useRef, useState } from 'react';
import {
  AutoComplete,
  Button,
  Cascader,
  Checkbox,
  ColorPicker,
  Divider,
  Dropdown,
  Menu,
  Mentions,
  Pagination,
  Radio,
  Tabs,
  Tag,
  Transfer,
  TreeSelect,
  Upload,
  theme,
} from 'antd';
import {
  AppstoreOutlined,
  DeleteOutlined,
  DownOutlined,
  FileImageOutlined,
  FolderOpenOutlined,
  InboxOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  PictureOutlined,
  SearchOutlined,
  SettingOutlined,
} from '@ant-design/icons';

export function AutoCompleteDemo() {
  const { token } = theme.useToken();
  const [text, setText] = useState('');
  const [picked, setPicked] = useState('');
  const [status, setStatus] = useState('');
  const hint = { color: token.colorTextTertiary, fontSize: 12 };
  const card = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 'clamp(14px, 3vw, 20px)',
    background: token.colorBgContainer,
    color: token.colorText,
    border: `1px solid ${token.colorBorderSecondary}`,
    borderRadius: token.borderRadiusLG,
    boxSizing: 'border-box',
    maxHeight: 560,
    overflowY: 'auto',
  };
  const files = [
    { value: 'DSC_7024.ARW', desc: '24.6 MB', tag: '人像' },
    { value: 'DSC_7025.ARW', desc: '21.3 MB', tag: '人像' },
    { value: '春季外拍_封面.psd', desc: '186 MB', tag: '春季外拍' },
    { value: '海岸线_全景.tif', desc: '96 MB', tag: '风光' },
  ];
  const q = text.trim();
  const options = files
    .filter((f) => !q || f.value.includes(q) || f.tag.includes(q))
    .map((f) => ({
      value: f.value,
      label: (
        <span style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
          {f.value}
          <span style={hint}>{f.desc}</span>
        </span>
      ),
    }));
  return (
    <div style={card}>
      <div style={{ fontWeight: 600, marginBottom: 12 }}>素材检索</div>
      <AutoComplete
        aria-label="搜索素材"
        autoComplete="off"
        value={text}
        options={options}
        onChange={(v) => {
          setStatus('');
          setText(v);
          if (v !== picked) setPicked('');
        }}
        onSelect={(v) => setPicked(v)}
        onClear={() => setPicked('')}
        allowClear
        prefix={<SearchOutlined />}
        placeholder="输入文件名或标签"
        notFoundContent="没有匹配的素材"
        style={{ width: '100%' }}
      />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
        {['人像', '风光', '春季外拍'].map((t) => (
          <Button
            key={t}
            type="text"
            size="small"
            aria-pressed={text === t}
            style={{ borderRadius: 14, background: text === t ? 'var(--lg-selection)' : token.colorFillQuaternary }}
            onClick={() => {
              setPicked('');
              setStatus('');
              setText(t);
            }}
          >
            {t}
          </Button>
        ))}
      </div>
      <div role="status" style={{ ...hint, marginTop: 10 }}>
        {picked
          ? `已定位：${picked}`
          : q
            ? `匹配 ${options.length} 条素材`
            : '输入关键字，或点选上方标签'}
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
        <Button
          size="small"
          disabled={!picked}
          onClick={() => {
            setStatus(`已加入队列：${picked}`);
            setText('');
            setPicked('');
          }}
        >
          加入队列
        </Button>
        <span style={{ ...hint, alignSelf: 'center' }}>{status}</span>
      </div>
    </div>
  );
}

export function CascaderDemo() {
  const { token } = theme.useToken();
  const [path, setPath] = useState(['photo', 'srgb', '8bit']);
  const hint = { color: token.colorTextTertiary, fontSize: 12 };
  const card = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 'clamp(14px, 3vw, 20px)',
    background: token.colorBgContainer,
    color: token.colorText,
    border: `1px solid ${token.colorBorderSecondary}`,
    borderRadius: token.borderRadiusLG,
    boxSizing: 'border-box',
    maxHeight: 560,
    overflowY: 'auto',
  };
  const options = [
    {
      value: 'photo',
      label: '照片导出',
      children: [
        {
          value: 'srgb',
          label: 'sRGB',
          children: [
            { value: '8bit', label: '8 位 JPEG' },
            { value: '16bit', label: '16 位 TIFF' },
          ],
        },
        { value: 'adobe', label: 'Adobe RGB', children: [{ value: '16bit', label: '16 位 TIFF' }] },
      ],
    },
    {
      value: 'web',
      label: '网页素材',
      children: [
        { value: 'webp', label: 'WebP' },
        { value: 'png', label: 'PNG 透明' },
      ],
    },
  ];
  const find = (list, v) => list.find((o) => o.value === v);
  const labels = [];
  let nodes = options;
  path.forEach((v) => {
    const node = find(nodes, v);
    if (node) {
      labels.push(node.label);
      nodes = node.children || [];
    }
  });
  return (
    <div style={card}>
      <div style={{ fontWeight: 600, marginBottom: 12 }}>导出预设</div>
      <Cascader
        aria-label="选择导出预设"
        value={path}
        onChange={(next) => setPath(next ?? [])}
        options={options}
        allowClear
        placeholder="选择导出预设"
        showSearch={{ filter: (input, list) => list.some((o) => String(o.label).includes(input)) }}
        displayRender={(list) => list.join(' / ')}
        style={{ width: '100%' }}
      />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
        <Button size="small" onClick={() => setPath(['photo', 'adobe', '16bit'])}>
          印刷归档
        </Button>
        <Button size="small" onClick={() => setPath(['web', 'webp'])}>
          网页素材
        </Button>
        <Button size="small" onClick={() => setPath([])}>
          清空
        </Button>
      </div>
      <div style={{ ...hint, marginTop: 12 }}>
        已选：{labels.join(' / ') || '未选择（将通过标准流程交付）'}
      </div>
    </div>
  );
}

export function CheckboxDemo() {
  const { token } = theme.useToken();
  const [checked, setChecked] = useState(['color']);
  const [status, setStatus] = useState('');
  const hint = { color: token.colorTextTertiary, fontSize: 12 };
  const card = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 'clamp(14px, 3vw, 20px)',
    background: token.colorBgContainer,
    color: token.colorText,
    border: `1px solid ${token.colorBorderSecondary}`,
    borderRadius: token.borderRadiusLG,
    boxSizing: 'border-box',
    maxHeight: 560,
    overflowY: 'auto',
  };
  const items = [
    { value: 'color', label: '色彩校正', desc: '白平衡、曲线与分离色调' },
    { value: 'crop', label: '构图裁剪', desc: '按 4:3 与三分线重新构图' },
    { value: 'retouch', label: '人像精修', desc: '企业版功能，当前不可用', disabled: true },
  ];
  const available = items.filter((i) => !i.disabled).map((i) => i.value);
  return (
    <div style={card}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 12,
        }}
      >
        <span style={{ fontWeight: 600 }}>导出项目</span>
        <Checkbox
          indeterminate={checked.length > 0 && checked.length < available.length}
          checked={checked.length === available.length}
          onChange={(e) => {
            setChecked(e.target.checked ? available : []);
            setStatus('');
          }}
        >
          全选
        </Checkbox>
      </div>
      <Checkbox.Group value={checked} onChange={(next) => {
        setChecked(next);
        setStatus('');
      }} style={{ width: '100%' }}>
        <div style={{ display: 'grid', gap: 8 }}>
          {items.map((item) => (
            <Checkbox
              key={item.value}
              value={item.value}
              disabled={item.disabled}
              style={{
                padding: '10px 12px',
                border: `1px solid ${checked.includes(item.value) ? token.colorPrimaryBorder : token.colorBorderSecondary}`,
                borderRadius: token.borderRadius,
                background: checked.includes(item.value) ? 'var(--lg-selection)' : undefined,
              }}
            >
              <span style={{ display: 'inline-flex', flexDirection: 'column' }}>
                <span>{item.label}</span>
                <span style={{ ...hint, fontWeight: 400, color: checked.includes(item.value) ? 'var(--lg-selection-text)' : hint.color }}>{item.desc}</span>
              </span>
            </Checkbox>
          ))}
        </div>
      </Checkbox.Group>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
          marginTop: 12,
        }}
      >
        <span style={hint}>{status || `已选 ${checked.length} / ${available.length} 项`}</span>
        <Button
          type="primary"
          size="small"
          disabled={!checked.length}
          onClick={() => setStatus(`已加入队列：${checked.length} 项`)}
        >
          加入导出队列
        </Button>
      </div>
    </div>
  );
}

export function ColorPickerDemo() {
  const { token } = theme.useToken();
  const [primary, setPrimary] = useState('#1677ff');
  const [accent, setAccent] = useState('#fa8c16');
  const [applied, setApplied] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const triggerProps = (key) => ({
    role: 'button',
    tabIndex: 0,
    'aria-expanded': expanded === key,
    onOpenChange: (open) => setExpanded((current) => {
      if (open) return key;
      return current === key ? null : current;
    }),
    onKeyDown: (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (!event.repeat) event.currentTarget.click();
      }
    },
  });
  const hint = { color: token.colorTextTertiary, fontSize: 12 };
  const card = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 'clamp(14px, 3vw, 20px)',
    background: token.colorBgContainer,
    color: token.colorText,
    border: `1px solid ${token.colorBorderSecondary}`,
    borderRadius: token.borderRadiusLG,
    boxSizing: 'border-box',
    maxHeight: 560,
    overflowY: 'auto',
  };
  const presets = [
    { label: '品牌色', colors: ['#1677ff', '#0958d9', '#13c2c2', '#722ed1'] },
    { label: '中性色', colors: ['#1f1f1f', '#595959', '#8c8c8c', '#d9d9d9'] },
  ];
  return (
    <div style={card}>
      <div style={{ fontWeight: 600, marginBottom: 12 }}>画册封面配色</div>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <ColorPicker
          {...triggerProps('primary')}
          aria-label="封面主色"
          value={primary}
          onChange={(c) => {
            setPrimary(c.toHexString());
            setApplied(false);
          }}
          disabledAlpha
          showText
          format="hex"
          panelRender={(_, { components: { Picker } }) => (
            <>
              <Picker />
              <div style={{ width: 'min(234px, calc(100vw - 56px))', marginTop: 12, borderTop: `1px solid ${token.colorSplit}` }}>
                {presets.map(({ label, colors }) => (
                  <details key={label} open style={{ paddingTop: 8 }}>
                    <summary style={{ cursor: 'pointer', fontSize: 12 }}>{label}</summary>
                    <div style={{ display: 'flex', gap: 8, paddingBlock: 6 }}>
                      {colors.map((hex) => {
                        const active = primary.toLowerCase() === hex;
                        return (
                          <button
                            key={hex}
                            type="button"
                            aria-label={`${label} ${hex}`}
                            aria-pressed={active}
                            onClick={() => { setPrimary(hex); setApplied(false); }}
                            style={{
                              width: 24,
                              height: 24,
                              padding: 0,
                              cursor: 'pointer',
                              borderRadius: 7,
                              background: hex,
                              border: `1px solid ${token.colorSplit}`,
                              color: ['#13c2c2', '#8c8c8c', '#d9d9d9'].includes(hex) ? '#111' : '#fff',
                            }}
                          >
                            {active ? '✓' : null}
                          </button>
                        );
                      })}
                    </div>
                  </details>
                ))}
              </div>
            </>
          )}
        />
        <ColorPicker
          {...triggerProps('accent')}
          aria-label="封面强调色"
          value={accent}
          onChange={(c) => {
            setAccent(c.toHexString());
            setApplied(false);
          }}
          disabledAlpha
          showText
          format="hex"
        />
      </div>
      <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginTop: 14, flexWrap: 'wrap' }}>
        <div
          style={{
            width: 120,
            height: 76,
            borderRadius: token.borderRadius,
            background: primary,
            border: `4px solid ${accent}`,
          }}
        />
        <div style={{ display: 'grid', gap: 4 }}>
          <span style={{ fontWeight: 600 }}>春季外拍 · 画册封面</span>
          <span style={hint}>
            主色 {primary} · 强调色 {accent}
          </span>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 12, flexWrap: 'wrap' }}>
        <Button type="primary" size="small" onClick={() => setApplied(true)}>
          应用到封面
        </Button>
        <Button
          size="small"
          onClick={() => {
            setPrimary('#1677ff');
            setAccent('#fa8c16');
            setApplied(false);
          }}
        >
          恢复默认
        </Button>
        {applied ? <Tag color="success">已应用</Tag> : <span style={hint}>修改后点“应用到封面”</span>}
      </div>
    </div>
  );
}

export function MentionsDemo() {
  const { token } = theme.useToken();
  const [text, setText] = useState('');
  const [sent, setSent] = useState('');
  const hint = { color: token.colorTextTertiary, fontSize: 12 };
  const card = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 'clamp(14px, 3vw, 20px)',
    background: token.colorBgContainer,
    color: token.colorText,
    border: `1px solid ${token.colorBorderSecondary}`,
    borderRadius: token.borderRadiusLG,
    boxSizing: 'border-box',
    maxHeight: 560,
    overflowY: 'auto',
  };
  const people = [
    {
      value: '林知远',
      label: (
        <span>
          林知远 <span style={hint}>设计</span>
        </span>
      ),
    },
    {
      value: '周可',
      label: (
        <span>
          周可 <span style={hint}>摄影</span>
        </span>
      ),
    },
    {
      value: '陈一鸣',
      label: (
        <span>
          陈一鸣 <span style={hint}>编辑</span>
        </span>
      ),
    },
  ];
  const mentioned = [...new Set(Mentions.getMentions(text).map((m) => m.value.trim()).filter(Boolean))];
  return (
    <div style={card}>
      <div style={{ fontWeight: 600, marginBottom: 12 }}>批注 · @提及</div>
      <Mentions
        aria-label="输入评论并提及成员"
        value={text}
        onChange={(next) => { setText(next); setSent(''); }}
        prefix="@"
        options={people}
        autoSize={{ minRows: 3, maxRows: 5 }}
        placeholder="输入 @ 提及协作者，例如：请 @周可 调整船帆高光"
        style={{ width: '100%' }}
      />
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
        {mentioned.length ? (
          mentioned.map((name) => <Tag key={name}>@{name}</Tag>)
        ) : (
          <span style={hint}>尚未提及任何人</span>
        )}
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
          marginTop: 10,
        }}
      >
        <span style={hint}>
          {text.length} / 180 字{sent ? ` · ${sent}` : ''}
        </span>
        <Button
          type="primary"
          size="small"
          className="lg-comment-send"
          disabled={!text.trim() || text.length > 180}
          onClick={() => {
            setSent(`已发送，提及 ${mentioned.length} 人`);
            setText('');
          }}
        >
          发送批注
        </Button>
      </div>
    </div>
  );
}

export function RadioDemo() {
  const { token } = theme.useToken();
  const [quality, setQuality] = useState('high');
  const [size, setSize] = useState('2048');
  const [status, setStatus] = useState('');
  const hint = { color: token.colorTextTertiary, fontSize: 12 };
  const card = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 'clamp(14px, 3vw, 20px)',
    background: token.colorBgContainer,
    color: token.colorText,
    border: `1px solid ${token.colorBorderSecondary}`,
    borderRadius: token.borderRadiusLG,
    boxSizing: 'border-box',
    maxHeight: 560,
    overflowY: 'auto',
  };
  const qualities = [
    { value: 'standard', title: '标准交付', desc: 'sRGB · 8 位 · JPEG 质量 85' },
    { value: 'high', title: '高质量', desc: 'sRGB · 8 位 · JPEG 质量 95' },
  ];
  return (
    <div style={card}>
      <div style={{ fontWeight: 600, marginBottom: 12 }}>交付设置</div>
      <Radio.Group
        value={quality}
        onChange={(e) => { setQuality(e.target.value); setStatus(''); }}
        style={{ width: '100%' }}
      >
        <div style={{ display: 'grid', gap: 8 }}>
          {qualities.map((q) => (
            <Radio
              key={q.value}
              value={q.value}
              style={{
                margin: 0,
                width: '100%',
                padding: '10px 12px',
                border: `1px solid ${quality === q.value ? token.colorPrimaryBorder : token.colorBorderSecondary}`,
                borderRadius: token.borderRadius,
                background: quality === q.value ? 'var(--lg-selection)' : undefined,
              }}
            >
              <span style={{ display: 'inline-flex', flexDirection: 'column' }}>
                <span>{q.title}</span>
                <span style={{ ...hint, fontWeight: 400, color: quality === q.value ? 'var(--lg-selection-text)' : hint.color }}>{q.desc}</span>
              </span>
            </Radio>
          ))}
        </div>
      </Radio.Group>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 12 }}>
        <span style={hint}>长边</span>
        <Radio.Group
          value={size}
          onChange={(e) => { setSize(e.target.value); setStatus(''); }}
          optionType="button"
          buttonStyle="solid"
          options={[
            { label: '原始', value: 'raw' },
            { label: '2048 px', value: '2048' },
            { label: '1080 px', value: '1080' },
          ]}
        />
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
          marginTop: 12,
        }}
      >
        <span style={hint}>{status || '将按所选质量批量导出 12 张'}</span>
        <Button
          type="primary"
          size="small"
          onClick={() => setStatus(`已创建任务：${quality} · ${size}`)}
        >
          生成任务
        </Button>
      </div>
    </div>
  );
}

export function RateDemo() {
  const { token } = theme.useToken();
  const [score, setScore] = useState(4);
  const [hover, setHover] = useState(0);
  const [status, setStatus] = useState('');
  const hint = { color: token.colorTextTertiary, fontSize: 12 };
  const card = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 'clamp(14px, 3vw, 20px)',
    background: token.colorBgContainer,
    color: token.colorText,
    border: `1px solid ${token.colorBorderSecondary}`,
    borderRadius: token.borderRadiusLG,
    boxSizing: 'border-box',
    maxHeight: 560,
    overflowY: 'auto',
  };
  const labels = ['很差', '一般', '还行', '不错', '惊艳'];
  const value = hover || score;
  return (
    <div style={card}>
      <div style={{ fontWeight: 600, marginBottom: 6 }}>预设评分</div>
      <div style={{ ...hint, marginBottom: 10 }}>为“春季外拍 · 柔光人像”打分，点左半颗选半星，方向键可微调</div>
      <Rate
        aria-label="样片评分"
        style={{ fontSize: 22, letterSpacing: 1 }}
        value={score}
        onChange={(next) => { setHover(0); setScore(next); setStatus(''); }}
        onHoverChange={setHover}
        onBlur={() => setHover(0)}
        allowHalf
        allowClear
        tooltips={labels}
      />
      <div style={{ marginTop: 10, fontWeight: 600 }}>
        {value
          ? `${value % 1 === 0 ? value : value.toFixed(1)} / 5 · ${labels[Math.ceil(value) - 1]}`
          : '点击星星评分'}
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 12 }}>
        <Button
          type="primary"
          size="small"
          disabled={!score}
          onClick={() => setStatus(`已提交 ${score} 分`)}
        >
          提交评分
        </Button>
        <Button
          size="small"
          onClick={() => {
            setHover(0);
            setScore(0);
            setStatus('');
          }}
        >
          重置
        </Button>
        <span style={hint} role="status">{status || '评分会同步给交付负责人'}</span>
      </div>
    </div>
  );
}

export function TransferDemo() {
  const { token } = theme.useToken();
  const [selectedKeys, setSelectedKeys] = useState([]);
  const [targetKeys, setTargetKeys] = useState(['f2', 'f5']);
  const hint = { color: token.colorTextTertiary, fontSize: 12 };
  const card = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 'clamp(14px, 3vw, 20px)',
    background: token.colorBgContainer,
    color: token.colorText,
    border: `1px solid ${token.colorBorderSecondary}`,
    borderRadius: token.borderRadiusLG,
    boxSizing: 'border-box',
    maxHeight: 560,
    overflowY: 'auto',
  };
  const data = [
    { key: 'f1', title: 'DSC_7024.ARW', size: 24.6 },
    { key: 'f2', title: 'DSC_7025.ARW', size: 21.3 },
    { key: 'f3', title: '春季外拍_封面.psd', size: 186.0 },
    { key: 'f4', title: '海岸线_全景.tif', size: 96.2 },
    { key: 'f5', title: '花絮_01.jpg', size: 8.4 },
    { key: 'f6', title: '花絮_02.jpg', size: 9.1 },
  ];
  const total = data.filter((i) => targetKeys.includes(i.key)).reduce((sum, i) => sum + i.size, 0);
  return (
    <div style={card}>
      <div style={{ fontWeight: 600, marginBottom: 12 }}>导出队列</div>
      <div style={{ overflowX: 'auto', paddingBottom: 4 }}>
        <Transfer
          dataSource={data}
          targetKeys={targetKeys}
          selectedKeys={selectedKeys}
          onSelectChange={(left, right) => setSelectedKeys([...left, ...right])}
          onChange={(next) => { setTargetKeys(next); setSelectedKeys([]); }}
          titles={['待选素材', '导出队列']}
          showSearch={{ placeholder: '搜索素材' }}
          actions={['加入', '移出']}
          styles={{ section: { flex: '1 1 220px', minWidth: 172, height: 272 } }}
          render={(item) => (
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, minWidth: 0 }}>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {item.title}
              </span>
              <span style={{ ...hint, flex: 'none' }}>{item.size} MB</span>
            </div>
          )}
        />
      </div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
          marginTop: 10,
        }}
      >
        <span style={hint}>
          已选 {targetKeys.length} 项 · 合计 {total.toFixed(1)} MB
        </span>
        <Button size="small" disabled={!targetKeys.length} onClick={() => { setTargetKeys([]); setSelectedKeys([]); }}>
          清空队列
        </Button>
      </div>
    </div>
  );
}

export function TreeSelectDemo() {
  const { token } = theme.useToken();
  const [value, setValue] = useState(['studio', 'coast']);
  const [status, setStatus] = useState('');
  const hint = { color: token.colorTextTertiary, fontSize: 12 };
  const card = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 'clamp(14px, 3vw, 20px)',
    background: token.colorBgContainer,
    color: token.colorText,
    border: `1px solid ${token.colorBorderSecondary}`,
    borderRadius: token.borderRadiusLG,
    boxSizing: 'border-box',
    maxHeight: 560,
    overflowY: 'auto',
  };
  const treeData = [
    {
      title: '2026 春季外拍',
      value: '2026',
      children: [
        {
          title: '人像',
          value: 'portrait',
          children: [
            { title: '棚拍', value: 'studio' },
            { title: '街拍', value: 'street' },
          ],
        },
        {
          title: '风光',
          value: 'landscape',
          children: [
            { title: '海岸', value: 'coast' },
            { title: '山地', value: 'mountain' },
          ],
        },
      ],
    },
    { title: '2025 冬季外拍', value: '2025', children: [{ title: '城市夜景', value: 'night' }] },
    { title: '未归档', value: 'inbox' },
  ];
  return (
    <div style={card}>
      <div style={{ fontWeight: 600, marginBottom: 12 }}>导出范围</div>
      <TreeSelect
        aria-label="选择导出目录"
        value={value}
        onChange={(next) => { setValue(next); setStatus(''); }}
        treeData={treeData}
        treeCheckable
        showCheckedStrategy={TreeSelect.SHOW_CHILD}
        maxTagCount="responsive"
        treeDefaultExpandAll
        showSearch
        treeNodeFilterProp="title"
        treeLine
        allowClear
        placeholder="选择需要导出的目录"
        style={{ width: '100%' }}
        popupMatchSelectWidth={false}
      />
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
          marginTop: 12,
        }}
      >
        <span style={hint}>{status || `已选 ${value.length} 个目录，将导出其中的全部照片`}</span>
        <Button
          type="primary"
          size="small"
          disabled={!value.length}
          onClick={() => setStatus(`已应用 ${value.length} 个目录`)}
        >
          应用到导出
        </Button>
      </div>
    </div>
  );
}

export function UploadDemo() {
  const { token } = theme.useToken();
  const [fileList, setFileList] = useState([
    { uid: '1', name: 'DSC_7024.ARW', status: 'done', size: 24600000, percent: 100 },
    { uid: '2', name: 'DSC_7025.ARW', status: 'done', size: 21300000, percent: 100 },
  ]);
  const [sizeError, setSizeError] = useState(false);
  const timers = useRef(new Set());
  useEffect(() => () => timers.current.forEach(clearInterval), []);
  const hint = { color: token.colorTextTertiary, fontSize: 12 };
  const card = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 'clamp(14px, 3vw, 20px)',
    background: token.colorBgContainer,
    color: token.colorText,
    border: `1px solid ${token.colorBorderSecondary}`,
    borderRadius: token.borderRadiusLG,
    boxSizing: 'border-box',
    maxHeight: 560,
    overflowY: 'auto',
  };
  const customRequest = ({ onProgress, onSuccess }) => {
    let percent = 0;
    const timer = setInterval(() => {
      percent = Math.min(100, percent + 12 + Math.round(Math.random() * 18));
      onProgress({ percent });
      if (percent >= 100) {
        clearInterval(timer);
        timers.current.delete(timer);
        onSuccess({});
      }
    }, 280);
    timers.current.add(timer);
    return {
      abort() {
        clearInterval(timer);
        timers.current.delete(timer);
      },
    };
  };
  return (
    <div style={card}>
      <div style={{ fontWeight: 600, marginBottom: 12 }}>上传照片</div>
      <Upload.Dragger
        aria-label="选择或拖入照片"
        multiple
        accept="image/*,.arw,.tif"
        maxCount={6}
        beforeUpload={(file, batch) => {
          const limit = 50 * 1024 * 1024;
          setSizeError(batch.some((item) => item.size > limit));
          return file.size <= limit || Upload.LIST_IGNORE;
        }}
        fileList={fileList}
        onChange={({ fileList: list }) => setFileList(list)}
        customRequest={customRequest}
        showUploadList={{ showPreviewIcon: false }}
      >
        <InboxOutlined style={{ fontSize: 28, color: token.colorTextSecondary }} />
        <div style={{ marginTop: 6 }}>点击或拖拽照片到此区域</div>
        {sizeError && <div role="alert">已跳过超过 50 MB 的文件</div>}
        <div style={hint}>支持 RAW / JPEG / TIFF，单个不超过 50 MB，最多 6 个</div>
      </Upload.Dragger>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
          marginTop: 10,
        }}
      >
        <span style={hint}>
          已完成 {fileList.filter((f) => f.status === 'done').length} / {fileList.length} 个文件
        </span>
        <Button
          size="small"
          disabled={!fileList.length}
          onClick={() => {
            timers.current.forEach(clearInterval);
            timers.current.clear();
            setFileList([]);
          }}
        >
          清空列表
        </Button>
      </div>
    </div>
  );
}

export function DropdownDemo() {
  const { token } = theme.useToken();
  const [sort, setSort] = useState('time');
  const [action, setAction] = useState('');
  const hint = { color: token.colorTextTertiary, fontSize: 12 };
  const card = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 'clamp(14px, 3vw, 20px)',
    background: token.colorBgContainer,
    color: token.colorText,
    border: `1px solid ${token.colorBorderSecondary}`,
    borderRadius: token.borderRadiusLG,
    boxSizing: 'border-box',
    maxHeight: 560,
    overflowY: 'auto',
  };
  const names = {
    time: '按拍摄时间',
    name: '按文件名',
    size: '按文件大小',
    export: '导出为 JPEG',
    'move-spring': '移动到 2026 春季外拍',
    'move-inbox': '移动到未归档',
    delete: '删除素材',
  };
  const sortItems = [
    ['time', '按拍摄时间'],
    ['name', '按文件名'],
    ['size', '按文件大小'],
  ].map(([key, label]) => ({ key, label }));
  const actionItems = [
    { key: 'export', label: '导出为 JPEG', icon: <FileImageOutlined /> },
    {
      key: 'move',
      label: '移动到',
      icon: <FolderOpenOutlined />,
      children: [
        { key: 'move-spring', label: '2026 春季外拍' },
        { key: 'move-inbox', label: '未归档' },
      ],
    },
    { type: 'divider' },
    { key: 'delete', label: '删除素材', danger: true, icon: <DeleteOutlined /> },
  ];
  return (
    <div style={card}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <span style={{ fontWeight: 600 }}>
          DSC_7024.ARW <span style={hint}>· 24.6 MB</span>
        </span>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Dropdown
            trigger={['click']}
            menu={{
              items: sortItems,
              selectable: true,
              selectedKeys: [sort],
              onClick: ({ key }) => setSort(key),
            }}
          >
            <Button aria-haspopup="menu">
              排序 <DownOutlined />
            </Button>
          </Dropdown>
          <Dropdown
            trigger={['click']}
            menu={{ items: actionItems, onClick: ({ key }) => setAction(key) }}
          >
            <Button aria-label="更多操作" aria-haspopup="menu">
              更多操作 <DownOutlined />
            </Button>
          </Dropdown>
        </div>
      </div>
      <Divider style={{ margin: '12px 0' }} />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Tag>当前排序：{names[sort]}</Tag>
        <Tag color={action === 'delete' ? 'red' : undefined}>
          {action ? `最近操作：${names[action]}` : '暂无操作'}
        </Tag>
      </div>
    </div>
  );
}

export function MenuDemo() {
  const { token } = theme.useToken();
  const [collapsed, setCollapsed] = useState(false);
  const [selected, setSelected] = useState('overview');
  const hint = { color: token.colorTextTertiary, fontSize: 12 };
  const card = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 'clamp(14px, 3vw, 20px)',
    background: token.colorBgContainer,
    color: token.colorText,
    border: `1px solid ${token.colorBorderSecondary}`,
    borderRadius: token.borderRadiusLG,
    boxSizing: 'border-box',
    maxHeight: 560,
    overflowY: 'auto',
  };
  const items = [
    { key: 'overview', icon: <AppstoreOutlined />, label: '工作台' },
    {
      key: 'projects',
      icon: <FolderOpenOutlined />,
      label: '项目',
      children: [
        { key: 'spring', label: '2026 春季外拍' },
        { key: 'winter', label: '2025 冬季外拍' },
      ],
    },
    { key: 'assets', icon: <PictureOutlined />, label: '素材库' },
    { type: 'divider' },
    { key: 'settings', icon: <SettingOutlined />, label: '设置' },
  ];
  const pages = {
    overview: ['工作台', '今日导入 128 张，待处理 6 项'],
    spring: ['2026 春季外拍', '素材 86 张，已交付 72 张'],
    winter: ['2025 冬季外拍', '素材 54 张，已归档'],
    assets: ['素材库', '共 1,024 项，占用 42.6 GB'],
    settings: ['设置', '外观、快捷键与导出偏好'],
  };
  const page = pages[selected] ?? ['工作台', '—'];
  return (
    <div style={card}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 10,
        }}
      >
        <span style={{ fontWeight: 600 }}>工作区导航</span>
        <Button
          type="text"
          size="small"
          icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          onClick={() => setCollapsed((v) => !v)}
          aria-label={collapsed ? '展开导航' : '收起导航'}
        />
      </div>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <div style={{ flex: '0 0 auto', width: collapsed ? 80 : 220, maxWidth: '100%' }}>
          <Menu
            aria-label="项目导航"
            mode="inline"
            inlineCollapsed={collapsed}
            selectedKeys={[selected]}
            onClick={({ key }) => setSelected(key)}
            items={items}
            style={{ borderInlineEnd: 'none' }}
          />
        </div>
        <div
          style={{
            flex: '1 1 200px',
            minWidth: 0,
            padding: 14,
            borderRadius: token.borderRadius,
            background: token.colorFillQuaternary,
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: 6 }}>{page[0]}</div>
          <div style={{ color: token.colorTextSecondary }}>{page[1]}</div>
          <div style={{ ...hint, marginTop: 8 }}>当前菜单：{selected}</div>
        </div>
      </div>
    </div>
  );
}

export function PaginationDemo() {
  const { token } = theme.useToken();
  const [current, setCurrent] = useState(3);
  const [pageSize, setPageSize] = useState(8);
  const hint = { color: token.colorTextTertiary, fontSize: 12 };
  const card = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 'clamp(14px, 3vw, 20px)',
    background: token.colorBgContainer,
    color: token.colorText,
    border: `1px solid ${token.colorBorderSecondary}`,
    borderRadius: token.borderRadiusLG,
    boxSizing: 'border-box',
    maxHeight: 560,
    overflowY: 'auto',
  };
  const files = Array.from({ length: 128 }, (_, i) => ({
    name: `DSC_${7000 + i}.ARW`,
    size: (18 + (i % 30) * 0.7).toFixed(1),
  }));
  const start = (current - 1) * pageSize;
  const pageFiles = files.slice(start, start + pageSize);
  return (
    <div style={card}>
      <div style={{ fontWeight: 600, marginBottom: 12 }}>照片分页</div>
      <div
        style={{
          display: 'grid',
          gap: 6,
          gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
          marginBottom: 14,
        }}
      >
        {pageFiles.map((file) => (
          <div
            key={file.name}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 8,
              padding: '8px 10px',
              border: `1px solid ${token.colorBorderSecondary}`,
              borderRadius: token.borderRadius,
            }}
          >
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {file.name}
            </span>
            <span style={{ ...hint, flex: 'none' }}>{file.size} MB</span>
          </div>
        ))}
      </div>
      <Pagination
        aria-label="文件分页"
        current={current}
        pageSize={pageSize}
        total={files.length}
        showSizeChanger
        pageSizeOptions={['8', '12', '20']}
        responsive
        showLessItems
        onChange={(page, size) => {
          setCurrent(size === pageSize ? page : Math.floor(((current - 1) * pageSize) / size) + 1);
          setPageSize(size);
        }}
      />
      <div style={{ ...hint, marginTop: 8 }}>
        第 {current} 页 · 每页 {pageSize} 张 · 共 {files.length} 张
      </div>
    </div>
  );
}

export function TabsDemo() {
  const { token } = theme.useToken();
  const [tabs, setTabs] = useState([
    {
      key: 'overview',
      label: '概览',
      rows: [
        ['素材', '86 张'],
        ['已交付', '72 张'],
        ['待处理', '14 张'],
      ],
    },
    {
      key: 'color',
      label: '调色',
      rows: [
        ['配置文件', 'Adobe RGB'],
        ['曝光', '+0.3 EV'],
        ['白平衡', '5200 K'],
      ],
    },
    {
      key: 'crop',
      label: '裁剪',
      rows: [
        ['比例', '4:3'],
        ['尺寸', '6000 × 4500'],
      ],
    },
    {
      key: 'export',
      label: '导出',
      rows: [
        ['格式', 'JPEG'],
        ['质量', '95'],
        ['目标', '本地磁盘'],
      ],
    },
  ]);
  const [active, setActive] = useState('overview');
  const [saved, setSaved] = useState('');
  const hint = { color: token.colorTextTertiary, fontSize: 12 };
  const card = {
    width: '100%',
    maxWidth: 740,
    margin: '0 auto',
    padding: 'clamp(14px, 3vw, 20px)',
    background: token.colorBgContainer,
    color: token.colorText,
    border: `1px solid ${token.colorBorderSecondary}`,
    borderRadius: token.borderRadiusLG,
    boxSizing: 'border-box',
    maxHeight: 560,
    overflowY: 'auto',
  };
  const draftNumber = useRef(0);
  const onEdit = (targetKey, action) => {
    setSaved('');
    if (action === 'add') {
      const key = `draft-${++draftNumber.current}`;
      setTabs([...tabs, { key, label: '未命名', rows: [['说明', '新建的调整副本']] }]);
      setActive(key);
      return;
    }
    const next = tabs.filter((t) => t.key !== targetKey);
    setTabs(next);
    if (targetKey === active) {
      const index = tabs.findIndex((tab) => tab.key === targetKey);
      setActive((next[index] ?? next[index - 1])?.key ?? 'overview');
    }
  };
  const items = tabs.map((tab) => ({
    key: tab.key,
    label: tab.label,
    closable: tab.key !== 'overview',
    children: (
      <div style={{ display: 'grid', gap: 6, paddingTop: 6 }}>
        {tab.rows.map(([k, v]) => (
          <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
            <span style={{ color: token.colorTextSecondary }}>{k}</span>
            <span>{v}</span>
          </div>
        ))}
      </div>
    ),
  }));
  return (
    <div style={card}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          marginBottom: 8,
        }}
      >
        <span style={{ fontWeight: 600 }}>编辑工作区</span>
        <Button
          size="small"
          type="primary"
          onClick={() => setSaved(`已保存：${tabs.find((t) => t.key === active)?.label ?? '—'}`)}
        >
          保存
        </Button>
      </div>
      <Tabs type="editable-card" activeKey={active} onChange={(next) => { setActive(next); setSaved(''); }} onEdit={onEdit} items={items} />
      <div style={{ ...hint, minHeight: 18 }}>{saved || '点击 + 新建副本；概览页签不可关闭'}</div>
    </div>
  );
}
