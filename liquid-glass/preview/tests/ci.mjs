import { preview } from 'vite';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';

// Render both builds in one environment without modifying the checked-in images.
const BASELINE_DIR = mkdtempSync(resolve(tmpdir(), 'lg-approved-'));
const BASE_URL = 'http://127.0.0.1:4188/ant-design/';
const run = (...args) => execFileSync(process.execPath, args, {
  stdio: 'inherit', env: { ...process.env, BASELINE_DIR, BASE_URL },
});
for (const approved of [true, false]) {
  const server = await preview({
    configFile: false, base: '/ant-design/',
    build: { outDir: resolve(approved ? '../../reference/liquid-glass/preview/dist' : 'dist') },
    preview: { host: '127.0.0.1', port: 4188, strictPort: true },
  });
  try {
    if (approved) run('tests/visual.mjs', '--update');
    else {
      run('tests/scenarios.mjs');
      run('tests/visual.mjs');
    }
  } finally {
    await server.close();
  }
}
