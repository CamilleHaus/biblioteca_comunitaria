// Starts Vitest from a working directory with an upper-case drive letter.
// On Windows, a cwd such as "c:\..." (common in VS Code terminals) makes Vitest load its
// runner twice and every suite fails with "Cannot read properties of undefined (reading 'config')".
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const cwd = process.cwd().replace(/^[a-z]:/, (drive) => drive.toUpperCase());
const require = createRequire(`${cwd}/package.json`);
const cli = require.resolve('vitest/package.json').replace(/package\.json$/, 'vitest.mjs');
const result = spawnSync(process.execPath, [cli, ...process.argv.slice(2)], { cwd, stdio: 'inherit' });
process.exit(result.status ?? 1);
