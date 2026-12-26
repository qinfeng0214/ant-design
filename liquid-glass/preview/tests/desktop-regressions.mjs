import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

export async function regressions(page, base, mode, results) {
  await page.goto(base + '#components');
  await page.waitForSelector('html[data-lg-appearance]');
  if ((await page.getAttribute('html', 'data-lg-appearance')) !== mode) {
    await page.getByLabel('切换亮暗外观').click();
  }
  await page.waitForSelector('html[data-lg-appearance=' + mode + ']');
  const wait = (ms) => page.waitForTimeout(ms);
  const open = async (slug, selector, index = 0) => {
    await page.mouse.move(3, 3);
    await page.goto(base + '#' + slug);
    const area = page.locator('#' + slug + ' .canvas');
    await area.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await wait(320);
    const trigger = area.locator(selector).nth(index);
    const probe = await page.evaluateHandle(() => {
      const times = [];
      let id;
      const frame = (time) => {
        times.push(time);
        id = requestAnimationFrame(frame);
      };
      id = requestAnimationFrame(frame);
      return () => {
        cancelAnimationFrame(id);
        return times.slice(1).map((value, i) => value - times[i]);
      };
    });
    await trigger.hover();
    await wait(135);
    await trigger.click({ delay: 85 });
    await wait(515);
    const intervals = await probe.evaluate((finish) => finish());
    await probe.dispose();
    assert(intervals.length > 1);
    const max = Math.max(...intervals);
    results.push({ mode, slug, intervals, max });
    console.log(mode, slug, max);
    return area;
  };
  const escape = async () => {
    await page.keyboard.press('Escape');
    await wait(400);
  };
  const checks = await open('checkbox', '.ant-checkbox-wrapper');
  assert.match(await checks.innerText(), /2 \/ 2 项/);

  const color = await open('color-picker', '.ant-color-picker-trigger');
  const panel = page.locator('.ant-popover-container:has(.ant-color-picker-panel):visible').first();
  const material = await panel.evaluate((el) => {
    const style = getComputedStyle(el);
    const filters = Array.from(el.querySelectorAll('input, .ant-input-affix-wrapper'))
      .filter((node) => getComputedStyle(node).backdropFilter !== 'none');
    return [style.backdropFilter, style.backgroundColor, filters.length];
  });
  console.log('panel', material);
  assert.equal(material[0], 'none');
  assert.equal(material[2], 0);
  assert.match(material[1], /^rgb\(/);
  const rail = panel.locator('.ant-color-picker-slider-rail').first();
  const box = await rail.boundingBox();
  await rail.click({ position: { x: box.width * 0.35, y: 3 } });
  await escape();
  assert.doesNotMatch(await color.innerText(), /1677ff/i);
  await color.getByText('应用到封面', { exact: true }).click();
  await color.getByText('已应用', { exact: true }).waitFor();

  await open('image', '.ant-image');
  const photo = page.locator('.ant-image-preview-img:visible').first();
  const src = await photo.evaluate(async (el) => {
    await el.decode();
    return el.currentSrc;
  });
  await page.locator('.ant-image-preview-switch-next').click();
  await wait(450);
  assert.notEqual(await photo.evaluate((el) => el.currentSrc), src);
  const scale = () => photo.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);
  const before = await scale();
  await page.locator('.ant-image-preview-actions-action-zoomIn').click();
  await wait(450);
  assert((await scale()) > before);
  await escape();
  assert.equal(await photo.count(), 0);

  const modal = await open('modal', 'button');
  const archive = page.locator('.ant-modal input[type="checkbox"]');
  await archive.check();
  await escape();
  await modal.getByText('导出项目副本').click();
  await archive.waitFor();
  assert.equal(await archive.isChecked(), false);
  await escape();

  const rate = await open('rate', '.ant-rate-star', 1);
  const verify = async (text) => {
    await page.mouse.move(3, 3);
    await wait(280);
    assert((await rate.innerText()).includes(text), await rate.innerText());
  };
  await verify('2 / 5');
  const star = rate.locator('.ant-rate-star').nth(1);
  const { width, height } = await star.boundingBox();
  for (const [fraction, expected] of [[0.25, '1.5 / 5'], [0.75, '2 / 5'], [0.5, '点击星星评分']]) {
    await star.click({ position: { x: width * fraction, y: height / 2 } });
    await verify(expected);
  }
  await rate.locator('.ant-rate').press('ArrowRight');
  await verify('0.5 / 5');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const results = [];
  const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    page.setDefaultTimeout(5000);
    for (const mode of ['light', 'dark']) {
      await regressions(page, process.env.BASE_URL || 'http://localhost:4188/ant-design/', mode, results);
    }
  } finally {
    await browser.close();
    if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify(results));
  }
  assert.deepEqual(results.filter((x) => x.max >= 50).map((x) => [x.mode, x.slug, x.max]), []);
}
