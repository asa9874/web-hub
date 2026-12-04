import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const seolwol = path.join(root, 'legacy-games/seolwol-game');
// Preserve the source project's complete test list instead of a reduced copy.
const command = JSON.parse(readFileSync(path.join(seolwol, 'package.json'), 'utf8')).scripts.test;
if (!/^node --experimental-strip-types --test (tests\/[\w.-]+\.ts ?)+$/.test(command)) {
  throw new Error('Review the updated seolwol test command before running it');
}
execFileSync(process.execPath, command.split(' ').slice(1), {cwd:seolwol, stdio:'inherit'});
execFileSync(process.execPath, [path.join(root, 'node_modules/vitest/vitest.mjs'), 'run'], {
  cwd:path.join(root, 'legacy-games/bullet-hell-boss'), stdio:'inherit',
});
