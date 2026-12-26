import { useEffect } from 'react';

/** 只处理媒体/导航玻璃面，内容层不参与环境采样 */
const GLASS_SELECTOR = '.lg-glass';
/** 竖侧栏：只影响背景明暗，不做顶栏滚动阴影 */
const VERTICAL_CLASS = 'lg-glass-vertical';
/** 宿主可选的场景提示，值只认 light / dark */
const SCENE_ATTR = 'data-lg-scene';
/** 本 hook 写回的采样结果 */
const BACKDROP_ATTR = 'data-lg-backdrop';
const SCROLLED_ATTR = 'data-lg-scrolled';
/** 合帧之后的最短间隔：滚动时最多约每秒 8 次重算 */
const THROTTLE_MS = 120;
/** 顶栏判定容差（px）：上沿贴住视口顶部即视为顶栏 */
const TOPBAR_TOLERANCE = 8;
/** 找底色时最多向上追溯的层数 */
const MAX_LAYER_DEPTH = 6;
/** 亮度阈值：高于即算浅色环境 */
const LIGHT_THRESHOLD = 0.55;
/** 累计不透明到这个程度就够下结论，不再往上找 */
const OPAQUE_ENOUGH = 0.98;
/** 内容由自己像素决定的元素：拿祖先纯色当背景一定是错的 */
const OPAQUE_TAGS = ['IMG', 'VIDEO', 'CANVAS', 'PICTURE', 'IFRAME'];

type Scene = 'light' | 'dark';
type RGB = [number, number, number];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** 只解析 rgb()/rgba()，其他色彩空间一律当未知，保持中性 */
function parseRgb(value: string): [RGB, number] | null {
  const match = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.]+%?))?\s*\)$/i.exec(
    value.trim(),
  );
  if (!match) {
    return null;
  }
  const raw = match[4];
  const alpha =
    raw === undefined
      ? 1
      : raw.endsWith('%')
        ? Number.parseFloat(raw) / 100
        : Number.parseFloat(raw);
  return [
    [Number.parseFloat(match[1]), Number.parseFloat(match[2]), Number.parseFloat(match[3])],
    Number.isFinite(alpha) ? clamp(alpha, 0, 1) : 1,
  ];
}

/** 最近的 data-lg-scene 祖先（含自身），无效值跳过 */
function sceneHint(node: Element | null): Scene | null {
  let el: Element | null = node;
  while (el) {
    const raw = el.getAttribute(SCENE_ATTR);
    if (raw === 'light' || raw === 'dark') {
      return raw;
    }
    el = el.parentElement;
  }
  return null;
}

/**
 * 登记参与采样的节点；若它在 SVG 里，一路登记到最外层 <svg> 及其容器，
 * 这样移除覆盖中心的 <rect>、整个 <svg> 或包住它的 div 都能命中观察集。
 */
function recordSampled(node: Element, sink?: Set<Element>): void {
  if (!sink) {
    return;
  }
  let el: Element = node;
  sink.add(el);
  while (
    el.parentElement &&
    (el instanceof SVGElement || el.parentElement instanceof SVGElement)
  ) {
    el = el.parentElement;
    sink.add(el);
  }
}

/**
 * 用真实可见的纯色背景估算明度：自下而上合成半透明层。
 * 见到不透明层就停；图片、SVG 等非 HTML 元素、iframe、渐变、滤镜、玻璃面
 * 等无法用纯色推断的情况返回 null（保持中性），不穿透未知层去猜更下层。
 */
function resolveBackdrop(node: Element, sink?: Set<Element>): Scene | null {
  const layers: Array<{ rgb: RGB; alpha: number }> = [];
  let el: Element | null = node;
  let depth = 0;

  for (; el && depth < MAX_LAYER_DEPTH; depth += 1) {
    recordSampled(el, sink);
    // 非 HTML 元素（SVG 及其子节点）、内嵌文档、媒体元素都算未知内容，不能拿祖先纯色顶替
    if (
      !(el instanceof HTMLElement) ||
      OPAQUE_TAGS.includes(el.tagName) ||
      el.matches(GLASS_SELECTOR)
    ) {
      return null;
    }
    const style = window.getComputedStyle(el);
    if (style.backgroundImage !== 'none') {
      return null;
    }
    // filter 会改写这一层的最终像素，和 backdropFilter 一样无法用纯色推断
    if (
      (style.filter || 'none') !== 'none' ||
      (style.backdropFilter || 'none') !== 'none' ||
      Number.parseFloat(style.opacity) < 0.9
    ) {
      return null;
    }
    const parsed = parseRgb(style.backgroundColor);
    if (!parsed) {
      return null;
    }
    if (parsed[1] > 0) {
      layers.push({ rgb: parsed[0], alpha: parsed[1] });
      if (parsed[1] >= OPAQUE_ENOUGH) {
        break;
      }
    }
    el = el.parentElement;
  }

  let r = 0;
  let g = 0;
  let b = 0;
  let a = 0;
  for (let i = layers.length - 1; i >= 0; i -= 1) {
    const { rgb, alpha } = layers[i];
    r = rgb[0] * alpha + r * (1 - alpha);
    g = rgb[1] * alpha + g * (1 - alpha);
    b = rgb[2] * alpha + b * (1 - alpha);
    a = alpha + a * (1 - alpha);
  }

  if (a < OPAQUE_ENOUGH) {
    if (el) {
      // 层级被截断，下面还有什么看不到，算不出来
      return null;
    }
    // 一路透明到根：退回主题声明，避免整页无判定
    const base = document.documentElement.getAttribute('data-lg-appearance') === 'dark' ? 0 : 255;
    r = base * (1 - a) + r;
    g = base * (1 - a) + g;
    b = base * (1 - a) + b;
  }

  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > LIGHT_THRESHOLD ? 'light' : 'dark';
}

/** 最近的可滚动祖先的滚动量，没有就用视口 */
function scrollOffset(surface: HTMLElement): number {
  let el = surface.parentElement;
  while (el) {
    const style = window.getComputedStyle(el);
    if (/^(auto|scroll|overlay)$/.test(style.overflowY) && el.scrollHeight > el.clientHeight + 1) {
      return el.scrollTop;
    }
    el = el.parentElement;
  }
  return window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
}

/**
 * 在玻璃面中心取命中栈：只认被它覆盖的下层元素，
 * 跳过自身子树与任何上层元素，先看场景提示，再看纯色底色。
 */
function sampleScene(
  surface: HTMLElement,
  x: number,
  y: number,
  sink?: Set<Element>,
): Scene | null {
  if (typeof document.elementsFromPoint !== 'function') {
    return sceneHint(surface);
  }
  const stack = document.elementsFromPoint(x, y);
  let index = -1;
  for (let i = 0; i < stack.length; i += 1) {
    if (stack[i] === surface || surface.contains(stack[i])) {
      index = i;
      break;
    }
  }
  let covered: Element | null = null;
  if (index >= 0) {
    for (let i = index + 1; i < stack.length; i += 1) {
      const node = stack[i];
      // 不按 HTMLElement 过滤：SVG/iframe 也是真实覆盖物，跳过它们会误判成下层纯色祖先
      if (node !== surface && !surface.contains(node)) {
        covered = node;
        break;
      }
    }
  } else {
    // 面本身不可命中（如 pointer-events: none）：不猜上层元素，退回父级底色
    covered = surface.parentElement;
  }

  // 先登记再判定：即使这一轮由 scene hint 得出结论，被覆盖元素（含 SVG 祖辈）
  // 和它的容器被移除时也必须能触发重算，否则提示元素删掉后状态会停在旧值
  if (covered) {
    recordSampled(covered, sink);
    if (covered.parentElement) {
      sink?.add(covered.parentElement);
    }
  }

  // 被覆盖元素声明了场景就最可信，其次才看玻璃面自己的祖辈
  const hint = sceneHint(covered) ?? sceneHint(surface);
  if (hint) {
    return hint;
  }
  // 只认最近一个被覆盖元素：它算不出来（图片/SVG/iframe/滤镜/渐变）就是未知，绝不穿透去猜更下层
  return covered ? resolveBackdrop(covered, sink) : null;
}

const writeAttr = (el: HTMLElement, name: string, value: string | null) => {
  if ((el.getAttribute(name) ?? null) === value) {
    return;
  }
  if (value === null) {
    el.removeAttribute(name);
  } else {
    el.setAttribute(name, value);
  }
};

/**
 * 轻量级桌面动态环境自适应：
 * 按合帧 + 节流重算所有 .lg-glass 中心点背后的明暗，写 data-lg-backdrop；
 * 仅横向顶栏再写 data-lg-scrolled，竖侧栏不写阴影状态。
 * 不截图、不轮询、不监听全树 style，读写分批避免抖动；enabled 为 false 或卸载时清干净。
 */
export function useGlassEnvironment(enabled: boolean): void {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || typeof document === 'undefined') {
      return undefined;
    }

    /** 当前挂载的玻璃面，只用于卸载清理，每次重算重建 */
    const tracked = new Set<HTMLElement>();
    /** 实际参与采样的节点（含被覆盖元素与其底色祖先），只观察这些节点的样式变化 */
    const sampled = new Set<Element>();
    const observed = new Set<Element>();
    let frame = 0;
    let timer = 0;
    let lastRun = 0;
    let resizeObserver: ResizeObserver | null = null;
    let mutationObserver: MutationObserver | null = null;
    let styleObserver: MutationObserver | null = null;

    const apply = () => {
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const surfaces = Array.from(document.querySelectorAll<HTMLElement>(GLASS_SELECTOR));
      const results: Array<{ el: HTMLElement; scene: Scene | null; scrolled: boolean }> = [];
      tracked.clear();
      sampled.clear();

      // 第一阶段只读：几何、命中栈、计算样式
      for (const el of surfaces) {
        tracked.add(el);
        const rect = el.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const visible =
          rect.width > 0 &&
          rect.height > 0 &&
          centerX >= 0 &&
          centerY >= 0 &&
          centerX <= viewportWidth &&
          centerY <= viewportHeight;
        // 只认横向顶栏；竖侧栏（高度大于宽度或标了 vertical）永不挂滚动阴影
        const topbar =
          visible &&
          rect.width > rect.height &&
          !el.classList.contains(VERTICAL_CLASS) &&
          rect.top <= TOPBAR_TOLERANCE &&
          rect.bottom > TOPBAR_TOLERANCE;
        results.push({
          el,
          scene: visible ? sampleScene(el, centerX, centerY, sampled) : null,
          scrolled: topbar && scrollOffset(el) > TOPBAR_TOLERANCE,
        });
      }

      // 第二阶段只写：避免读写交替触发重排
      for (const { el, scene, scrolled } of results) {
        writeAttr(el, BACKDROP_ATTR, scene);
        writeAttr(el, SCROLLED_ATTR, scrolled ? '' : null);
      }

      // 只观察玻璃面本身，不动全树
      if (resizeObserver) {
        const current = new Set<Element>(surfaces);
        current.forEach((el) => {
          if (!observed.has(el)) {
            resizeObserver!.observe(el);
            observed.add(el);
          }
        });
        observed.forEach((el) => {
          if (!current.has(el)) {
            resizeObserver!.unobserve(el);
            observed.delete(el);
          }
        });
      }

      // 采样节点的纯色背景/类名变化只在局部观察，玻璃面自身的样式写入不参与
      if (styleObserver) {
        styleObserver.disconnect();
        sampled.forEach((el) => {
          if (!el.matches(GLASS_SELECTOR)) {
            styleObserver!.observe(el, { attributes: true, attributeFilter: ['style', 'class'] });
          }
        });
      }
    };

    const run = () => {
      frame = 0;
      lastRun = performance.now();
      apply();
    };

    const schedule = () => {
      if (frame || timer) {
        return;
      }
      const wait = Math.max(0, THROTTLE_MS - (performance.now() - lastRun));
      if (wait === 0) {
        frame = window.requestAnimationFrame(run);
      } else {
        timer = window.setTimeout(() => {
          timer = 0;
          schedule();
        }, wait);
      }
    };

    /** 只看主题根、玻璃面及其内部，避免全树 class 变化都触发重算 */
    const isRelevant = (node: Node): boolean =>
      node instanceof Element &&
      (node === document.documentElement ||
        node === document.body ||
        node.matches(GLASS_SELECTOR) ||
        node.closest(GLASS_SELECTOR) !== null);

    const onMutation = (records: MutationRecord[]) => {
      // Class-only changes (hover, focus and motion) need no subtree scan.
      let sampledList: Element[] | undefined;
      for (const record of records) {
        if (record.type !== 'childList') {
          // 场景提示可以挂在任意祖先上，必须无条件重算
          if (record.attributeName === SCENE_ATTR || isRelevant(record.target)) {
            schedule();
            return;
          }
          continue;
        }
        // 采样容器内直接增删节点（例如覆盖中心的图片、SVG）一律重算
        const touched =
          (record.target instanceof Element && sampled.has(record.target)) ||
          Array.from(record.addedNodes)
            .concat(Array.from(record.removedNodes))
            .some(
              (node) =>
                node instanceof Element &&
                (sampled.has(node) ||
                  node.matches(GLASS_SELECTOR) ||
                  (node.childElementCount > 0 && node.querySelector(GLASS_SELECTOR) !== null) ||
                  // 被删的可能是采样点祖先（最外层 <svg>、采样容器）：
                  // 它们已离开文档，只能反查是否包住了采样点，否则命中栈会静默换背景
                  (node.childElementCount > 0 &&
                    (sampledList ??= Array.from(sampled)).some((el) => node.contains(el)))),
            );
        if (touched || isRelevant(record.target)) {
          schedule();
          return;
        }
      }
    };

    const onScroll = () => schedule();
    const onResize = () => schedule();

    if (typeof ResizeObserver === 'function') {
      resizeObserver = new ResizeObserver(() => schedule());
    }

    if (typeof MutationObserver === 'function') {
      mutationObserver = new MutationObserver(onMutation);
      // 全树只看结构 + 场景/主题类名，绝不监听全树 style
      mutationObserver.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class', SCENE_ATTR, 'hidden', 'data-lg-appearance'],
      });
      // 采样节点单独一个轻量 observer，只盯这几十个以内的节点
      styleObserver = new MutationObserver(() => schedule());
    }

    apply();

    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    window.addEventListener('resize', onResize);

    return () => {
      document.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('resize', onResize);
      if (frame) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      }
      if (timer) {
        window.clearTimeout(timer);
        timer = 0;
      }
      resizeObserver?.disconnect();
      resizeObserver = null;
      mutationObserver?.disconnect();
      mutationObserver = null;
      styleObserver?.disconnect();
      styleObserver = null;
      observed.clear();
      sampled.clear();
      // 只清理自己写出的状态
      tracked.forEach((el) => {
        el.removeAttribute(BACKDROP_ATTR);
        el.removeAttribute(SCROLLED_ATTR);
      });
      tracked.clear();
    };
  }, [enabled]);
}
