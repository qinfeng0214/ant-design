/**
 * 桌面光学回归冒烟：真实 Chrome + 真实指针，覆盖玻璃面、内容层与无障碍偏好。
 * 预览站是 hash 路由：#quick-start 首页、#theme 主题、#dialogs 两弹窗，其余组件按 slug
 * 独立成页（如 #table）。顶栏与侧栏跨页常驻，内容页随路由挂载、走 hash 不整页刷新；
 * 套件因此不假设所有演示同屏，进入页面时等目标挂载，跨页用侧栏入口 a[href="#..."] 切。
 * 倒数第二组是真实折射回归：临时注入条纹背景与单挂 lg-refraction 的透明面，
 * 对比开关滤镜两张截图，确认边缘弯折存在而中心不整面位移。
 * 最后一组是 .lg-glass 环境采样：临时放纯色容器与固定工具栏，动态插入渐变 / 内联 SVG
 * 后 data-lg-backdrop 必须移除，显式 data-lg-scene 时恢复，移除覆盖层后回到纯色推断。
 *
 * 运行（先启动预览站）：node liquid-glass/preview/tests/optics.mjs
 * 可选环境变量：
 *   BASE_URL            预览站地址，默认 http://localhost:4188/ant-design/
 *   CHROME_PATH         Chrome / Edge 可执行文件；缺省自动探测常见安装路径
 *   PLAYWRIGHT_CORE_PATH 仓库外可选依赖 playwright-core 的目录或入口；缺省按包名解析，
 *                        不写入 package.json，也不参与生产构建。未安装时先
 *                        `npm i --prefix <临时目录> playwright-core`，再把该目录指给它。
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

/** 等 hash 指向目标路由，并等该路由的内容页挂载（顶栏常驻，内容页独立挂载） */
async function waitRoute(page, slug, selector = `#${slug}`) {
  await page.waitForFunction((target) => window.location.hash === `#${target}`, slug, {
    timeout: ROUTE_TIMEOUT,
  });
  await page.waitForSelector(selector, { state: 'visible', timeout: ROUTE_TIMEOUT });
}

/**
 * 跨页切换走侧栏入口 a[href="#slug"]：既验证侧栏入口都是 hash 链接，
 * 又只用 hash 切页、不重新加载，因此主题参数与暗色外观跨页保留。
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

/** 一次 evaluate 读取多个元素的关键样式；lit 表示指针高光是否生效 */
const snap = (page, selectors) =>
  page.evaluate((map) => Object.fromEntries(Object.entries(map).map(([key, sel]) => {
    const el = document.querySelector(sel);
    const cs = getComputedStyle(el);
    return [key, {
      bg: cs.backgroundImage,
      filter: cs.backdropFilter,
      color: cs.backgroundColor,
      radius: cs.borderRadius,
      transition: cs.transitionDuration,
      alpha: cs.getPropertyValue('--lg-alpha-strong').trim(),
      lit: el.hasAttribute('data-lg-lit') || el.style.getPropertyValue('--lg-light-x') !== '',
    }];
  })), selectors);

/** 独立上下文；media 在首屏渲染前模拟系统偏好。默认深链落在 #quick-start 首页 */
async function open(browser, options = {}, media = [], route = 'quick-start') {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  const page = await context.newPage();
  if (media.length) {
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setEmulatedMedia', { features: media });
  }
  await page.goto(routeUrl(route), { waitUntil: 'load' });
  await page.waitForSelector(TOP_BAR);
  await waitRoute(page, route);
  return { context, page };
}

/** 在顶栏玻璃面上做真实指针移动，并等一帧合帧 */
const moveOverTopbar = async (page) => {
  const box = await page.locator(TOP_BAR).boundingBox();
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2);
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height / 2, { steps: 4 });
  await page.waitForTimeout(150);
};

const surface = (page) =>
  page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--lg-surface').trim());

if (!CHROME) throw new Error('未找到 Chrome，请用 CHROME_PATH 指定可执行文件路径');

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
try {
  // 1) 玻璃面：指针光照、侧栏折射、内容层、弹窗（跨 #table / #dialogs 两个独立路由）
  const base = await open(browser);
  await base.page.waitForFunction(() => document.documentElement.classList.contains('lg-refraction'));
  const before = await snap(base.page, { topbar: TOP_BAR });
  await moveOverTopbar(base.page);
  const after = await snap(base.page, { topbar: TOP_BAR, sidebar: SIDEBAR });
  check('顶栏指针移动后 backgroundImage 变化', before.topbar.bg !== after.topbar.bg && after.topbar.bg.includes('radial-gradient'), after.topbar.bg);
  check('顶栏写入指针高光', after.topbar.lit);
  check('侧栏引用 lg-refraction-side', after.sidebar.filter.includes('lg-refraction-side'), after.sidebar.filter);

  // 切页前打标记：hash 路由不得触发整页刷新，标记必须还在
  await base.page.evaluate(() => { window.__lgRouteMarker = 'kept'; });
  await goRoute(base.page, 'table', '#table .ant-table');
  const table = await snap(base.page, { table: '#table .ant-table' });
  check('表格内容层保持实色', table.table.filter === 'none' && table.table.bg === 'none' && table.table.color === 'rgb(255, 255, 255)', JSON.stringify(table.table));
  check(
    'hash 切页不刷新（页面内标记仍在）',
    (await base.page.evaluate(() => window.__lgRouteMarker)) === 'kept',
  );

  await goRoute(base.page, 'dialogs');
  await base.page.getByRole('button', { name: '打开编辑照片弹窗', exact: true }).click();
  await base.page.waitForSelector('.ant-modal-container', { state: 'visible' });
  const modal = await snap(base.page, { modal: '.ant-modal-container' });
  check('弹窗为玻璃面并挂真折射', modal.modal.filter.includes('lg-refraction') && modal.modal.radius === '18px', JSON.stringify(modal.modal));
  await base.context.close();

  // 2) prefers-reduced-motion：关指针光照与过渡
  const rm = await open(browser, { reducedMotion: 'reduce' });
  await moveOverTopbar(rm.page);
  const rmState = await snap(rm.page, { topbar: TOP_BAR, btn: '.ant-btn' });
  check('减少动态：不挂指针光照', !rmState.topbar.lit);
  check('减少动态：控件过渡关闭', rmState.btn.transition === '0s', rmState.btn.transition);
  await rm.context.close();

  // 3) prefers-reduced-transparency：玻璃转实色、折射与光照关闭
  const rt = await open(browser, {}, [{ name: 'prefers-reduced-transparency', value: 'reduce' }]);
  await rt.page.waitForFunction(() => document.documentElement.classList.contains('lg-reduce-transparency'));
  await moveOverTopbar(rt.page);
  const rtState = await snap(rt.page, { topbar: TOP_BAR });
  const rtRefraction = await rt.page.evaluate(() => document.documentElement.classList.contains('lg-refraction'));
  check('降透明：转实色并关闭折射与光照', !rtRefraction && !rtState.topbar.lit && rtState.topbar.bg === 'none' && rtState.topbar.color === 'rgb(255, 255, 255)', `${JSON.stringify(rtState.topbar)} / refraction=${rtRefraction}`);
  await rt.context.close();

  // 4) prefers-contrast: more：关动态光照、落后实色
  const hc = await open(browser, {}, [{ name: 'prefers-contrast', value: 'more' }]);
  await moveOverTopbar(hc.page);
  const hcState = await snap(hc.page, { topbar: TOP_BAR });
  check('高对比度：关闭动态光照并转实色', !hcState.topbar.lit && hcState.topbar.alpha === '1');
  await hc.context.close();

  // 5) 自动明暗：跟随系统
  const auto = await open(browser, { colorScheme: 'dark' });
  await goRoute(auto.page, 'theme', '#theme .ant-segmented');
  await auto.page.locator('.ant-segmented-item', { hasText: '跟随系统' }).click();
  await auto.page.waitForFunction(() => document.documentElement.dataset.lgAppearance === 'dark');
  const darkSurface = await surface(auto.page);
  await auto.page.emulateMedia({ colorScheme: 'light' });
  await auto.page.waitForFunction(() => document.documentElement.dataset.lgAppearance === 'light');
  const lightSurface = await surface(auto.page);
  check('自动明暗跟随系统', darkSurface === '44 44 46' && lightSurface === '255 255 255', `${darkSurface} / ${lightSurface}`);
  await auto.context.close();

  // 6) 真实折射回归：条纹背景上开关 lg-refraction，逐像素比对红通道
  const probe = await open(browser);
  await probe.page.waitForFunction(() => document.getElementById('lg-refraction'));
  await probe.page.evaluate(() => {
    const root = document.createElement('div');
    root.id = 'lg-refraction-probe';
    Object.assign(root.style, {
      position: 'fixed',
      left: '300px',
      top: '300px',
      width: '640px',
      height: '320px',
      zIndex: '2147483000',
      background: 'repeating-linear-gradient(115deg,#222,#222 20px,#eee 20px,#eee 40px)',
    });
    const lens = document.createElement('div');
    Object.assign(lens.style, {
      position: 'absolute',
      left: '80px',
      top: '40px',
      width: '480px',
      height: '240px',
      background: 'transparent',
      backdropFilter: 'url(#lg-refraction)',
    });
    root.appendChild(lens);
    document.body.appendChild(root);
  });
  const frame = () =>
    probe.page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const CLIP = { x: 380, y: 340, width: 480, height: 240 };
  await frame();
  const shotOn = (await probe.page.screenshot({ clip: CLIP })).toString('base64');
  await probe.page.evaluate(() => {
    document.querySelector('#lg-refraction-probe > div').style.backdropFilter = 'none';
  });
  await frame();
  const shotOff = (await probe.page.screenshot({ clip: CLIP })).toString('base64');
  const diff = await probe.page.evaluate(async ([onPng, offPng]) => {
    const read = (base64) =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          resolve(ctx.getImageData(0, 0, img.width, img.height));
        };
        img.onerror = () => reject(new Error('PNG 解码失败'));
        img.src = `data:image/png;base64,${base64}`;
      });
    const [on, off] = await Promise.all([read(onPng), read(offPng)]);
    const { width: w, height: h } = on;
    const cx0 = (w - 100) / 2;
    const cy0 = (h - 60) / 2;
    let edge = 0;
    let edgeCount = 0;
    let center = 0;
    let centerCount = 0;
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const d = Math.abs(on.data[(y * w + x) * 4] - off.data[(y * w + x) * 4]);
        if (x < 20 || y < 20 || x >= w - 20 || y >= h - 20) {
          edge += d;
          edgeCount += 1;
        } else if (x >= cx0 && x < cx0 + 100 && y >= cy0 && y < cy0 + 60) {
          center += d;
          centerCount += 1;
        }
      }
    }
    return { edge: edge / edgeCount, center: center / centerCount };
  }, [shotOn, shotOff]);
  check(
    '折射：边缘位移强于中心',
    diff.edge > diff.center,
    `边缘 ${diff.edge.toFixed(2)} / 中心 ${diff.center.toFixed(2)}`,
  );
  check('折射：中心无整面位移', diff.center < 10, `中心 ${diff.center.toFixed(2)}`);
  await probe.page.evaluate(() => document.getElementById('lg-refraction-probe')?.remove());
  await probe.context.close();

  // 7) .lg-glass 环境采样：临时纯色容器 + 固定工具栏，插入渐变 / 内联 SVG 后转中性
  //    容器用浅色纯色：显式 data-lg-scene=dark 时只能来自提示，不会和纯色推断撞值；
  //    每一步都先确认采样点正下方确实是预期的临时层，再断言属性值。
  const env = await open(browser);
  const ENV_BAR = '#lg-env-probe-bar';
  const ENV_LAYER = '#lg-env-probe-layer';
  const ENV_SVG = '#lg-env-probe-svg';
  await env.page.evaluate(() => {
    const solid = document.createElement('div');
    solid.id = 'lg-env-probe';
    Object.assign(solid.style, {
      position: 'fixed',
      left: '300px',
      top: '300px',
      width: '600px',
      height: '320px',
      zIndex: '2147482000',
      backgroundColor: 'rgb(250, 250, 250)',
    });
    const bar = document.createElement('div');
    bar.id = 'lg-env-probe-bar';
    bar.className = 'lg-glass';
    Object.assign(bar.style, {
      position: 'fixed',
      left: '470px',
      top: '420px',
      width: '260px',
      height: '64px',
      zIndex: '2147482010',
    });
    document.body.append(solid, bar);
  });

  /** 采样点正下方（被玻璃面覆盖）的元素 id / 标签，用来证明采样确实命中临时层 */
  const coveredChain = (page, selector) =>
    page.evaluate((sel) => {
      const bar = document.querySelector(sel);
      const rect = bar.getBoundingClientRect();
      const stack = document.elementsFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      const index = stack.indexOf(bar);
      if (index < 0) return ['__not-hit__'];
      return stack.slice(index + 1).map((el) => el.id || el.tagName.toLowerCase());
    }, selector);

  /** 等采样结果写回期望值（null = 属性已移除）；节流约 120ms，给足 3s */
  const waitBackdrop = async (page, selector, expected) => {
    try {
      await page.waitForFunction(
        ([sel, want]) => (document.querySelector(sel)?.getAttribute('data-lg-backdrop') ?? null) === want,
        [selector, expected],
        { timeout: 3000 },
      );
      return true;
    } catch {
      return false;
    }
  };
  const backdropOf = (page, selector) =>
    page.evaluate((sel) => document.querySelector(sel)?.getAttribute('data-lg-backdrop') ?? null, selector);

  const solidChain = await coveredChain(env.page, ENV_BAR);
  const solidOk = await waitBackdrop(env.page, ENV_BAR, 'light');
  check(
    '环境采样：纯色容器推断为 light',
    solidOk && solidChain.includes('lg-env-probe'),
    `${solidChain.join(' > ')} / ${await backdropOf(env.page, ENV_BAR)}`,
  );

  await env.page.evaluate(() => {
    const layer = document.createElement('div');
    layer.id = 'lg-env-probe-layer';
    Object.assign(layer.style, {
      position: 'fixed',
      left: '300px',
      top: '300px',
      width: '600px',
      height: '320px',
      zIndex: '2147482005',
      backgroundImage: 'linear-gradient(115deg, #101828, #f2f4f7)',
    });
    document.body.appendChild(layer);
  });
  const layerChain = await coveredChain(env.page, ENV_BAR);
  const layerOk = await waitBackdrop(env.page, ENV_BAR, null);
  check(
    '环境采样：插入渐变后移除 data-lg-backdrop',
    layerOk && layerChain.includes('lg-env-probe-layer'),
    `${layerChain.join(' > ')} / ${await backdropOf(env.page, ENV_BAR)}`,
  );

  await env.page.evaluate((sel) => document.querySelector(sel)?.setAttribute('data-lg-scene', 'dark'), ENV_LAYER);
  check(
    '环境采样：显式 data-lg-scene=dark 时恢复推断',
    await waitBackdrop(env.page, ENV_BAR, 'dark'),
    String(await backdropOf(env.page, ENV_BAR)),
  );

  await env.page.evaluate((sel) => document.querySelector(sel)?.removeAttribute('data-lg-scene'), ENV_LAYER);
  check(
    '环境采样：撤掉 data-lg-scene 后重新转中性',
    await waitBackdrop(env.page, ENV_BAR, null),
    String(await backdropOf(env.page, ENV_BAR)),
  );

  await env.page.evaluate((sel) => document.querySelector(sel)?.remove(), ENV_LAYER);
  check(
    '环境采样：移除渐变后回到纯色推断',
    await waitBackdrop(env.page, ENV_BAR, 'light'),
    String(await backdropOf(env.page, ENV_BAR)),
  );

  await env.page.evaluate(() => {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.id = 'lg-env-probe-svg';
    svg.setAttribute('viewBox', '0 0 600 320');
    const rect = document.createElementNS(NS, 'rect');
    rect.setAttribute('width', '600');
    rect.setAttribute('height', '320');
    rect.setAttribute('fill', '#101828');
    svg.appendChild(rect);
    Object.assign(svg.style, {
      position: 'fixed',
      left: '300px',
      top: '300px',
      width: '600px',
      height: '320px',
      zIndex: '2147482006',
      backgroundColor: 'rgb(16, 24, 40)',
    });
    document.body.appendChild(svg);
  });
  const svgChain = await coveredChain(env.page, ENV_BAR);
  const svgOk = await waitBackdrop(env.page, ENV_BAR, null);
  check(
    '环境采样：插入内联 SVG 后移除 data-lg-backdrop',
    svgOk && svgChain.includes('lg-env-probe-svg'),
    `${svgChain.join(' > ')} / ${await backdropOf(env.page, ENV_BAR)}`,
  );

  await env.page.evaluate((sel) => document.querySelector(sel)?.setAttribute('data-lg-scene', 'dark'), ENV_SVG);
  check(
    '环境采样：SVG 上显式 data-lg-scene=dark 时恢复推断',
    await waitBackdrop(env.page, ENV_BAR, 'dark'),
    String(await backdropOf(env.page, ENV_BAR)),
  );

  await env.page.evaluate((sel) => document.querySelector(sel)?.remove(), ENV_SVG);
  check(
    '环境采样：移除内联 SVG 后回到纯色推断',
    await waitBackdrop(env.page, ENV_BAR, 'light'),
    String(await backdropOf(env.page, ENV_BAR)),
  );
  await env.page.evaluate(() => {
    document.getElementById('lg-env-probe-bar')?.remove();
    document.getElementById('lg-env-probe')?.remove();
  });
  await env.context.close();
} finally {
  await browser.close();
}

console.log(failed ? `\n${failed} 项失败` : '\n全部通过');
process.exitCode = failed ? 1 : 0;
