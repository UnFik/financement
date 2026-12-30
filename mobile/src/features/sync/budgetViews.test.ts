import type { MoveOption } from '@/data/sync/budgetQuestions';
import { rupiah } from '@/domain/money';
import type { Questions } from '@/hooks/queries/useQuestions';
import { budgetPage, budgetRow } from './budgetViews';

const moveOf = (id: string, amount: number, time: number): MoveOption => ({
  id: `move:${id}`,
  moveId: id,
  sourceCategoryId: 'fun',
  targetCategoryId: 'food',
  amount: rupiah(amount),
  phoneName: null,
  isThisPhone: true,
  time,
  replacedIds: [],
});

function pageOf(options: readonly MoveOption[], used: readonly string[]) {
  const data = {
    categories: [
      { id: 'food', builtInKey: null, name: 'Makan' },
      { id: 'fun', builtInKey: null, name: 'Hiburan' },
    ],
    budget: {
      moves: new Map([
        [
          'waiting',
          {
            total: rupiah(3_500_000),
            options: options.map(({ id, amount }) => ({
              id,
              isUsed: used.includes(id),
              lines: [{ categoryId: 'fun', amount }],
            })),
          },
        ],
      ]),
    },
  } as unknown as Questions;
  return budgetPage(
    { kind: 'move', id: 'waiting', phoneCount: 2, options },
    data,
    false,
    (time) => `10.0${time}`,
    () => '2026-12-21',
  );
}

const rowOf = (options: readonly MoveOption[]) =>
  plain(
    budgetRow({ kind: 'move', id: 'waiting', phoneCount: 2, options }, {
      categories: [{ id: 'food', builtInKey: null, name: 'Makan' }],
    } as unknown as Questions).detail,
  );

const plain = (text: string) => text.replaceAll('\u00a0', ' ');
const buttons = (page: ReturnType<typeof pageOf>) =>
  page.choices().map(({ label }) => plain(label));

describe('two moves from one source', () => {
  it('SINK-5: names the two options with the amounts', () => {
    const page = pageOf([moveOf('waiting', 180_000, 1), moveOf('counted', 10_000, 2)], []);

    expect(page.cards?.map(({ title }) => plain(title))).toEqual([
      'Dari Hiburan, Rp 180.000',
      'Dari Hiburan, Rp 10.000',
    ]);
    expect(buttons(page)).toEqual([
      'Pakai Rp 180.000 dari Hiburan',
      'Pakai Rp 10.000 dari Hiburan',
    ]);
  });

  it('SINK-5: names equal amounts with the phone and the time', () => {
    const page = pageOf([moveOf('waiting', 10_000, 1), moveOf('counted', 10_000, 2)], []);

    expect(buttons(page)).toEqual([
      'Pakai dari Hiburan, HP ini, 10.01',
      'Pakai dari Hiburan, HP ini, 10.02',
    ]);
  });

  it('SINK-5: shows only the counted move as used when the results are equal', () => {
    const page = pageOf(
      [moveOf('waiting', 10_000, 1), moveOf('counted', 10_000, 2)],
      ['move:waiting', 'move:counted'],
    );

    expect(page.cards?.map(({ state, isUsed }) => [state, isUsed])).toEqual([
      ['Belum dipakai', false],
      ['Dipakai sekarang', true],
    ]);
  });
});

describe('the row of a question about moves', () => {
  it('SINK-5: counts versions when all moves have one source', () => {
    expect(rowOf([moveOf('waiting', 180_000, 1), moveOf('counted', 10_000, 2)])).toBe(
      'Untuk Makan, 2 versi',
    );
  });

  it('SINK-5: counts sources when the moves have different sources', () => {
    const other = { ...moveOf('counted', 10_000, 2), sourceCategoryId: 'home' };

    expect(rowOf([moveOf('waiting', 180_000, 1), other])).toBe('Untuk Makan, 2 sumber');
  });
});
