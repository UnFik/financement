import { execFile, spawn, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { buildServer, goOptions, type ServerProgram } from './serverProgram';

const run = promisify(execFile);
const START_LIMIT = 20_000;

const keeper = `
"$1" serve -config "$2" &
server=$!
read -r word
kill "$server" 2>/dev/null
wait "$server"
[ "$word" = keep ] || rm -rf "$3"
`;

function findFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      probe.close(() => resolve(port));
    });
  });
}

function waitForStart(child: ChildProcess): Promise<void> {
  return new Promise((resolve, reject) => {
    let output = '';
    const fail = () => reject(new Error(`The server did not start. ${output}`));
    const timer = setTimeout(fail, START_LIMIT);
    child.stderr?.on('data', (part: Buffer) => {
      output = `${output}${part.toString()}`.slice(-4_000);
      if (output.includes('financement-server:')) fail();
      else if (output.includes('"msg":"started"')) resolve();
      else return;
      clearTimeout(timer);
    });
  });
}

export class SyncServer {
  port = 0;
  private child: ChildProcess | null = null;
  private dataFolder = '';
  private restoreCount = 0;
  private log = '';

  private constructor(
    private readonly program: ServerProgram,
    private readonly folder: string,
  ) {}

  static async create(): Promise<SyncServer> {
    const program = await buildServer();
    const folder = await mkdtemp(join(tmpdir(), 'financement-sync-'));
    const server = new SyncServer(program, folder);
    try {
      const key = `${randomBytes(32).toString('hex')}\n`;
      await writeFile(server.path('server.key'), key, { mode: 0o600 });
      await run(program.tool, ['keys', server.path('private.key'), server.path('public.key')]);
      server.dataFolder = server.path('data');
      await server.start();
      return server;
    } catch (error) {
      await server.stop();
      await rm(folder, { recursive: true, force: true });
      throw error;
    }
  }

  private path(name: string) {
    return join(this.folder, name);
  }

  get address() {
    return `http://127.0.0.1:${this.port}`;
  }

  async start() {
    this.port = await findFreePort();
    const settings = {
      listen: `127.0.0.1:${this.port}`,
      base_url: this.address,
      data_folder: this.dataFolder,
      key_file: this.path('server.key'),
      mail: { kind: 'folder', folder: this.path('mail') },
      backup: { folder: this.path('backup'), public_key_file: this.path('public.key') },
    };
    await writeFile(this.path('settings.json'), JSON.stringify(settings));
    this.child = spawn(
      'sh',
      ['-c', keeper, 'sh', this.program.server, this.path('settings.json'), this.folder],
      { stdio: ['pipe', 'ignore', 'pipe'] },
    );
    this.child.stderr?.on('data', (part: Buffer) => {
      this.log += part.toString();
    });
    await waitForStart(this.child);
  }

  private async end(word: 'keep' | 'remove') {
    const { child } = this;
    if (!child) return;
    this.child = null;
    const closed = new Promise((resolve) => child.once('close', resolve));
    child.stdin?.end(`${word}\n`);
    await closed;
  }

  pause = () => this.end('keep');
  stop = () => this.end('remove');

  async restart() {
    await this.pause();
    await this.start();
  }

  async change(statement: string): Promise<number> {
    const { stdout } = await run(this.program.tool, [
      'change',
      this.path('settings.json'),
      statement,
    ]);
    return Number(stdout);
  }

  async read<Row>(query: string): Promise<Row[]> {
    const { stdout } = await run(this.program.tool, ['read', this.path('settings.json'), query], {
      maxBuffer: 64_000_000,
    });
    return JSON.parse(stdout) as Row[];
  }

  async makeBackup() {
    await run(this.program.server, ['backup', '-config', this.path('settings.json')]);
  }

  async restore() {
    await this.pause();
    this.restoreCount += 1;
    const target = this.path(`data-${this.restoreCount}`);
    await run(this.program.server, [
      'restore',
      '-config',
      this.path('settings.json'),
      '-identity',
      this.path('private.key'),
      '-to',
      target,
    ]);
    this.dataFolder = target;
    await this.start();
  }

  async search(present: readonly string[], absent: readonly string[], control = '') {
    const files = { 'server.log': this.log, ...(control && { 'control.log': control }) };
    for (const [name, content] of Object.entries(files)) await writeFile(this.path(name), content);
    const logs = Object.keys(files).map((name) => this.path(name));
    const [settings, identity] = [this.path('settings.json'), this.path('private.key')];
    const request = JSON.stringify({ settings, identity, logs, present, absent });
    await writeFile(this.path('search.json'), request, { mode: 0o600 });
    const env = { ...goOptions.env, FINANCEMENT_SEARCH: this.path('search.json') };
    const test = ['test', '-count=1', '-v', '-run', '^TestSearchOfALocalServer$'];
    return run('go', [...test, './cmd/financement-server'], { ...goOptions, env }).then(
      ({ stdout }) => stdout,
      (error: { stdout: string }) => error.stdout,
    );
  }

  readFiles(): Buffer[] {
    const files = ['data', 'backup'].flatMap((folder) =>
      readdirSync(this.path(folder), { withFileTypes: true, recursive: true })
        .filter((file) => file.isFile())
        .map((file) => readFileSync(join(file.parentPath, file.name))),
    );
    return [...files, Buffer.from(this.log)];
  }

  readLetters(): string[] {
    const folder = this.path('mail');
    return readdirSync(folder)
      .sort()
      .map((name) => readFileSync(join(folder, name), 'utf8'));
  }
}
