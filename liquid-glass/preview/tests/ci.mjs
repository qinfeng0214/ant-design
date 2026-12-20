import { preview } from 'vite';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { resolve } from 'node:path';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';

// Render both builds in one environment without modifying the checked-in images.
const BASELINE_DIR = mkdtempSync(resolve(tmpdir(), 'lg-approved-'));
const BASE_URL = 'http://127.0.0.1:4188/ant-design/';
// The preview server shares this event loop. Keep it responsive during each test.
const run = async (...args) => {
  try {
    const { stdout } = await promisify(execFile)(process.execPath, args, {
      env: { ...process.env, BASELINE_DIR, BASE_URL },
    });
    console.log(stdout);
  } catch (error) {
    console.error(error.stdout, error.stderr);
    throw error;
  }
};
for (const approved of [true, false]) {
  const server = await preview({
    configFile: false, base: '/ant-design/',
    build: { outDir: resolve(approved ? '../../reference/liquid-glass/preview/dist' : 'dist') },
    preview: { host: '127.0.0.1', port: 4188, strictPort: true },
  });
  try {
    if (approved) await run('tests/visual.mjs', '--update');
    else {
      await run('tests/scenarios.mjs');
      await run('tests/visual.mjs');
    }
  } finally {
    await server.close();
  }
}
