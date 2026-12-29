import type { ServerErrorCode } from './serverError';

type Route = `${'GET' | 'POST' | 'DELETE'} /v1/${string}`;
type FetchInit = NonNullable<Parameters<typeof fetch>[1]>;

export interface TestAnswer {
  status: number;
  body?: unknown;
  text?: string;
}

export interface SentRequest {
  route: string;
  headers: Record<string, string>;
  body: Record<string, string> | undefined;
}

export type TestReply = TestAnswer | 'no_connection' | 'lost_answer' | 'never';

export const ACCOUNT_ID = 'A'.repeat(22);
export const SESSION = 'S'.repeat(43);
export const PERMISSION = 'P'.repeat(43);
export const RESET_TOKEN = 'R'.repeat(43);
export const EMAIL = 'sari@example.com';
export const PASSWORD = 'hujan sore di taman kota';

export const refusal = (status: number, code: ServerErrorCode, seconds?: number): TestAnswer => ({
  status,
  body: { code, ...(seconds && { retry_after_seconds: seconds }) },
});

export const accountAnswer = (isEmailProved = false, email = EMAIL) => ({
  account_id: ACCOUNT_ID,
  email,
  email_proved: isEmailProved,
  copy_id: null,
  list_number: 0,
  generation: 0,
});

export const sessionAnswer = (isEmailProved = false, session = SESSION): TestAnswer => ({
  status: 201,
  body: { session, account: accountAnswer(isEmailProved) },
});

export function createTestServer(first: { [route in Route]?: TestReply | TestReply[] } = {}) {
  const replies = new Map(Object.entries<TestReply | TestReply[] | undefined>(first));
  const requests: SentRequest[] = [];

  const nextReply = (route: string): TestReply => {
    const reply = replies.get(route) ?? { status: 404, body: { code: 'not_found' } };
    if (!Array.isArray(reply)) return reply;
    return (reply.length > 1 ? reply.shift() : reply[0]) ?? 'no_connection';
  };

  const answer = async (address: Parameters<typeof fetch>[0], init: FetchInit = {}) => {
    const route = `${init.method} ${new URL(String(address)).pathname}`;
    requests.push({
      route,
      headers: { ...(init.headers as Record<string, string>) },
      body: typeof init.body === 'string' ? JSON.parse(init.body) : undefined,
    });
    const reply = nextReply(route);
    if (reply === 'no_connection') throw new TypeError(`Network request failed ${init.body}`);
    if (reply === 'never') return new Promise<Response>(() => undefined);
    if (reply === 'lost_answer') {
      const text = () => Promise.reject(new TypeError(`Connection lost ${init.body}`));
      return { ok: true, status: 200, text } as unknown as Response;
    }
    const { status, body, text = body === undefined ? '' : JSON.stringify(body) } = reply;
    return { ok: status < 300, status, text: async () => text } as Response;
  };

  const fetchMock = jest.spyOn(globalThis, 'fetch').mockImplementation(answer);
  return {
    requests,
    fetchMock,
    sent: (route: Route) => requests.filter((request) => request.route === route),
    set: (route: Route, reply: TestReply | TestReply[]) => replies.set(route, reply),
  };
}
