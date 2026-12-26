import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { PNG } from 'pngjs';

const base = process.env.BASE_URL || 'http://localhost:4188/ant-design/';
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' });
const luminance = (rgb) => rgb.reduce((sum, value, i) => {
  const x = value / 255;
  return sum + [0.2126, 0.7152, 0.0722][i] * (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
}, 0);

// Sample the rendered background so row and button overlays count toward contrast.
async function inspect(locator, mode, state) {
  const color = await locator.evaluate((el) => getComputedStyle(el).color);
  const fg = color.match(/[\d.]+/g).map(Number);
  const { data } = PNG.sync.read(await locator.screenshot());
  const counts = new Map();
  for (let i = 0; i < data.length; i += 4) {
    const rgb = data.readUIntBE(i, 3);
    counts.set(rgb, (counts.get(rgb) || 0) + 1);
  }
  const [pixel, count] = [...counts].sort((a, b) => b[1] - a[1])[0];
  const bg = [pixel >> 16, (pixel >> 8) & 255, pixel & 255];
  const a = luminance(fg) + 0.05;
  const b = luminance(bg) + 0.05;
  const ratio = Math.max(a / b, b / a);
  console.log(mode, state, await locator.innerText(), fg.join(','), bg.join(','), ratio.toFixed(3));
  assert.ok(count >= data.length / 4 * 0.35);
  assert.ok(fg.length === 3 && fg[0] >= 190 && fg[1] <= 90 && fg[2] <= 80);
  assert.ok(ratio >= 4.5);
}

try {
  for (const mode of ['light', 'dark']) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    page.setDefaultTimeout(6000);
    await page.goto(base + '#table');
    if (mode === 'dark') await page.getByLabel('切换亮暗外观').click();
    await page.waitForSelector('html[data-lg-appearance=' + mode + ']');
    const canvas = page.locator('#table .canvas');
    const rows = canvas.locator('.ant-table-row');
    const row = rows.filter({ hasText: '失败' });
    const remove = row.locator('button');
    const failure = row.locator('.ant-tag');
    await row.scrollIntoViewIfNeeded();
    for (const selected of [false, true]) {
      if (selected) await row.locator('input[type=checkbox]').check();
      assert.equal(await row.locator('input[type=checkbox]').isChecked(), selected);
      for (const hover of [false, true]) {
        if (hover) await remove.hover();
        else await page.mouse.move(2, 2);
        await page.waitForTimeout(400);
        const state = (selected ? 'selected' : 'normal') + (hover ? '-hover' : '');
        await inspect(remove, mode, state);
        await inspect(failure, mode, state);
      }
    }
    await canvas.getByRole('columnheader', { name: '大小' }).click();
    assert.match(await rows.first().innerText(), /0.8 MB/);
    await remove.press('Enter');
    await row.waitFor({ state: 'detached' });
    assert.equal(await rows.count(), 4);
    await canvas.getByRole('button', { name: '撤销移除' }).press('Enter');
    await row.waitFor();
    assert.equal(await rows.count(), 5);
    await page.close();
  }
} finally {
  await browser.close();
}
