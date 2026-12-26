// Run in a single idle browser. BASE_URL points to the built preview.
// Include the hover interval and the full action, including popup paint and release.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const base = process.env.BASE_URL || 'http://localhost:4188/ant-design/';
const channel = process.env.CHANNEL || 'chrome';
const tests = [
  ['auto-complete', 'input'],
  ['badge', '收到一条'],
  ['border-beam', '.ant-switch'],
  ['carousel', '.slick-dots button'],
  ['spin', '停止'],
  ['dropdown', 'button'],
  ['image', '.ant-image'],
  ['input-number', 'input'],
];
const results = [];
for (const mode of ['light', 'dark']) {
  const browser = await chromium.launch({ channel });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    page.setDefaultTimeout(8000);
    await page.goto(base + '#components');
    if (mode === 'dark') await page.getByLabel('切换亮暗外观').click();
    await page.waitForSelector('html[data-lg-appearance=' + mode + ']');
    await page.waitForTimeout(350);
    for (const [slug, target] of tests) {
      await page.mouse.move(3, 3);
      await page.goto(base + '#' + slug);
      const area = page.locator('#' + slug + ' .canvas');
      await area.waitFor();
      await area.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.waitForTimeout(270);
      const trigger = /[一-鿿]/.test(target)
        ? area.getByText(target, { exact: true })
        : area.locator(target).nth(slug === 'carousel' ? 1 : 0);
      const probe = await area.evaluateHandle((root) => {
        const frames = [];
        const beam = root.querySelector('.ant-border-beam');
        const position = () => beam && getComputedStyle(beam, '::before').offsetDistance;
        let id;
        const step = (time) => {
          frames.push(time);
          id = requestAnimationFrame(step);
        };
        id = requestAnimationFrame(step);
        return {
          start: position(),
          position,
          finish() {
            cancelAnimationFrame(id);
            return frames.slice(1).map((v, i) => v - frames[i]);
          },
        };
      });
      await trigger.hover();
      await page.waitForTimeout(135);
      if (slug === 'border-beam') {
        assert(await probe.evaluate((x) => x.start && x.start !== x.position()));
      }
      if (slug === 'auto-complete') await trigger.fill('人像');
      else if (slug === 'input-number') {
        await trigger.click();
        await trigger.press('ArrowUp');
      } else await trigger.click({ delay: 85 });
      await page.waitForTimeout(515);
      const intervals = await probe.evaluate((x) => x.finish());
      await probe.dispose();
      assert(intervals.length > 1);
      const max = Math.max(...intervals);
      if (slug === 'auto-complete') {
        await page.locator('.ant-select-dropdown:visible .ant-select-item-option').first().waitFor();
      } else if (slug === 'badge') {
        assert.equal(await area.locator('.ant-badge-count').first().getAttribute('title'), '未读 9 条');
      } else if (slug === 'border-beam') {
        assert.equal(await area.locator('.ant-border-beam').count(), 0);
        assert.match(await area.innerText(), /已暂停/);
      } else if (slug === 'carousel') {
        assert.match(await area.innerText(), /排期 · 2\/3/);
      } else if (slug === 'dropdown') {
        await page.locator('.ant-dropdown-menu:visible').first().waitFor();
      } else if (slug === 'input-number') {
        assert.equal(await trigger.inputValue(), '3');
        assert.match(await area.innerText(), /449\.70/);
      } else if (slug === 'image') {
        await page.locator('.ant-image-preview:visible').first().waitFor();
      } else {
        assert.match(await area.innerText(), /空闲/);
        assert(await area.getByRole('button', { name: '立即同步' }).isEnabled());
      }
      console.log(mode, slug, max.toFixed(2), 'ms');
      results.push({ mode, slug, max, intervals });
      await page.keyboard.press('Escape');
      await page.mouse.move(2, 3);
      await page.waitForTimeout(['auto-complete', 'dropdown', 'image'].includes(slug) ? 320 : 40);
    }
  } finally {
    await browser.close();
  }
}
if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify(results));
assert.deepEqual(results.filter((x) => x.max >= 50).map((x) => [x.mode, x.slug, x.max]), []);
