import { randomUUID } from 'node:crypto';
import { addFavorite } from '@/data/favorites/favoriteRepository';
import { deleteRecord, listDeletedRecords, restoreRecord } from '@/data/records/trash';
import { listWallets } from '@/data/wallets/walletRepository';
import { rupiah } from '@/domain/money';
import { createPhone, startTeam, type Phone } from '@/test/sync/phones';

jest.mock('expo-crypto', () => jest.requireActual('@/data/crypto/webCrypto'));

const team = startTeam();

const balanceOf = async ({ context }: Phone) => (await listWallets(context))[0]?.balance;

async function addData(phone: Phone) {
  const wallet = await phone.addWallet('Tunai', 100_000);
  await phone.spend(wallet, 'Kopi', 20_000);
  await addFavorite(phone.context, { id: randomUUID(), type: 'expense', name: 'Bubur ayam' });
}

describe('a phone without an account', () => {
  it('SINK-1: records, changes, deletes and restores without internet', async () => {
    team.network.goOffline();
    const phone = await createPhone('HP A');
    const wallet = await phone.addWallet('Tunai', 100_000);
    const coffee = await phone.spend(wallet, 'Kopi', 25_500);
    expect(await balanceOf(phone)).toEqual(rupiah(74_500));
    expect(await phone.names()).toEqual(['Kopi']);
    await phone.change(coffee, 20_000);
    expect(await balanceOf(phone)).toEqual(rupiah(80_000));
    await deleteRecord(phone.context, coffee);
    expect(await balanceOf(phone)).toEqual(rupiah(100_000));
    expect(await listDeletedRecords(phone.context)).toHaveLength(1);
    await restoreRecord(phone.context, coffee);
    expect(await balanceOf(phone)).toEqual(rupiah(80_000));
    await phone.spend(wallet, 'Parkir', 2_000);
    team.network.goOnline();
    expect(await phone.sync()).toEqual({ code: 'not_ready' });
    expect(await phone.names()).toEqual(['Kopi', 'Parkir']);
  });

  it('PRIV-7: sends nothing and keeps no change for a send', async () => {
    const start = team.network.sent.length;
    const phone = await createPhone('HP A');
    await addData(phone);
    expect(await phone.sync()).toEqual({ code: 'not_ready' });
    expect(team.network.sent).toHaveLength(start);
    expect(await phone.count('sync_outbox')).toBe(0);
    expect(await phone.unsent()).toBe(0);
  });
});

describe('a phone that is signed in without the sync', () => {
  it('PRIV-7: sends no data', async () => {
    const phone = await createPhone('HP A');
    await team.signUp(phone);
    const start = team.network.sent.length;
    await addData(phone);
    expect(await phone.sync()).toEqual({ code: 'not_ready' });
    expect(team.network.sent).toHaveLength(start);
    expect(await phone.count('sync_outbox')).toBe(0);
  });

  it('SINK-1: saves a record without internet and keeps the session', async () => {
    const phone = await createPhone('HP A');
    await team.signUp(phone);
    team.network.goOffline();
    await addData(phone);
    await phone.sync();
    expect(await phone.names()).toEqual(['Kopi']);
    expect(await phone.count('account WHERE session IS NOT NULL')).toBe(1);
  });
});
