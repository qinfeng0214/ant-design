/**
 * 桌面动效与焦点回归：真实 Chrome + 真实指针 / 键盘，视口 1440×960。
 *
 * 预览站是 hash 路由：#quick-start 首页，主题控件在 #theme，两弹窗在 #dialogs，
 * 其余组件按 slug 独立成页。顶栏与侧栏跨页常驻，内容页随路由挂载；本套件用
 * #slug 深链进入目标页，跨页切换走侧栏入口 a[href="#..."]，全程只切 hash、不整页
 * 刷新（外观等应用状态跨页保留），也不假设所有演示同屏。
 *
 * 五组互相独立的上下文，各自在预览站上复现一段桌面交互：
 * 1) 下拉菜单：在 #dropdown 的「更多操作」按钮上按住 120ms 再松开（click 触发），
 *    用 rAF 逐帧采样可见的 .ant-dropdown-menu，从首次可见到动效结束，
 *    菜单左缘的 x 漂移必须 <= 1.5px，且采样窗口要覆盖完整入场动效。
 * 2) 气泡浮层：#popover 卡片第一只 .ant-btn 悬停之前就挂上 rAF 采样器，
 *    逐帧记录 .ant-popover-container 及其所有祖先的 opacity；自首次可见帧起
 *    连续采样 500ms。可见期间的每一帧、每一层祖先的 opacity 都必须为 1，
 *    不跳过入场动效帧（父级 opacity < 1 会让背景文字透上来，等动画结束再读
 *    正好会漏掉这类问题）；指针移开后浮层隐藏，再次悬停要能重新打开标题卡片。
 * 3) 表单输入：#form 的 input 用鼠标点中后聚焦，但不允许出现「描边 + 光环」式
 *    蓝色双圈（outline 与外层 box-shadow 环都不得存在）；键盘 Tab 聚焦时
 *    仍然要有可见的焦点样式（外圈或边界色变化）。
 * 4) 暗色弹窗：#theme 切到「深色」后打开 #dialogs 的编辑照片弹窗，主按钮必须是
 *    不透明的中性浅底（不是品牌蓝），与半透明的取消按钮拉开明度层级，两枚按钮
 *    文字对各自底色的对比度都要 >= 4.5，尺寸一致、层级只靠颜色区分。
 * 5) 分段控件：亮色与暗色两套外观下，选中项必须是不透明实色胶囊、未选中项不画底
 *    （透出半透明轨道），两者底色不同；切换外观后选中项与底色都要跟着换。
 *
 * 运行（先启动预览站）：node liquid-glass/preview/tests/desktop-motion.mjs
 * 可选环境变量（与 switch.mjs / optics.mjs 一致）：
 *   BASE_URL             预览站地址，默认 http://localhost:4188/ant-design/
 *   CHROME_PATH          Chrome / Edge 可执行文件；缺省自动探测常见安装路径
 *   PLAYWRIGHT_CORE_PATH 仓库外可选依赖 playwright-core 的目录或入口；缺省按包名解析，
 *                        不写入 package.json，也不参与生产构建。
 * 任一断言失败，进程退出码为 1。
 */
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || 'playwright-core');

const BASE_URL = process.env.BASE_URL || 'http://localhost:4188/ant-design/';
const routeUrl = (slug) => new URL(`#${slug}`, BASE_URL).href;
const VIEWPORT = { width: 1440, height: 960 };
const NAV_TIMEOUT = 100_000;
const ROUTE_TIMEOUT = 15_000;
const POPOVER_SAMPLE_MS = 500;
const TOP_BAR = '.topbar.lg-glass';
const SIDEBAR = '.sidebar.lg-glass';
const MORE_TRIGGER = '#dropdown .ant-dropdown-trigger[aria-label="更多操作"]';
const DROPDOWN_MENU = '.ant-dropdown-menu';
const POPOVER_TRIGGER = '#popover .ant-btn[aria-label="整理"]';
const POPOVER_PANEL = '.ant-popover-container';
const FORM_INPUT = '#form input#name';
const MODAL_TRIGGER_NAME = '打开编辑照片弹窗';
const MODAL_CONTAINER = '.ant-modal-container';
const MODAL_PRIMARY = '.ant-modal-footer .ant-btn-color-primary.ant-btn-variant-solid';
const MODAL_CANCEL = '.ant-modal-footer .ant-btn-color-default.ant-btn-variant-outlined';
/** theme.ts 里暗色按钮的品牌蓝种子，用来证明弹窗主按钮已经换成中性浅底 */
const BRAND_BLUE = { r: 10, g: 111, b: 216 };
const SEGMENTED = '#theme .ant-segmented';
const SEGMENTED_SELECTED = `${SEGMENTED} .ant-segmented-item-selected`;
const SEGMENTED_OTHER = `${SEGMENTED} .ant-segmented-item:not(.ant-segmented-item-selected)`;
const CHROME = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((path) => path && existsSync(path));

let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok || !detail ? '' : ` <- ${detail}`}`);
};
const px = (value) => Number(value).toFixed(2);

/** 等 hash 指向目标路由，并等该路由的内容页挂载（顶栏常驻，内容页独立挂载） */
async function waitRoute(page, slug, selector = `#${slug}`) {
  await page.waitForFunction((target) => window.location.hash === `#${target}`, slug, {
    timeout: ROUTE_TIMEOUT,
  });
  await page.waitForSelector(selector, { state: 'visible', timeout: ROUTE_TIMEOUT });
}

/**
 * 跨页切换走侧栏入口 a[href="#slug"]：只切 hash、不重新加载，外观等应用状态跨页保留。
 */
async function goRoute(page, slug, selector = `#${slug}`) {
  const link = page.locator(`${SIDEBAR} a[href="#${slug}"]`).first();
  if (await link.count()) {
    await link.click();
  } else {
    await page.evaluate((target) => {
      window.location.hash = `#${target}`;
    }, slug);
  }
  await waitRoute(page, slug, selector);
}

/** 独立上下文；动效断言要求系统没有开启减少运动。深链进入目标路由，等它挂载 */
async function open(browser, route = 'quick-start', selector = `#${route}`) {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    reducedMotion: 'no-preference',
  });
  const page = await context.newPage();
  // GitHub Pages 首屏较慢，显式给 100s 导航超时
  page.setDefaultNavigationTimeout(NAV_TIMEOUT);
  await page.goto(routeUrl(route), { waitUntil: 'load', timeout: NAV_TIMEOUT });
  await page.waitForSelector(TOP_BAR);
  await waitRoute(page, route, selector);
  return { context, page };
}

/** 两帧合帧后再量，避开滚动与样式写入的中间态 */
const settle = (page) =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );

/** 滚到视口中间，避开吸顶导航对指针坐标的遮挡 */
const bringIntoView = async (page, selector) => {
  await page.locator(selector).evaluate((el) => {
    el.scrollIntoView({ block: 'center', behavior: 'auto' });
  });
  await settle(page);
};

/* ============================ 1) 下拉菜单动效 ============================ */

/**
 * 页面内的 rAF 采样器：逐帧记录可见 .ant-dropdown-menu 的左 / 右缘。
 * 可见 = 有盒、非 visibility:hidden、有效透明度 > 0.02、且矩形落在视口内；
 * rc-trigger 对齐前把浮层放在 -1000vw，这些离屏帧会被自然排除。
 * 动效结束判定：首次可见 500ms 之后、连续 12 帧左缘不再变化，或 2.5s 硬超时。
 */
const startDropdownSampler = (page) =>
  page.evaluate((menuSelector) => {
    const state = {
      frames: [],
      done: false,
      firstAt: 0,
      lastLeft: Number.NaN,
      stable: 0,
      startedAt: performance.now(),
    };
    window.__lgMotion = state;

    const effectiveOpacity = (node) => {
      let alpha = 1;
      for (let el = node; el; el = el.parentElement) {
        const opacity = Number.parseFloat(getComputedStyle(el).opacity);
        if (Number.isFinite(opacity)) alpha *= opacity;
      }
      return alpha;
    };

    const tick = () => {
      if (state.done) return;
      const now = performance.now();
      if (now - state.startedAt > 2500) {
        state.done = true;
        return;
      }
      let frame = null;
      for (const menu of document.querySelectorAll(menuSelector)) {
        const rect = menu.getBoundingClientRect();
        const style = getComputedStyle(menu);
        const onScreen =
          rect.right > 0 &&
          rect.bottom > 0 &&
          rect.left < window.innerWidth &&
          rect.top < window.innerHeight;
        if (
          rect.width <= 1 ||
          rect.height <= 1 ||
          style.visibility === 'hidden' ||
          style.display === 'none' ||
          !onScreen ||
          effectiveOpacity(menu) <= 0.02
        ) {
          continue;
        }
        frame = {
          t: Math.round(now - state.startedAt),
          left: rect.left,
          right: rect.right,
          width: rect.width,
          opacity: effectiveOpacity(menu),
        };
        break;
      }

      if (frame) {
        if (state.frames.length === 0) state.firstAt = now;
        state.frames.push(frame);
        state.stable = Math.abs(frame.left - state.lastLeft) <= 0.1 ? state.stable + 1 : 0;
        state.lastLeft = frame.left;
        const settled =
          state.frames.length >= 8 &&
          state.stable >= 12 &&
          now - state.firstAt >= 650;
        if (settled) {
          state.done = true;
          return;
        }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, DROPDOWN_MENU);

/** 按住 ms 毫秒再松开：让按钮的按压 / 回弹弹簧动画完整包住打开瞬间 */
const pressAndHold = async (page, selector, holdMs) => {
  const box = await page.locator(selector).boundingBox();
  if (!box) throw new Error(`找不到 ${selector} 的盒模型`);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await settle(page);
  await page.mouse.down();
  await page.waitForTimeout(holdMs);
  await page.mouse.up();
};

async function dropdownMotion(browser) {
  const { context, page } = await open(browser, 'dropdown', MORE_TRIGGER);
  try {
    await bringIntoView(page, MORE_TRIGGER);
    await startDropdownSampler(page);
    await pressAndHold(page, MORE_TRIGGER, 120);
    await page.waitForFunction(() => window.__lgMotion?.done === true, undefined, { timeout: 6000 });
    const sample = await page.evaluate(() => window.__lgMotion);
    const frames = sample?.frames ?? [];
    const visible = frames.length > 0;

    check('下拉菜单：按住 120ms 松开后打开', visible, `采样到 ${frames.length} 个可见帧`);
    if (visible) {
      const first = frames[0];
      const last = frames[frames.length - 1];
      const lefts = frames.map((frame) => frame.left);
      const drift = Math.max(...lefts) - Math.min(...lefts);
      const span = last.t - first.t;
      check(
        '下拉菜单：从首次可见到动效结束 x 漂移 <= 1.5px',
        drift <= 1.5,
        `drift ${px(drift)}px（left ${px(Math.min(...lefts))} → ${px(Math.max(...lefts))}），${frames.length} 帧 / ${span}ms`,
      );
      check(
        '下拉菜单：采样窗口覆盖完整入场动效',
        span >= 500 && frames.length >= 10,
        `${frames.length} 帧 / ${span}ms`,
      );
      check(
        '下拉菜单：动效结束后菜单仍在视口内可见',
        last.left > 0 &&
          last.left < VIEWPORT.width - 1 &&
          last.width > 1,
        `left ${px(last.left)} width ${px(last.width)}`,
      );
      check(
        '下拉菜单：菜单项内容可见',
        await page
          .locator(DROPDOWN_MENU)
          .first()
          .evaluate((el) => el.textContent?.includes('导出') ?? false),
      );
    }
  } finally {
    await context.close();
  }
}

/* ============================= 2) 气泡浮层 ============================= */

/** 从气泡面板（承载文字的那一层）往上走到 html，收集每一层的 opacity */
const popoverReport = (page) =>
  page.evaluate((panelSelector) => {
    const panel = document.querySelector(panelSelector);
    if (!panel) return { found: false };
    const chain = [];
    for (let node = panel; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      chain.push({
        tag: node.tagName.toLowerCase(),
        cls: typeof node.className === 'string' ? node.className.trim().slice(0, 72) : '',
        opacity: Number.parseFloat(style.opacity),
        display: style.display,
        visibility: style.visibility,
      });
    }
    const rect = panel.getBoundingClientRect();
    return {
      found: true,
      chain,
      opacity: chain.map((item) => item.opacity),
      rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
      title: panel.querySelector('.ant-popover-title')?.textContent?.trim() ?? '',
      body: panel.textContent?.trim() ?? '',
    };
  }, POPOVER_PANEL);

const waitPopover = (page, visible) =>
  page.waitForFunction(
    (wantVisible) => {
      const panel = document.querySelector('.ant-popover-container');
      const shown =
        !!panel &&
        panel.getClientRects().length > 0 &&
        getComputedStyle(panel).visibility !== 'hidden' &&
        getComputedStyle(panel).display !== 'none';
      return wantVisible ? shown : !shown;
    },
    visible,
    { timeout: 4000 },
  );

/**
 * 页面内的 rAF 采样器：hover 之前挂上，从面板第一次可见起连续采 500ms，
 * 每帧记录 .ant-popover-container 的全部祖先 opacity。
 *
 * 可见判定只看几何与渲染（有盒、display / visibility 正常、在视口内），不看 opacity，
 * 所以入场早期的帧同样会被采样到 —— 这正是「只等 zoom 动效结束再读」会漏掉的那一段。
 *
 * animated 标记只用于诊断：antd 的 zoom-big 入场动效把 opacity 从 0 渐变到 1，类名挂在
 * 浮层根节点（.ant-popover）上；它同样属于「可见帧的祖先」，同样必须 opacity 为 1，
 * 否则淡入期间背景文字就会从玻璃里透出来。
 */
const startPopoverSampler = (page, panelSelector) =>
  page.evaluate(
    ({ sel, windowMs }) => {
      const state = {
        frames: [],
        done: false,
        startedAt: performance.now(),
        firstVisibleAt: 0,
      };
      window.__lgPopover = state;
      const HARD_TIMEOUT = 4000;

      const readFrame = () => {
        const panel = document.querySelector(sel);
        if (!panel) return { visible: false, chain: [] };
        const rect = panel.getBoundingClientRect();
        const panelStyle = getComputedStyle(panel);
        const chain = [];
        for (let node = panel; node; node = node.parentElement) {
          const style = getComputedStyle(node);
          const cls = typeof node.className === 'string' ? node.className.trim() : '';
          chain.push({
            tag: node.tagName.toLowerCase(),
            cls: cls.slice(0, 64),
            opacity: Number.parseFloat(style.opacity),
            // antd 浮层动效类：ant-zoom-big-appear / -appear-active / -enter-active / -leave
            animated: /-(appear|enter|leave)(-|$)/.test(cls),
            display: style.display,
            visibility: style.visibility,
          });
        }
        const rendered =
          rect.width > 1 &&
          rect.height > 1 &&
          panelStyle.display !== 'none' &&
          panelStyle.visibility !== 'hidden' &&
          rect.left < window.innerWidth &&
          rect.top < window.innerHeight &&
          rect.right > 0 &&
          rect.bottom > 0;
        return {
          visible: rendered,
          chain,
          rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
          title: panel.querySelector('.ant-popover-title')?.textContent?.trim() ?? '',
        };
      };

      const tick = () => {
        if (state.done) return;
        const now = performance.now();
        const frame = readFrame();
        const t = Math.round(now - state.startedAt);
        if (frame.visible) {
          if (!state.firstVisibleAt) state.firstVisibleAt = now;
          state.frames.push({ t, ...frame });
        }
        // 首次可见后再采 500ms；一直不可见也要有硬超时，避免空转
        const expired = state.firstVisibleAt
          ? now - state.firstVisibleAt >= windowMs
          : now - state.startedAt > HARD_TIMEOUT;
        if (expired) {
          state.done = true;
          return;
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    },
    { sel: panelSelector, windowMs: POPOVER_SAMPLE_MS },
  );

const waitPopoverSample = (page) =>
  page.waitForFunction(() => window.__lgPopover?.done === true, undefined, { timeout: 8000 });

const readPopoverSample = (page) => page.evaluate(() => window.__lgPopover);

const hoverCenter = async (page, selector) => {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`找不到 ${selector} 的盒模型`);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
};

async function popoverMotion(browser) {
  const { context, page } = await open(browser, 'popover', '#popover');
  try {
    await bringIntoView(page, '#popover');

    // 关键顺序：采样器先挂上，再移动指针；入场早期的帧不会被跳过
    await startPopoverSampler(page, POPOVER_PANEL);
    await hoverCenter(page, POPOVER_TRIGGER);
    await waitPopover(page, true);
    await waitPopoverSample(page);

    const sample = await readPopoverSample(page);
    const frames = sample?.frames ?? [];
    const span = frames.length ? frames[frames.length - 1].t - frames[0].t : 0;
    check(
      '气泡：悬停第一只按钮后浮层打开',
      frames.length > 0,
      `采样到 ${frames.length} 个可见帧`,
    );
    check(
      '气泡：首次可见帧起连续采样满 500ms',
      frames.length >= 8 && span >= POPOVER_SAMPLE_MS - 20,
      `${frames.length} 帧 / ${span}ms`,
    );
    check(
      '气泡：标题卡片显示「整理方式」',
      frames.some((frame) => frame.title.includes('整理方式')),
      frames[0]?.title ?? '未找到面板',
    );

    // 逐帧展开：每个可见帧的面板自身与每一层祖先都必须是完全不透明，
    // 不豁免任何动效类 —— 淡入期间父级 opacity < 1 同样会让背景文字透上来
    const offenders = [];
    let animatedFrames = 0;
    for (const frame of frames) {
      if (frame.chain.some((item) => item.animated)) animatedFrames += 1;
      const bad = frame.chain.filter((item) => !(item.opacity >= 0.999));
      for (const item of bad) {
        offenders.push({
          t: frame.t,
          label: `${item.tag}.${item.cls || '(无类名)'}`,
          opacity: item.opacity,
          animated: item.animated,
        });
      }
    }
    check(
      '气泡：首次可见起所有可见帧的祖先 opacity 均为 1（不透字）',
      frames.length > 0 && offenders.length === 0,
      offenders.length
        ? offenders
            .slice(0, 6)
            .map(
              (item) =>
                `t=${item.t}ms ${item.label}${item.animated ? '[入场动效]' : ''} opacity=${px(item.opacity)}`,
            )
            .join(' | ')
        : `${frames.length} 帧 / 每帧祖先 ${frames[0]?.chain.length ?? 0} 层`,
    );
    console.log(
      `      采样 ${frames.length} 帧 / ${span}ms，其中带 antd 入场动效类的帧 ${animatedFrames} 个；面板自身 opacity 最低 ${px(
        Math.min(...frames.map((frame) => frame.chain[0].opacity)),
      )}`,
    );

    const opened = await popoverReport(page);
    check(
      '气泡：浮层落在视口内',
      opened.found && opened.rect.left >= 0 && opened.rect.top >= 0,
      JSON.stringify(opened.rect),
    );

    // 指针移开 -> 关闭并隐藏
    await page.mouse.move(12, VIEWPORT.height - 12);
    await waitPopover(page, false);
    const closed = await popoverReport(page);
    check(
      '气泡：指针移开后隐藏',
      !closed.found ||
        closed.rect.width <= 0 ||
        closed.rect.height <= 0 ||
        closed.chain.some((item) => item.display === 'none') ||
        closed.chain.some((item) => item.visibility === 'hidden'),
      closed.found ? JSON.stringify(closed.rect) : '面板已移除',
    );

    // 再次悬停 -> 重新打开
    await startPopoverSampler(page, POPOVER_PANEL);
    await hoverCenter(page, POPOVER_TRIGGER);
    await waitPopover(page, true);
    await waitPopoverSample(page);
    const reopened = await readPopoverSample(page);
    const reopenFrames = reopened?.frames ?? [];
    const reopenOffenders = reopenFrames.flatMap((frame) =>
      frame.chain
        .filter((item) => !(item.opacity >= 0.999))
        .map((item) => `t=${frame.t}ms ${item.tag}.${item.cls || '(无类名)'} opacity=${px(item.opacity)}`),
    );
    check(
      '气泡：再次悬停可重新打开',
      reopenFrames.length > 0,
      `采样到 ${reopenFrames.length} 个可见帧`,
    );
    check(
      '气泡：重开全程祖先 opacity 均为 1（不透字）',
      reopenFrames.length > 0 && reopenOffenders.length === 0,
      reopenOffenders.slice(0, 6).join(' | '),
    );
    check(
      '气泡：重新打开后标题仍在',
      reopenFrames.some((frame) => frame.title.includes('整理方式')),
      reopenFrames[0]?.title ?? '未找到面板',
    );
  } finally {
    await context.close();
  }
}

/* ============================= 3) 表单输入 ============================= */

const focusState = (page) =>
  page.evaluate((inputSelector) => {
    const readStyle = (el) => {
      const style = getComputedStyle(el);
      return {
        outlineWidth: Number.parseFloat(style.outlineWidth) || 0,
        outlineStyle: style.outlineStyle,
        outlineColor: style.outlineColor,
        borderColor: style.borderColor,
        boxShadow: style.boxShadow,
      };
    };
    const input = document.querySelector(inputSelector);
    if (!input) return null;
    const shell = input.closest('.ant-input-outlined') || input;
    return {
      focused: document.activeElement === input,
      focusVisible: input.matches(':focus-visible'),
      input: readStyle(input),
      shell: shell === input ? null : { ...readStyle(shell), cls: shell.className },
      fieldFocusToken: getComputedStyle(document.documentElement)
        .getPropertyValue('--lg-field-focus')
        .trim(),
      focusRingToken: getComputedStyle(document.documentElement)
        .getPropertyValue('--lg-focus-ring')
        .trim(),
    };
  }, FORM_INPUT);

/** 只在括号外切逗号：rgba(...) 里的逗号不能当分隔符 */
const splitTopLevel = (value) => {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const char of value) {
    if (char === '(') depth += 1;
    else if (char === ')') depth -= 1;
    if (char === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
      continue;
    }
    current += char;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
};

/** 只挑会形成第二圈的外层阴影（非 inset 且 blur / spread > 0） */
const outerRings = (boxShadow) => {
  if (!boxShadow || boxShadow === 'none') return [];
  return splitTopLevel(boxShadow).filter((layer) => {
    if (/\binset\b/.test(layer)) return false;
    const lengths = (layer.match(/-?\d*\.?\d+px/g) ?? []).map((token) => Number.parseFloat(token));
    const blur = lengths[2] ?? 0;
    const spread = lengths[3] ?? 0;
    return blur > 0 || spread > 0;
  });
};

const outlineRings = (style) =>
  style && style.outlineWidth >= 1 && style.outlineStyle !== 'none'
    ? [`${style.outlineStyle} ${style.outlineWidth}px ${style.outlineColor}`]
    : [];

/** 纯键盘聚焦：#form input 前一个可聚焦元素上按 Tab 进入，失败则继续 Tab 兜底 */
const focusInputByKeyboard = async (page) => {
  await page.evaluate((selector) => {
    const active = document.activeElement;
    if (active instanceof HTMLElement) active.blur();
    const input = document.querySelector(selector);
    const tabbables = Array.from(
      document.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter(
      (el) =>
        el.offsetParent !== null &&
        !el.closest('.ant-dropdown, .ant-popover, .ant-tooltip, .ant-select-dropdown'),
    );
    const before = tabbables.slice(0, Math.max(tabbables.indexOf(input), 0)).reverse()[0];
    if (before) before.focus();
  }, FORM_INPUT);

  for (let i = 0; i < 120; i += 1) {
    const onInput = await page.evaluate(
      (selector) => document.activeElement === document.querySelector(selector),
      FORM_INPUT,
    );
    if (onInput) return true;
    await page.keyboard.press('Tab');
  }
  return page.evaluate(
    (selector) => document.activeElement === document.querySelector(selector),
    FORM_INPUT,
  );
};

async function inputFocus(browser) {
  const { context, page } = await open(browser, 'form', FORM_INPUT);
  try {
    await bringIntoView(page, '#form');
    const resting = await focusState(page);
    check('表单输入：初始未聚焦', !!resting && !resting.focused);

    // 真实指针点击
    await page.locator(FORM_INPUT).click();
    await settle(page);
    await page.waitForTimeout(180);
    await settle(page);
    const pointer = await focusState(page);
    check('表单输入：鼠标点击后聚焦', !!pointer && pointer.focused);
    const pointerOutlines = pointer
      ? [...outlineRings(pointer.input), ...outlineRings(pointer.shell)]
      : [];
    const pointerRings = pointer
      ? [...outerRings(pointer.input.boxShadow), ...outerRings(pointer.shell?.boxShadow)]
      : [];
    check(
      '表单输入：鼠标点击后没有 outline 外圈',
      pointerOutlines.length === 0,
      pointerOutlines.join(' | '),
    );
    check(
      '表单输入：鼠标点击后没有第二层蓝色光环（无双圈）',
      pointerRings.length === 0,
      pointerRings.join(' | ') || (pointer ? pointer.input.boxShadow : ''),
    );

    // 键盘 Tab 聚焦
    const tabbed = await focusInputByKeyboard(page);
    await settle(page);
    await page.waitForTimeout(120);
    await settle(page);
    const keyboard = await focusState(page);
    check(
      '表单输入：键盘 Tab 后聚焦且命中 :focus-visible',
      tabbed && !!keyboard && keyboard.focused && keyboard.focusVisible,
      keyboard ? `focused=${keyboard.focused} focusVisible=${keyboard.focusVisible}` : '未找到输入框',
    );

    const keyboardOutlines = keyboard
      ? [...outlineRings(keyboard.input), ...outlineRings(keyboard.shell)]
      : [];
    const keyboardRings = keyboard
      ? [...outerRings(keyboard.input.boxShadow), ...outerRings(keyboard.shell?.boxShadow)]
      : [];
    const borderOf = (state) => (state?.shell ?? state?.input)?.borderColor;
    const borderMoved =
      !!keyboard && !!resting && borderOf(keyboard) !== borderOf(resting);
    const focusIndicator =
      keyboardOutlines.length > 0 || keyboardRings.length > 0 || borderMoved;
    check(
      '表单输入：键盘 Tab 后仍有可辨焦点样式',
      focusIndicator,
      `outline=${keyboardOutlines.join(' | ') || 'none'} ring=${keyboardRings.length} border ${borderOf(resting)} → ${borderOf(keyboard)}（token ${keyboard?.fieldFocusToken ?? '无'}）`,
    );
  } finally {
    await context.close();
  }
}

/* ========================= 4) 暗色弹窗按钮层级 ========================= */

const relativeLuminance = ({ r, g, b }) => {
  const channel = (value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};

/** top 盖在 bottom 上之后的实色 */
const over = (top, bottom) => ({
  r: top.r * top.a + bottom.r * (1 - top.a),
  g: top.g * top.a + bottom.g * (1 - top.a),
  b: top.b * top.a + bottom.b * (1 - top.a),
  a: top.a + bottom.a * (1 - top.a),
});

/** 文字对实色底色的 WCAG 对比度（文字本身可能带 alpha，先合到底色上） */
const contrastRatio = (text, background) => {
  const solid = over(text, background);
  const a = relativeLuminance(solid);
  const b = relativeLuminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};

const colorDistance = (a, b) => Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
const rgbText = ({ r, g, b }) => `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;

/**
 * 暗色弹窗的按钮报告：只在「当前可见」的 .ant-modal-container 里取主 / 取消按钮，
 * 同时把各自的底色沿祖先链合成为真实渲染色（玻璃面是半透明 + 渐变，取最近的实色近似）。
 */
const darkModalReport = (page) =>
  page.evaluate(({ containerSel, primarySel, cancelSel }) => {
    const parse = (value) => {
      if (!value || value === 'none' || value === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
      const functional = value.match(/rgba?\(([^)]+)\)/);
      if (!functional) return { r: 0, g: 0, b: 0, a: 0 };
      const parts = functional[1].split(/[,/\s]+/).filter(Boolean).map(Number);
      return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
    };
    const over = (top, bottom) => ({
      r: top.r * top.a + bottom.r * (1 - top.a),
      g: top.g * top.a + bottom.g * (1 - top.a),
      b: top.b * top.a + bottom.b * (1 - top.a),
      a: top.a + bottom.a * (1 - top.a),
    });
    const surfaceParts = getComputedStyle(document.documentElement)
      .getPropertyValue('--lg-surface')
      .trim()
      .split(/\s+/)
      .map(Number);
    const base =
      surfaceParts.length === 3 && surfaceParts.every(Number.isFinite)
        ? { r: surfaceParts[0], g: surfaceParts[1], b: surfaceParts[2], a: 1 }
        : { r: 255, g: 255, b: 255, a: 1 };
    const rendered = (el) => {
      const layers = [];
      for (let node = el; node; node = node.parentElement) {
        const color = parse(getComputedStyle(node).backgroundColor);
        if (color.a > 0) layers.push(color);
        if (color.a >= 0.999) break;
      }
      let out = base;
      for (let i = layers.length - 1; i >= 0; i -= 1) out = over(layers[i], out);
      return out;
    };
    const read = (el) => {
      if (!el) return null;
      const style = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return {
        text: el.textContent?.trim() ?? '',
        background: parse(style.backgroundColor),
        rendered: rendered(el),
        color: parse(style.color),
        height: rect.height,
        radius: style.borderRadius,
        fontWeight: Number(style.fontWeight) || 400,
      };
    };
    const container = [...document.querySelectorAll(containerSel)].find((el) => {
      const style = getComputedStyle(el);
      return (
        el.getClientRects().length > 0 &&
        style.display !== 'none' &&
        style.visibility !== 'hidden'
      );
    });
    if (!container) return { found: false };
    return {
      found: true,
      appearance: document.documentElement.dataset.lgAppearance ?? '',
      container: read(container),
      primary: read(container.querySelector(primarySel)),
      cancel: read(container.querySelector(cancelSel)),
    };
  }, { containerSel: MODAL_CONTAINER, primarySel: MODAL_PRIMARY, cancelSel: MODAL_CANCEL });

async function darkModalHierarchy(browser) {
  const { context, page } = await open(browser, 'theme', SEGMENTED);
  try {
    // 切到暗色外观：分段控件里的「深色」
    await bringIntoView(page, '#theme');
    await page.locator(`${SEGMENTED} .ant-segmented-item`, { hasText: '深色' }).click();
    await page.waitForFunction(() => document.documentElement.dataset.lgAppearance === 'dark');
    await page.mouse.move(12, VIEWPORT.height - 12);
    await settle(page);

    // 暗色外观跨路由保留：切到 #dialogs 后弹窗必须仍是暗色
    await goRoute(page, 'dialogs');
    await bringIntoView(page, '#dialogs');
    await page.getByRole('button', { name: MODAL_TRIGGER_NAME, exact: true }).click();
    await page.waitForSelector(MODAL_CONTAINER, { state: 'visible' });
    await page.mouse.move(12, VIEWPORT.height - 12);
    await settle(page);
    await page.waitForTimeout(400); // 等 zoom-big 入场动效结束
    await settle(page);

    const report = await darkModalReport(page);
    const { container, primary, cancel } = report;
    const both = !!container && !!primary && !!cancel;
    check(
      '暗色弹窗：命中可见弹窗与主按钮、取消按钮',
      report.found && report.appearance === 'dark' && both,
      `appearance=${report.appearance} primary=${primary?.text ?? '缺失'} cancel=${cancel?.text ?? '缺失'}`,
    );
    if (!both) return;

    const brandBlueDistance = colorDistance(primary.background, BRAND_BLUE);
    const channelSpread =
      Math.max(primary.background.r, primary.background.g, primary.background.b) -
      Math.min(primary.background.r, primary.background.g, primary.background.b);
    check(
      '暗色弹窗：主按钮为不透明中性浅底（不是品牌蓝）',
      primary.background.a >= 0.99 &&
        channelSpread <= 8 &&
        relativeLuminance(primary.background) >= 0.7 &&
        brandBlueDistance >= 80,
      `底色 ${rgbText(primary.background)} alpha=${px(primary.background.a)} 通道差 ${px(channelSpread)} 距品牌蓝 ${px(brandBlueDistance)}`,
    );
    check(
      '暗色弹窗：取消按钮为半透明中性底，材质与主按钮不同',
      cancel.background.a < 0.99 && colorDistance(cancel.background, BRAND_BLUE) >= 80,
      `底色 rgba(${Math.round(cancel.background.r)}, ${Math.round(cancel.background.g)}, ${Math.round(cancel.background.b)}, ${px(cancel.background.a)})`,
    );

    const primaryLuminance = relativeLuminance(primary.rendered);
    const cancelLuminance = relativeLuminance(cancel.rendered);
    const containerLuminance = relativeLuminance(container.rendered);
    check(
      '暗色弹窗：主按钮合成亮度明显高于取消按钮（层级）',
      primaryLuminance - cancelLuminance >= 0.3,
      `主 ${px(primaryLuminance)} / 取消 ${px(cancelLuminance)}（${rgbText(primary.rendered)} / ${rgbText(cancel.rendered)}）`,
    );
    check(
      '暗色弹窗：取消按钮贴近弹窗玻璃面，主按钮浮出可见（层级方向）',
      primaryLuminance - containerLuminance >= 0.2 &&
        Math.abs(cancelLuminance - containerLuminance) <= 0.15,
      `主 ${px(primaryLuminance)} / 取消 ${px(cancelLuminance)} / 弹窗面 ${px(containerLuminance)}`,
    );

    const primaryContrast = contrastRatio(primary.color, primary.rendered);
    const cancelContrast = contrastRatio(cancel.color, cancel.rendered);
    check(
      '暗色弹窗：主按钮文字对比度 >= 4.5',
      primaryContrast >= 4.5,
      `文字 rgba(${Math.round(primary.color.r)}, ${Math.round(primary.color.g)}, ${Math.round(primary.color.b)}, ${px(primary.color.a)}) 对 ${rgbText(primary.rendered)} = ${px(primaryContrast)}:1`,
    );
    check(
      '暗色弹窗：取消按钮文字对比度 >= 4.5',
      cancelContrast >= 4.5,
      `文字 rgba(${Math.round(cancel.color.r)}, ${Math.round(cancel.color.g)}, ${Math.round(cancel.color.b)}, ${px(cancel.color.a)}) 对 ${rgbText(cancel.rendered)} = ${px(cancelContrast)}:1`,
    );

    check(
      '暗色弹窗：两枚按钮同高同圆角（层级只靠颜色与字重）',
      Math.abs(primary.height - cancel.height) <= 0.5 &&
        primary.radius === cancel.radius &&
        primary.fontWeight > cancel.fontWeight,
      `高 ${px(primary.height)} / ${px(cancel.height)}，圆角 ${primary.radius} / ${cancel.radius}，字重 ${primary.fontWeight} / ${cancel.fontWeight}`,
    );
  } finally {
    await context.close();
  }
}

/* =========================== 5) 分段控件底色 =========================== */

/** 分段控件的底色报告：轨道 / 选中项 / 未选中项，底色都合成成真实渲染色 */
const segmentedSurfaceReport = (page) =>
  page.evaluate(({ rootSel, selectedSel, otherSel }) => {
    const parse = (value) => {
      if (!value || value === 'none' || value === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
      const functional = value.match(/rgba?\(([^)]+)\)/);
      if (!functional) return { r: 0, g: 0, b: 0, a: 0 };
      const parts = functional[1].split(/[,/\s]+/).filter(Boolean).map(Number);
      return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
    };
    const over = (top, bottom) => ({
      r: top.r * top.a + bottom.r * (1 - top.a),
      g: top.g * top.a + bottom.g * (1 - top.a),
      b: top.b * top.a + bottom.b * (1 - top.a),
      a: top.a + bottom.a * (1 - top.a),
    });
    const surfaceParts = getComputedStyle(document.documentElement)
      .getPropertyValue('--lg-surface')
      .trim()
      .split(/\s+/)
      .map(Number);
    const base =
      surfaceParts.length === 3 && surfaceParts.every(Number.isFinite)
        ? { r: surfaceParts[0], g: surfaceParts[1], b: surfaceParts[2], a: 1 }
        : { r: 255, g: 255, b: 255, a: 1 };
    const rendered = (el) => {
      const layers = [];
      for (let node = el; node; node = node.parentElement) {
        const color = parse(getComputedStyle(node).backgroundColor);
        if (color.a > 0) layers.push(color);
        if (color.a >= 0.999) break;
      }
      let out = base;
      for (let i = layers.length - 1; i >= 0; i -= 1) out = over(layers[i], out);
      return out;
    };
    const read = (el) => {
      if (!el) return null;
      const style = getComputedStyle(el);
      return {
        label: el.textContent?.trim() ?? '',
        background: parse(style.backgroundColor),
        rendered: rendered(el),
      };
    };
    const track = document.querySelector(rootSel);
    return {
      appearance: document.documentElement.dataset.lgAppearance ?? '',
      track: read(track),
      selected: read(document.querySelector(selectedSel)),
      other: read(document.querySelector(otherSel)),
      thumb: !!document.querySelector(`${rootSel} .ant-segmented-thumb`),
    };
  }, { rootSel: SEGMENTED, selectedSel: SEGMENTED_SELECTED, otherSel: SEGMENTED_OTHER });

/**
 * 分段控件的底色断言：选中项自带不透明胶囊底，未选中项自己不画底、透出半透明轨道，
 * 两者的声明底色必须不同（颜色串 + alpha 都要不同），轨道本身仍然是玻璃。
 * 这样既能抓住「选中项没底 = 选中态看不出来」，也能抓住「未选中项被涂成和选中一样的实色」。
 */
const assertSegmentedSurface = (label, report) => {
  const { track, selected, other } = report;
  check(
    `${label}：分段控件轨道、选中项与未选中项都存在`,
    !!track && !!selected && !!other && !report.thumb,
    `track=${track?.label ?? '缺失'} selected=${selected?.label ?? '缺失'} other=${other?.label ?? '缺失'} thumb=${report.thumb}`,
  );
  if (!track || !selected || !other) return;
  check(
    `${label}：选中项为不透明实色胶囊`,
    selected.background.a >= 0.99,
    `选中底色 ${rgbText(selected.background)} alpha=${px(selected.background.a)}`,
  );
  check(
    `${label}：未选中项不自绘底色（透出轨道）`,
    other.background.a <= 0.02,
    `未选中底色 ${rgbText(other.background)} alpha=${px(other.background.a)}`,
  );
  const sameFill =
    Math.abs(selected.background.a - other.background.a) <= 0.01 &&
    colorDistance(selected.background, other.background) <= 2;
  check(
    `${label}：选中底色与非选中底色不同`,
    !sameFill,
    `选中 ${rgbText(selected.background)} alpha=${px(selected.background.a)} vs 未选中 ${rgbText(other.background)} alpha=${px(other.background.a)}`,
  );
  const renderedDistance = colorDistance(selected.rendered, other.rendered);
  check(
    `${label}：选中胶囊与非选中区域合成后仍可辨`,
    renderedDistance >= 16,
    `选中 ${rgbText(selected.rendered)} / 非选中 ${rgbText(other.rendered)} / 距离 ${px(renderedDistance)}`,
  );
  check(
    `${label}：轨道仍是半透明玻璃底，不与选中项同材质`,
    track.background.a > 0.1 && track.background.a <= 0.95,
    `轨道底色 ${rgbText(track.background)} alpha=${px(track.background.a)}`,
  );
  check(
    `${label}：选中项为中性胶囊（不是品牌蓝色块）`,
    colorDistance(selected.background, BRAND_BLUE) >= 100,
    `选中 ${rgbText(selected.background)} 距品牌蓝 ${px(colorDistance(selected.background, BRAND_BLUE))}`,
  );
};

async function segmentedSurface(browser) {
  const { context, page } = await open(browser, 'theme', SEGMENTED);
  try {
    await bringIntoView(page, '#theme');
    await page.mouse.move(12, VIEWPORT.height - 12);
    await settle(page);

    const light = await segmentedSurfaceReport(page);
    check('分段控件（亮色）：处于亮色外观', light.appearance === 'light', light.appearance);
    assertSegmentedSurface('分段控件（亮色）', light);
    check(
      '分段控件（亮色）：选中底色跟随亮色外观（高亮中性浅色）',
      !!light.selected &&
        relativeLuminance(light.selected.background) >= 0.85,
      `选中 ${light.selected ? rgbText(light.selected.background) : '缺失'} / 轨道 ${light.track ? rgbText(light.track.rendered) : '缺失'}`,
    );

    // 切到暗色：等胶囊位移动效结束、.ant-segmented-thumb 退场后再量底色
    await page.locator(`${SEGMENTED} .ant-segmented-item`, { hasText: '深色' }).click();
    await page.waitForFunction(
      (rootSel) => {
        const track = document.querySelector(rootSel);
        return (
          document.documentElement.dataset.lgAppearance === 'dark' &&
          !!track?.querySelector('.ant-segmented-item-selected') &&
          !track.hasAttribute('data-lg-seg-motion') &&
          !track.querySelector('.ant-segmented-thumb')
        );
      },
      SEGMENTED,
      { timeout: 4000 },
    );
    await page.mouse.move(12, VIEWPORT.height - 12);
    await settle(page);
    await page.waitForTimeout(150);
    await settle(page);

    const dark = await segmentedSurfaceReport(page);
    check('分段控件（暗色）：处于暗色外观', dark.appearance === 'dark', dark.appearance);
    assertSegmentedSurface('分段控件（暗色）', dark);
    check(
      '分段控件（暗色）：选中底色跟随暗色外观（提权中性灰，不是亮色残留）',
      !!dark.selected &&
        relativeLuminance(dark.selected.background) <= 0.2,
      `选中 ${dark.selected ? rgbText(dark.selected.background) : '缺失'} / 轨道 ${dark.track ? rgbText(dark.track.rendered) : '缺失'}`,
    );
    check(
      '分段控件：选中项随外观切换',
      light.selected?.label === '浅色' && dark.selected?.label === '深色',
      `${light.selected?.label ?? '缺失'} → ${dark.selected?.label ?? '缺失'}`,
    );
    check(
      '分段控件：亮暗两套选中底色不同',
      !!light.selected && !!dark.selected &&
        colorDistance(light.selected.rendered, dark.selected.rendered) >= 64,
      `亮 ${light.selected ? rgbText(light.selected.rendered) : '缺失'} / 暗 ${dark.selected ? rgbText(dark.selected.rendered) : '缺失'} / 距离 ${px(
        light.selected && dark.selected ? colorDistance(light.selected.rendered, dark.selected.rendered) : 0,
      )}`,
    );
  } finally {
    await context.close();
  }
}

/* ================================ 主流程 ================================ */

if (!CHROME) throw new Error('未找到 Chrome，请用 CHROME_PATH 指定可执行文件路径');

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
try {
  await dropdownMotion(browser);
  await popoverMotion(browser);
  await inputFocus(browser);
  await darkModalHierarchy(browser);
  await segmentedSurface(browser);
} finally {
  await browser.close();
}

console.log(failed ? `\n${failed} 项失败` : '\n全部通过');
process.exitCode = failed ? 1 : 0;
