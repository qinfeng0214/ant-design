// 桌面交互回归，使用与 desktop-motion.mjs 相同的环境变量。
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || 'playwright-core');
const browser = await chromium.launch(
  process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' },
);
const base = process.env.BASE_URL || 'http://localhost:4188/ant-design/';

async function picker(page, slug, position) {
  await page.evaluate((route) => {
    location.hash = route;
  }, slug);
  const input = page.locator('.canvas .ant-picker input').first();
  await input.waitFor();
  await input.evaluate((el, pos) => {
    if (pos === 'below') el.scrollIntoView({ block: 'center' });
    else window.scrollTo(0, 0);
  }, position);

  for (let attempt = 0; attempt < 2; attempt++) {
    await page.evaluate(() => {
      window.panelSamples = [];
      let first;
      function sample(now) {
        const panel = document.querySelector('.ant-picker-dropdown:not(.ant-picker-dropdown-hidden)');
        if (panel) {
          const rect = panel.getBoundingClientRect();
          const css = getComputedStyle(panel);
          if (rect.width && css.visibility === 'visible' && Number(css.opacity) > 0) {
            first ??= now;
            window.panelSamples.push([rect.x, rect.y, rect.width, rect.height, Number(css.opacity)]);
          }
        }
        if (first === undefined || now - first < 380) requestAnimationFrame(sample);
        else window.panelSamples.done = true;
      }
      requestAnimationFrame(sample);
    });
    await input.click();
    await page.waitForFunction(() => window.panelSamples.done);
    const samples = await page.evaluate(() => window.panelSamples);
    const last = samples.at(-1);
    const delta = Math.max(
      ...samples.flatMap((row) => row.slice(0, 4).map((v, i) => Math.abs(v - last[i]))),
    );
    const box = await input.boundingBox();
    const side = last[1] < box.y ? 'above' : 'below';
    console.log(slug, side, attempt, samples.length, delta);
    assert.ok(samples.length >= 3 && delta <= 1 && samples.every((row) => row[4] === 1));
    assert.equal(side, position);
    await page.keyboard.press('Escape');
    await page.locator('.ant-picker-dropdown:visible').first().waitFor({ state: 'hidden' });
    await page.locator('.category').click();
  }
}

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  page.setDefaultTimeout(8000);
  await page.goto(new URL('#input', base).href, { timeout: 60000 });
  for (const dark of [false, true]) {
    if (dark) await page.getByLabel('切换亮暗外观').click();
    await page.evaluate(() => {
      location.hash = 'input';
    });
    const search = page.locator('.canvas .ant-input-search');
    const input = search.locator('input');
    const button = search.locator('button.ant-input-search-btn');
    await input.waitFor();
    const outline = () => search.evaluate((el) => getComputedStyle(el).outlineColor);
    const idle = await outline();
    await input.click();
    await page.waitForTimeout(250);
    assert.notEqual(await outline(), idle);
    await button.hover();
    await page.waitForTimeout(250);
    assert.ok(
      await button.evaluate((el) => {
        const css = getComputedStyle(el);
        return (
          css.boxShadow === 'none' &&
          css.transform === 'none' &&
          css.backgroundColor === 'rgba(0, 0, 0, 0)'
        );
      }),
    );
    await input.fill('品牌');
    await button.click();
    assert.equal(await input.inputValue(), '品牌');
    await picker(page, 'form', 'above');
    await page.setViewportSize({ width: 1440, height: 1200 });
    await picker(page, 'form', 'below');
    await picker(page, 'date-picker', 'below');
    await picker(page, 'time-picker', 'below');
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.evaluate(() => {
      location.hash = 'tour';
    });
    await page.getByText('开始导览', { exact: true }).click();
    for (let step = 1; step <= 3; step++) {
      const panel = page.locator('.ant-tour-primary');
      await panel.getByText(step + ' / 3', { exact: true }).waitFor();
      for (const part of ['title', 'description', 'close', ...(step > 1 ? ['prev-btn'] : [])]) {
        const rgb = await panel
          .locator('.ant-tour-' + part)
          .evaluate((el) => getComputedStyle(el).color.match(/\d+/g).slice(0, 3).map(Number));
        assert.ok(
          rgb.every((v) => (dark ? v > 190 : v < 65)),
          part + ' ' + rgb,
        );
      }
      await panel.locator('.ant-tour-next-btn').click();
    }
    await page.locator('.ant-tour-primary').waitFor({ state: 'hidden' });
    console.log(dark ? 'dark' : 'light', 'PASS');
  }
} finally {
  await browser.close();
}
