import { request } from 'node:http';
import type { SyncServer } from './syncServer';

export interface SentRequest {
  readonly route: string;
  readonly body: string;
  readonly headers: Readonly<Record<string, string>>;
}

export interface NetworkAnswer {
  readonly status: number;
  readonly text: string;
}

type FetchInit = NonNullable<Parameters<typeof fetch>[1]>;
type Pass = () => Promise<NetworkAnswer>;
export type NetworkRule = (sent: SentRequest, pass: Pass) => Promise<NetworkAnswer>;

function send(address: string, { route, body, headers }: SentRequest): Promise<NetworkAnswer> {
  const [method, path] = route.split(' ');
  return new Promise((resolve, reject) => {
    const outgoing = request(`${address}${path}`, { method, headers, agent: false }, (incoming) => {
      const parts: Buffer[] = [];
      incoming.on('data', (part: Buffer) => parts.push(part));
      incoming.once('error', reject);
      incoming.once('end', () =>
        resolve({ status: incoming.statusCode ?? 0, text: Buffer.concat(parts).toString('utf8') }),
      );
    });
    outgoing.once('error', reject);
    outgoing.end(body);
  });
}

export const noConnection: NetworkRule = () => Promise.reject(new TypeError('no connection'));

export const lostAnswer: NetworkRule = async (_, pass) => {
  await pass();
  throw new TypeError('lost answer');
};

export class Network {
  readonly sent: SentRequest[] = [];
  private rules: { part: string; rule: NetworkRule; left: number }[] = [];

  constructor(private readonly server: SyncServer) {
    jest.spyOn(globalThis, 'fetch').mockImplementation(this.answer);
  }

  readonly answer = async (
    input: Parameters<typeof fetch>[0],
    { method = 'GET', headers, body }: FetchInit = {},
  ): Promise<Response> => {
    const { pathname, search } = new URL(String(input));
    const text = typeof body === 'string' ? body : '';
    const sent: SentRequest = {
      route: `${method} ${pathname}${search}`,
      body: text,
      headers: {
        ...(headers as Record<string, string>),
        'Content-Length': String(Buffer.byteLength(text)),
      },
    };
    this.sent.push(sent);
    const pass = () => send(this.server.address, sent);
    const found = this.rules.find(({ part, left }) => left > 0 && sent.route.includes(part));
    if (found) found.left -= 1;
    const { status, text: answer } = await (found ? found.rule(sent, pass) : pass());
    const response = { ok: status >= 200 && status < 300, status, text: async () => answer };
    return response as Response;
  };

  on(part: string, rule: NetworkRule, times = 1) {
    this.rules.push({ part, rule, left: times });
  }

  goOffline() {
    this.on('', noConnection, Number.POSITIVE_INFINITY);
  }

  goOnline() {
    this.rules = [];
  }

  routes(part = ''): string[] {
    return this.sent.map(({ route }) => route).filter((route) => route.includes(part));
  }
}
