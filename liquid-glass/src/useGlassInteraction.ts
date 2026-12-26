import { useEffect } from 'react';

/** 命中面：closest 取最近面，嵌套时只给最内层，避免玻璃叠玻璃 */
export const GLASS_SURFACE_SELECTOR = [
  '.lg-glass',
  '.ant-modal-container',
  '.ant-drawer-section',
  '.ant-popover-container',
  '.ant-dropdown-menu',
  '.ant-select-dropdown',
  '.ant-segmented',
  // 只有默认色的描边/虚线按钮自带玻璃，text/primary 等让 closest 继续上溯到玻璃容器
  '.ant-btn-color-default.ant-btn-variant-outlined',
  '.ant-btn-color-default.ant-btn-variant-dashed',
].join(',');

/** 任一命中即关闭动态光照：减少运动 / 降透明 / 强对比 / 强制色 */
const DISABLE_QUERIES = [
  '(prefers-reduced-motion: reduce)',
  '(prefers-reduced-transparency: reduce)',
  '(prefers-contrast: more)',
  '(forced-colors: active)',
];

const INERT_SELECTOR = '[disabled], [aria-disabled="true"], .ant-btn-disabled';

const clampPercent = (value: number): number => Math.min(100, Math.max(0, value));

/**
 * 桌面动态光照：事件委托 + rAF 合帧。
 * 仅启用的 Provider 挂监听；只给当前命中面写内联百分比变量，不触发 React 重渲染。
 * 触摸不参与；禁用按钮、脱离 DOM 的面、降透明/减少运动等偏好一律跳过。
 */
export function useGlassInteraction(enabled: boolean): void {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || typeof document === 'undefined') {
      return undefined;
    }
    if (typeof window.matchMedia !== 'function') {
      return undefined;
    }

    const queries = DISABLE_QUERIES.map((query) => window.matchMedia(query));
    const isDisabled = () => queries.some((query) => query.matches);

    let disabled = isDisabled();
    let frame = 0;
    let lit: HTMLElement | null = null;
    // 存原始指针坐标，测量放到 rAF 内做，避免每帧强制布局
    let pending: { el: HTMLElement; clientX: number; clientY: number } | null = null;

    const clearLit = () => {
      if (!lit) {
        return;
      }
      lit.style.removeProperty('--lg-light-x');
      lit.style.removeProperty('--lg-light-y');
      lit.style.removeProperty('--lg-edge-x');
      lit.removeAttribute('data-lg-lit');
      lit = null;
    };

    const reset = () => {
      pending = null;
      if (frame) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
      clearLit();
    };

    const flush = () => {
      frame = 0;
      const target = pending;
      pending = null;
      if (!target) {
        return;
      }
      const { el, clientX, clientY } = target;
      // 帧内被卸载或变为禁用，丢弃并清掉旧面残影
      if (!el.isConnected || el.matches(INERT_SELECTOR)) {
        if (el === lit) {
          clearLit();
        }
        return;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        if (el === lit) {
          clearLit();
        }
        return;
      }
      if (el !== lit) {
        clearLit();
        lit = el;
        el.setAttribute('data-lg-lit', '');
      }
      const setLight = (name: string, value: string) => {
        if (el.style.getPropertyValue(name) !== value) el.style.setProperty(name, value);
      };
      if (el.classList.contains('ant-btn')) {
        const fraction = clampPercent(((clientX - rect.left) / rect.width) * 100) / 100;
        setLight('--lg-edge-x', `${(1 - 2 * fraction).toFixed(2)}px`);
      }
      setLight(
        '--lg-light-x',
        `${clampPercent(((clientX - rect.left) / rect.width) * 100).toFixed(2)}%`,
      );
      setLight(
        '--lg-light-y',
        `${clampPercent(((clientY - rect.top) / rect.height) * 100).toFixed(2)}%`,
      );
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || disabled) {
        reset();
        return;
      }
      const el =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>(GLASS_SURFACE_SELECTOR)
          : null;
      if (!el || el.matches(INERT_SELECTOR) || !el.isConnected) {
        reset();
        return;
      }
      pending = { el, clientX: event.clientX, clientY: event.clientY };
      if (!frame) {
        frame = window.requestAnimationFrame(flush);
      }
    };

    const onPreferenceChange = () => {
      disabled = isDisabled();
      if (disabled) {
        reset();
      }
    };

    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', reset, { passive: true });
    document.addEventListener('pointercancel', reset, { passive: true });
    // 滚动时元素位置变了，残影会错位，直接清掉
    window.addEventListener('scroll', reset, { passive: true, capture: true });
    window.addEventListener('blur', reset);
    queries.forEach((query) => {
      if (typeof query.addEventListener === 'function') {
        query.addEventListener('change', onPreferenceChange);
      } else {
        query.addListener(onPreferenceChange);
      }
    });

    return () => {
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', reset);
      document.removeEventListener('pointercancel', reset);
      window.removeEventListener('scroll', reset, { capture: true });
      window.removeEventListener('blur', reset);
      queries.forEach((query) => {
        if (typeof query.removeEventListener === 'function') {
          query.removeEventListener('change', onPreferenceChange);
        } else {
          query.removeListener(onPreferenceChange);
        }
      });
      reset();
    };
  }, [enabled]);
}
