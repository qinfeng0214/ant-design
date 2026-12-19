/**
 * 开关几何回归：对预览站真实 .ant-switch 量明亮 / 暗色外观下的开与关两态，
 * 断言手柄是圆形、上下与贴边留白都等于内缩、点击后位移正好走完剩余行程。
 * 数值全部取自 getBoundingClientRect 与手柄伪元素的计算样式，不读 CSS 规则文本。
 *
 * 尺寸来源分开写：套件只量到轨道 54×24（Figma「macOS 27」桌面套件），Knob 图层与轨道同大小，
 * 量不出手柄直径；所以手柄 20 与内缩 2 都是 Web 适配值（24 - 20 = 4，上下各 2），不是套件原值。
 * 手柄元素本身就是那个圆，::before 四边铺满手柄盒，量到的矩形就是眼睛看到的圆。
 * 标准档：轨道 54×24、手柄 20×20、内缩 2；对侧留白 32 = 行程 30 + 内缩 2。
 *
 * 预览站是 hash 路由：#theme、#switch 各自独立成页，顶栏 / 侧栏跨页常驻；切页只改
 * location.hash 并等目标挂载，不整页刷新（深链直接带 #slug 进入也可用）。
 *
 * 第一组是 #theme 页的「降低透明度」开关（初始关 → 点击开），按标准档核对绝对尺寸。
 * 第二组是 #switch 页的演示开关：明亮外观开→关→开，再在 #theme 切暗色后跳回 #switch
 * 量暗色开→关（外观跨路由保留，正是路由切换不刷新的证据）。
 * 第三组是小号分支：预览站没有小号开关，克隆一份同一套 antd 样式的 .ant-switch-small，
 * 核对小号仍按 antd 的推导式（手柄 = 轨道高 - 2×内缩、行程 = 手柄），没被标准档撑大。
 *
 * 运行（先启动预览站）：node liquid-glass/preview/tests/switch.mjs
 * 可选环境变量（与 optics.mjs 一致）：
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
const TOP_BAR = '.topbar.lg-glass';
const SIDEBAR = '.sidebar.lg-glass';
const SWITCH = '#switch .ant-switch[aria-label="自动保存草稿"]';
const THEME_SWITCH = '#theme .ant-switch';
const THEME_PAGE = '#theme .ant-segmented';
const APPEARANCE_BTN = 'button[aria-label="切换亮暗外观"]';
const ROUTE_TIMEOUT = 15_000;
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
const near = (a, b, tolerance = 1) => Math.abs(a - b) <= tolerance;
const px = (value) => value.toFixed(2);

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

/** 独立上下文；与 optics.mjs 同尺寸视口，深链进入目标组件页后滚进视野 */
async function open(browser, { route = 'switch', selector = SWITCH } = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(routeUrl(route), { waitUntil: 'load' });
  await page.waitForSelector(TOP_BAR);
  await waitRoute(page, route, selector);
  await page.locator(selector).first().scrollIntoViewIfNeeded();
  return { context, page };
}

/** 两帧合帧后再量，避开滚动与样式写入的中间态 */
const settle = (page) =>
  page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));

/** 点击后等回弹结束：antd 过渡 200ms，玻璃层手柄过渡 400ms */
const clickSwitch = async (page, selector) => {
  await page.locator(selector).click();
  await settle(page);
  await page.waitForTimeout(450);
  await settle(page);
};

/** 读轨道 / 手柄的视口矩形、伪元素圆角与四边间隙；inset 为手柄声明的内缩 */
const measure = (page, selector = SWITCH) => page.evaluate((sel) => {
  const tracks = document.querySelectorAll(sel);
  const track = tracks[0];
  const handle = track.querySelector('.ant-switch-handle');
  const t = track.getBoundingClientRect();
  const h = handle.getBoundingClientRect();
  const knob = getComputedStyle(handle, '::before');
  const handleStyle = getComputedStyle(handle);
  return {
    count: tracks.length,
    appearance: document.documentElement.dataset.lgAppearance ?? null,
    surface: getComputedStyle(document.documentElement).getPropertyValue('--lg-surface').trim(),
    checked: track.classList.contains('ant-switch-checked') && track.getAttribute('aria-checked') === 'true',
    track: { width: t.width, height: t.height, radius: parseFloat(getComputedStyle(track).borderTopLeftRadius) },
    handle: {
      width: h.width,
      height: h.height,
      radius: parseFloat(knob.borderTopLeftRadius),
      inset: parseFloat(handleStyle.top),
      // 伪元素四边都贴住手柄盒：量到的矩形就是眼睛看到的那个圆
      coversBox: ['top', 'right', 'bottom', 'left'].every((side) => Math.abs(parseFloat(knob[side])) < 0.5),
    },
    gap: {
      left: h.left - t.left,
      right: t.right - h.right,
      top: h.top - t.top,
      bottom: t.bottom - h.bottom,
    },
    centerX: h.left + h.width / 2,
  };
}, selector);

const gapText = (g) => `L${px(g.gap.left)} R${px(g.gap.right)} T${px(g.gap.top)} B${px(g.gap.bottom)}`;

/**
 * 单态几何：圆 + 上下与贴边留白等于内缩 + 对侧留白等于轨道余量。
 * 对侧留白 = 轨道 - 手柄 - 内缩，行程 = 对侧留白 - 内缩（标准档即 32 - 2 = 30）。
 */
const assertState = (label, g) => {
  const { inset } = g.handle;
  const rest = g.track.width - g.handle.width - inset;
  const [edge, far, edgeSide, farSide] = g.checked
    ? [g.gap.right, g.gap.left, '右', '左']
    : [g.gap.left, g.gap.right, '左', '右'];
  check(
    `${label}：手柄为圆形`,
    near(g.handle.width, g.handle.height, 0.75)
      && g.handle.radius >= Math.min(g.handle.width, g.handle.height) / 2 - 0.75
      && g.handle.coversBox,
    `${px(g.handle.width)}x${px(g.handle.height)} r=${g.handle.radius}`,
  );
  check(
    `${label}：上下间隙均匀且等于内缩`,
    near(g.gap.top, inset) && near(g.gap.bottom, inset),
    `${gapText(g)} / inset ${px(inset)}`,
  );
  check(`${label}：贴${edgeSide}侧留白等于内缩`, near(edge, inset), `${gapText(g)} / inset ${px(inset)}`);
  check(`${label}：${farSide}侧留白等于轨道减手柄与内缩`, near(far, rest), `${gapText(g)} / ${px(rest)}`);
  return rest - inset;
};

/**
 * 小号分支：预览站只有标准档开关，克隆一份带 antd 样式的小号开关挂到视口左上角，
 * 用同一套 measure 量完立即移除，不参与页面布局，也不改预览站源码。
 */
const measureSmall = async (page, sourceSelector = SWITCH) => {
  const probeId = 'lg-switch-small-probe';
  await page.evaluate(({ sourceSel, id }) => {
    const clone = document.querySelector(sourceSel).cloneNode(true);
    clone.id = id;
    clone.classList.add('ant-switch-small');
    clone.classList.remove('ant-switch-checked');
    clone.setAttribute('aria-checked', 'false');
    clone.style.cssText = 'position: fixed; left: 0; top: 0; margin: 0;';
    document.body.append(clone);
  }, { sourceSel: sourceSelector, id: probeId });
  try {
    return await measure(page, `#${probeId}`);
  } finally {
    await page.evaluate((id) => document.getElementById(id)?.remove(), probeId);
  }
};

if (!CHROME) throw new Error('未找到 Chrome，请用 CHROME_PATH 指定可执行文件路径');

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
try {
  // 1) #theme 页的「降低透明度」开关：初始关 → 点击开，绝对尺寸固定为标准档
  const theme = await open(browser, { route: 'theme', selector: THEME_SWITCH });
  const themeOff = await measure(theme.page, THEME_SWITCH);
  check('主题开关：初始为关', !themeOff.checked);
  check(
    '主题开关：标准档固定 54×24 / 手柄 20 / 内缩 2',
    near(themeOff.track.width, 54, 0.5)
      && near(themeOff.track.height, 24, 0.5)
      && near(themeOff.handle.width, 20, 0.5)
      && near(themeOff.handle.height, 20, 0.5)
      && near(themeOff.handle.inset, 2, 0.5),
    `${px(themeOff.track.width)}x${px(themeOff.track.height)} / ${px(themeOff.handle.width)}x${px(themeOff.handle.height)} / inset ${px(themeOff.handle.inset)}`,
  );
  const themeTravel = assertState('主题开关·关', themeOff);
  check('主题开关：标准档行程为 30', near(themeTravel, 30, 0.5), px(themeTravel));

  await clickSwitch(theme.page, THEME_SWITCH);
  const themeOn = await measure(theme.page, THEME_SWITCH);
  check('主题开关：点击后为开', themeOn.checked);
  assertState('主题开关·开', themeOn);
  check(
    '主题开关：点击位移等于行程',
    near(themeOn.centerX - themeOff.centerX, themeTravel),
    `${px(themeOn.centerX - themeOff.centerX)} / ${px(themeTravel)}`,
  );
  await theme.context.close();

  // 2) #switch 演示开关：明亮外观开 → 关 → 开，再到 #theme 切暗色、跳回 #switch 开 → 关
  const { context, page } = await open(browser, { route: 'switch', selector: SWITCH });
  const lightOn = await measure(page);
  check(
    '明亮外观已生效且唯一命中 .ant-switch',
    lightOn.appearance === 'light' && lightOn.surface === '255 255 255' && lightOn.count === 1,
    `${lightOn.appearance} / ${lightOn.surface} / ${lightOn.count}`,
  );
  check('明亮：初始为开', lightOn.checked);
  const lightTravel = assertState('明亮·开', lightOn);

  await clickSwitch(page, SWITCH);
  const lightOff = await measure(page);
  check('明亮：点击后变为关', !lightOff.checked);
  assertState('明亮·关', lightOff);
  const lightShift = lightOn.centerX - lightOff.centerX;
  check('明亮：点击位移等于行程', near(lightShift, lightTravel), `${px(lightShift)} / ${px(lightTravel)}`);

  await clickSwitch(page, SWITCH);
  const lightBack = await measure(page);
  check(
    '明亮：再次点击回到开并回到原位',
    lightBack.checked && near(lightBack.centerX, lightOn.centerX, 0.5),
    `${px(lightBack.centerX)} / ${px(lightOn.centerX)}`,
  );
  assertState('明亮·开（回弹后）', lightBack);

  // 路由切换要保留外观：在 #theme 切暗色，再跳回 #switch，量到的必须是暗色
  await goRoute(page, 'theme', THEME_PAGE);
  await page.locator(APPEARANCE_BTN).click();
  await page.waitForFunction(() => document.documentElement.dataset.lgAppearance === 'dark');
  await goRoute(page, 'switch', SWITCH);
  await page.locator(SWITCH).first().scrollIntoViewIfNeeded();
  await settle(page);
  const darkOn = await measure(page);
  check('暗色外观已生效', darkOn.appearance === 'dark' && darkOn.surface === '44 44 46', `${darkOn.appearance} / ${darkOn.surface}`);
  check('暗色：开关保持开', darkOn.checked);
  const darkTravel = assertState('暗色·开', darkOn);
  check(
    '亮暗两态的轨道与手柄尺寸一致',
    near(darkOn.track.width, lightOn.track.width, 0.5)
      && near(darkOn.track.height, lightOn.track.height, 0.5)
      && near(darkOn.handle.width, lightOn.handle.width, 0.5),
    `${px(darkOn.track.width)}x${px(darkOn.track.height)} / ${px(lightOn.track.width)}x${px(lightOn.track.height)}`,
  );
  check('亮暗两态行程一致', near(darkTravel, lightTravel, 0.5), `${px(darkTravel)} / ${px(lightTravel)}`);

  await clickSwitch(page, SWITCH);
  const darkOff = await measure(page);
  check('暗色：点击后变为关', !darkOff.checked);
  assertState('暗色·关', darkOff);
  const darkShift = darkOn.centerX - darkOff.centerX;
  check('暗色：点击位移等于行程', near(darkShift, darkTravel), `${px(darkShift)} / ${px(darkTravel)}`);

  // 3) 小号分支：小号仍按 antd 推导式，不能被标准档的 54×24 撑大
  const small = await measureSmall(page);
  check('小号开关：唯一命中 .ant-switch-small', small.count === 1, String(small.count));
  check('小号开关：内缩仍为 2', near(small.handle.inset, 2, 0.5), px(small.handle.inset));
  check(
    '小号开关：轨道高 = 手柄 + 2×内缩',
    near(small.track.height, small.handle.height + small.handle.inset * 2, 0.5),
    `${px(small.track.height)} / 手柄 ${px(small.handle.height)} / inset ${px(small.handle.inset)}`,
  );
  const smallTravel = assertState('小号·关', small);
  check(
    '小号开关：行程 = 手柄（轨道宽 = 2×手柄 + 2×内缩）',
    near(smallTravel, small.handle.height, 0.5),
    `${px(smallTravel)} / 手柄 ${px(small.handle.height)}`,
  );
  check(
    '小号开关：比标准档小，没被 54×24 撑大',
    small.track.width < themeOff.track.width && small.track.height < themeOff.track.height,
    `${px(small.track.width)}x${px(small.track.height)} < ${px(themeOff.track.width)}x${px(themeOff.track.height)}`,
  );

  await context.close();
} finally {
  await browser.close();
}

console.log(failed ? `\n${failed} 项失败` : '\n全部通过');
process.exitCode = failed ? 1 : 0;
