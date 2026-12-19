// Run alongside desktop-motion.mjs against a local preview or GitHub Pages.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { transform } from 'esbuild';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || 'playwright-core');
const catalog = require('../src/catalog.json');
const base = process.env.BASE_URL || 'http://localhost:4188/ant-design/';
const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
});
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  await page.goto(new URL('#components', base).href, { timeout: 90000 });
  await page.waitForSelector('.directory');
  assert.equal(new Set(catalog.map((c) => c.slug)).size, 71);
  assert.equal(await page.locator('.directory a').count(), catalog.length);
  const search = page.getByRole('textbox', { name: '搜索组件' });
  await search.fill('日期选择');
  await search.press('Enter');
  await page.waitForSelector('#date-picker .canvas');
  for (const mode of ['light', 'dark']) {
    if (mode === 'dark') await page.getByLabel('切换亮暗外观').click();
    await page.waitForSelector('html[data-lg-appearance="' + mode + '"]');
    for (const { name, slug, props } of catalog) {
      await page.locator('.sidenav a[href="#' + slug + '"]').click();
      const demo = page.locator('#' + slug + ' .canvas');
      await demo.waitFor();
      assert.ok(await demo.evaluate((el) => el.childElementCount && el.scrollWidth <= el.clientWidth + 1), name);
      assert.ok(props.length && (await page.locator('.api tbody tr').count()) === props.length, name);
      if (name === 'Calendar') {
        const days = await demo.locator('td').allInnerTexts();
        assert.ok(days.length >= 28 && days.every((day) => /^\d{1,2}$/.test(day.trim())), days.join(','));
      }
      if (mode === 'light') {
        await page.locator('.example > .tools').getByText('代码').click();
        const code = await page.locator('.example pre').innerText();
        assert.ok(code.toLowerCase().includes('function ' + name.toLowerCase() + 'demo('), name);
        await transform(code, { loader: 'jsx' });
      }
    }
    console.log(mode, catalog.length, 'components');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
