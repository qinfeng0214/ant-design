import { preview } from 'vite';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { resolve } from 'node:path';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';

// The checked-in images and the same-runner reference must share one approval.
const reference = resolve('../../reference/liquid-glass/preview');
for (const mode of ['light', 'dark']) {
  const local = resolve('tests/baselines', mode);
  const approved = resolve(reference, 'tests/baselines', mode);
  const images = (dir) => readdirSync(dir).filter((file) => file.endsWith('.png')).sort();
  const files = images(approved);
  assert.equal(files.length, 75);
  assert.deepEqual(images(local), files, `Unexpected ${mode} baseline files`);
  for (const file of files) {
    const same = readFileSync(resolve(local, file)).equals(readFileSync(resolve(approved, file)));
    assert.ok(same, `Unreviewed baseline: ${mode}/${file}`);
  }
}
console.log('150 checked-in PNGs match the approved revision.');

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
async function compare(approved) {
  const server = await preview({
    configFile: false, base: '/ant-design/',
    build: { outDir: approved ? resolve(reference, 'dist') : resolve('dist') },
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

try {
  await compare(true);
  await compare(false);
} finally {
  rmSync(BASELINE_DIR, { recursive: true, force: true });
}
