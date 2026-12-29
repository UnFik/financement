import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { mkdir, mkdtemp, open, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { promisify } from 'node:util';

const run = promisify(execFile);
const serverFolder = join(process.cwd(), '../server');
const toolFolder = join(process.cwd(), 'src/test/sync/server');
const cacheFolder = join(process.cwd(), 'node_modules/.cache/financement-server');
const LONGEST_BUILD = 180_000;

export interface ServerProgram {
  readonly server: string;
  readonly tool: string;
}

export const goOptions = {
  cwd: serverFolder,
  env: { ...process.env, GOTOOLCHAIN: 'local', GOFLAGS: '-mod=readonly' },
};

async function checkGo() {
  const needed = /^go (\S+)$/m.exec(readFileSync(join(serverFolder, 'go.mod'), 'utf8'))?.[1];
  const found = await run('go', ['env', 'GOVERSION'], goOptions).then(
    ({ stdout }) => stdout.trim(),
    () => 'no Go',
  );
  if (found !== `go${needed}`) {
    throw new Error(
      `The sync tests start the real server. Put Go ${needed} in PATH. Found: ${found}.`,
    );
  }
}

function sourceFiles(folder: string): string[] {
  return readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((name) => /\.(go|sql|mod|sum)$/.test(name) && !name.endsWith('_test.go'))
    .sort()
    .map((name) => join(folder, name));
}

function sourceHash() {
  const hash = createHash('sha256');
  for (const file of [...sourceFiles(serverFolder), ...sourceFiles(toolFolder)]) {
    hash.update(file).update('\0').update(readFileSync(file)).update('\0');
  }
  return hash.digest('hex').slice(0, 24);
}

async function build(target: string) {
  const folder = await mkdtemp(join(cacheFolder, 'build-'));
  try {
    const overlay = join(folder, 'overlay.json');
    const Replace = {
      [join(serverFolder, 'cmd/sync-test-tool/main.go')]: join(toolFolder, 'main.go'),
      [join(serverFolder, 'internal/store/sync_test_tool.go')]: join(toolFolder, 'store.go'),
    };
    await writeFile(overlay, JSON.stringify({ Replace }));
    await run('go', ['build', '-o', join(folder, 'server'), './cmd/financement-server'], goOptions);
    await run(
      'go',
      ['build', '-overlay', overlay, '-o', join(folder, 'tool'), './cmd/sync-test-tool'],
      goOptions,
    );
    await rename(folder, target);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

async function takeLock(path: string): Promise<boolean> {
  try {
    await (await open(path, 'wx')).close();
    return true;
  } catch {
    const lock = await stat(path).catch(() => null);
    if (lock && Date.now() - lock.mtimeMs > LONGEST_BUILD) await rm(path, { force: true });
    return false;
  }
}

export async function buildServer(): Promise<ServerProgram> {
  await checkGo();
  await mkdir(cacheFolder, { recursive: true });
  const target = join(cacheFolder, sourceHash());
  const lock = `${target}.lock`;
  while (!existsSync(target)) {
    if (!(await takeLock(lock))) {
      await wait(200);
      continue;
    }
    try {
      if (!existsSync(target)) await build(target);
    } finally {
      await rm(lock, { force: true });
    }
  }
  return { server: join(target, 'server'), tool: join(target, 'tool') };
}
