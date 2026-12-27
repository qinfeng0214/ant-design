import assert from 'node:assert/strict';

// Check the demo variants independently of the approved screenshots.
export async function checkDemoCoverage(page) {
  const open = async (slug) => {
    await page.evaluate((value) => { location.hash = value; }, slug);
    const canvas = page.locator('#' + slug + ' .canvas');
    await canvas.waitFor();
    assert(await canvas.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), slug);
    return canvas;
  };

  const progress = await open('progress');
  const values = () => progress.getByRole('progressbar').evaluateAll((bars) =>
    bars.map((bar) => Number(bar.getAttribute('aria-valuenow'))),
  );
  assert.deepEqual(await values(), [28, 28, 28]);
  await progress.locator('.ant-progress-circle-path').first().waitFor();
  assert.equal(await progress.locator('.ant-progress-steps-item').count(), 10);
  await progress.getByText('开始导出').click();
  await progress.locator('[role="progressbar"]:not([aria-valuenow="28"])').first().waitFor();
  await progress.getByText('暂停', { exact: true }).click();
  const paused = await values();
  assert(paused[0] > 28 && paused.every((value) => value === paused[0]));
  await progress.getByText('模拟失败').click();
  assert.equal(await progress.locator('.ant-progress-status-exception').count(), 3);
  await progress.getByText('重置').click();
  assert.deepEqual(await values(), [0, 0, 0]);
  try {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await progress.getByText('开始导出').click();
    await progress.locator('[role="progressbar"]:not([aria-valuenow="0"])').first().waitFor();
    assert(await progress.locator('.ant-progress-circle-path').evaluateAll((paths) =>
      paths.length > 0 && paths.every((path) =>
        getComputedStyle(path).transitionDuration === '0s' && !path.getAnimations().length,
      ),
    ));
    await progress.getByText('暂停', { exact: true }).click();
  } finally {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
  }

  const steps = await open('steps');
  const current = () => steps.locator('.ant-steps-item-process .ant-steps-item-title').allTextContents();
  assert.deepEqual(await current(), ['审核', '审核']);
  await steps.getByText('下一步').click();
  assert.deepEqual(await current(), ['发货', '发货']);
  await steps.getByText('上一步').click();
  assert.deepEqual(await current(), ['审核', '审核']);

  const descriptions = await open('descriptions');
  const bordered = descriptions.locator('.ant-descriptions-bordered');
  await bordered.waitFor();
  await descriptions.getByLabel('显示边框').click();
  await bordered.waitFor({ state: 'detached' });
  await descriptions.getByText('垂直', { exact: true }).click();
  await descriptions.getByLabel('显示边框').click();
  await bordered.waitFor();
  await bordered.getByText('OD-2026-0314-08').waitFor();

  const tags = await open('tag');
  const label = await tags.getByText('筛选', { exact: true }).boundingBox();
  const first = await tags.getByText('原片', { exact: true }).first().boundingBox();
  assert(label && first && first.y < label.y + label.height && label.y < first.y + first.height);

  const carousel = await open('carousel');
  const autoplay = carousel.getByLabel('自动播放', { exact: true });
  assert.equal(await autoplay.getAttribute('aria-checked'), 'true');
  try {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await carousel.getByText('已按系统设置暂停自动播放').waitFor();
    assert(await autoplay.isDisabled());
    assert.equal(await autoplay.getAttribute('aria-checked'), 'false');
    await carousel.getByLabel('下一张', { exact: true }).click();
    await carousel.getByText('拍摄排期 · 2/3').waitFor();
  } finally {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
  }
  await carousel.locator('[aria-label="自动播放"][aria-checked="true"]').waitFor();
}
