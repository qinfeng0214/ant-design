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
    const affix = await go('affix');
    if (mode === 'dark') await page.getByLabel('切换亮暗外观').click();
    await page.waitForSelector('html[data-lg-appearance=' + mode + ']');
    await affix.locator('button').press('Enter');
    assert(await affix.locator('button').isDisabled());

    const list = await go('listy');
    const item = list.locator('[aria-pressed=false]').first();
    const itemText = await item.innerText();
    await item.press('Space');
    assert.equal(await list.locator('[aria-pressed=true]').innerText(), itemText);
    const gallery = await go('image');
    await gallery.locator('[aria-pressed=false]').first().press('Enter');
    assert.equal(await gallery.locator('[aria-pressed=true]').count(), 2);
    const splitter = await go('splitter');
    await splitter.getByRole('button', { name: 'tokens.json' }).press('Enter');
    await splitter.locator('strong').filter({ hasText: 'tokens.json' }).waitFor();
    const space = await go('space');
    for (let i = 0; i < 2; i++) {
      await space.getByRole('textbox').fill('精修');
      await space.getByRole('textbox').press('Enter');
    }
    assert.equal(await space.locator('.ant-tag').filter({ hasText: '精修' }).count(), 1);
    console.log(mode, 'Affix Listy Image Splitter Space PASS');

    const drawer = await go('drawer');
    await drawer.locator('button').click();
    const save = page.getByRole('button', { name: '保存设置' });
    await save.waitFor();
    assert(await save.isDisabled());
    await save.click();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(900);
    await drawer.getByText('尚未保存').waitFor();
    await drawer.locator('button').click();
    await save.click();
    await drawer.getByText(/已保存于/).waitFor();

    const modal = await go('modal');
    await modal.getByText('导出项目副本').click();
    await page.getByRole('button', { name: '开始导出' }).click();
    await page.keyboard.press('Escape');
    await page.waitForTimeout(1050);
    await modal.getByText('尚未导出').waitFor();
    const spin = await go('spin');
    const stop = spin.getByText('停止', { exact: true });
    await stop.click();
    await spin.getByText('立即同步').click();
    await stop.click();
    await page.waitForTimeout(2200);
    await spin.getByText('等待首次同步完成').waitFor();
    console.log(mode, 'Drawer Modal Spin cancel PASS');

    const upload = await go('upload');
    await upload.locator('input[type=file]').evaluate((el) => {
      const data = new DataTransfer();
      data.items.add(new File([new Uint8Array(50 * 1024 * 1024 + 1)], 'large.png', { type: 'image/png' }));
      el.files = data.files;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await upload.getByRole('alert').waitFor();
    assert(!(await upload.innerText()).includes('large.png'));
    console.log(mode, 'Upload limit PASS');
    await page.close();
  }
} finally {
  await browser.close();
}
