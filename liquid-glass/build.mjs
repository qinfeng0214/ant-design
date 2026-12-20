import { execFileSync } from 'node:child_process';
import { copyFileSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { build } from 'esbuild';

import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
rmSync('dist', { recursive: true, force: true });
const require = createRequire(import.meta.url);
execFileSync(process.execPath, [
  require.resolve('typescript/bin/tsc'), '--ignoreConfig', '--declaration', '--emitDeclarationOnly',
  '--rootDir', 'src', '--outDir', 'dist', '--module', 'ESNext', '--moduleResolution', 'bundler',
  '--strict', '--jsx', 'react-jsx', '--target', 'ES2022', '--skipLibCheck', 'src/index.ts',
], { stdio: 'inherit' });

// NodeNext requires explicit extensions in relative declaration imports.
for (const file of readdirSync('dist').filter(name => name.endsWith('.d.ts'))) {
  const path = 'dist/' + file;
  writeFileSync(path, readFileSync(path, 'utf8').replace(/from (['"])(\.\/\w+)\1/g, 'from $1$2.js$1'));
}
for (const format of ['esm', 'cjs']) {
  await build({
    entryPoints: ['src/index.ts'], bundle: true, tsconfigRaw: { compilerOptions: { jsx: 'react-jsx' } }, jsx: 'automatic', format,
    outfile: format === 'esm' ? 'dist/index.js' : 'dist/index.cjs',
    external: ['antd', 'react', 'react-dom'], target: 'es2020',
  });
}
copyFileSync('src/glass.css', 'dist/glass.css');
