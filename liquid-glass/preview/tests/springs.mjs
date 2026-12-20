/**
 * 弹簧动效回归：真实 Chrome + 真实指针，在 #switch / #slider / #segmented 三个演示页
 * 逐帧采样控件的过渡，亮暗两套外观各跑一遍，最后单独收一组 prefers-reduced-motion。
 * 全部断言只读真实渲染（rAF 采样 + getBoundingClientRect / 计算样式），不读 CSS 规则文本。
 *
 * 1) 开关：关闭原生过渡，实际采样弹簧驱动的把手。关→开必须采到严格位于两个
 *    终点之间的中间帧（证明是动画而不是瞬跳），最终停在开态终点；随后从开态点击、
 *    在动效中途再点一次（反转），落点必须回到原终点，且反转瞬间的手柄确实处于两终点之间。
 * 2) 滑块：按住手柄拖动时 ::after 处于 hover/active 档（宽高放大），松手、指针移开、
 *    失焦后必须缩回静止尺寸，即 scale 回到 1；拖动还必须真正改掉 aria-valuenow。
 *    单滑块与区间滑块各按住手柄每步只挪 4px、连续取 16 次中心位置，核对拖动过程中
 *    手柄位置持续变化（采样次数由步数固定，不依赖帧率）。
 * 3) 分段控件：切换选项时 thumb 位移同样要采到中间帧（它只在动效期间存在），动效结束后
 *    thumb 退场、选中项落在目标项。预览站没有禁用实例，克隆一份同一套样式的轨道补上
 *    ant-segmented-disabled，核对禁用选中胶囊换成更浅的半透明底、投影收掉、文字取
 *    antd 禁用色且 cursor 为 not-allowed。
 * 4) 减少动态：开关手柄 / 滑块手柄 ::after / 分段 thumb 的过渡时长必须为 0s，
 *    点击开关后直接到终点，没有中间帧。
 *
 * 运行（先启动预览站）：node liquid-glass/preview/tests/springs.mjs
 * 可选环境变量（与 desktop-controls.mjs 一致）：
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
const ROUTE_TIMEOUT = 15_000;
const TOP_BAR = '.topbar.lg-glass';
const SIDEBAR = '.sidebar.lg-glass';
const APPEARANCE = '切换亮暗外观';
const SWITCH = '#switch .ant-switch[aria-label="自动保存草稿"]';
const SWITCH_HANDLE = `${SWITCH} .ant-switch-handle`;
const SLIDER = '#slider .ant-slider';
const SLIDER_HANDLES = '#slider .canvas .ant-slider-handle';
const SEGMENTED = '#segmented .canvas .ant-segmented';
const SEGMENTED_ITEM = `${SEGMENTED} .ant-segmented-item`;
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
const near = (a, b, tolerance = 0.75) => Math.abs(a - b) <= tolerance;
const px = (value) => Number(value).toFixed(2);

/** 把外观切到目标档：只在当前不是目标档时点顶栏按钮，并等 data-lg-appearance 落地 */
async function setAppearance(page, dark) {
  const want = dark ? 'dark' : 'light';
  const current = await page.evaluate(() => document.documentElement.dataset.lgAppearance);
  if (current === want) return;
  await page.getByLabel(APPEARANCE).click();
  await page.waitForFunction((target) => document.documentElement.dataset.lgAppearance === target, want);
  await page.mouse.move(12, VIEWPORT.height - 12);
}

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

/** 独立上下文；动效断言要求系统没有开启减少运动 */
async function open(browser) {
  const context = await browser.newContext({ viewport: VIEWPORT, reducedMotion: 'no-preference' });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.setDefaultNavigationTimeout(60_000);
  await page.goto(routeUrl('switch'), { waitUntil: 'load' });
  await page.waitForSelector(TOP_BAR);
  await waitRoute(page, 'switch', SWITCH);
  return { context, page };
}

/** 两帧合帧后再量，避开滚动与样式写入的中间态 */
const settle = (page) =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );

/** 滚到视口中间，保证指针 / 采样坐标不被吸顶栏遮挡 */
async function bringIntoView(page, selector) {
  await page
    .locator(selector)
    .first()
    .evaluate((el) => {
      el.scrollIntoView({ block: 'center', behavior: 'auto' });
    });
  await settle(page);
}

/* ============================ 页面内 rAF 采样器 ============================ */

/** 采样开关手柄的中心 x，直到连续 10 帧不动且已超过 550ms，或 1.6s 硬超时 */
const startSwitchSampler = (page) =>
  page.evaluate((selector) => {
    const state = { frames: [], done: false, startedAt: performance.now() };
    window.__lgSpring = state;
    let last = Number.NaN;
    let stable = 0;
    const tick = () => {
      const handle = document.querySelector(selector);
      if (handle) {
        const rect = handle.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        state.frames.push({ t: Math.round(performance.now() - state.startedAt), x });
        stable = Math.abs(x - last) <= 0.05 ? stable + 1 : 0;
        last = x;
      }
      const elapsed = performance.now() - state.startedAt;
      state.done = (stable >= 10 && elapsed >= 550) || elapsed > 1600;
      if (!state.done) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, SWITCH_HANDLE);

// 采样实际可见的选中底。原生 thumb 在运动时仍在 DOM 中，但已透明。
const startThumbSampler = (page) =>
  page.evaluate((selector) => {
    const root = document.querySelector(selector);
    const group = root.querySelector('.ant-segmented-group');
    const state = { frames: [], done: false };
    window.__lgSpring = state;
    const tick = () => {
      if (state.done) return;
      const css = getComputedStyle(group, '::before');
      if (root.hasAttribute('data-lg-seg-motion') && css.opacity === '1') {
        const x = new DOMMatrixReadOnly(css.transform).m41;
        state.frames.push({ left: group.getBoundingClientRect().left + x, present: true });
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, SEGMENTED);

const finishSampler = async (page) => {
  await page.waitForFunction(() => window.__lgSpring?.done === true, undefined, { timeout: 5000 });
  return page.evaluate(() => window.__lgSpring.frames);
};

/** 严格位于两个位置之间（两端各留 0.6px，避免亚像素抖动误判）的帧数 */
const between = (frames, a, b, read = (frame) => frame.x, margin = 0.6) =>
  frames.filter((frame) => {
    const value = read(frame);
    return value > Math.min(a, b) + margin && value < Math.max(a, b) - margin;
  }).length;

/** 不同位置的数量：按 0.1px 归档，避开亚像素噪声 */
const distinct = (values) => new Set(values.map((value) => value.toFixed(1))).size;

/* ================================ 开关 ================================ */

/** 轨道、手柄的视口矩形与手柄 inset，用来核对静态终点与弹簧曲线 */
const switchReading = (page) =>
  page.evaluate((selector) => {
    const track = document.querySelector(selector);
    const handle = track?.querySelector('.ant-switch-handle');
    if (!track || !handle) return null;
    const t = track.getBoundingClientRect();
    const h = handle.getBoundingClientRect();
    const css = getComputedStyle(handle);
    return {
      checked: track.classList.contains('ant-switch-checked'),
      centerX: h.left + h.width / 2,
      width: h.width,
      inset: Number.parseFloat(css.top),
      transitionDuration: css.transitionDuration,
      transitionProperty: css.transitionProperty,
      track: { left: t.left, right: t.right, width: t.width, height: t.height },
    };
  }, SWITCH);

async function switchPass(page, label) {
  await bringIntoView(page, SWITCH);
  await page.mouse.move(12, VIEWPORT.height - 12);
  await settle(page);
  let on = await switchReading(page);
  if (!on.checked) {
    await page.locator(SWITCH).click();
    await page.waitForTimeout(550);
    on = await switchReading(page);
  }
  check(
    `${label}：开关初始为开且手柄停在开态终点`,
    !!on && on.checked && near(on.centerX, on.track.right - on.inset - on.width / 2, 1),
    on ? `checked=${on.checked} x=${px(on.centerX)}` : '未找到开关',
  );
  check(
    `${label}：弹簧已接管，原生过渡关闭`,
    on.transitionDuration === '0s' &&
      (await page.locator(SWITCH).evaluate((el) => el.hasAttribute('data-lg-switch-spring'))),
    `${on.transitionProperty} / ${on.transitionDuration}`,
  );

  await page.locator(SWITCH).click();
  await page.waitForTimeout(550);
  const off = await switchReading(page);
  const travel = Math.abs(on.centerX - off.centerX);
  check(
    `${label}：关态落在关态终点，行程为标准档 30`,
    !off.checked &&
      near(off.centerX, off.track.left + off.inset + off.width / 2, 1) &&
      near(travel, 30, 0.5),
    `x=${px(off.centerX)} / 行程 ${px(travel)}`,
  );

  // 关 → 开：中间帧 + 最终落点
  await startSwitchSampler(page);
  await page.locator(SWITCH).click();
  const frames = await finishSampler(page);
  const afterOn = await switchReading(page);
  check(
    `${label}：关→开采到严格位于两终点之间的中间帧`,
    between(frames, off.centerX, on.centerX) >= 2,
    `${between(frames, off.centerX, on.centerX)} 帧 / 共 ${frames.length} 帧`,
  );
  check(
    `${label}：关→开最终停在开态终点`,
    afterOn.checked && near(afterOn.centerX, on.centerX, 0.75),
    `x=${px(afterOn.centerX)} / 终点 ${px(on.centerX)}`,
  );

  // 开 → 关 中途反转：动效跑到一半再点一次，必须掉头回到开态终点
  await startSwitchSampler(page);
  await page.locator(SWITCH).click();
  await page.waitForTimeout(80);
  const mid = await switchReading(page);
  check(
    `${label}：反转瞬间手柄处于两终点之间（真的在动）`,
    mid.centerX > off.centerX + 2 && mid.centerX < on.centerX - 2,
    `x=${px(mid.centerX)} / 区间 ${px(off.centerX)}–${px(on.centerX)}`,
  );
  await page.locator(SWITCH).click();
  await finishSampler(page);
  const back = await switchReading(page);
  check(
    `${label}：中途反转后回到原终点，没有继续飞向第一次点击的终点`,
    back.checked && near(back.centerX, on.centerX, 0.75),
    `x=${px(back.centerX)} / 开态终点 ${px(on.centerX)}`,
  );
}

/* ================================ 滑块 ================================ */

const DRAG_STEP = 4;
const DRAG_SAMPLES = 16;
const DRAG_MIN_POSITIONS = 12;

/** 读单只手柄中心 x：下标按页面内顺序，单滑块 0、区间滑块 1–2 */
const handleCenterX = (page, index) =>
  page.evaluate(
    ({ selector, index }) => {
      const knob = document.querySelectorAll(selector)[index];
      if (!knob) return Number.NaN;
      const rect = knob.getBoundingClientRect();
      return rect.left + rect.width / 2;
    },
    { selector: SLIDER_HANDLES, index },
  );

/**
 * 拖动回归：按住手柄后每一步只挪 4px 再读一次中心，采样次数由步数固定而非帧率。
 * 拖动被吞掉或手柄没跟手时，不同位置数量会明显塌下来。
 */
async function dragPositions(page, index, delta = -DRAG_STEP) {
  const box = await page.locator(SLIDER_HANDLES).nth(index).boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y, { steps: 3 });
  await page.mouse.down();
  const positions = [];
  for (let step = 1; step <= DRAG_SAMPLES; step += 1) {
    await page.mouse.move(x + delta * step, y);
    positions.push(await handleCenterX(page, index));
  }
  await page.mouse.up();
  return positions;
}

/** 手柄 ::after 的静止 / 放大档尺寸与当前值；拖动后要缩回静止尺寸 */
const sliderReading = (page) =>
  page.evaluate((sliderSelector) => {
    const track = document.querySelector(sliderSelector);
    const knob = track?.querySelector('.ant-slider-handle');
    if (!track || !knob) return null;
    const css = getComputedStyle(knob, '::after');
    const host = getComputedStyle(knob);
    return {
      scale: Number.parseFloat(css.scale),
      width: Number.parseFloat(css.width),
      height: Number.parseFloat(css.height),
      value: Number(knob.getAttribute('aria-valuenow')),
      dragging: knob.classList.contains('ant-slider-handle-dragging'),
    };
  }, SLIDER);

async function sliderPass(page, label) {
  await bringIntoView(page, SLIDER);
  await page.mouse.move(12, VIEWPORT.height - 12);
  await settle(page);
  const rest = await sliderReading(page);
  check(
    `${label}：滑块手柄初始为静止尺寸（scale 1）`,
    !!rest && rest.width > 0 && near(rest.width, rest.height, 0.5) && !rest.dragging,
    rest ? `::after ${px(rest.width)}×${px(rest.height)}` : '未找到滑块',
  );

  const box = await page.locator(`${SLIDER} .ant-slider-handle`).first().boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 3 });
  await page.waitForTimeout(240);
  const hovered = await sliderReading(page);
  check(
    `${label}：悬停时手柄放大（scale > 1）`,
    hovered.width > rest.width + 0.5,
    `${px(rest.width)} → ${px(hovered.width)}（scale ${px(hovered.width / rest.width)}）`,
  );

  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 - 90, box.y + box.height / 2, { steps: 8 });
  await page.waitForTimeout(120);
  const dragging = await sliderReading(page);
  check(
    `${label}：拖动中手柄保持放大档`,
    dragging.scale > 1.1 && dragging.dragging && dragging.width >= hovered.width - 0.5,
    `dragging=${dragging.dragging} / ${px(dragging.width)}`,
  );

  await page.mouse.up();
  await page.mouse.move(12, VIEWPORT.height - 12, { steps: 4 });
  // antd 拖完把焦点留在手柄上（键盘可继续调），:focus 同样会放大；先失焦再断言回弹
  await page.evaluate(() => document.activeElement?.blur?.());
  await page.waitForTimeout(320);
  const after = await sliderReading(page);
  const scale = after.width / rest.width;
  check(
    `${label}：拖动后手柄缩回静止尺寸，scale 回 1`,
    near(after.scale, 1, 0.02) &&
      near(scale, 1, 0.02) &&
      near(after.height, rest.height, 0.1) &&
      !after.dragging,
    `::after ${px(after.width)}×${px(after.height)} / scale ${px(scale)} / 静止 ${px(rest.width)}×${px(rest.height)}`,
  );
  check(
    `${label}：拖动真实改变了取值`,
    Number.isFinite(rest.value) && Number.isFinite(after.value) && rest.value !== after.value,
    `${rest.value} → ${after.value}`,
  );

  const singlePositions = await dragPositions(page, 0);
  const singleMoved = distinct(singlePositions);
  check(
    `${label}：单滑块拖动 16×4px 手柄位置持续变化`,
    singleMoved >= DRAG_MIN_POSITIONS,
    `${singleMoved}/${singlePositions.length} 个不同位置（${px(singlePositions[0])} → ${px(singlePositions.at(-1))}）`,
  );
  await page.mouse.move(12, VIEWPORT.height - 12, { steps: 4 });
  await page.evaluate(() => document.activeElement?.blur?.());
}

// 双滑块只反馈当前端点。用键盘触发一次真实的值变更，接着动态开启减少运动。
async function rangePass(page, label) {
  const range = page.locator('#slider .canvas .ant-slider').nth(1);
  const handles = range.locator('.ant-slider-handle');
  const first = handles.first();
  await range.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'auto' }));
  await settle(page);
  await page.mouse.move(12, VIEWPORT.height - 12);
  const read = () =>
    handles.evaluateAll((nodes) =>
      nodes.map((node) => ({
        value: Number(node.getAttribute('aria-valuenow')),
        scale: parseFloat(getComputedStyle(node, '::after').scale) || 1,
      })),
    );
  const rangePositions = await dragPositions(page, 1);
  const rangeMoved = distinct(rangePositions);
  check(
    `${label}：区间滑块拖动 16×4px 手柄位置持续变化`,
    rangeMoved >= DRAG_MIN_POSITIONS,
    `${rangeMoved}/${rangePositions.length} 个不同位置（${px(rangePositions[0])} → ${px(rangePositions.at(-1))}）`,
  );
  await page.mouse.move(12, VIEWPORT.height - 12, { steps: 4 });
  await page.evaluate(() => document.activeElement?.blur?.());
  const initial = await read();
  await first.press('ArrowRight');
  await page.waitForFunction(() => {
    const knob = document.querySelectorAll('#slider .canvas .ant-slider-handle')[1];
    return parseFloat(getComputedStyle(knob, '::after').scale) > 1.01;
  });
  const moving = await read();
  check(
    label + '：键盘只调整双滑块的活动端点',
    moving[0].value > initial[0].value && moving[1].value === initial[1].value && moving[1].scale === 1,
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForSelector('#slider .canvas [data-lg-slider]', { state: 'detached' });
  check(
    label + '：动态开启减少运动时，手柄即时复位',
    (await read()).every((h) => h.scale === 1),
  );
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.waitForSelector('#slider .canvas [data-lg-slider]');
}

/* ============================== 分段控件 ============================== */

const segmentedReading = (page) =>
  page.evaluate((rootSelector) => {
    const root = document.querySelector(rootSelector);
    if (!root) return null;
    const selected = root.querySelector('.ant-segmented-item-selected');
    return {
      selected: selected?.textContent?.trim() ?? null,
      thumb: !!root.querySelector('.ant-segmented-thumb'),
    };
  }, SEGMENTED);

/** 克隆一份分段控件补上 ant-segmented-disabled，核对禁用分支的胶囊与文字，用完即移除 */
const segmentedDisabledReport = (page) =>
  page.evaluate((rootSelector) => {
    const alphaOf = (color) => {
      const matched = color.match(/rgba?\(([^)]+)\)/);
      if (!matched) return 0;
      const parts = matched[1]
        .split(/[,/\s]+/)
        .filter(Boolean)
        .map(Number);
      return parts.length > 3 ? parts[3] : 1;
    };
    const read = (el) => {
      if (!el) return null;
      const css = getComputedStyle(el);
      return {
        color: css.color,
        cursor: css.cursor,
        background: css.backgroundColor,
        alpha: alphaOf(css.backgroundColor),
        shadow: css.boxShadow,
      };
    };
    const live = document.querySelector(rootSelector);
    const enabled = read(live.querySelector('.ant-segmented-item-selected'));
    const normalItem = read(live.querySelector('.ant-segmented-item:not(.ant-segmented-item-selected)'));
    const clone = live.cloneNode(true);
    clone.id = 'lg-segment-disabled-probe';
    clone.classList.add('ant-segmented-disabled');
    clone.style.cssText += 'position:fixed;left:-9999px;top:0;pointer-events:none;';
    document.body.append(clone);
    try {
      const disabled = read(clone.querySelector('.ant-segmented-item-selected'));
      const css = getComputedStyle(clone);
      return {
        enabled,
        normalItemColor: normalItem?.color ?? '',
        disabled,
        thumbBg: css.getPropertyValue('--lg-seg-thumb-bg').trim(),
        thumbShadow: css.getPropertyValue('--lg-seg-thumb-shadow').trim(),
        lightAlpha: css.getPropertyValue('--lg-light-alpha').trim(),
      };
    } finally {
      clone.remove();
    }
  }, SEGMENTED);

async function segmentedPass(page, label, target) {
  await bringIntoView(page, SEGMENTED);
  const before = await segmentedReading(page);
  check(
    `${label}：分段控件有选中项且静止时无 thumb`,
    !!before?.selected && !before.selected.includes(target) && !before.thumb,
    `选中 ${before?.selected} / thumb=${before?.thumb}`,
  );
  const fromBox = await page.locator(`${SEGMENTED} .ant-segmented-item-selected`).first().boundingBox();
  const targetItem = page.locator(SEGMENTED_ITEM, { hasText: target }).first();
  const targetBox = await targetItem.boundingBox();

  await startThumbSampler(page);
  await targetItem.click();
  await page.waitForFunction(
    ({ selector, text }) => {
      const root = document.querySelector(selector);
      return (
        root?.querySelector('.ant-segmented-item-selected')?.textContent.includes(text) &&
        !root.hasAttribute('data-lg-seg-motion') &&
        !root.querySelector('.ant-segmented-thumb')
      );
    },
    { selector: SEGMENTED, text: target },
    { timeout: 4000 },
  );
  const frames = await page.evaluate(() => {
    const frames = window.__lgSpring?.frames ?? [];
    if (window.__lgSpring) window.__lgSpring.done = true;
    return frames;
  });
  const after = await segmentedReading(page);
  const moved = frames.filter((frame) => frame.present);
  check(
    `${label}：分段切换采到 thumb 的中间帧`,
    moved.length >= 3 && between(moved, fromBox.x, targetBox.x, (frame) => frame.left, 2) >= 2,
    `${moved.length} 帧 / 中间 ${between(moved, fromBox.x, targetBox.x, (frame) => frame.left, 2)} 帧`,
  );
  check(
    `${label}：thumb 从原选中项出发、落在目标项附近`,
    near(moved[0]?.left ?? Number.NaN, fromBox.x, 4) &&
      near(moved.at(-1)?.left ?? Number.NaN, targetBox.x, 4),
    `${px(moved[0]?.left ?? NaN)} → ${px(moved.at(-1)?.left ?? NaN)}（目标 ${px(targetBox.x)}）`,
  );
  check(
    `${label}：动效结束后 thumb 退场、选中项落在目标项`,
    after.selected.includes(target) && !after.thumb,
    `选中 ${after.selected} / thumb=${after.thumb}`,
  );

  const disabled = await segmentedDisabledReport(page);
  check(
    `${label}：禁用分段控件无实例，克隆核对：选中胶囊换成更浅的半透明底`,
    !!disabled.disabled &&
      disabled.disabled.alpha > 0 &&
      disabled.disabled.alpha < 0.9 &&
      disabled.disabled.alpha < (disabled.enabled?.alpha ?? 1) - 0.2,
    `禁用 ${disabled.disabled?.background} vs 启用 ${disabled.enabled?.background} / token ${disabled.thumbBg}`,
  );
  check(
    `${label}：禁用分段控件收掉胶囊投影与指针高光`,
    disabled.thumbShadow === 'none' && disabled.lightAlpha === '0',
    `shadow=${disabled.thumbShadow} / light-alpha=${disabled.lightAlpha}`,
  );
  check(
    `${label}：禁用分段控件文字取禁用色、cursor 为 not-allowed`,
    disabled.disabled?.cursor === 'not-allowed' && disabled.disabled.color !== disabled.normalItemColor,
    `${disabled.disabled?.cursor} / ${disabled.disabled?.color} vs 普通项 ${disabled.normalItemColor}`,
  );
}

/* =========================== prefers-reduced-motion =========================== */

async function reducedMotion(browser) {
  const context = await browser.newContext({ viewport: VIEWPORT, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.setDefaultNavigationTimeout(60_000);
  try {
    await page.goto(routeUrl('switch'), { waitUntil: 'load' });
    await page.waitForSelector(TOP_BAR);
    await waitRoute(page, 'switch', SWITCH);
    await bringIntoView(page, SWITCH);
    const rest = await switchReading(page);
    check('减少动态：开关手柄过渡时长为 0s', rest.transitionDuration === '0s', rest.transitionDuration);

    await startSwitchSampler(page);
    await page.locator(SWITCH).click();
    const frames = await finishSampler(page);
    const after = await switchReading(page);
    const expected = after.checked
      ? after.track.right - after.inset - after.width / 2
      : after.track.left + after.inset + after.width / 2;
    check(
      '减少动态：开关点击后直接到终点，无中间帧',
      near(after.centerX, expected, 0.75) &&
        between(frames, rest.centerX, after.centerX, (frame) => frame.x, 1) === 0,
      `x=${px(after.centerX)} / 终点 ${px(expected)} / 中间 ${between(frames, rest.centerX, after.centerX, (frame) => frame.x, 1)} 帧`,
    );

    await goRoute(page, 'slider', SLIDER);
    const sliderDuration = await page
      .locator(`${SLIDER} .ant-slider-handle`)
      .first()
      .evaluate((el) => getComputedStyle(el, '::after').transitionDuration);
    check('减少动态：滑块手柄过渡时长为 0s', sliderDuration === '0s', sliderDuration);

    await goRoute(page, 'segmented', SEGMENTED);
    const thumbDuration = await page.evaluate((rootSelector) => {
      const group = document.querySelector(rootSelector)?.querySelector('.ant-segmented-group');
      if (!group) return null;
      const probe = document.createElement('div');
      probe.className = 'ant-segmented-thumb';
      group.append(probe);
      const duration = getComputedStyle(probe).transitionDuration;
      probe.remove();
      return duration;
    }, SEGMENTED);
    check('减少动态：分段 thumb 过渡时长为 0s', thumbDuration === '0s', thumbDuration);
  } finally {
    await context.close();
  }
}

/* ================================ 主流程 ================================ */

if (!CHROME) throw new Error('未找到 Chrome，请用 CHROME_PATH 指定可执行文件路径');

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
try {
  const { context, page } = await open(browser);
  for (const dark of [false, true]) {
    const label = dark ? '暗色' : '明亮';
    await setAppearance(page, dark);
    await switchPass(page, label);
    await goRoute(page, 'slider', SLIDER);
    await sliderPass(page, label);
    await rangePass(page, label);
    await goRoute(page, 'segmented', SEGMENTED);
    await segmentedPass(page, label, dark ? '时间线' : '网格');
    await goRoute(page, 'switch', SWITCH);
  }
  await context.close();
  await reducedMotion(browser);
} finally {
  await browser.close();
}

console.log(failed ? `\n${failed} 项失败` : '\n全部通过');
process.exitCode = failed ? 1 : 0;
