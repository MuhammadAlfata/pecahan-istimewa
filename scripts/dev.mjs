import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const backend = spawn(process.execPath, [resolve(rootDir, 'backend/server.js')], {
  cwd: rootDir,
  stdio: 'inherit',
  env: { ...process.env, PORT: '5001' },
});

const viteBin = resolve(rootDir, 'node_modules/vite/bin/vite.js');
const extraArgs = process.argv.slice(2);
const frontend = spawn(process.execPath, [viteBin, ...extraArgs], {
  cwd: rootDir,
  stdio: 'inherit',
  env: process.env,
});

function shutdown() {
  backend.kill('SIGTERM');
  frontend.kill('SIGTERM');
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

frontend.on('exit', (code) => {
  backend.kill('SIGTERM');
  process.exit(code ?? 0);
});
