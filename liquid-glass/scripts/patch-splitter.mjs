/**
 * Local antd 6.7.4 / 6.7.5 compatibility patch. Run from the consuming project's
 * directory. Never search parent/global node_modules or change unknown builds.
 */
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { resolve, relative, isAbsolute } from 'node:path';

const root = realpathSync('node_modules');
const antd = realpathSync(resolve(root, 'antd'));
const local = relative(root, antd);
if (local.startsWith('..') || isAbsolute(local)) throw Error('Expected a local installation of antd');
const { version } = JSON.parse(readFileSync(resolve(antd, 'package.json'), 'utf8'));
if (version !== '6.7.4' && version !== '6.7.5') throw Error('Recheck SplitBar upstream before updating antd ' + version);
const fingerprints = {
  es: '46c4a0f2ac890619004f48063318d3f053a7a21aaf689c0aaf79a214b3ad75b0',
  lib: '2e953f1fea2413ffb890ce45024d619615c78a4a085d329ca565febb498f6c69',
};
const marker = '      const offsetY = pageY - startPos[1];';
const fixed = marker + '\n      if ((vertical ? offsetY : offsetX) !== 0) {\n        lastClickTimeRef.current = 0;\n      }';
const deps = '[startPos, index, lazy]';
const withAxis = '[startPos, index, lazy, vertical]';

// Validate both builds before writing either file. Reapplying must be a no-op.
const changes = Object.entries(fingerprints).map(([kind, sha]) => {
  const file = resolve(antd, kind, 'splitter/SplitBar.js');
  const current = readFileSync(file, 'utf8');
  const original = current.replace(fixed, marker).replace(withAxis, deps);
  const next = original.replace(marker, fixed).replace(deps, withAxis);
  if (createHash('sha256').update(original).digest('hex') !== sha ||
      !next.includes(fixed) || !next.includes(withAxis) ||
      (current !== original && current !== next)) {
    throw Error('Unrecognized antd SplitBar build in ' + kind);
  }
  return { file, current, next };
});
for (const { file, current, next } of changes) {
  if (current !== next) writeFileSync(file, next);
}
console.log('Checked antd ' + version + ' SplitBar (es, lib)');
