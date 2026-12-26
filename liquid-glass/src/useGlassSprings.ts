import { useEffect } from 'react';
import { switchSpring } from './switchSpring';
import { sliderSpring } from './sliderSpring';
import { segmentedSpring } from './segmentedSpring';

type Cleanup = () => void;

/** 弹簧控件：逐个节点绑定，模块只认自身节点 */
const SWITCH_SELECTOR = '.ant-switch';
const SLIDER_SELECTOR = '.ant-slider';
const SEGMENTED_SELECTOR = '.ant-segmented';
const CONTROL_SELECTOR = [SWITCH_SELECTOR, SLIDER_SELECTOR, SEGMENTED_SELECTOR].join(',');
/** ColorPicker 内部的取色滑杆不做弹簧（面板内整棵子树都排除） */
const EXCLUDE_SELECTOR =
  '.ant-color-picker, .ant-color-picker-slider, .ant-color-picker-panel, .ant-color-picker-slider-container';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/** 单例运行时：全文档只挂一个 MutationObserver，按挂载实例数引用计数 */
let subscribers = 0;
let observer: MutationObserver | null = null;
let query: MediaQueryList | null = null;
const bindings = new Map<HTMLElement, Cleanup>();

const bindControl = (el: HTMLElement): void => {
  if (bindings.has(el)) {
    return;
  }
  let cleanup: Cleanup | null = null;
  if (el.matches(SWITCH_SELECTOR)) {
    cleanup = switchSpring(el);
  } else if (el.matches(SEGMENTED_SELECTOR)) {
    cleanup = segmentedSpring(el);
  } else if (el.matches(SLIDER_SELECTOR) && !el.closest(EXCLUDE_SELECTOR)) {
    cleanup = sliderSpring(el);
  }
  if (cleanup) {
    bindings.set(el, cleanup);
  }
};

/** 新增子树：只扫这棵子树，不重扫文档 */
const bindTree = (node: Node): void => {
  if (!(node instanceof Element) || !node.isConnected) {
    return;
  }
  if (node.matches(CONTROL_SELECTOR)) {
    bindControl(node as HTMLElement);
  }
  if (node.childElementCount) {
    node.querySelectorAll<HTMLElement>(CONTROL_SELECTOR).forEach(bindControl);
  }
};

const onMutation = (records: MutationRecord[]): void => {
  // A popup can remove hundreds of cells at once. Inspect the bound controls
  // once per batch, including nodes that have already lost their class.
  const removedElements = bindings.size > 0 && records.some((record) => {
    for (const node of record.removedNodes) {
      if (node.nodeType === Node.ELEMENT_NODE) return true;
    }
    return false;
  });
  if (removedElements) {
    bindings.forEach((release, control) => {
      if (!control.isConnected) {
        release();
        bindings.delete(control);
      }
    });
  }
  for (const record of records) {
    if (record.addedNodes.length) record.addedNodes.forEach(bindTree);
  }
};

const start = (): void => {
  if (typeof document === 'undefined' || typeof MutationObserver !== 'function') {
    return;
  }
  observer = new MutationObserver(onMutation);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  // 首帧已有控件只扫一次
  document.querySelectorAll<HTMLElement>(CONTROL_SELECTOR).forEach(bindControl);
};

const stop = (): void => {
  observer?.disconnect();
  observer = null;
  bindings.forEach((cleanup) => cleanup());
  bindings.clear();
};

const prefersReduced = (): boolean => query?.matches === true;

/** 减少运动时停掉所有弹簧并断开观察；偏好恢复后重挂一次 */
const sync = (): void => {
  if (prefersReduced()) {
    stop();
  } else if (!observer) {
    start();
  }
};

const acquire = (): void => {
  subscribers += 1;
  // 已有实例在跑：复用同一套监听，绝不重复扫描
  if (subscribers > 1) {
    return;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    query = window.matchMedia(REDUCED_MOTION_QUERY);
    // WebView / 旧 Safari 只实现了 addListener，保留回退
    if (typeof query.addEventListener === 'function') {
      query.addEventListener('change', sync);
    } else {
      query.addListener(sync);
    }
  }
  sync();
};

const release = (): void => {
  subscribers -= 1;
  // 仍有其他 Provider 在用：保留观察与绑定
  if (subscribers > 0) {
    return;
  }
  subscribers = 0;
  if (query) {
    if (typeof query.removeEventListener === 'function') {
      query.removeEventListener('change', sync);
    } else {
      query.removeListener(sync);
    }
    query = null;
  }
  stop();
};

/**
 * 桌面弹簧动效的全局开关：一个 MutationObserver 管理控件的新增/移除子树，
 * 每个 .ant-switch / .ant-slider / .ant-segmented 单独绑定、单独解绑。
 * 多实例按引用计数共享，最后一个卸载时才断开观察并清理全部监听。
 * SSR 不触碰浏览器 API；StrictMode 的重复挂载/卸载幂等；
 * 减少运动偏好实时启停，停用期间不观察、不绑定。
 */
export function useGlassSprings(): void {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return undefined;
    }
    acquire();
    return release;
  }, []);
}
