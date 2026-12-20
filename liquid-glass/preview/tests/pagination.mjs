// Run from preview. The control uses antd without the glass stylesheet or provider.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, preview } from 'vite';
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';

const old = process.argv.includes('--original');
const folder = mkdtempSync(join(tmpdir(), 'pagination-'));
const modes = (process.env.MODES || 'antd,off,svg').split(',');
const runs = Number(process.env.RUNS || 6);
const channel = process.env.CHANNEL || 'chrome';
const out = process.env.OUT || join(folder, 'samples.json');
const plugin = {
  name: 'pagination-control',
  enforce: 'pre',
  transform(source, id) {
    source = source.replaceAll('\r\n', '\n');
    if (old && id.endsWith('/src/Admin.jsx')) {
      return execFileSync('git', ['show', '16aa068:liquid-glass/preview/src/Admin.jsx'], {
        encoding: 'utf8',
      });
    }
    if (id.endsWith('/src/main.jsx')) {
      assert(source.includes("import '../../src/glass.css';"));
      return source.replace(
        "import '../../src/glass.css';",
        "import css from '../../src/glass.css?inline'; if(location.search !== '?antd') document.head.appendChild(document.createElement('style')).textContent=css;",
      );
    }
    if (!id.endsWith('/src/App.jsx')) return;
    assert(source.includes('<LiquidGlassProvider\n        appearance={appearance}'));
    return source
      .replace(
        /export default function App\(\) \{\s+const \[appearance,/,
        'function Host({children,...props}){return location.search === "?antd" ? <AntdApp>{children}</AntdApp> : <LiquidGlassProvider {...props}>{children}</LiquidGlassProvider>}\nexport default function App() { const [appearance,',
      )
      .replace(
        '<LiquidGlassProvider\n        appearance={appearance}',
        '<Host\n        appearance={appearance}',
      )
      .replace(
        '        engine={engine}\n      >',
        '        engine={location.search === "?off" ? "off" : "svg"}\n      >',
      )
      .replace('      </LiquidGlassProvider>', '      </Host>');
  },
};
await build({
  plugins: [plugin],
  build: { outDir: folder, emptyOutDir: false },
  logLevel: 'error',
});
const server = await preview({
  configFile: false,
  base: '/ant-design/',
  build: { outDir: folder },
  preview: { host: '127.0.0.1', port: 4397, strictPort: true },
});
let browser;
const records = [];
try {
  for (let i = 0; i < runs; i++) {
    for (let n = 0; n < modes.length; n++) {
      const mode = modes[(n + i) % modes.length];
      browser = await chromium.launch({ channel });
      const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
      page.on('pageerror', (e) => console.error(e.message));
      page.on('response', (r) => {
        if (r.status() >= 400) console.error(r.status(), r.url());
      });
      await page.goto('http://127.0.0.1:4397/ant-design/?' + mode + '#quick-start');
      await page.waitForSelector('.topbar', { timeout: 4000 });
      if (mode === 'pager')
        await page.addStyleTag({
          content: '#admin .ant-pagination * {backdrop-filter:none!important}',
        });
      if (mode === 'both')
        await page.addStyleTag({
          content: '#admin .ant-pagination *,#admin .ant-menu {backdrop-filter:none!important}',
        });
      if (mode === 'flat')
        await page.addStyleTag({
          content: '* ,*::before,*::after {backdrop-filter:none!important}',
        });
      if (mode === 'local')
        await page.addStyleTag({
          content: '#admin *,#admin *::before,#admin *::after {backdrop-filter:none!important}',
        });
      if (mode === 'menu')
        await page.addStyleTag({ content: '#admin .ant-menu {backdrop-filter:none!important}' });
      if (mode === 'settled') await page.waitForTimeout(600);
      await page.evaluate(() => {
        location.hash = 'admin';
      });
      const next = page.locator('#admin .ant-pagination-next button');
      await next.waitFor();
      const info = await page.evaluate(() => {
        const row = () => document.querySelector('#admin .ant-table-row')?.dataset.rowKey;

        const btn = document.querySelector('#admin .ant-pagination-next button');
        const frames = [];
        const tasks = [];
        new PerformanceObserver((list) =>
          tasks.push(
            ...list.getEntries().map((t) => [Math.round(t.startTime), Math.round(t.duration)]),
          ),
        ).observe({ type: 'longtask', buffered: true });
        const tick = () => {
          frames.push(performance.now());
          requestAnimationFrame(tick);
        };
        tick();
        window.measureTurn = () => {
          const before = row();
          const start = performance.now();
          frames.push(start);
          window.result = new Promise((resolve) => {
            btn.addEventListener(
              'click',
              () => {
                const click = performance.now();
                frames.push(click);
                const watch = new MutationObserver(() => {
                  if (!row() || row() === before) return;
                  watch.disconnect();
                  const dom = performance.now();
                  requestAnimationFrame(() =>
                    requestAnimationFrame(() => {
                      const end = performance.now();
                      const gaps = frames
                        .slice(1)
                        .map((t, k) => [frames[k], t - frames[k]])
                        .filter(([t]) => t >= start);
                      const maxGap = (section) =>
                        Math.round(Math.max(0, ...section.map((g) => g[1])));
                      resolve({
                        tasks,
                        start: Math.round(start),
                        before,
                        after: row(),
                        pre: Math.round(click - start),
                        dom: Math.round(dom - click),
                        twoFrames: Math.round(end - click),
                        preGap: maxGap(gaps.filter(([t, d]) => t + d <= click)),
                        postGap: maxGap(gaps.filter(([t]) => t >= click)),
                      });
                    }),
                  );
                });
                watch.observe(document.querySelector('#admin .ant-table-tbody'), {
                  childList: true,
                  subtree: true,
                });
              },
              { capture: true, once: true },
            );
          });
        };
        window.measureTurn();
        return {
          svg: document.querySelectorAll('feDisplacementMap').length,
          appearance: document.documentElement.dataset.lgAppearance,
          y: btn.getBoundingClientRect().top,
          rows: document.querySelectorAll('#admin .ant-table-row').length,
        };
      });
      assert.equal(info.rows, 10);
      assert.equal(info.svg > 0, !['antd', 'off'].includes(mode));
      assert.equal(!!info.appearance, mode !== 'antd');
      const sample = { i, mode, ...info };
      for (const turn of ['first', 'repeat']) {
        if (turn === 'repeat') {
          await page.waitForTimeout(400);
          await page.evaluate(() => window.measureTurn());
        }
        await next.click();
        sample[turn] = await page.evaluate(() =>
          Promise.race([
            window.result,
            new Promise((_, reject) => setTimeout(() => reject(Error('No row change')), 3000)),
          ]),
        );
        assert.notEqual(sample[turn].before, sample[turn].after);
      }
      records.push(sample);
      writeFileSync(out, JSON.stringify(records, null, 2));
      console.log(
        mode,
        sample.first.pre,
        sample.first.dom,
        sample.first.twoFrames,
        sample.repeat.twoFrames,
      );
      await browser.close();
    }
  }
} finally {
  await browser?.close();
  await server.close();
}
console.log(out);
