import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const packageRoot = path.dirname(fileURLToPath(import.meta.url));
const stateDir = path.join(packageRoot, '.state');
const configPath = path.join(packageRoot, 'wrangler.jsonc');
const wrangler = path.join(packageRoot, 'node_modules', '.bin', 'wrangler');
const port = 8793;
const environment = { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false', NO_COLOR: '1' };

rmSync(stateDir, { recursive: true, force: true });
mkdirSync(stateDir, { recursive: true });

const migrated = spawnSync(
	wrangler,
	['d1', 'migrations', 'apply', 'homequest-db', '--local', '--persist-to', stateDir, '--config', configPath],
	{ stdio: 'inherit', env: environment }
);
if (migrated.status !== 0) process.exit(migrated.status ?? 1);

const server = spawn(
	wrangler,
	['dev', '--config', configPath, '--port', String(port), '--ip', '127.0.0.1', '--persist-to', stateDir],
	{ stdio: 'inherit', env: environment }
);
server.on('exit', (code) => process.exit(code ?? 0));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.kill(signal));
