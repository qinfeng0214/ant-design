import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = process.env.BASE_URL || 'http://localhost:4188/ant-design/';
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' });
try {
  for (const mode of ['light', 'dark']) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    page.setDefaultTimeout(20000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const go = async slug => {
      await page.evaluate(value => { location.hash = value; }, slug);
      const scene = page.locator('#' + slug + ' .canvas.scene');
      await scene.waitFor();
      assert(await scene.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
      return scene;
    };
    await page.goto(base + '#admin', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForSelector('html[data-lg-appearance]');
    if (await page.getAttribute('html', 'data-lg-appearance') !== mode) {
      await page.getByLabel('切换亮暗外观').click();
    }
    await page.waitForSelector('html[data-lg-appearance=' + mode + ']');
    const admin = await go('admin');
    await admin.locator('input[type=text]').first().fill('SO110000');
    await admin.getByText('共 1 条').waitFor();
    await admin.getByText('详情').first().click();
    await page.locator('.ant-modal').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('.ant-modal').waitFor({ state: 'hidden' });

    const settings = await go('settings');
    await settings.getByText(mode === 'light' ? '深色' : '浅色', { exact: true }).click();
    await page.waitForSelector('html:not([data-lg-appearance=' + mode + '])');
    await settings.getByText(mode === 'light' ? '浅色' : '深色', { exact: true }).click();
    await page.waitForSelector('html[data-lg-appearance=' + mode + ']');
    await settings.getByText('声音', { exact: true }).first().click();
    await settings.getByLabel('静音', { exact: true }).click();
    await settings.getByLabel('取消静音').waitFor();

    const files = await go('files');
    await files.locator('.ant-card').first().click();
    await page.getByText('文件详情', { exact: true }).waitFor();
    await page.keyboard.press('Escape');
    await page.locator('.ant-modal').waitFor({ state: 'hidden' });
    await files.locator('.ant-segmented-item').last().click();
    await files.locator('.ant-card').first().waitFor({ state: 'hidden' });

    const form = await go('workflow');
    await form.getByTestId('workflow-open').click();
    const submit = page.getByText('提交审批', { exact: true });
    await submit.click();
    await page.locator('.ant-form-item-explain-error').first().waitFor();
    await page.locator('.ant-drawer textarea').fill('更新桌面版本的操作说明与主题示例');
    await submit.click();
    await page.getByText('确认提交', { exact: true }).click();
    await form.getByText('待审批', { exact: true }).waitFor();
    assert.deepEqual(errors, []);
    console.log(mode, '4 scenes passed');
    await page.close();
  }
} finally {
  await browser.close();
}
