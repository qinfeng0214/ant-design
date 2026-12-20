import { useEffect, useRef, useState } from 'react';
import { Button, Form, Input, Segmented, Select, Slider, Switch, theme } from 'antd';
import {
  AppstoreOutlined, BellOutlined, BgColorsOutlined, CheckCircleFilled, CompassOutlined,
  DesktopOutlined, MailOutlined, MutedOutlined, PictureOutlined, SearchOutlined, SettingOutlined, SoundOutlined,
} from '@ant-design/icons';

const NAV = [
  { key: 'appearance', label: '外观', desc: '调整整体观感与强调色', icon: BgColorsOutlined, color: '#0A84FF' },
  { key: 'desktop', label: '桌面与程序坞', desc: '管理桌面图标和程序坞', icon: DesktopOutlined, color: '#5E5CE6' },
  { key: 'notifications', label: '通知', desc: '决定何时以及如何接收提醒', icon: BellOutlined, color: '#FF375F' },
  { key: 'sound', label: '声音', desc: '选择输出设备并调节音量', icon: SoundOutlined, color: '#FF9F0A' },
];
const ACCENTS = ['#0A84FF', '#30D158', '#FF9F0A', '#FF375F', '#BF5AF2', '#8E8E93'];
const DOCK = [{ icon: AppstoreOutlined, color: '#0A84FF' }, { icon: CompassOutlined, color: '#32ADE6' }, { icon: MailOutlined, color: '#30D158' }, { icon: PictureOutlined, color: '#FF9F0A' }, { icon: SettingOutlined, color: '#8E8E93' }];
const PRESETS = ['始终', '解锁时', '从不'];
const OUTPUTS = ['内置扬声器', '耳机', '会议室显示器'];

// 容器窄于 680px 时，侧栏收敛为顶部横向标签栏
function useNarrow() {
  const box = useRef(null);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    if (!box.current) return undefined;
    const observer = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < 680));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);
  return [box, narrow];
}

function AppIcon({ item, size }) {
  const Icon = item.icon;
  return <span style={{ width: size, height: size, flexShrink: 0, display: 'grid', placeItems: 'center', color: '#fff', borderRadius: Math.max(5, size * 0.24), background: item.color, fontSize: size * 0.52 }}><Icon /></span>;
}

export default function Settings({ appearance, onAppearance }) {
  const mode = { light: '浅色', dark: '深色', auto: '自动' }[appearance];
  const { token } = theme.useToken();
  const [box, narrow] = useNarrow();
  const [active, setActive] = useState('appearance');
  const [search, setSearch] = useState('');
  const [hover, setHover] = useState(null);
  const [cfg, setCfg] = useState({
    accent: '#0A84FF', icon: 28, dock: 38, magnify: true, autoHide: false, minimize: '缩放效果',
    notify: true, preview: '解锁时', banner: '临时', dnd: false,
    output: '内置扬声器', volume: 64, muted: false, balance: 0,
  });
  const set = (key, value) => setCfg((previous) => ({ ...previous, [key]: value }));
  const current = NAV.find((item) => item.key === active);
  const visible = NAV.filter((item) => item.label.includes(search.trim()));
  const row = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', fontSize: 13 };
  const hint = { fontSize: 11, color: token.colorTextSecondary };
  const line = `1px solid ${token.colorBorderSecondary}`;
  const card = { padding: 14, marginBottom: 12, borderRadius: 12, border: line, background: token.colorFillQuaternary };

  const section = (title, note, children) => (
    <section style={card}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 10, fontSize: 12, fontWeight: 600 }}>
        {title}{note && <span style={{ ...hint, fontWeight: 400, marginLeft: 'auto' }}>{note}</span>}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{children}</div>
    </section>
  );
  const toggle = (label, key) => (
    <div key={key} style={row}><span>{label}</span><Switch size="small" checked={cfg[key]} onChange={(value) => set(key, value)} /></div>
  );
  const slider = (label, key, min, max, width = 210, unit = 'px') => (
    <div key={key} style={row}>
      <span>{label} <span style={{ ...hint, marginLeft: 4 }}>{cfg[key]}{unit}</span></span>
      <Slider min={min} max={max} value={cfg[key]} onChange={(value) => set(key, value)} style={{ width, margin: 0 }} />
    </div>
  );
  const navBtn = (item, compact) => (
    <button
      key={item.key} type="button" aria-pressed={active === item.key} onClick={() => setActive(item.key)}
      style={{ display: 'flex', alignItems: 'center', gap: compact ? 5 : 9, flexShrink: 0, border: 0, cursor: 'pointer', width: compact ? 'auto' : '100%', padding: compact ? '5px 8px' : '5px 7px', borderRadius: 8, whiteSpace: 'nowrap', fontSize: 12, textAlign: 'left', fontWeight: active === item.key ? 600 : 500, color: active === item.key ? token.colorText : token.colorTextSecondary, background: active === item.key ? token.colorBgContainer : 'transparent', boxShadow: active === item.key ? token.boxShadowTertiary : 'none' }}
    >
      <AppIcon item={item} size={compact ? 18 : cfg.icon} />{item.label}
    </button>
  );
  const dockPreview = (
    <div style={{ height: 76, padding: 8, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', overflow: 'hidden', borderRadius: 12, background: token.colorFillTertiary, border: line }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, padding: '6px 9px', borderRadius: 12, background: token.colorBgContainer, border: line, opacity: cfg.autoHide ? 0.5 : 1, transform: cfg.autoHide ? 'translateY(10px)' : 'none', transition: 'opacity .2s ease, transform .2s ease' }}>
        {DOCK.map((item, index) => {
          const size = cfg.dock + (cfg.magnify && hover === index ? 8 : 0);
          return <div key={item.color} aria-hidden="true" onMouseEnter={() => setHover(index)} onMouseLeave={() => setHover(null)} style={{ width: size, height: size, borderRadius: 9, display: 'grid', placeItems: 'center', background: item.color, color: '#fff', fontSize: size * 0.46, transition: 'width .15s ease, height .15s ease' }}><item.icon /></div>;
        })}
      </div>
    </div>
  );

  return (
    <div
      ref={box}
      style={{ width: '100%', height: 540, boxSizing: 'border-box', margin: '0 auto', overflow: 'hidden', borderRadius: 18, color: token.colorText, display: 'flex', flexDirection: narrow ? 'column' : 'row', background: token.colorBgContainer, border: line, boxShadow: token.boxShadowTertiary }}
    >
      {narrow ? (
        <div style={{ display: 'flex', gap: 4, padding: '8px 10px', overflowX: 'auto', borderBottom: line }}>{NAV.map((item) => navBtn(item, true))}</div>
      ) : (
        <aside style={{ width: 192, flexShrink: 0, display: 'flex', flexDirection: 'column', padding: 12, borderRight: line, background: token.colorFillQuaternary }}>
          <Input size="small" allowClear value={search} placeholder="搜索设置" onChange={(event) => setSearch(event.target.value)} prefix={<SearchOutlined style={{ color: token.colorTextTertiary }} />} />
          <nav style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 10 }}>
            {visible.map((item) => navBtn(item, false))}
            {!visible.length && <div style={{ ...hint, padding: '8px 6px' }}>没有匹配的设置</div>}
          </nav>
          <div style={{ ...hint, marginTop: 'auto', paddingTop: 10, lineHeight: 1.6, borderTop: line }}>外观与本站同步，其余设置仅供体验。</div>
        </aside>
      )}

      <main style={{ flex: 1, minWidth: 0, minHeight: 0, overflowY: 'auto', padding: narrow ? 16 : '20px 22px' }}>
        <header style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 16 }}>
          <AppIcon item={current} size={36} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 17, fontWeight: 650, lineHeight: 1.2, letterSpacing: -0.2 }}>{current.label}</div>
            <div style={{ ...hint, marginTop: 2 }}>{current.desc}</div>
          </div>
          {!narrow && <div style={{ ...hint, marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}><CheckCircleFilled style={{ color: token.colorSuccess }} />本地演示</div>}
        </header>

        {active === 'appearance' && section('外观', '应用于预览站', (
          <>
            <div style={row}><span>外观模式</span><Segmented size="small" options={['浅色', '深色', '自动']} value={mode} onChange={(value) => onAppearance({ 浅色: 'light', 深色: 'dark', 自动: 'auto' }[value])} /></div>
            <div style={row}>
              <span>强调色</span>
              <div style={{ display: 'flex', gap: 8 }}>
                {ACCENTS.map((color) => <button key={color} type="button" aria-label={`强调色 ${color}`} aria-pressed={cfg.accent === color} onClick={() => set('accent', color)} style={{ width: 18, height: 18, padding: 0, border: 0, borderRadius: '50%', cursor: 'pointer', background: color, boxShadow: cfg.accent === color ? `0 0 0 2px ${token.colorBgContainer}, 0 0 0 4px ${color}` : 'none' }} />)}
              </div>
            </div>
            {slider('侧栏图标大小', 'icon', 24, 34, 190)}
            <div style={{ ...hint, display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: cfg.accent }} />{mode}外观 · 强调色 {cfg.accent.toUpperCase()}</div>
          </>
        ))}

        {active === 'desktop' && section('桌面与程序坞', '实时预览', (
          <>
            {slider('图标大小', 'dock', 28, 52)}
            {toggle('放大图标', 'magnify')}
            {toggle('自动隐藏程序坞', 'autoHide')}
            {dockPreview}
            <div style={row}><span>最小化效果</span><Segmented size="small" options={['缩放效果', '精灵效果']} value={cfg.minimize} onChange={(value) => set('minimize', value)} /></div>
          </>
        ))}

        {active === 'notifications' && section('通知', '适用于所有应用', (
          <>
            {toggle('允许通知', 'notify')}
            <Form layout="vertical" size="small" disabled={!cfg.notify} style={{ opacity: cfg.notify ? 1 : 0.45 }}>
              <div style={{ display: 'grid', gridTemplateColumns: narrow ? '1fr' : '1fr 1fr', gap: 12 }}>
                <Form.Item label="通知预览" style={{ marginBottom: 0 }}><Select disabled={!cfg.notify} value={cfg.preview} onChange={(value) => set('preview', value)} options={PRESETS.map((value) => ({ value, label: value }))} /></Form.Item>
                <Form.Item label="横幅样式" style={{ marginBottom: 0 }}><Segmented block disabled={!cfg.notify} options={['临时', '持续']} value={cfg.banner} onChange={(value) => set('banner', value)} /></Form.Item>
              </div>
            </Form>
            {toggle('勿扰模式', 'dnd')}
            <div style={{ ...hint, lineHeight: 1.5 }}>{cfg.notify ? `${cfg.preview}显示预览，${cfg.banner}横幅显示在屏幕顶部。` : '通知已关闭，应用不会发出提醒。'}</div>
          </>
        ))}

        {active === 'sound' && section('声音', '输出', (
          <>
            <div style={row}>
              <span>输出设备</span>
              <Select size="small" value={cfg.output} onChange={(value) => set('output', value)} style={{ width: 170 }} options={OUTPUTS.map((value) => ({ value, label: value }))} />
            </div>
            <div style={{ ...row, flexWrap: 'nowrap' }}>
              <Button type="text" size="small" aria-label={cfg.muted ? '取消静音' : '静音'} icon={cfg.muted ? <MutedOutlined /> : <SoundOutlined />} onClick={() => set('muted', !cfg.muted)} />
              <Slider min={0} max={100} value={cfg.volume} disabled={cfg.muted} onChange={(value) => set('volume', value)} style={{ flex: 1, margin: 0 }} />
              <span style={{ ...hint, width: 38, textAlign: 'right' }}>{cfg.muted ? '静音' : `${cfg.volume}%`}</span>
            </div>
            <div style={{ ...row, gap: 8 }}>
              <span>平衡</span>
              <span style={{ ...hint, marginLeft: 'auto' }}>{cfg.balance === 0 ? '居中' : cfg.balance < 0 ? `左 ${-cfg.balance}%` : `右 ${cfg.balance}%`}</span>
              <Slider min={-100} max={100} value={cfg.balance} onChange={(value) => set('balance', value)} style={{ width: 160, margin: 0 }} />
            </div>
          </>
        ))}
      </main>
    </div>
  );
}
