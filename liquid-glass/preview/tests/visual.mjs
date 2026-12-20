#!/usr/bin/env node
/**
 * 桌面截图差异回归：真实 Chrome，视口 1440×960，亮 / 暗两套外观。
 *
 * 覆盖 75 个路由 × 2 套外观：
 *   - src/catalog.json 里完整的 71 个组件页（#slug，元素 .canvas）；
 *   - 四个场景页 #admin / #settings / #files / #workflow，同样要求存在 .canvas。
 * 每张截图只取路由内容里的 .canvas 元素，顶栏与侧栏不进入基准图；视口尺寸决定布局。
 *
 * 稳定性约定：
 *   - 固定视口 1440×960、DPR 1，启动参数强制 sRGB、关闭 LCD 次像素、隐藏滚动条；
 *   - 浏览器拒绝一切 webfont 请求，只使用宿主系统字体（因此基准图绑定生成时的
 *     系统字体与 Chrome 版本，换机器 / 换字体需要重新 --update）；
 *   - prefers-reduced-motion: reduce + screenshot animations:disabled，等字体、
 *     图片与运行中的动画都结束后再截；连续两帧字节一致才落盘；
 *   - 固定时钟与 Asia/Shanghai 时区，避免日期 / 倒计时类示例每天变化。
 *
 * 两种互斥模式：
 *   node tests/visual.mjs           检查：与 tests/baselines 逐像素比较，
 *                                   差异图与报告写入 tests/diffs，有差异退出码 1；
 *   node tests/visual.mjs --update  更新：重新生成 tests/baselines，不比对。
 *
 * 依赖（均需自行安装，本文件不写入 package.json）：
 *   playwright-core、pngjs、pixelmatch；浏览器用本机 Chrome / Edge，
 *   不需要 `npx playwright install`。
 *
 * 环境变量：
 *   BASE_URL             预览站地址，默认 http://localhost:4188/ant-design/
 *   CHROME_PATH          Chrome / Edge 可执行文件；缺省自动探测常见安装路径
 *   PLAYWRIGHT_CORE_PATH 仓库外 playwright-core 的目录或入口（与其它测试一致）
 *   BASELINE_DIR         基准目录，默认 tests/baselines
 *   MAX_DIFF_RATIO       允许的差异像素比例，默认 0（任意像素不同即失败）
 *
 * 基准图经人工确认后提交，差异图仅作临时报告（见 visual.md）。
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const USAGE = `用法：
  node tests/visual.mjs            检查基线，差异图 / 报告写到 tests/diffs，不一致退出码 1
  node tests/visual.mjs --update   重新生成 tests/baselines（不比对）`;

const args = process.argv.slice(2);
const unknown = args.filter((arg) => arg !== '--update');
if (unknown.length) {
  console.error(`未知参数：${unknown.join(' ')}\n\n${USAGE}`);
  process.exit(2);
}
const UPDATE = args.includes('--update');

/** @type {typeof import('playwright-core')} */
let chromium;
try {
  ({ chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || 'playwright-core'));
} catch {
  console.error('缺少 playwright-core。请安装：npm i -D playwright-core pngjs pixelmatch');
  process.exit(2);
}
/** @type {typeof import('pngjs').PNG} */
let PNG;
try {
  ({ PNG } = require('pngjs'));
} catch {
  console.error('缺少 pngjs。请安装：npm i -D playwright-core pngjs pixelmatch');
  process.exit(2);
}
let pixelmatch;
try {
  const mod = await import('pixelmatch');
  pixelmatch = mod.default ?? mod;
} catch {
  try {
    pixelmatch = require('pixelmatch');
  } catch {
    console.error('缺少 pixelmatch。请安装：npm i -D playwright-core pngjs pixelmatch');
    process.exit(2);
  }
}

const VIEWPORT = { width: 1440, height: 960 };
const MODES = ['light', 'dark'];
const SCENARIOS = ['admin', 'settings', 'files', 'workflow'];
const FIXED_TIME = new Date('2024-06-18T10:24:00+08:00');
const NAV_TIMEOUT = 120_000;
const ROUTE_TIMEOUT = 20_000;
const SCENARIO_TIMEOUT = 12_000;
const PIXEL_THRESHOLD = 0.1;

const BASE_URL = (process.env.BASE_URL || 'http://localhost:4188/ant-design/').replace(/\/?$/, '/');
const BASELINE_DIR = resolve(process.env.BASELINE_DIR || join(HERE, 'baselines'));
const DIFF_DIR = join(HERE, 'diffs');
const MAX_DIFF_RATIO = Number(process.env.MAX_DIFF_RATIO ?? 0);
if (!Number.isFinite(MAX_DIFF_RATIO) || MAX_DIFF_RATIO < 0) {
  console.error(`MAX_DIFF_RATIO 必须是非负数字，当前：${process.env.MAX_DIFF_RATIO}`);
  process.exit(2);
}

const catalog = JSON.parse(readFileSync(join(HERE, '..', 'src', 'catalog.json'), 'utf8'));
const slugs = catalog.map((entry) => entry.slug);
if (catalog.length !== 71 || new Set(slugs).size !== slugs.length) {
  console.error(
    `src/catalog.json 应包含 71 个唯一 slug，实际 ${catalog.length} 条 / ${new Set(slugs).size} 个唯一 slug`,
  );
  process.exit(2);
}
const targets = [
  ...catalog.map((entry) => ({ slug: entry.slug, label: entry.name, kind: 'component' })),
  ...SCENARIOS.map((slug) => ({ slug, label: `场景 ${slug}`, kind: 'scenario' })),
];

const CHROME = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((path) => path && existsSync(path));

const routeUrl = (slug) => new URL(`#${slug}`, BASE_URL).href;

/** 只做样式层面的稳定：滚动条、光标不进图；动画交给 reducedMotion + screenshot 选项 */
const FREEZE_CSS = `
  html { scroll-behavior: auto !important; }
  ::-webkit-scrollbar { width: 0 !important; height: 0 !important; background: transparent !important; }
  /* Spin percent="auto" advances via a 200 ms JS timer, independently of CSS motion.
     Pin only the foreground arc at 25% of its circumference for screenshots. */
  #spin .ant-spin-dot-progress circle:last-child {
    stroke-dasharray: 62.831853 188.495559 !important;
    transition: none !important;
  }
  .ant-spin *, .ant-spin *::before, .ant-spin *::after { animation: none !important; }
  * { caret-color: transparent !important; }
`;

const LINK = (file) => relative(DIFF_DIR, file).split('\\').join('/');
const bySlug = (mode, slug) => join(BASELINE_DIR, mode, `${slug}.png`);
const artifact = (mode, slug, suffix) => join(DIFF_DIR, mode, `${slug}${suffix}.png`);

function save(file, buffer) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, buffer);
  return file;
}

function sizes(buffer) {
  const png = PNG.sync.read(buffer);
  return { width: png.width, height: png.height, png };
}

/** 尺寸不一致时把基准与实拍上下拼接，便于人工定位布局变化 */
function stack(baseline, actual) {
  const width = Math.max(baseline.width, actual.width);
  const out = new PNG({ width, height: baseline.height + actual.height + 8 });
  out.data.fill(0xff);
  PNG.bitblt(baseline, out, 0, 0, baseline.width, baseline.height, 0, 0);
  PNG.bitblt(actual, out, 0, 0, actual.width, actual.height, 0, baseline.height + 8);
  return PNG.sync.write(out);
}

function diff(actualBuffer, baselineBuffer) {
  const actual = sizes(actualBuffer);
  const baseline = sizes(baselineBuffer);
  if (actual.width !== baseline.width || actual.height !== baseline.height) {
    return {
      sizeMismatch: true,
      actualBuffer,
      detail: `${baseline.width}×${baseline.height} -> ${actual.width}×${actual.height}`,
    };
  }
  const out = new PNG({ width: actual.width, height: actual.height });
  const diffPixels = pixelmatch(
    baseline.png.data,
    actual.png.data,
    out.data,
    actual.width,
    actual.height,
    { threshold: PIXEL_THRESHOLD },
  );
  return {
    diffPixels,
    ratio: diffPixels / (actual.width * actual.height),
    diffBuffer: PNG.sync.write(out),
    actualBuffer,
  };
}

async function setAppearance(page, mode) {
  await page.waitForFunction(
    () => document.documentElement.hasAttribute('data-lg-appearance'),
    null,
    { timeout: 10_000 },
  );
  const current = await page.evaluate(() =>
    document.documentElement.getAttribute('data-lg-appearance'),
  );
  if (current === mode) return;
  await page.getByLabel('切换亮暗外观').click();
  await page.waitForFunction(
    (target) => document.documentElement.getAttribute('data-lg-appearance') === target,
    mode,
    { timeout: 10_000 },
  );
}

async function openRoute(page, target) {
  const { slug } = target;
  await page.evaluate((value) => {
    if (window.location.hash !== `#${value}`) window.location.hash = `#${value}`;
  }, slug);
  await page.waitForFunction((value) => window.location.hash === `#${value}`, slug, {
    timeout: ROUTE_TIMEOUT,
  });
  const selector = `#${slug} .canvas`;
  try {
    await page.waitForSelector(selector, {
      timeout: target.kind === 'scenario' ? SCENARIO_TIMEOUT : ROUTE_TIMEOUT,
    });
  } catch {
    throw new Error(`#${slug} 未出现 .canvas（检查该路由与场景页是否已实现）`);
  }
  const box = await page.$eval(selector, (el) => {
    const rect = el.getBoundingClientRect();
    return { children: el.childElementCount, width: rect.width, height: rect.height };
  });
  if (!box.children || box.width < 1 || box.height < 1) {
    throw new Error(`${selector} 为空或不可见`);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  return selector;
}

/** 等字体、图片、动画都结束后再截图；截图选项本身会快进有限动画 */
async function settle(page) {
  await page
    .evaluate(async () => {
      if (document.fonts?.ready) await document.fonts.ready;
      await Promise.all(
        [...document.images].map((image) =>
          image.decode ? image.decode().catch(() => {}) : Promise.resolve(),
        ),
      );
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    })
    .catch(() => {});
  await page
    .waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity), null, {
      timeout: 800,
    })
    .catch(() => {});
  await page.waitForTimeout(120);
}

const shoot = (page, selector) =>
  page.locator(selector).screenshot({
    animations: 'disabled',
    caret: 'hide',
    scale: 'css',
    timeout: 30_000,
  });

/** 连续两帧字节一致才算稳定，最多重试三次取最后一帧 */
async function stableShot(page, selector) {
  let buffer = await shoot(page, selector);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await page.waitForTimeout(120);
    const next = await shoot(page, selector);
    if (next.equals(buffer)) return next;
    buffer = next;
  }
  return buffer;
}

const records = [];
const errors = [];

async function runMode(browser, mode) {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    colorScheme: mode,
    reducedMotion: 'reduce',
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
  });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  // 系统字体约束：任何 webfont 请求都拒绝
  await page.route('**/*', (route) => {
    const request = route.request();
    if (
      request.resourceType() === 'font' ||
      /\.(?:woff2?|ttf|otf|eot)(?:[?#]|$)/i.test(request.url())
    ) {
      return route.abort();
    }
    return route.continue();
  });
  await page.emulateMedia({ colorScheme: mode, reducedMotion: 'reduce' });
  try {
    await page.clock.setFixedTime(FIXED_TIME);
  } catch {
    console.warn(`[${mode}] 当前 playwright-core 不支持 page.clock，日期类示例可能不稳定`);
  }

  await page.goto(routeUrl('quick-start'), { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT });
  await page.waitForSelector('.topbar', { timeout: NAV_TIMEOUT });
  await page.addStyleTag({ content: FREEZE_CSS });
  await setAppearance(page, mode);

  let passed = 0;
  let total = 0;
  for (const target of targets) {
    total += 1;
    const record = { mode, slug: target.slug, label: target.label, kind: target.kind };
    pageErrors.length = 0;
    try {
      const selector = await openRoute(page, target);
      if (target.slug === 'spin') {
        await page.waitForSelector('#spin .ant-spin-dot-progress svg[aria-valuenow]:not([aria-valuenow="0"])', { timeout: 5000 });
      }
      await settle(page);
      const buffer = await stableShot(page, selector);

      if (UPDATE) {
        save(bySlug(mode, target.slug), buffer);
        record.status = 'updated';
      } else {
        const baseline = bySlug(mode, target.slug);
        if (!existsSync(baseline)) {
          record.status = 'missing-baseline';
          record.detail = '缺少基准，先运行 node tests/visual.mjs --update';
          save(artifact(mode, target.slug, '.actual'), buffer);
        } else {
          const result = diff(buffer, readFileSync(baseline));
          if (result.sizeMismatch) {
            record.status = 'fail';
            record.detail = `尺寸变化 ${result.detail}`;
            record.artifacts = [
              LINK(save(artifact(mode, target.slug, '.actual'), buffer)),
              LINK(save(artifact(mode, target.slug, '.size'), stack(sizes(readFileSync(baseline)).png, sizes(buffer).png))),
            ];
          } else if (result.ratio > MAX_DIFF_RATIO) {
            record.status = 'fail';
            record.diffPixels = result.diffPixels;
            record.ratio = result.ratio;
            record.artifacts = [
              LINK(save(artifact(mode, target.slug, '.diff'), result.diffBuffer)),
              LINK(save(artifact(mode, target.slug, '.actual'), buffer)),
            ];
          } else {
            record.status = 'pass';
            record.diffPixels = result.diffPixels;
            record.ratio = result.ratio;
          }
        }
      }
    } catch (error) {
      record.status = 'error';
      record.detail = error.message;
    }
    if (pageErrors.length) {
      record.status = 'error';
      record.detail = `页面脚本错误：${pageErrors.join('; ')}`;
    }
    if (record.status === 'pass' || record.status === 'updated') passed += 1;
    records.push(record);
    const mark = record.status === 'pass' || record.status === 'updated' ? '✓' : '✗';
    const extra =
      record.status === 'error' || record.status === 'missing-baseline'
        ? ` ${record.detail}`
        : record.status === 'fail' && record.diffPixels != null
          ? ` ${record.diffPixels}px`
          : record.status === 'fail'
            ? ` ${record.detail}`
            : '';
    console.log(`[${mode}] ${mark} ${target.slug}${extra}`);
  }
  await context.close();
  return { total, passed };
}

async function main() {
  if (!UPDATE && !existsSync(BASELINE_DIR)) {
    console.error(`基准目录不存在：${BASELINE_DIR}\n先运行 node tests/visual.mjs --update 生成基准。`);
    process.exit(2);
  }
  rmSync(DIFF_DIR, { recursive: true, force: true });
  mkdirSync(DIFF_DIR, { recursive: true });
  if (UPDATE) mkdirSync(BASELINE_DIR, { recursive: true });

  const browser = await chromium.launch({
    ...(CHROME ? { executablePath: CHROME } : { channel: 'chrome' }),
    args: [
      '--force-color-profile=srgb',
      '--font-render-hinting=none',
      '--disable-lcd-text',
      '--hide-scrollbars',
    ],
  });
  const summary = [];
  try {
    summary.push(...await Promise.all(MODES.map(async mode => ({ mode, ...(await runMode(browser, mode)) }))));
  } finally {
    await browser.close();
  }

  const failures = records.filter((record) => record.status !== 'pass' && record.status !== 'updated');
  const changed = records.filter((record) => record.status === 'fail');
  const missing = records.filter((record) => record.status === 'missing-baseline');
  const broken = records.filter((record) => record.status === 'error');

  if (UPDATE) {
    const updated = records.filter((record) => record.status === 'updated').length;
    console.log(`\n已更新 ${updated} / ${records.length} 张基准 -> ${BASELINE_DIR}`);
    if (failures.length) {
      console.error(`有 ${failures.length} 个路由未生成基准：`);
      for (const record of failures) console.error(`  [${record.mode}] #${record.slug} ${record.detail}`);
      process.exit(1);
    }
    return;
  }

  const lines = [
    '# 桌面截图差异报告',
    '',
    `- 预览地址：${BASE_URL}`,
    `- 视口：${VIEWPORT.width}×${VIEWPORT.height} @1x`,
    `- 基准目录：${BASELINE_DIR}`,
    `- 差异阈值：pixelmatch ${PIXEL_THRESHOLD}，允许差异比例 ${MAX_DIFF_RATIO}`,
    `- 结果：${records.length - failures.length} 通过 / ${changed.length} 差异 / ${missing.length} 缺基准 / ${broken.length} 错误`,
    '',
    '| 路由 | 外观 | 结果 | 差异像素 | 比例 | 产物 |',
    '| --- | --- | --- | --- | --- | --- |',
    ...records.map((record) => {
      const status =
        record.status === 'pass'
          ? '通过'
          : record.status === 'fail'
            ? '差异'
            : record.status === 'missing-baseline'
              ? '缺基准'
              : '错误';
      const pixels = record.diffPixels ?? '-';
      const ratio = record.ratio != null ? `${(record.ratio * 100).toFixed(3)}%` : '-';
      const artifacts = record.artifacts?.length ? record.artifacts.join('<br>') : '-';
      const detail = record.detail ? `（${record.detail}）` : '';
      return `| #${record.slug} | ${record.mode} | ${status}${detail} | ${pixels} | ${ratio} | ${artifacts} |`;
    }),
  ];
  save(join(DIFF_DIR, 'report.md'), lines.join('\n'));

  console.log('');
  for (const item of summary) {
    console.log(`${item.mode === 'light' ? '亮色' : '暗色'}：${item.passed}/${item.total} 通过`);
  }
  if (!failures.length) {
    console.log(`全部通过，报告：${join(DIFF_DIR, 'report.md')}`);
    return;
  }
  console.error(`失败 ${failures.length} 个：`);
  for (const record of failures) {
    const detail =
      record.status === 'fail' && record.diffPixels != null
        ? `${record.diffPixels}px（${(record.ratio * 100).toFixed(3)}%）`
        : record.detail;
    console.error(`  [${record.mode}] #${record.slug} ${detail}`);
    for (const artifact of record.artifacts || []) {
      console.error(`       ${join(DIFF_DIR, artifact)}`);
    }
  }
  console.error(`报告：${join(DIFF_DIR, 'report.md')}`);
  process.exit(1);
}

await main();
