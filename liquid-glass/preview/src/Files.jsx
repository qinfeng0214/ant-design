import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { App as AntdApp, Button, Card, Empty, Input, Modal, Segmented, Tooltip, theme } from 'antd';
import {
  AppstoreOutlined, ClockCircleOutlined, DeleteOutlined, EditOutlined, FolderOpenOutlined,
  InfoCircleOutlined, PlusOutlined, SearchOutlined, StarFilled, StarOutlined, UnorderedListOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';

// 本地内嵌风景缩略图：纯色块，无外链、无渐变
const SCENES = [
  ['#dfe8ee', '#f3dcb6', '#b8cad6', '#93aebf', '#5f7f92', '#c8d9e2'],
  ['#dcebf0', '#f6e3b9', '#a9c9ce', '#79a8ad', '#3f7280', '#bcdde1'],
  ['#f0e6d8', '#efd0a3', '#d6bfa4', '#b99d7e', '#8a6f57', '#e2d2bf'],
  ['#e5e0ea', '#f0cdb4', '#c2b6c9', '#9c8fae', '#6b6383', '#d3cadb'],
  ['#e2ebe2', '#eedfb4', '#b7cdb4', '#8cae8e', '#557a62', '#c9ddca'],
  ['#dfe3ea', '#e8d3b6', '#b3bccb', '#8b95ab', '#5b6478', '#c3c9d6'],
];
const NAV = [
  ['all', '我的文件', FolderOpenOutlined],
  ['fav', '收藏', StarOutlined],
  ['recent', '最近使用', ClockCircleOutlined],
];
const INITIAL = [
  { id: 1, name: '晨雾山谷.jpg', kind: '图片', size: '4.2 MB', time: '2026-12-18 09:24', scene: 0, favorite: true, recent: true },
  { id: 2, name: '海岸公路.jpg', kind: '图片', size: '3.6 MB', time: '2026-12-17 16:05', scene: 1, favorite: false, recent: true },
  { id: 3, name: '品牌手册_v3.pdf', kind: '文档', size: '8.4 MB', time: '2026-12-16 11:42', scene: 2, favorite: true, recent: false },
  { id: 4, name: '首页改版.fig', kind: '设计', size: '12.6 MB', time: '2026-12-15 18:20', scene: 3, favorite: false, recent: true },
  { id: 5, name: '图标规范.pdf', kind: '文档', size: '2.1 MB', time: '2026-12-12 10:08', scene: 4, favorite: false, recent: false },
  { id: 6, name: '营地夜色.jpg', kind: '图片', size: '5.8 MB', time: '2026-12-10 21:36', scene: 5, favorite: true, recent: false },
  { id: 7, name: '交付清单.xlsx', kind: '文档', size: '96 KB', time: '2026-12-09 14:12', scene: 6, favorite: false, recent: false },
  { id: 8, name: '产品演示.mp4', kind: '视频', size: '148 MB', time: '2026-12-06 17:50', scene: 7, favorite: false, recent: false },
];

function withAlpha(color, alpha) {
  const hex = String(color).replace('#', '');
  const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex;
  if (!/^[0-9a-f]{6}$/i.test(full)) return color;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function Scene({ index = 0, style }) {
  const c = SCENES[index % SCENES.length];
  return (
    <svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style={{ display: 'block', width: '100%', height: '100%', ...style }}>
      <rect width="160" height="100" fill={c[0]} />
      <circle cx="118" cy="24" r="12" fill={c[1]} />
      <path d="M0 58 30 34 54 54 82 26 112 56 138 40 160 56V100H0Z" fill={c[2]} />
      <path d="M0 70 28 50 52 68 78 46 108 70 134 54 160 70V100H0Z" fill={c[3]} />
      <path d="M0 82 34 66 60 80 92 62 122 82 160 70V100H0Z" fill={c[4]} />
      <rect y="88" width="160" height="12" fill={c[5]} />
    </svg>
  );
}

function Thumb({ file, token, small }) {
  if (file.kind === '文件夹') {
    return (
      <div style={{ display: 'flex', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', background: withAlpha(token.colorPrimary, 0.08) }}>
        <FolderOpenOutlined style={{ fontSize: small ? 13 : 28, color: token.colorPrimary, opacity: 0.8 }} />
      </div>
    );
  }
  return <Scene index={file.scene} />;
}

export default function Files() {
  const { token } = theme.useToken();
  const { message } = AntdApp.useApp();
  const [files, setFiles] = useState(INITIAL);
  const [scope, setScope] = useState('all');
  const [view, setView] = useState('grid');
  const [keyword, setKeyword] = useState('');
  const [activeId, setActiveId] = useState(null);
  const [draft, setDraft] = useState('');
  const [menu, setMenu] = useState(null);

  const query = keyword.trim().toLowerCase();
  const visible = files.filter((file) => (!query || file.name.toLowerCase().includes(query)) && (scope === 'all' || (scope === 'fav' ? file.favorite : file.recent)));
  const current = files.find((file) => file.id === activeId);
  const openDetail = (file) => { setActiveId(file.id); setDraft(file.name); };
  const toggleFav = (id) => setFiles((list) => list.map((file) => (file.id === id ? { ...file, favorite: !file.favorite } : file)));
  const save = () => { if (!current) return; setFiles((list) => list.map((file) => (file.id === current.id ? { ...file, name: draft.trim() || file.name } : file))); setActiveId(null); message?.success?.('已保存修改'); };
  const addFolder = () => {
    const file = { id: Date.now(), name: `未命名文件夹 ${files.filter((item) => item.kind === '文件夹').length + 1}`, kind: '文件夹', size: '—', time: dayjs().format('YYYY-MM-DD HH:mm'), scene: 0, favorite: false, recent: true };
    setFiles((list) => [file, ...list]); setScope('all'); setView('grid'); openDetail(file); message?.success?.('已新建文件夹');
  };
  const menuSource = useRef(null);
  const closeMenu = () => {
    setMenu(null);
    menuSource.current?.focus({ preventScroll: true });
  };
  const openMenu = (event, file) => {
    event.preventDefault();
    menuSource.current = event.currentTarget;
    const rect = event.currentTarget.getBoundingClientRect();
    const keyboard = event.type === 'keydown';
    setMenu({
      file,
      x: Math.max(8, Math.min(keyboard ? rect.left : event.clientX, window.innerWidth - 196)),
      y: Math.max(8, Math.min(keyboard ? rect.bottom : event.clientY, window.innerHeight - 196)),
    });
  };
  const fileActions = (file) => ({
    role: 'button',
    tabIndex: 0,
    'aria-haspopup': 'menu',
    onClick: () => openDetail(file),
    onContextMenu: (event) => openMenu(event, file),
    onKeyDown: (event) => {
      if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
        openMenu(event, file);
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openDetail(file);
      }
    },
  });
  const onMenuKey = (event) => {
    if (event.key === 'Escape' || event.key === 'Tab') {
      if (event.key === 'Escape') event.preventDefault();
      closeMenu();
      return;
    }
    const buttons = Array.from(event.currentTarget.querySelectorAll('button'));
    const index = buttons.indexOf(document.activeElement);
    const next = {
      ArrowDown: (index + 1) % buttons.length,
      ArrowUp: (index + buttons.length - 1) % buttons.length,
      Home: 0,
      End: buttons.length - 1,
    }[event.key];
    if (next !== undefined) {
      event.preventDefault();
      buttons[next].focus();
    }
  };
  const menuItems = menu && [
    { key: 'open', icon: <InfoCircleOutlined />, label: '打开详情', run: () => openDetail(menu.file) },
    { key: 'fav', icon: menu.file.favorite ? <StarFilled /> : <StarOutlined />, label: menu.file.favorite ? '取消收藏' : '收藏', run: () => toggleFav(menu.file.id) },
    { key: 'rename', icon: <EditOutlined />, label: '重命名', run: () => openDetail(menu.file) },
    { key: 'delete', icon: <DeleteOutlined />, label: '删除文件', danger: true, run: () => { setFiles((list) => list.filter((item) => item.id !== menu.file.id)); message?.success?.('已删除文件'); } },
  ];
  const navCount = (key) => (key === 'all' ? files.length : files.filter((file) => (key === 'fav' ? file.favorite : file.recent)).length);

  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: 860, height: 'clamp(430px, 82vh, 560px)', margin: '0 auto', overflow: 'hidden', border: `1px solid ${token.colorBorderSecondary}`, borderRadius: 26, boxSizing: 'border-box', color: token.colorText, boxShadow: token.boxShadowSecondary }}>
      <Scene index={7} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }} />
      <div style={{ position: 'absolute', inset: 0, background: withAlpha(token.colorBgBase, 0.12) }} />
      <div style={{ position: 'absolute', inset: 14, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: withAlpha(token.colorBgContainer, 0.72), border: `1px solid ${token.colorBorderSecondary}`, borderRadius: 18, boxShadow: '0 24px 60px rgba(0, 0, 0, 0.2)', backdropFilter: 'blur(30px) saturate(180%)', WebkitBackdropFilter: 'blur(30px) saturate(180%)' }}>
        <header style={{ display: 'flex', alignItems: 'center', gap: 10, height: 52, flex: 'none', padding: '0 14px' }}>
          <div style={{ display: 'flex', gap: 6, flex: 'none' }}>
            {['#ff5f57', '#febc2e', '#28c840'].map((color) => <span key={color} style={{ width: 10, height: 10, borderRadius: '50%', background: color, opacity: 0.9 }} />)}
          </div>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, fontSize: 13, fontWeight: 600 }}>
            <FolderOpenOutlined style={{ color: token.colorPrimary }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>设计资料</span>
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, marginLeft: 'auto', padding: '3px 4px 3px 10px', background: withAlpha(token.colorBgElevated, 0.55), border: `1px solid ${token.colorBorderSecondary}`, borderRadius: 999, backdropFilter: 'blur(20px) saturate(180%)' }}>
            <Input size="small" allowClear variant="borderless" placeholder="搜索文件" value={keyword} onChange={(event) => setKeyword(event.target.value)} prefix={<SearchOutlined style={{ color: token.colorTextTertiary }} />} style={{ width: 'clamp(84px, 18vw, 144px)', flex: '0 1 auto', background: 'transparent' }} />
            <Segmented size="small" value={view} onChange={setView} options={[{ value: 'grid', icon: <AppstoreOutlined /> }, { value: 'list', icon: <UnorderedListOutlined /> }]} />
            <Tooltip title="新建文件夹"><Button type="primary" size="small" shape="circle" icon={<PlusOutlined />} aria-label="新建文件夹" onClick={addFolder} /></Tooltip>
          </div>
        </header>
        <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
          <aside style={{ display: 'flex', flexDirection: 'column', width: 150, flex: 'none', padding: '10px 8px', borderRight: `1px solid ${token.colorBorderSecondary}`, background: withAlpha(token.colorBgContainer, 0.16) }}>
            <div style={{ padding: '2px 8px 8px', fontSize: 10.5, letterSpacing: 0.6, color: token.colorTextTertiary }}>位置</div>
            {NAV.map(([key, label, Icon]) => (
              <button key={key} type="button" aria-pressed={scope === key} onClick={() => setScope(key)} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', marginBottom: 2, padding: '7px 9px', border: 0, borderRadius: 8, background: scope === key ? 'var(--lg-selection)' : 'transparent', color: scope === key ? 'var(--lg-selection-text)' : token.colorTextSecondary, fontSize: 12.5, textAlign: 'left', cursor: 'pointer' }}>
                <Icon style={{ fontSize: 13 }} />{label}
                <span style={{ marginLeft: 'auto', fontSize: 11, color: scope === key ? 'var(--lg-selection-text)' : token.colorTextTertiary }}>{navCount(key)}</span>
              </button>
            ))}
            <div style={{ marginTop: 'auto', padding: '10px 9px 2px', fontSize: 10.5, lineHeight: 1.6, color: token.colorTextTertiary }}>云盘 3.2 GB / 10 GB<br />示例数据 · 仅本地</div>
          </aside>
          <main style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flex: 'none', padding: '10px 14px 2px' }}>
              <span style={{ fontSize: 12, color: token.colorTextSecondary }}>{scope === 'all' ? '全部文件' : scope === 'fav' ? '收藏' : '最近使用'}<span style={{ color: token.colorTextTertiary }}> · {visible.length} 项</span></span>
              <span style={{ fontSize: 11, color: token.colorTextTertiary }}>右键查看操作</span>
            </div>
            <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: '8px 14px 14px' }}>
              {!visible.length ? (
                <div style={{ display: 'flex', height: '100%', alignItems: 'center', justifyContent: 'center' }}><Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="没有找到匹配的文件" /></div>
              ) : view === 'grid' ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(138px, 1fr))', gap: 10 }}>
                  {visible.map((file) => (
                    <Card key={file.id} size="small" hoverable {...fileActions(file)} styles={{ body: { padding: 8 } }} style={{ borderRadius: 12, background: withAlpha(token.colorBgContainer, 0.42), borderColor: token.colorBorderSecondary }}>
                      <div style={{ position: 'relative', height: 84, overflow: 'hidden', borderRadius: 8 }}>
                        <Thumb file={file} token={token} />
                        {file.favorite && <StarFilled style={{ position: 'absolute', top: 6, right: 6, fontSize: 12, color: '#fff', filter: 'drop-shadow(0 1px 2px rgba(0,0,0,.4))' }} />}
                      </div>
                      <div style={{ marginTop: 7, overflow: 'hidden', fontSize: 12, fontWeight: 500, textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.name}</div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 2, fontSize: 10.5, color: token.colorTextTertiary }}><span>{file.kind}</span><span>{file.size}</span></div>
                    </Card>
                  ))}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                  {visible.map((file) => (
                    <div key={file.id} {...fileActions(file)} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 8px', borderRadius: 8, fontSize: 12.5, background: withAlpha(token.colorBgContainer, 0.2) }}>
                      <div style={{ width: 36, height: 24, flex: 'none', overflow: 'hidden', borderRadius: 4 }}><Thumb file={file} token={token} small /></div>
                      <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.name}</span>
                      <span style={{ width: 46, fontSize: 11, color: token.colorTextTertiary }}>{file.kind}</span>
                      <span style={{ width: 64, fontSize: 11, color: token.colorTextTertiary, textAlign: 'right' }}>{file.size}</span>
                      <span style={{ width: 94, fontSize: 11, color: token.colorTextTertiary, textAlign: 'right' }}>{dayjs(file.time).format('MM-DD HH:mm')}</span>
                      <Button type="text" size="small" aria-label={file.favorite ? '取消收藏' : '收藏'} icon={file.favorite ? <StarFilled style={{ color: '#f5b301' }} /> : <StarOutlined />} onClick={(event) => { event.stopPropagation(); toggleFav(file.id); }} />
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 26, flex: 'none', padding: '0 15px', borderTop: `1px solid ${token.colorBorderSecondary}`, background: withAlpha(token.colorBgContainer, 0.22), fontSize: 10.5, color: token.colorTextTertiary }}>
              <span>{visible.length} 个项目 · 按修改时间排序</span><span>本地演示 · 不会上传文件</span>
            </div>
          </main>
        </div>
      </div>
      {menu && menuItems && createPortal(
        <>
          <div onClick={closeMenu} onContextMenu={(event) => { event.preventDefault(); closeMenu(); }} style={{ position: 'fixed', inset: 0, zIndex: token.zIndexPopupBase }} />
          <div className="file-context-menu" role="menu" aria-label="文件操作" onKeyDown={onMenuKey} style={{ position: 'fixed', top: menu.y, left: menu.x, zIndex: token.zIndexPopupBase + 1, minWidth: 176, padding: 4, background: withAlpha(token.colorBgElevated, 0.94), border: `1px solid ${token.colorBorderSecondary}`, borderRadius: 10, boxShadow: token.boxShadowSecondary, backdropFilter: 'blur(20px) saturate(180%)' }}>
            {menuItems.map((item, index) => (
              <button key={item.key} type="button" role="menuitem" tabIndex={-1} autoFocus={index === 0}
                onClick={() => { closeMenu(); item.run(); }} style={{ display: 'flex', alignItems: 'center', gap: 9, width: '100%', padding: '7px 9px', border: 0, borderRadius: 7, background: 'transparent', color: item.danger ? 'var(--lg-danger-text)' : token.colorText, fontSize: 12.5, textAlign: 'left', cursor: 'pointer' }}>
                {item.icon}{item.label}
              </button>
            ))}
          </div>
        </>,
        document.body,
      )}
      <Modal open={!!current} title="文件详情" width={468} onCancel={() => setActiveId(null)} styles={{ content: { borderRadius: 16 } }} footer={[<Button key="fav" icon={current?.favorite ? <StarFilled /> : <StarOutlined />} onClick={() => current && toggleFav(current.id)}>{current?.favorite ? '取消收藏' : '收藏'}</Button>, <Button key="cancel" onClick={() => setActiveId(null)}>取消</Button>, <Button key="save" type="primary" onClick={save}>保存</Button>]}>
        {current && (
          <div style={{ display: 'flex', gap: 16 }}>
            <div style={{ width: 176, height: 120, flex: 'none', overflow: 'hidden', border: `1px solid ${token.colorBorderSecondary}`, borderRadius: 10 }}><Thumb file={current} token={token} /></div>
            <div style={{ display: 'flex', flex: 1, flexDirection: 'column', gap: 8, minWidth: 0 }}>
              <Input value={draft} maxLength={40} onChange={(event) => setDraft(event.target.value)} onPressEnter={save} />
              {[['类型', current.kind], ['大小', current.size], ['修改时间', dayjs(current.time).format('YYYY年MM月DD日 HH:mm')], ['位置', '我的文件 / 设计资料']].map(([label, value]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 12 }}>
                  <span style={{ flex: 'none', color: token.colorTextTertiary }}>{label}</span>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{value}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
