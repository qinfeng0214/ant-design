/**
 * 液态玻璃性能实测：真实 Chromium（Chrome / Edge），1440×960，亮暗两套外观各跑一遍。
 *
 * 采集口径（全部来自真实运行，缺数据就记 null / skip，不补假值）：
 * - rAF 帧间隔：逐帧 requestAnimationFrame 时间戳，统计 p50 / p95 / p99 / 最大间隔，
 *   以及 ≥50ms、≥100ms 的长帧数量；另收 PerformanceObserver 的 longtask 与
 *   long-animation-frame（浏览器支持时）。
 * - CPU：CDP SystemInfo.getProcessInfo 的 cpuTime 差分；Performance.getMetrics 的
 *   TaskDuration / ScriptDuration / LayoutDuration / RecalcStyleDuration 差分。
 * - 内存与 DOM：performance.memory、JSHeapUsedSize、Nodes / Documents /
 *   JSEventListeners、元素总量、玻璃面数量与是否带 url() 折射滤镜。
 * - GPU：CDP SystemInfo.getInfo 的 devices / auxAttributes、WebGL 未屏蔽渲染器字符串、
 *   backdrop-filter 能力探测；无头模式通常落到软件合成器，报告里保留原始字符串。
 *
 * 场景：
 * 1) #admin   .canvas .ant-table：1 万条数据的分页翻页与滚动。
 * 2) #workflow .canvas [data-testid=workflow-open]：抽屉浮层打开 / 关闭。
 * 3) #slider  .canvas .ant-slider：双滑块（或单滑块）双向拖动。
 * 4) #theme   .controls：SVG 真折射与“关闭（毛玻璃）”两种引擎对照，默认 SVG。
 *
 * 运行（先启动预览站）：
 *   node liquid-glass/preview/tests/performance.mjs
 *
 * 环境变量：
 *   BASE_URL              预览站地址，默认 http://localhost:4188/ant-design/
 *   CHANNEL               chrome | msedge，默认 chrome
 *   OUT                   结果 JSON 路径，默认 tests/performance-<channel>.json
 *   HEADFUL               置 1 使用有头浏览器（真实 GPU 合成），默认无头
 *   PLAYWRIGHT_CORE_PATH  仓库外 playwright-core 的目录或入口，缺省按包名解析；
 *                         不写入 package.json，也不参与生产构建。
 *
 * 缺少锚点、场景报错或页面脚本异常时返回非零退出码。
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || 'playwright-core');

const BASE_URL = process.env.BASE_URL || 'http://localhost:4188/ant-design/';
const CHANNEL = process.env.CHANNEL || 'chrome';
const HEADFUL = process.env.HEADFUL === '1';
const OUT = resolve(
  process.env.OUT || resolve(dirname(fileURLToPath(import.meta.url)), `performance-${CHANNEL}.json`),
);
const VIEWPORT = { width: 1440, height: 960 };
const APPEARANCES = ['light', 'dark'];
const ROUTE_TIMEOUT = 15_000;
const TOP_BAR = '.topbar.lg-glass';
const APPEARANCE = '切换亮暗外观';

if (!['chrome', 'msedge'].includes(CHANNEL)) {
  throw new Error(`CHANNEL 只接受 chrome 或 msedge，收到：${CHANNEL}`);
}

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const round = (value) => (value == null || Number.isNaN(value) ? null : +Number(value).toFixed(2));

/** 两帧合帧后再量，避开滚动与样式写入的中间态 */
const settle = (page) =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );

/** 页面内采样器：rAF 帧、longtask、long-animation-frame、内存与 DOM 计数。 */
function installSampler() {
  const perf = {
    frames: [],
    longTasks: [],
    loaf: [],
    running: false,
    generation: 0,
    heapStart: null,
    reset() {
      this.frames = [];
      this.longTasks = [];
      this.loaf = [];
      this.running = true;
      this.generation += 1;
      const generation = this.generation;
      this.heapStart = performance.memory ? performance.memory.usedJSHeapSize : null;
      const tick = (now) => {
        // 只让最新一轮采样器继续推进，避免上一轮遗留的 rAF 回调重复计数
        if (!this.running || generation !== this.generation) return;
        this.frames.push(now);
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    },
    stop() {
      this.running = false;
      const frames = this.frames;
      const gaps = [];
      for (let i = 1; i < frames.length; i += 1) gaps.push(frames[i] - frames[i - 1]);
      const sorted = [...gaps].sort((a, b) => a - b);
      const pick = (p) =>
        sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(p * (sorted.length - 1)))] : null;
      const round = (value) => (value == null ? null : +Number(value).toFixed(2));
      const glass = [...document.querySelectorAll('.lg-glass')];
      const urlFilter = glass.filter((el) => {
        const css = getComputedStyle(el);
        return /url\(/.test(`${css.backdropFilter ?? ''} ${css.webkitBackdropFilter ?? ''}`);
      });
      const span = frames.length > 1 ? frames[frames.length - 1] - frames[0] : 0;
      return {
        raf: {
          frames: frames.length,
          spanMs: round(span),
          avgFps: span > 0 ? round(((frames.length - 1) / span) * 1000) : null,
          p50: round(pick(0.5)),
          p95: round(pick(0.95)),
          p99: round(pick(0.99)),
          max: round(sorted.at(-1) ?? null),
          over50ms: gaps.filter((gap) => gap >= 50).length,
          over100ms: gaps.filter((gap) => gap >= 100).length,
        },
        longTasks: {
          count: this.longTasks.length,
          totalMs: round(this.longTasks.reduce((sum, value) => sum + value, 0)),
          maxMs: this.longTasks.length ? round(Math.max(...this.longTasks)) : null,
        },
        loaf: {
          count: this.loaf.length,
          blockingMs: round(this.loaf.reduce((sum, entry) => sum + (entry.blockingDuration ?? 0), 0)),
          maxMs: this.loaf.length
            ? round(Math.max(...this.loaf.map((entry) => entry.duration ?? 0)))
            : null,
        },
        heap: {
          startBytes: this.heapStart,
          endBytes: performance.memory ? performance.memory.usedJSHeapSize : null,
        },
        dom: {
          elements: document.getElementsByTagName('*').length,
          glass: glass.length,
          glassWithUrlFilter: urlFilter.length,
          svg: document.querySelectorAll('svg').length,
          feDisplacementMap: document.querySelectorAll('feDisplacementMap').length,
          drawers: document.querySelectorAll('.ant-drawer').length,
          tableRows: document.querySelectorAll('.ant-table-tbody > tr.ant-table-row').length,
        },
        viewport: {
          width: innerWidth,
          height: innerHeight,
          dpr: devicePixelRatio,
        },
      };
    },
  };
  window.__lgPerf = perf;
  try {
    new PerformanceObserver((list) => {
      if (!perf.running) return;
      for (const entry of list.getEntries()) perf.longTasks.push(entry.duration);
    }).observe({ type: 'longtask', buffered: false });
  } catch {
    // 浏览器不支持 longtask：longTasks 保持空数组，报告里如实为 0
  }
  try {
    new PerformanceObserver((list) => {
      if (!perf.running) return;
      for (const entry of list.getEntries()) {
        perf.loaf.push({
          duration: entry.duration ?? 0,
          blockingDuration: entry.blockingDuration ?? 0,
          scripts: entry.scripts?.length ?? 0,
        });
      }
    }).observe({ type: 'long-animation-frame', buffered: false });
  } catch {
    // 同上：不支持就只保留 rAF 与 longtask 证据
  }
}

async function cdpMetrics(cdp) {
  try {
    const { metrics } = await cdp.send('Performance.getMetrics');
    return Object.fromEntries(metrics.map(({ name, value }) => [name, value]));
  } catch {
    return null;
  }
}

function diffMetrics(before, after) {
  if (!before || !after) return null;
  const delta = (name) =>
    before[name] == null || after[name] == null ? null : round(after[name] - before[name]);
  return {
    nodes: after.Nodes ?? null,
    documents: after.Documents ?? null,
    listeners: after.JSEventListeners ?? null,
    layoutCount: delta('LayoutCount'),
    recalcStyleCount: delta('RecalcStyleCount'),
    taskSeconds: delta('TaskDuration'),
    scriptSeconds: delta('ScriptDuration'),
    layoutSeconds: delta('LayoutDuration'),
    recalcStyleSeconds: delta('RecalcStyleDuration'),
    jsHeapUsedBytes: after.JSHeapUsedSize ?? null,
  };
}

/** 浏览器进程 CPU 秒数；平台不支持时返回 null，不猜。 */
async function cpuSeconds(browserSession) {
  try {
    const { processInfo } = await browserSession.send('SystemInfo.getProcessInfo');
    return { total: processInfo.reduce((sum, entry) => sum + (entry.cpuTime ?? 0), 0), gpu: processInfo.find(p => /gpu/i.test(p.type))?.cpuTime };
  } catch {
    return null;
  }
}

/** 一次测量：rAF / longtask / 内存 / DOM / CDP 指标 / CPU 差分；动作抛错也会先收尾。 */
async function measure(page, cdp, browserSession, action) {
  // 预热：先跑两帧并让 CDP 计数稳定，避免把上一次交互的尾巴算进本轮
  await settle(page);
  const cpu0 = await cpuSeconds(browserSession);
  const metrics0 = await cdpMetrics(cdp);
  await page.evaluate(() => window.__lgPerf.reset());
  const started = Date.now();
  let failure = null;
  try {
    await action();
  } catch (error) {
    failure = error;
  }
  const wallMs = Date.now() - started;
  // 收尾留足时间：CSS 过渡与弹簧动效常在动作返回后还在跑，长帧不能漏采
  await sleep(240);
  const snapshot = await page.evaluate(() => window.__lgPerf.stop());
  const metrics1 = await cdpMetrics(cdp);
  const cpu1 = await cpuSeconds(browserSession);
  const result = {
    wallMs,
    cpuSeconds: cpu0 == null || cpu1 == null ? null : round(cpu1.total - cpu0.total),
    gpuProcessCpuSeconds: round(cpu1?.gpu - cpu0?.gpu),
    ...snapshot,
    cdp: diffMetrics(metrics0, metrics1),
  };
  if (failure) throw failure;
  return result;
}

async function hasVisible(page, selector, timeout = 8_000) {
  try {
    await page.locator(selector).first().waitFor({ state: 'visible', timeout });
    return true;
  } catch {
    return false;
  }
}

/** 跨页切换只改 hash，保留外观等应用状态；等 hash 与内容页同时落地。 */
async function gotoRoute(page, slug, selector = `#${slug}`) {
  await page.evaluate((target) => {
    window.location.hash = target;
  }, slug);
  await page.waitForFunction((target) => window.location.hash === `#${target}`, slug, {
    timeout: ROUTE_TIMEOUT,
  });
  await page.waitForSelector(selector, { state: 'visible', timeout: ROUTE_TIMEOUT });
}

/** 场景页由其他人并行实现：路由不存在时记 skip，不把整个报告标成失败。 */
async function routeOrSkip(page, slug, selector) {
  try {
    await gotoRoute(page, slug, selector ?? `#${slug}`);
    return null;
  } catch {
    return `路由 #${slug} 未就绪（场景页可能尚未实现）`;
  }
}

/** 只点顶栏亮暗按钮，并等 data-lg-appearance 真正落地。 */
async function setAppearance(page, appearance) {
  const current = await page.evaluate(() => document.documentElement.dataset.lgAppearance);
  if (current === appearance) return;
  await page.getByLabel(APPEARANCE).click();
  await page.waitForFunction(
    (want) => document.documentElement.dataset.lgAppearance === want,
    appearance,
    { timeout: 10_000 },
  );
  await page.mouse.move(2, 2);
}

/** 沿 x / y 拖动一个手柄，每步让出一帧，保证采样器看得见中间帧。 */
async function dragHandle(page, handle, dx, dy = 0) {
  await handle.scrollIntoViewIfNeeded();
  const box = await handle.boundingBox();
  if (!box) throw new Error('手柄没有布局盒');
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  const steps = 48;
  for (let i = 1; i <= steps; i += 1) {
    await page.mouse.move(x + (dx * i) / steps, y + (dy * i) / steps);
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
  }
  await page.mouse.up();
  await settle(page);
}

/** #admin：1 万条表格的分页翻页 + 滚动。 */
async function adminTable(page, cdp, browserSession) {
  const missing = await routeOrSkip(page, 'admin', '#admin .canvas');
  if (missing) return { status: 'skip', reason: missing };
  if (!(await hasVisible(page, '#admin .canvas .ant-table'))) {
    return { status: 'skip', reason: '未找到 #admin .canvas .ant-table（场景可能尚未实现）' };
  }
  const scope = '#admin .canvas';
  const evidence = await page.evaluate((root) => {
    const canvas = document.querySelector(root);
    const table = canvas?.querySelector('.ant-table');
    const pagination =
      canvas?.querySelector('.ant-pagination') || document.querySelector('#admin .ant-pagination');
    const body = table?.querySelector('.ant-table-body, .ant-table-content');
    return {
      rows: table?.querySelectorAll('.ant-table-tbody > tr.ant-table-row').length ?? 0,
      totalText: pagination?.querySelector('.ant-pagination-total-text')?.textContent?.trim() ?? null,
      pageItems: [...(pagination?.querySelectorAll('.ant-pagination-item') ?? [])].map((el) =>
        el.textContent.trim(),
      ),
      virtual: table?.classList.contains('ant-table-virtual') ?? false,
      scroll: body
        ? {
            scrollHeight: body.scrollHeight,
            clientHeight: body.clientHeight,
            overflowY: getComputedStyle(body).overflowY,
          }
        : null,
    };
  }, scope);
  if (!evidence.rows) return { status: 'skip', reason: '表格没有数据行' };

  const paginationScope = (await page.locator(`${scope} .ant-pagination`).count())
    ? `${scope} .ant-pagination`
    : '#admin .ant-pagination';
  const active = page.locator(`${paginationScope} .ant-pagination-item-active`).first();
  const pageBefore = (await active.innerText().catch(() => '')).trim();
  const next = page.locator(`${paginationScope} .ant-pagination-next`).first();
  const nextDisabled = await next.evaluate((el) => el.classList.contains('ant-pagination-disabled'));
  let pagination = null;
  if (!nextDisabled) {
    pagination = await measure(page, cdp, browserSession, async () => {
      await next.locator('button').first().click().catch(() => next.click());
      await page
        .waitForFunction(
          ({ selector, previous }) => {
            const el = document.querySelector(selector);
            return el && el.textContent.trim() !== previous;
          },
          { selector: `${paginationScope} .ant-pagination-item-active`, previous: pageBefore },
          { timeout: 8_000 },
        )
        .catch(() => {});
      await settle(page);
    });
    pagination.pageBefore = pageBefore;
    pagination.pageAfter = (await active.innerText().catch(() => '')).trim();
  }

  const scroll = await measure(page, cdp, browserSession, async () => {
    await page.evaluate(async (root) => {
      const canvas = document.querySelector(root);
      const table = canvas?.querySelector('.ant-table');
      const body = table?.querySelector('.ant-table-body, .ant-table-content');
      const target =
        body && body.scrollHeight > body.clientHeight + 1 ? body : document.scrollingElement;
      const max = target.scrollHeight - target.clientHeight;
      const step = max / 29;
      for (let i = 0; i < 60; i += 1) {
        target.scrollTop = Math.min(max, (i < 30 ? i : 59 - i) * step);
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    }, scope);
  });
  await page.evaluate((root) => {
    const canvas = document.querySelector(root);
    const body = canvas
      ?.querySelector('.ant-table')
      ?.querySelector('.ant-table-body, .ant-table-content');
    if (body) body.scrollTop = 0;
    window.scrollTo(0, 0);
  }, scope);

  return { status: 'pass', evidence, pagination, scroll };
}

/** #workflow：抽屉浮层打开 / 关闭。 */
async function workflowDrawer(page, cdp, browserSession) {
  const missing = await routeOrSkip(page, 'workflow', '#workflow .canvas');
  if (missing) return { status: 'skip', reason: missing };
  const trigger = '#workflow .canvas [data-testid="workflow-open"]';
  if (!(await hasVisible(page, trigger))) {
    return { status: 'skip', reason: '未找到 #workflow .canvas [data-testid=workflow-open]' };
  }
  /**
   * 抽屉根节点是铺满视口的容器，forceRender 时常驻、宽高恒为视口大小，
   * 所以“是否打开”只看 .ant-drawer-open 与内容面板是否真的滑进视口：
   * 内容面板 .ant-drawer-content-wrapper 的可见宽度才是可测量证据。
   */
  const drawerState = () =>
    page.evaluate(() => {
      const panel = [...document.querySelectorAll('.ant-drawer-content-wrapper')].find((el) => {
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.right > 0 && rect.left < innerWidth;
      });
      return {
        openClass: Boolean(document.querySelector('.ant-drawer-open')),
        panelVisible: Boolean(panel),
        panelWidth: panel ? Math.round(panel.getBoundingClientRect().width) : 0,
        masks: document.querySelectorAll('.ant-drawer-mask').length,
      };
    });

  const open = await measure(page, cdp, browserSession, async () => {
    await page.locator(trigger).first().click();
    await page.waitForFunction(() => Boolean(document.querySelector('.ant-drawer-open')), undefined, {
      timeout: 8_000,
    });
    await settle(page);
    await page.waitForTimeout(400);
  });
  const openEvidence = await drawerState();
  if (!openEvidence.panelVisible) throw Error('Drawer never entered viewport');

  const close = await measure(page, cdp, browserSession, async () => {
    const closer = page.locator('.ant-drawer-close').first();
    if (await closer.count()) await closer.click();
    else await page.keyboard.press('Escape');
    await page.waitForFunction(
      () => !document.querySelector('.ant-drawer-open'),
      undefined,
      { timeout: 8_000 },
    );
    await settle(page);
    await page.waitForTimeout(400);
  });

  const closeState = await drawerState();
  if (closeState.openClass || closeState.panelVisible) throw Error('Drawer still open');
  return { status: 'pass', open, close, openState: openEvidence, closeState };
}

/** #slider：双滑块（或单滑块）双向拖动，记录值变化作为证据。 */
async function sliderDrag(page, cdp, browserSession) {
  const missing = await routeOrSkip(page, 'slider', '#slider .canvas');
  if (missing) return { status: 'skip', reason: missing };
  const slider = '#slider .canvas .ant-slider';
  if (!(await hasVisible(page, slider))) {
    return { status: 'skip', reason: '未找到 #slider .canvas .ant-slider' };
  }
  const handles = page.locator(`${slider} .ant-slider-handle`);
  const count = await handles.count();
  if (!count) return { status: 'skip', reason: '滑块没有手柄' };
  const box = await page.locator(slider).first().boundingBox();
  const travel = Math.max(24, Math.min(120, Math.round((box?.width ?? 240) / 3)));
  const plans =
    count >= 2
      ? [
          { index: 0, dx: travel },
          { index: 1, dx: -travel },
        ]
      : [
          { index: 0, dx: travel },
          { index: 0, dx: -travel },
        ];
  const values = () =>
    handles.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-valuenow')));
  const before = await values();
  const drags = [];
  for (const [order, plan] of plans.entries()) {
    const handle = handles.nth(plan.index);
    const from = (await values())[plan.index] ?? null;
    const metrics = await measure(page, cdp, browserSession, () =>
      dragHandle(page, handle, plan.dx, 0),
    );
    metrics.order = order;
    metrics.handle = plan.index;
    metrics.dx = plan.dx;
    metrics.valueBefore = from;
    metrics.valueAfter = (await values())[plan.index] ?? null;
    if (from === metrics.valueAfter) throw Error('Slider value unchanged');
    drags.push(metrics);
  }
  return { status: 'pass', handles: count, before, after: await values(), drags };
}

/** #theme：SVG 真折射 vs 关闭（毛玻璃）两种引擎对照，默认先回到 SVG。 */
async function themeEngine(page, cdp, browserSession) {
  const missing = await routeOrSkip(page, 'theme', '#theme .controls');
  if (missing) return { status: 'skip', reason: missing };
  const controls = '#theme .controls';
  if (!(await hasVisible(page, controls))) {
    return { status: 'skip', reason: '未找到 #theme .controls' };
  }
  const option = (text) => page.locator(`${controls} .ant-segmented-item`).filter({ hasText: text }).first();
  const svgOption = option('SVG');
  const glassOption = option('毛玻璃');
  if (!(await glassOption.count())) {
    return { status: 'skip', reason: '未找到“毛玻璃”折射引擎选项' };
  }
  // 默认是 SVG；上一轮若停在“关闭”，这里先切回 SVG 再对照
  const selected = await page
    .locator(`${controls} .ant-segmented-item-selected`)
    .allInnerTexts()
    .catch(() => []);
  if ((await svgOption.count()) && !selected.some((text) => text.includes('SVG'))) {
    await svgOption.click();
  }
  await page
    .waitForFunction(() => document.querySelectorAll('feDisplacementMap').length > 0, undefined, {
      timeout: 8_000,
    })
    .catch(() => {});
  await settle(page);

  const interact = async () => {
    const handle = page.locator('#theme .optics-handle').first();
    if (await handle.count()) {
      await dragHandle(page, handle, 80, 24);
      return;
    }
    const glass = page.locator('#theme .lg-glass').first();
    const glassBox = (await glass.count()) ? await glass.boundingBox() : null;
    if (!glassBox) return;
    await page.mouse.move(glassBox.x + 12, glassBox.y + 12);
    for (let i = 0; i < 24; i += 1) {
      await page.mouse.move(glassBox.x + 12 + i * 4, glassBox.y + 12);
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(resolve)));
    }
  };
  const engineEvidence = () =>
    page.evaluate(() => ({
      feDisplacementMap: document.querySelectorAll('feDisplacementMap').length,
      glassWithUrlFilter: [...document.querySelectorAll('.lg-glass')].filter((el) => {
        const css = getComputedStyle(el);
        return /url\(/.test(`${css.backdropFilter ?? ''} ${css.webkitBackdropFilter ?? ''}`);
      }).length,
      glass: document.querySelectorAll('.lg-glass').length,
    }));

  const svg = await measure(page, cdp, browserSession, interact);
  const svgEvidence = await engineEvidence();

  await glassOption.click();
  await page
    .waitForFunction(() => document.querySelectorAll('feDisplacementMap').length === 0, undefined, {
      timeout: 8_000,
    })
    .catch(() => {});
  await settle(page);
  const off = await measure(page, cdp, browserSession, interact);
  const offEvidence = await engineEvidence();
  if (!svgEvidence.glassWithUrlFilter || offEvidence.glassWithUrlFilter) throw Error('Engine mismatch');
  // 收尾切回默认 SVG，避免影响后续场景与下一次运行
  if (await svgOption.count()) {
    await svgOption.click();
    await settle(page);
  }

  return {
    status: 'pass',
    engines: {
      svg: { ...svg, evidence: svgEvidence },
      off: { ...off, evidence: offEvidence },
    },
  };
}

const SCENES = [
  ['admin.table', adminTable],
  ['workflow.drawer', workflowDrawer],
  ['slider.drag', sliderDrag],
  ['theme.svg-vs-off', themeEngine],
];

async function collectEnvironment(page, browser, browserSession) {
  const systemInfo = await browserSession
    .send('SystemInfo.getInfo')
    .then((info) => ({
      devices:
        info.gpu?.devices?.map((device) => ({
          vendor: device.vendorString ?? null,
          device: device.deviceString ?? null,
          driverVendor: device.driverVendor ?? null,
          driverVersion: device.driverVersion ?? null,
        })) ?? [],
      featureStatus: info.gpu?.featureStatus ?? null,
      auxAttributes: info.gpu?.auxAttributes ?? null,
    }))
    .catch((error) => ({ error: String(error) }));
  const processes = await browserSession
    .send('SystemInfo.getProcessInfo')
    .then(({ processInfo }) => processInfo.map(({ type, id, cpuTime }) => ({ type, id, cpuTime })))
    .catch(() => null);
  const webgl = await page.evaluate(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
      if (!gl) return null;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return {
        vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
        renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        version: gl.getParameter(gl.VERSION),
        maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE),
      };
    } catch (error) {
      return { error: String(error) };
    }
  });
  const runtime = await page.evaluate(() => ({
    userAgent: navigator.userAgent,
    hardwareConcurrency: navigator.hardwareConcurrency ?? null,
    deviceMemory: navigator.deviceMemory ?? null,
    backdropFilter:
      CSS.supports('backdrop-filter', 'blur(1px)') ||
      CSS.supports('-webkit-backdrop-filter', 'blur(1px)'),
    appearance: document.documentElement.dataset.lgAppearance ?? null,
  }));
  return {
    browser: browser.version(),
    channel: CHANNEL,
    headless: !HEADFUL,
    platform: process.platform,
    viewport: VIEWPORT,
    gpu: systemInfo,
    webgl,
    runtime,
    processes,
  };
}

function formatResult(result) {
  const head = `${result.status.toUpperCase().padEnd(5)} ${result.appearance} ${result.scene}`;
  if (result.status === 'skip') return `${head}  ${result.reason}`;
  if (result.status === 'error') return `${head}  ${String(result.error).split('\n')[0]}`;
  const phases = [
    result.raf,
    result.open?.raf,
    result.scroll?.raf,
    ...(result.drags ?? []).map((drag) => drag.raf),
    result.engines?.svg?.raf,
    result.engines?.off?.raf,
  ].filter(Boolean);
  const p95 = phases.map((raf) => raf.p95).filter((value) => value != null);
  const cpu = [
    result.cpuSeconds,
    result.open?.cpuSeconds,
    result.scroll?.cpuSeconds,
    ...(result.drags ?? []).map((drag) => drag.cpuSeconds),
    result.engines?.svg?.cpuSeconds,
    result.engines?.off?.cpuSeconds,
  ].filter((value) => value != null);
  return `${head}  p95=${p95.length ? p95.map((v) => `${v}ms`).join('/') : '-'} frames=${phases.reduce((sum, raf) => sum + raf.frames, 0)} long=${phases.reduce((sum, raf) => sum + raf.over50ms, 0)} cpu=${cpu.length ? `${round(cpu.reduce((a, b) => a + b, 0))}s` : '-'}`;
}

const browser = await chromium.launch({
  channel: CHANNEL,
  headless: !HEADFUL,
  args: [
    '--enable-precise-memory-info',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
  ],
});

let report = null;
try {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    reducedMotion: 'no-preference',
  });
  await context.addInitScript(installSampler);
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  page.setDefaultNavigationTimeout(90_000);
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable');
  const browserSession = await browser.newBrowserCDPSession();

  await page.goto(BASE_URL, { waitUntil: 'load' });
  await page.waitForSelector(TOP_BAR, { timeout: 60_000 });
  const environment = await collectEnvironment(page, browser, browserSession);
  report = {
    generatedAt: new Date().toISOString(),
    channel: CHANNEL,
    baseUrl: BASE_URL,
    viewport: VIEWPORT,
    headless: !HEADFUL,
    environment,
    pageErrors,
    results: [],
  };

  for (const appearance of APPEARANCES) {
    await setAppearance(page, appearance);
    for (const [name, scene] of SCENES) {
      const started = Date.now();
      let result;
      try {
        result = await scene(page, cdp, browserSession);
        result = { scene: name, appearance, ...result };
      } catch (error) {
        result = {
          scene: name,
          appearance,
          status: 'error',
          error: error?.stack || String(error),
        };
      }
      result.elapsedMs = Date.now() - started;
      report.results.push(result);
      console.log(formatResult(result));
    }
  }
  report.pageErrors = pageErrors;
} finally {
  await browser.close();
}

await mkdir(dirname(OUT), { recursive: true });
await writeFile(OUT, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(`\n结果已写入 ${OUT}`);
const failed = report.results.filter((result) => result.status !== 'pass');
process.exitCode = failed.length || report.pageErrors.length ? 1 : 0;
