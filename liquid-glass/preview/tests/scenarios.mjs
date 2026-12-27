import assert from 'node:assert/strict';
import pkg from '../../package.json' with { type: 'json' };
import { chromium } from 'playwright-core';
import { checkDemoCoverage } from './demo-coverage.mjs';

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
    await page.evaluate(() => { location.hash = 'quick-start'; });
    const install = page.locator('#quick-start .snippet').first();
    for (const manager of ['pnpm', 'yarn', 'npm']) {
      await install.getByText(manager, { exact: true }).click();
      const command = await install.locator('pre').innerText();
      assert.equal(command, manager + (manager === 'npm' ? ' install' : ' add') + ' antd@6 @ant-design/icons@6 antd-liquid-glass@' + pkg.version);
    }
    const admin = await go('admin');
    const rows = admin.locator('.ant-table-row');
    assert.equal(await rows.count(), 10);
    for (const width of [1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 960 });
      assert(await admin.evaluate(el => {
        const cells = [...el.querySelectorAll('td, .adm-customer, .adm-name')];
        return cells.length > 0 && cells.every(cell => cell.scrollWidth <= cell.clientWidth + 1)
          && !el.querySelector('.ant-table-body') && el.scrollWidth <= el.clientWidth + 1;
      }), 'Clipped orders at ' + width);
    }
    const next = admin.locator('.ant-pagination-next button');
    await next.click();
    await admin.getByText('SO109990', { exact: true }).waitFor();
    await rows.first().locator('input[type=checkbox]').check();
    await admin.getByText('批量发货', { exact: true }).click();
    await admin.getByText('已将 1 个订单标记为已发货').waitFor();
    await next.click();
    await rows.first().getByText('已发货', { exact: true }).waitFor();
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
    const scopes = files.locator('button[aria-pressed]');
    assert.equal(await scopes.first().getAttribute('aria-pressed'), 'true');
    await scopes.nth(1).click();
    assert.equal(await scopes.nth(1).getAttribute('aria-pressed'), 'true');
    assert.equal(await scopes.first().getAttribute('aria-pressed'), 'false');
    await scopes.first().click();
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
    await checkDemoCoverage(page);
    assert.deepEqual(errors, []);
    console.log(mode, '4 scenes passed');
    await page.close();
  }
} finally {
  await browser.close();
}
