import { Spring } from './spring';

/** antd 的 trackPadding 固定 2px，大小号一致 */
const TRACK_PADDING = 2;
/** 只作用于带此属性的开关，配套 glass.css；绑定时就写，原生 inset 过渡从第一帧起就不生效 */
const ATTR = 'data-lg-switch-spring';
const X_VAR = '--lg-switch-x';
const SX_VAR = '--lg-switch-sx';
/** 行进中的横向拉伸，克制到只当辅佐 */
const STRETCH = 0.06;
/** 视觉落位：亚像素余振不占帧，约 300-320ms 停稳 */
const REST_PX = 0.2;
const REST_VELOCITY = 12;

const HANDLE = '.ant-switch-handle';
const CHECKED = 'ant-switch-checked';
const DISABLED = 'ant-switch-disabled';
const LOADING = 'ant-switch-loading';

/** 手柄的物理行程：轨道宽 - 手柄宽 - 两侧内边距 */
const measure = (root: HTMLElement): number => {
  const handle = root.querySelector<HTMLElement>(HANDLE);
  const width = root.clientWidth;
  const size = handle ? handle.offsetWidth : 0;
  return Math.max(width - size - TRACK_PADDING * 2, 0);
};

/**
 * 开关把手弹簧：基座仍由 antd 的 inset-inline-start 驱动（RTL 自动换边），
 * 样式表去掉该过渡后基座瞬时落位，再把真实弹簧位移叠加回去——
 * 视觉上从旧位置出发、带一点回弹落到新位置；中途反复切换时位移取反但速度不清零，
 * 于是保留动量。RTL、小号、按压变宽、命中区都沿用 antd 自身逻辑。
 * root 必须是 .ant-switch；非开关节点直接返回空清理函数。
 */
export function switchSpring(root: HTMLElement): () => void {
  if (typeof window === 'undefined' || !root.classList.contains('ant-switch')) {
    return () => {};
  }

  const spring = new Spring(0);
  let checked = root.classList.contains(CHECKED);
  let distance = 0;
  let frame = 0;
  let last = 0;

  /** 拉伸只由速度决定：反转时位移瞬间换向、速度连续，横向变化不会跳 */
  const paint = (): void => {
    // 初速约 ω·distance（ω=20），除数留余量让峰值停在 0.7 左右，不长期顶着上限
    const norm = Math.min(Math.abs(spring.velocity) / Math.max(distance * 28, 1), 1);
    const x = `${spring.value.toFixed(2)}px`;
    const stretch = (1 + norm * STRETCH).toFixed(3);
    if (root.style.getPropertyValue(X_VAR) !== x) root.style.setProperty(X_VAR, x);
    if (root.style.getPropertyValue(SX_VAR) !== stretch) root.style.setProperty(SX_VAR, stretch);
  };

  /** 停下并归位：禁用 / loading 在中途接管时走这里 */
  const settle = (): void => {
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    spring.snap(0);
    paint();
  };

  const tick = (now: number): void => {
    frame = 0;
    // A resumed webview can deliver the next frame long after the
    // original spring would have stopped. Do not replay stale travel.
    if (now - last > 350) {
      settle();
      return;
    }
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.1));
    last = now;
    const moving =
      spring.step(dt) &&
      !(Math.abs(spring.value) < REST_PX && Math.abs(spring.velocity) < REST_VELOCITY);
    if (moving) {
      frame = requestAnimationFrame(tick);
    } else {
      spring.snap(0);
    }
    paint();
  };

  const observer = new MutationObserver(() => {
    // 一轮变更只看最终态：同一帧里翻多次也只算一次
    const locked = root.classList.contains(DISABLED) || root.classList.contains(LOADING);
    const next = root.classList.contains(CHECKED);
    if (locked) {
      checked = next;
      settle();
      return;
    }
    if (next === checked) {
      return;
    }
    checked = next;

    distance = measure(root);
    if (distance <= 0) {
      settle();
      return;
    }
    // checked 时基座右移（RTL 下左移），位移取反才能从原位出发
    const rtl = getComputedStyle(root).direction === 'rtl';
    spring.value -= (next ? distance : -distance) * (rtl ? -1 : 1);
    paint(); // 与基座瞬移同帧写变量，避免先闪到新位置
    if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  });

  root.setAttribute(ATTR, '');
  observer.observe(root, { attributes: true, attributeFilter: ['class'] });

  return () => {
    observer.disconnect();
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    root.style.removeProperty(X_VAR);
    root.style.removeProperty(SX_VAR);
    root.removeAttribute(ATTR);
  };
}
