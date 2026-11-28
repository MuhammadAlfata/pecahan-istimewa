import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const backend = spawn(process.execPath, [resolve(rootDir, 'backend/server.js')], {
  cwd: rootDir,
  stdio: ['inherit', 'inherit', 'inherit', 'ipc'],
  env: { ...process.env, PORT: '0' },
});
let frontend;
let stopping = false;

function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  backend.kill('SIGTERM');
  frontend?.kill('SIGTERM');
  process.exitCode = code;
}

backend.once('message', ({ port }) => {
  if (!Number.isInteger(port) || port <= 0) return shutdown(1);
  frontend = spawn(process.execPath, [resolve(rootDir, 'node_modules/vite/bin/vite.js'), ...process.argv.slice(2)], {
    cwd: rootDir,
    stdio: 'inherit',
    env: { ...process.env, MATH_MASTER_API_PORT: String(port) },
  });
  frontend.on('error', (error) => {
    console.error('Frontend gagal dijalankan:', error.message);
    shutdown(1);
  });
  frontend.on('exit', (code) => shutdown(code ?? 0));
});
backend.on('error', (error) => {
  console.error('Backend gagal dijalankan:', error.message);
  shutdown(1);
});
backend.on('exit', (code) => shutdown(code || 1));
process.on('SIGINT', () => shutdown());
process.on('SIGTERM', () => shutdown());
