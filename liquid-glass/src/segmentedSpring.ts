import { Spring } from './spring';

/** 挂载标记：CSS 只接管带此属性的轨道 */
const SPRING_ATTR = 'data-lg-seg-spring';
/** 仅运动期间存在；移除本身即恢复 antd 原生选中背景 */
const MOTION_ATTR = 'data-lg-seg-motion';
const RADIUS_VAR = '--lg-seg-radius';
const MOVING_VARS = ['--lg-seg-x', '--lg-seg-y', '--lg-seg-w', '--lg-seg-h'];
const ITEM_SELECTOR = '.ant-segmented-item';
const THUMB_SELECTOR = '.ant-segmented-thumb';

type Box = { x: number; y: number; w: number; h: number };

const noop = () => {};

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

const readBox = (item: HTMLElement): Box => ({
  x: item.offsetLeft,
  y: item.offsetTop,
  w: item.clientWidth,
  h: item.clientHeight,
});

const isSameBox = (prev: Box | null, next: Box): boolean =>
  !!prev && prev.x === next.x && prev.y === next.y && prev.w === next.w && prev.h === next.h;

/**
 * 分段控件的弹簧选中底。
 * - 选中项读 input:checked：rc-motion 播放期间没有 -item-selected 类
 * - 位置 / 宽 / 高各一条弹簧追目标，写入前夹在轨道内，大跨度不越界
 * - 换选项才补间；尺寸与布局变化直接贴目标（snap）
 * - 运动期间只让出原生 thumb 的背景，节点与 rc-motion 过渡保持原样，
 *   等它退场后再交还选中底，避免中途闪一下
 * - 减少运动偏好下不启帧；挂载与卸载由调用方负责
 */
export function segmentedSpring(root: HTMLElement): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return noop;
  }
  const group = root.querySelector<HTMLElement>('.ant-segmented-group');
  if (!group) {
    return noop;
  }

  const sx = new Spring(0);
  const sy = new Spring(0);
  const sw = new Spring(1);
  const sh = new Spring(1);

  let target: HTMLElement | null = null;
  let box: Box | null = null;
  let trackW = 0;
  let trackH = 0;
  let moving = false;
  let resting = true;
  let frame = 0;
  let syncFrame = 0;
  let syncAnimate = false;
  let last = 0;

  // Most horizontal moves leave the height and vertical offset unchanged.
  const writePosition = (name: string, value: string) => {
    if (root.style.getPropertyValue(name) !== value) {
      root.style.setProperty(name, value);
    }
  };

  const write = () => {
    const w = clamp(sw.value, 0, trackW);
    const h = clamp(sh.value, 0, trackH);
    writePosition('--lg-seg-x', `${clamp(sx.value, 0, trackW - w).toFixed(2)}px`);
    writePosition('--lg-seg-y', `${clamp(sy.value, 0, trackH - h).toFixed(2)}px`);
    writePosition('--lg-seg-w', `${w.toFixed(2)}px`);
    writePosition('--lg-seg-h', `${h.toFixed(2)}px`);
  };

  const aim = (next: Box) => {
    sx.target = next.x;
    sy.target = next.y;
    sw.target = next.w;
    sh.target = next.h;
  };

  const snap = (next: Box) => {
    sx.snap(next.x);
    sy.snap(next.y);
    sw.snap(next.w);
    sh.snap(next.h);
    resting = true;
  };

  const measureTrack = () => {
    trackW = group.clientWidth;
    trackH = group.clientHeight;
  };

  const clear = () => {
    moving = false;
    resting = true;
    root.removeAttribute(MOTION_ATTR);
    MOVING_VARS.forEach((name) => root.style.removeProperty(name));
  };

  /** 交还原生选中底。帧未停或 rc-motion 的 thumb 还没退场时先等着，
      退场引起的 DOM 变更会再触发一次 sync */
  const settle = () => {
    if (frame || !resting || group.querySelector(THUMB_SELECTOR)) {
      return;
    }
    clear();
  };

  const tick = (now: number) => {
    frame = 0;
    if (!moving) {
      return;
    }
    // 后台回来时步长封顶避免大跳；下限防除零
    const dt = clamp((now - last) / 1000, 1 / 240, 0.064);
    last = now;
    let alive = sx.step(dt);
    alive = sy.step(dt) || alive;
    alive = sw.step(dt) || alive;
    alive = sh.step(dt) || alive;
    resting = !alive;
    write();
    if (alive) {
      frame = window.requestAnimationFrame(tick);
    } else {
      settle();
    }
  };

  const start = () => {
    if (!moving) {
      moving = true;
      resting = false;
      root.setAttribute(MOTION_ATTR, '');
      // 先用当前位置铺一帧，避免从零尺寸闪一下
      write();
    }
    if (!frame) {
      last = performance.now();
      frame = window.requestAnimationFrame(tick);
    }
  };

  const sync = (animate: boolean) => {
    const input = group.querySelector<HTMLInputElement>(':scope > .ant-segmented-item > input:checked');
    const item = input?.closest<HTMLElement>(ITEM_SELECTOR) ?? null;
    if (!item) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      target = null;
      box = null;
      clear();
      return;
    }
    const next = readBox(item);
    const targetChanged = item !== target;
    const hasOrigin = target !== null && target.isConnected;
    const boxChanged = !isSameBox(box, next);
    target = item;
    box = next;
    measureTrack();
    aim(next);
    if (targetChanged || boxChanged) {
      const radius = window.getComputedStyle(item).borderRadius;
      if (radius) {
        root.style.setProperty(RADIUS_VAR, radius);
      }
    }
    if (targetChanged && hasOrigin && animate && !root.classList.contains('ant-segmented-disabled')) {
      start();
      return;
    }
    if (targetChanged || boxChanged) {
      // 受控更新、首帧、尺寸 / 布局变化：直接贴住目标
      snap(next);
      if (moving) {
        write();
      }
    }
    if (moving) settle();
  };

  const schedule = (animate: boolean) => {
    syncAnimate = syncAnimate || animate;
    if (syncFrame) {
      return;
    }
    syncFrame = window.requestAnimationFrame(() => {
      syncFrame = 0;
      const runAnimate = syncAnimate;
      syncAnimate = false;
      sync(runAnimate);
    });
  };

  // 只认 class 变化：本函数自己写的属性与样式变量不会回流进来
  const observer = new MutationObserver(() => schedule(true));
  observer.observe(root, {
    attributes: true,
    attributeFilter: ['class'],
    childList: true,
    subtree: true,
  });

  const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(() => schedule(false)) : null;
  resize?.observe(group);

  // 原生 radio 的 change 早于 React 重渲染，此时 input:checked 已是新选项
  const onChange = () => schedule(true);
  root.addEventListener('change', onChange);

  root.setAttribute(SPRING_ATTR, '');
  sync(false);

  return () => {
    observer.disconnect();
    resize?.disconnect();
    root.removeEventListener('change', onChange);
    if (frame) {
      window.cancelAnimationFrame(frame);
    }
    if (syncFrame) {
      window.cancelAnimationFrame(syncFrame);
    }
    frame = 0;
    syncFrame = 0;
    root.removeAttribute(SPRING_ATTR);
    root.style.removeProperty(RADIUS_VAR);
    clear();
  };
}
