import { act } from '@testing-library/react-native';
import { AppState } from 'react-native';
import { createRecordFixtures } from '@/data/records/recordFixtures';
import { saveRecord } from '@/data/records/recordRepository';
import { signIn } from '@/data/server/accountRepository';
import {
  accountAnswer,
  createTestServer,
  EMAIL,
  PASSWORD,
  sessionAnswer,
} from '@/data/server/testServer';
import { completeIntroduction } from '@/data/settings/introduction';
import { parseLocalDate } from '@/domain/localDate';
import { rupiah } from '@/domain/money';
import { createTestData } from './createTestData';
import { startApp } from './startApp';

export async function createPhone() {
  const context = await createTestData();
  const { expense } = await createRecordFixtures(context);
  await completeIntroduction(context, {
    id: 'cash',
    name: 'Tunai',
    type: 'cash',
    shownOpeningBalance: rupiah(100_000),
    openingDate: parseLocalDate('2026-12-01'),
  });
  await saveRecord(context, expense({ id: 'coffee', walletId: 'cash', amount: rupiah(20_000) }));
  return context;
}

export async function startWithoutAccount(url: string) {
  const server = createTestServer();
  const context = await createPhone();
  await startApp(context, url);
  return { context, server };
}

export async function startSignedIn(url: string, { isProved = false } = {}) {
  const server = createTestServer({
    'POST /v1/sessions': sessionAnswer(isProved),
    'GET /v1/account': { status: 200, body: accountAnswer(isProved) },
  });
  const context = await createPhone();
  await signIn(context, { email: EMAIL, password: PASSWORD });
  await startApp(context, url);
  return { context, server };
}

type Change = (state: 'active' | 'background') => void;

export function watchAppState() {
  const listeners: Change[] = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((type, listener) => {
    if (type === 'change') listeners.push(listener as Change);
    return { remove: () => listeners.splice(listeners.indexOf(listener as Change), 1) } as never;
  });
  return {
    open: () => act(async () => [...listeners].forEach((listener) => listener('active'))),
  };
}
