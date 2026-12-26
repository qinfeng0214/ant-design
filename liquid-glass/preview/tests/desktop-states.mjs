import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = process.env.BASE_URL || 'http://localhost:4188/ant-design/';
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' });
try {
  for (const mode of ['light', 'dark']) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    page.setDefaultTimeout(8000);
    const go = async (slug) => {
      await page.goto(base + '#' + slug);
      const area = page.locator('#' + slug + ' .canvas');
      await area.waitFor();
      return area;
    };
    const calendar = await go('calendar');
    if (mode === 'dark') await page.getByLabel('切换亮暗外观').click();
    await page.waitForSelector('html[data-lg-appearance=' + mode + ']');
    const cells = calendar.locator('.ant-picker-cell-in-view');
    await cells.nth(11).click();
    const task = calendar.getByRole('button', { name: '版本评审完成状态' });
    await task.press('Enter');
    assert.equal(await task.getAttribute('aria-pressed'), 'true');
    await cells.nth(12).click();
    assert.equal(await task.getAttribute('aria-pressed'), 'false');
    await cells.nth(11).click();
    assert.equal(await task.getAttribute('aria-pressed'), 'true');
    console.log(mode, 'Calendar PASS');

    const anchor = await go('anchor');
    await anchor.getByRole('link', { name: '常见问题' }).click();
    await anchor.getByText('当前：常见问题').waitFor();
    await page.waitForTimeout(650);
    await anchor.getByText('当前：常见问题').waitFor();
    console.log(mode, 'Anchor PASS');

    const search = await go('auto-complete');
    await search.locator('input').fill('人像');
    await page.locator('.ant-select-dropdown:visible .ant-select-item-option').first().click();
    const add = search.getByRole('button', { name: '加入队列' });
    assert(await add.isEnabled());
    await search.getByRole('button', { name: '风光' }).press('Enter');
    assert(await add.isDisabled());
    const card = await go('card');
    const star = card.getByRole('button', { name: '收藏', exact: true });
    await star.press('Space');
    assert.equal(await star.getAttribute('aria-pressed'), 'false');
    await card.getByRole('button', { name: '归档项目' }).press('Enter');
    await card.getByText('已归档').waitFor();
    console.log(mode, 'AutoComplete Card PASS');

    const tabs = await go('tabs');
    await tabs.getByRole('tab', { name: /调色/ }).click();
    await tabs.locator('.ant-tabs-tab-active .ant-tabs-tab-remove').click();
    await tabs.locator('.ant-tabs-tab-active').filter({ hasText: '裁剪' }).waitFor();
    const confirm = await go('popconfirm');
    await confirm.getByText('移除全部').click();
    await page.getByText(/将 3 个素材移入回收站/).waitFor();
    await page.locator('.ant-popconfirm-buttons button').first().click();
    assert.equal(await confirm.getByText('删除', { exact: true }).count(), 3);
    console.log(mode, 'Tabs Popconfirm PASS');

    const msg = await go('message');
    await msg.getByText('打包交付').click();
    await msg.getByText('清除全部').click();
    await page.waitForTimeout(1450);
    assert.match(await msg.innerText(), /已清除全部提示/);
    assert.equal(await page.locator('.ant-message-notice:visible').count(), 0);
    const notice = await go('notification');
    await notice.getByText('导出完成', { exact: true }).click();
    await notice.getByText('等待处理').click();
    await page.getByText('稍后', { exact: true }).click();
    await page.waitForTimeout(480);
    assert.equal(await page.locator('.ant-notification-notice:visible').count(), 1);
    await page.getByText('查看结果', { exact: true }).waitFor();
    console.log(mode, 'message notification PASS');
    await page.close();
  }
} finally {
  await browser.close();
}
