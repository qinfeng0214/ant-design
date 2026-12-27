import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = process.env.BASE_URL || 'http://localhost:4188/ant-design/';
const browser = await chromium.launch({ channel: process.env.CHANNEL || 'chrome' });
try {
  for (const mode of ['light', 'dark']) {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 960 },
      reducedMotion: 'reduce',
    });
    page.setDefaultTimeout(8000);
    const go = async (slug) => {
      await page.goto(base + '#' + slug);
      const area = page.locator('#' + slug + ' .canvas');
      await area.waitFor();
      return area;
    };
    await go('badge');
    if (mode === 'dark') await page.getByLabel('切换亮暗外观').click();
    await page.waitForSelector('html[data-lg-appearance="' + mode + '"]');

    for (const slug of ['badge', 'skeleton', 'spin', 'timeline', 'drawer']) {
      const area = await go(slug);
      if (slug === 'drawer') {
        await area.getByText('打开设置').click();
        await page.locator('.ant-drawer-content-wrapper').waitFor();
      }
      await page.waitForTimeout(360);
      const loops = await page.evaluate(() =>
        document.getAnimations()
          .filter((a) => a.playState === 'running' && a.effect.getTiming().iterations === Infinity)
          .filter((a) => a.effect.target.closest('.canvas, .ant-drawer'))
          .map((a) => a.animationName),
      );
      assert.deepEqual(loops, [], mode + ' ' + slug);
      await page.keyboard.press('Escape');
    }

    const carousel = await go('carousel');
    const autoplay = carousel.getByRole('switch');
    assert(await autoplay.isDisabled());
    await carousel.getByLabel('下一张').click();
    await carousel.getByText(/排期 · 2\/3/).waitFor();
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.waitForFunction(() => document.querySelector('.canvas .ant-switch')?.ariaChecked === 'true');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.waitForTimeout(6500);
    assert(await carousel.getByText(/排期 · 2\/3/).isVisible());
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await autoplay.click();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    assert.equal(await autoplay.getAttribute('aria-checked'), 'false');

    const files = await go('files');
    const menu = page.getByRole('menu', { name: '文件操作' });
    const entries = files.locator('[aria-haspopup="menu"][role="button"]');
    for (const source of [entries.first(), entries.last()]) {
      await source.click({ button: 'right' });
      await menu.waitFor();
      const box = await menu.boundingBox();
      assert(box.x >= 0 && box.y >= 0 && box.x + box.width <= 1440 && box.y + box.height <= 960);
      await page.keyboard.press('ArrowDown');
      assert(await menu.getByRole('menuitem').nth(1).evaluate((el) => el === document.activeElement));
      await page.keyboard.press('Escape');
      assert(await menu.isHidden());
      assert(await source.evaluate((el) => el === document.activeElement));
    }
    await entries.first().click({ button: 'right' });
    await menu.waitFor();
    await page.mouse.click(5, 5);
    assert(await menu.isHidden());
    assert(await entries.first().evaluate((el) => el === document.activeElement));
    await entries.first().press('Shift+F10');
    await menu.waitFor();
    await page.keyboard.press('End');
    await page.keyboard.press('Home');
    await page.keyboard.press('Enter');
    await page.getByText('文件详情', { exact: true }).waitFor();
    await page.keyboard.press('Escape');
    await page.locator('.ant-modal').waitFor({ state: 'hidden' });

    const form = await go('form');
    await form.getByText('提交', { exact: true }).click();
    await form.locator('.ant-form-item-explain-error').first().waitFor();
    await page.waitForFunction(() => document.activeElement === document.querySelector('.canvas input'));
    await form.locator('input').first().fill('桌面验收');
    await form.locator('.ant-select').click();
    await page.getByText('设计组', { exact: true }).click();
    await form.locator('.ant-picker').click();
    await page.locator('.ant-picker-cell-in-view').nth(12).click();
    await form.getByText('提交', { exact: true }).click();
    await form.getByText(/已保存：桌面验收/).waitFor();

    const breadcrumb = await go('breadcrumb');
    await breadcrumb.getByRole('button', { name: '素材库', exact: true }).press('Enter');
    await breadcrumb.getByText('2025 冬', { exact: true }).waitFor();
    const steps = await go('steps');
    assert.equal(await steps.locator('.ant-steps').count(), 2);
    const navigation = steps.locator('.ant-steps-navigation');
    const dots = steps.locator('.ant-steps-dot');
    for (const group of [navigation, dots]) {
      assert.equal(await group.count(), 1);
      assert.equal(await group.locator('.ant-steps-item').count(), 4);
    }
    const currentStep = steps.locator('.ant-steps-item-process .ant-steps-item-title');
    assert.deepEqual(await currentStep.allTextContents(), ['审核', '审核']);
    await navigation.getByText('发货', { exact: true }).click();
    assert.deepEqual(await currentStep.allTextContents(), ['发货', '发货']);
    const picker = await go('color-picker');
    await picker.locator('.ant-color-picker-trigger').first().click();
    const hue = page.locator('.ant-color-picker-slider [aria-valuemax="359"]').first();
    const value = await hue.getAttribute('aria-valuenow');
    await hue.press('ArrowRight');
    assert.notEqual(await hue.getAttribute('aria-valuenow'), value);
    console.log(mode, 'motion / keyboard / form / steps / hue PASS');
    await page.close();
  }
} finally {
  await browser.close();
}
