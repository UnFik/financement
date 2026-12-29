import {
  checkAccount,
  checkPasswordForDeletion,
  deleteAccount,
  getAccount,
  type DeletionChoice,
} from '@/data/server/accountRepository';
import { lostAnswer } from '@/test/sync/network';
import { mustSync, startTeam } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();

it.each<[DeletionChoice, string[]]>([
  ['delete', []],
  ['keep', ['Kopi']],
])(
  'decision 143: a sync after a lost answer keeps the selection "%s"',
  async (choice, left) => {
    const { first, second, credentials } = await team.pair(async (phone) => {
      await phone.spend(await phone.addWallet('Tunai', 100_000), 'Kopi', 20_000);
    });
    await mustSync(first, second);
    const permission = await checkPasswordForDeletion(first.context, credentials.password);
    team.network.on('DELETE /v1/account', lostAnswer);
    await expect(deleteAccount(first.context, { permission, choice })).rejects.toThrow();
    expect(await first.sync()).toMatchObject({ code: 'failed', reason: 'account_deleted' });
    expect(await getAccount(first.context)).toMatchObject({
      endReason: null,
      deletionChoice: choice,
    });
    expect(await first.names()).toEqual(['Kopi']);
    expect(await checkAccount(first.context)).toBe('ended');
    expect(await first.names()).toEqual(left);
    await second.sync();
    expect(await getAccount(second.context)).toMatchObject({
      endReason: 'account_deleted',
      deletionChoice: null,
    });
    expect(await second.names()).toEqual(['Kopi']);
  },
  60_000,
);
