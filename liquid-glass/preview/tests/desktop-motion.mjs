/**
 * 桌面动效与焦点回归：真实 Chrome + 真实指针 / 键盘，视口 1440×960。
 *
 * 三组互相独立的上下文，各自在预览站上复现一段桌面交互：
 * 1) 下拉菜单：在 #button 的「更多操作」按钮上按住 120ms 再松开（click 触发），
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
const VIEWPORT = { width: 1440, height: 960 };
const NAV_TIMEOUT = 100_000;
const POPOVER_SAMPLE_MS = 500;
const MORE_TRIGGER = '#button .ant-dropdown-trigger';
const DROPDOWN_MENU = '.ant-dropdown-menu';
const POPOVER_TRIGGER = '#popover .ant-btn';
const POPOVER_PANEL = '.ant-popover-container';
const FORM_INPUT = '#form input';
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

/** 独立上下文；动效断言要求系统没有开启减少运动 */
async function open(browser) {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    reducedMotion: 'no-preference',
  });
  const page = await context.newPage();
  // GitHub Pages 首屏较慢，显式给 100s 导航超时
  page.setDefaultNavigationTimeout(NAV_TIMEOUT);
  await page.goto(BASE_URL, { waitUntil: 'load', timeout: NAV_TIMEOUT });
  await page.waitForSelector('.demo-card#button');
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
  const { context, page } = await open(browser);
  try {
    await bringIntoView(page, '#button');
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
  const { context, page } = await open(browser);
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
      '气泡：标题卡片显示「气泡卡片」',
      frames.some((frame) => frame.title.includes('气泡卡片')),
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
      reopenFrames.some((frame) => frame.title.includes('气泡卡片')),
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
  const { context, page } = await open(browser);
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

/* ================================ 主流程 ================================ */

if (!CHROME) throw new Error('未找到 Chrome，请用 CHROME_PATH 指定可执行文件路径');

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
try {
  await dropdownMotion(browser);
  await popoverMotion(browser);
  await inputFocus(browser);
} finally {
  await browser.close();
}

console.log(failed ? `\n${failed} 项失败` : '\n全部通过');
process.exitCode = failed ? 1 : 0;
