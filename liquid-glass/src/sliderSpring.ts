import { Spring } from './spring';

/**
 * Slider 手柄弹性反馈：按下放大、放开回弹、轨道点击跳转 / 键盘给一次小回弹。
 * 只写 --lg-slider-scale 供 handle::after 缩放，不碰位置与 transform，手柄中心不偏移。
 * 拖动不加位移弹簧，松手才是真实弹簧。宿主负责挂载与 reduced-motion 判断。
 */
const HANDLE = '.ant-slider-handle';
const HANDLE_DISABLED = 'ant-slider-handle-disabled';
const PRESS_SCALE = 1.22;
const KEYS = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
]);

type HandleState = { el: HTMLElement; spring: Spring };

export function sliderSpring(root: HTMLElement): () => void {
  // CSS 只在 [data-lg-slider] 下生效
  root.dataset.lgSlider = '';

  const states = new Map<HTMLElement, HandleState>();
  const pressed = new Map<number, HandleState>();
  let raf = 0;
  let last = 0;
  let windowBound = false;
  let dragObserver: MutationObserver | undefined;

  const isHeld = (state: HandleState) => {
    for (const active of pressed.values()) {
      if (active === state) return true;
    }
    return false;
  };

  const isDisabled = () => root.classList.contains('ant-slider-disabled');

  const getState = (el: HTMLElement): HandleState => {
    let st = states.get(el);
    if (!st) {
      st = { el, spring: new Spring(1, 21, 0.62) };
      states.set(el, st);
    }
    return st;
  };

  function frame(now: number) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    let alive = false;
    states.forEach((st) => {
      if (!st.el.isConnected || !root.contains(st.el)) {
        pressed.forEach((active, id) => {
          if (active === st) pressed.delete(id);
        });
        if (!pressed.size) unbindWindow();
        st.el.style.removeProperty('--lg-slider-scale');
        delete st.el.dataset.lgSliderActive;
        states.delete(st.el);
        return;
      }
      const moving = st.spring.step(dt);
      alive ||= moving;
      const value = String(st.spring.value);
      if (st.el.style.getPropertyValue('--lg-slider-scale') !== value) {
        st.el.style.setProperty('--lg-slider-scale', value);
      }
      if (!moving && st.spring.target === 1) {
        st.el.style.removeProperty('--lg-slider-scale');
        states.delete(st.el);
      }
    });
    raf = alive ? requestAnimationFrame(frame) : 0;
  }

  const run = () => {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };

  const handleFrom = (target: EventTarget | null): HTMLElement | null => {
    if (!(target instanceof Element)) return null;
    const el = target.closest<HTMLElement>(HANDLE);
    return el && root.contains(el) ? el : null;
  };

  const usable = (el: HTMLElement) => !el.classList.contains(HANDLE_DISABLED);

  const nearestHandle = (x: number, y: number): HTMLElement | null => {
    let best: HTMLElement | null = null;
    let min = Infinity;
    root.querySelectorAll<HTMLElement>(HANDLE).forEach((el) => {
      if (!usable(el)) return;
      const rect = el.getBoundingClientRect();
      const dx = rect.left + rect.width / 2 - x;
      const dy = rect.top + rect.height / 2 - y;
      const dist = dx * dx + dy * dy;
      if (dist < min) {
        min = dist;
        best = el;
      }
    });
    return best;
  };

  const release = (pointerId: number) => {
    const st = pressed.get(pointerId);
    if (!st) return;
    pressed.delete(pointerId);
    if (isHeld(st)) return;
    delete st.el.dataset.lgSliderActive;
    st.spring.target = 1;
    if (!pressed.size) unbindWindow();
    run();
  };

  function onPointerUp(ev: PointerEvent) {
    release(ev.pointerId);
  }

  function bindWindow() {
    if (windowBound) return;
    windowBound = true;
    // A held spring may already be at rest. Recheck it when a range thumb
    // is removed, or the slider is disabled without a final pointerup.
    dragObserver = new MutationObserver(() => {
      pressed.forEach((state, id) => {
        if (isDisabled() || !usable(state.el) || !root.contains(state.el)) release(id);
      });
    });
    dragObserver.observe(root, { childList: true, subtree: true, attributeFilter: ['class'] });
    window.addEventListener('blur', onBlur);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
  }

  function unbindWindow() {
    if (!windowBound) return;
    windowBound = false;
    dragObserver?.disconnect();
    dragObserver = undefined;
    window.removeEventListener('blur', onBlur);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
  }

  const press = (el: HTMLElement, pointerId: number) => {
    const st = getState(el);
    // A reused pointer id must not leave the old thumb enlarged.
    if (pressed.has(pointerId) && pressed.get(pointerId) !== st) release(pointerId);
    pressed.set(pointerId, st);
    el.dataset.lgSliderActive = '';
    st.spring.target = PRESS_SCALE;
    bindWindow();
    run();
  };

  // 非拖动交互：弹起一点再由弹簧落回 1，低阻尼自然带过冲
  const pulse = (el: HTMLElement) => {
    const st = getState(el);
    // A keyboard pulse or a second rail tap must not release a held thumb.
    if (isHeld(st)) return;
    // 以速度脉冲反馈点击，避免重复按键时尺寸瞬跳。
    st.spring.velocity = Math.min(Math.max(st.spring.velocity, 0) + 5, 7);
    st.spring.target = 1;
    run();
  };

  const onPointerDown = (ev: PointerEvent) => {
    if (ev.button !== 0 || isDisabled()) return;
    const el = handleFrom(ev.target);
    if (el) {
      if (usable(el)) press(el, ev.pointerId);
      return;
    }
    const near = nearestHandle(ev.clientX, ev.clientY);
    if (near) pulse(near);
  };

  const onKeyDown = (ev: KeyboardEvent) => {
    if (isDisabled() || !KEYS.has(ev.key)) return;
    const el = handleFrom(ev.target);
    if (el && usable(el)) pulse(el);
  };

  // 窗口失焦时指针释放事件会丢，兜底收回按下态
  const onBlur = () => {
    if (!pressed.size) return;
    pressed.forEach((st) => {
      delete st.el.dataset.lgSliderActive;
      st.spring.target = 1;
    });
    pressed.clear();
    unbindWindow();
    run();
  };

  root.addEventListener('pointerdown', onPointerDown);
  root.addEventListener('keydown', onKeyDown);

  return () => {
    root.removeEventListener('pointerdown', onPointerDown);
    root.removeEventListener('keydown', onKeyDown);
    unbindWindow();
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    pressed.clear();
    states.forEach(({ el }) => {
      el.style.removeProperty('--lg-slider-scale');
      delete el.dataset.lgSliderActive;
    });
    states.clear();
    delete root.dataset.lgSlider;
  };
}
