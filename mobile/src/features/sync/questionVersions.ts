import { balanceText } from '@/components/balanceText';
import { categoryChoice } from '@/components/CategoryPanel';
import type { IconName } from '@/components/Icon';
import type { IconTone } from '@/components/IconTile';
import { walletIcons } from '@/components/WalletPicker';
import { walletTypeText } from '@/components/walletTypeText';
import { builtInIcons, categoryNameOf } from '@/data/categories/builtInCategories';
import type { Question, QuestionVersion } from '@/data/sync/questions';
import type { BuiltInCategoryKey } from '@/data/types';
import type { WalletType } from '@/domain/wallets/walletType';
import { parseLocalDate, partsOf, type LocalDate } from '@/domain/localDate';
import { formatMoney, money, type CurrencyCode } from '@/domain/money';
import { nameOfCategory } from '@/hooks/queries/categoryNames';
import type { ShownItems } from '@/hooks/queries/useQuestions';
import { builtInCategoryNames, formatDay, t } from '@/i18n';

type FieldKey =
  | 'amount'
  | 'openingBalance'
  | 'name'
  | 'date'
  | 'kind'
  | 'wallet'
  | 'destination'
  | 'category'
  | 'fee';

interface Field {
  readonly key: FieldKey;
  readonly label: string;
  readonly value: string;
}

export interface Look {
  readonly icon: IconName;
  readonly tone: IconTone;
}

export interface ShownVersion {
  readonly id: string;
  readonly phone: string;
  readonly isThisPhone: boolean;
  readonly isShown: boolean;
  readonly isDeleted: boolean;
  readonly isArchived: boolean;
  readonly time: number | null;
  readonly look: Look;
  readonly main: Field | null;
  readonly others: readonly Field[];
}

export interface ShownQuestion {
  readonly question: Question;
  readonly name: string;
  readonly date: string | null;
  readonly look: Look;
  readonly mainKey: FieldKey | null;
  readonly versions: readonly ShownVersion[];
  readonly isAboutArchive: boolean;
}

type Row = Readonly<Record<string, unknown>>;

const textOf = (value: unknown) => (typeof value === 'string' ? value : null);
const numberOf = (value: unknown) => (typeof value === 'number' ? value : null);
const rowOf = (value: unknown) => (typeof value === 'object' && value ? (value as Row) : null);

const moneyOf = (row: Row, key: string) =>
  money(numberOf(row[key]) ?? 0, (textOf(row.currency) ?? 'IDR') as CurrencyCode);

const dayText = (value: unknown, today: LocalDate) =>
  formatDay(partsOf(parseLocalDate(textOf(value) ?? today)), partsOf(today), 'dayMonth');

function lookOf(type: Question['item']['type'], row: Row, { categories }: ShownItems): Look {
  if (type === 'favorite') return { icon: 'star', tone: 'orange' };
  if (type === 'wallet') {
    return { icon: walletIcons[(textOf(row.type) ?? 'cash') as WalletType], tone: 'lilac' };
  }
  if (type === 'record') {
    if (row.type === 'transfer') return { icon: 'transfer', tone: 'lilac' };
    if (row.type === 'adjustment') return { icon: 'cash', tone: 'orange' };
    if (row.parts) return { icon: 'split', tone: 'orange' };
  }
  const key = textOf(row.built_in_key) as BuiltInCategoryKey | null;
  const icon =
    type === 'category'
      ? (textOf(row.icon) ?? builtInIcons[key ?? 'other'])
      : (categories.find(({ id }) => id === row.category_id)?.icon ?? 'other');
  const choice = categoryChoice({ id: '', name: '', icon });
  return { icon: choice.icon ?? 'category', tone: choice.tone ?? 'lilac' };
}

function storedName(type: Question['item']['type'], row: Row): string {
  const name = textOf(row.name);
  if (type === 'record' && row.type === 'adjustment') return t('recordHistory.adjustment');
  if (type !== 'category') return name ?? '';
  const builtInKey = textOf(row.built_in_key) as BuiltInCategoryKey | null;
  return builtInKey === null
    ? (name ?? '')
    : categoryNameOf({ builtInKey, name }, builtInCategoryNames);
}

const kindTexts = {
  expense: 'recordEntry.typeExpense',
  income: 'recordEntry.typeIncome',
  transfer: 'recordEntry.typeTransfer',
  adjustment: 'recordHistory.adjustment',
} as const;

function recordFields(row: Row, items: ShownItems, today: LocalDate): Field[] {
  const isTransfer = row.type === 'transfer';
  const walletName = (id: unknown) =>
    items.wallets.find((wallet) => wallet.id === id)?.name ?? t('syncQuestions.unknown');
  const categoryName = (id: unknown) => {
    const category = items.categories.find((entry) => entry.id === id);
    return category ? nameOfCategory(category) : t('syncQuestions.unknown');
  };
  const parts = Array.isArray(row.parts) ? (row.parts as Row[]) : null;
  const fee = rowOf(row.fee);
  const kind = kindTexts[(textOf(row.type) ?? 'expense') as keyof typeof kindTexts];
  const place: Field[] = isTransfer
    ? [
        {
          key: 'destination',
          label: t('recordEntry.destination'),
          value: walletName(row.destination_wallet_id),
        },
        {
          key: 'fee',
          label: t('recordEntry.feeTitle'),
          value: fee ? formatMoney(moneyOf(fee, 'amount')) : t('recordEntry.feeNone'),
        },
      ]
    : [
        {
          key: 'category',
          label: t('recordHistory.category'),
          value: parts
            ? parts
                .map((part) =>
                  t('syncQuestions.part', {
                    name: categoryName(part.category_id),
                    amount: formatMoney(moneyOf(part, 'amount')),
                  }),
                )
                .join(', ')
            : categoryName(row.category_id),
        },
      ];
  return [
    { key: 'amount', label: t('recordEntry.amount'), value: formatMoney(moneyOf(row, 'amount')) },
    { key: 'name', label: t('syncQuestions.name'), value: storedName('record', row) },
    { key: 'date', label: t('recordHistory.date'), value: dayText(row.local_date, today) },
    { key: 'kind', label: t('wallets.type'), value: t(kind) },
    {
      key: 'wallet',
      label: t(isTransfer ? 'recordEntry.source' : 'recordHistory.wallet'),
      value: walletName(row.wallet_id),
    },
    ...place,
  ];
}

function walletFields(row: Row, name: string, today: LocalDate): Field[] {
  const type = (textOf(row.type) ?? 'cash') as WalletType;
  return [
    {
      key: 'openingBalance',
      label: t('wallets.openingBalance'),
      value: balanceText(type, moneyOf(row, 'opening_balance')),
    },
    { key: 'name', label: t('syncQuestions.name'), value: name },
    { key: 'date', label: t('wallets.openingDate'), value: dayText(row.opening_date, today) },
    { key: 'kind', label: t('wallets.type'), value: walletTypeText(type) },
  ];
}

const isDefined = (version: QuestionVersion): version is QuestionVersion & { values: Row } =>
  version.kind === 'kept' && version.values !== null;

export function phoneText({ versions }: Question, version: QuestionVersion): string {
  if (version.isThisPhone) return t('syncQuestions.thisPhone');
  const isPair = versions.length === 2 && versions.some(({ isThisPhone }) => isThisPhone);
  return (isPair ? null : version.phoneName) ?? t('sync.otherPhone');
}

export function showQuestion(
  question: Question,
  items: ShownItems,
  today: LocalDate,
): ShownQuestion {
  const { item, shownId, versions } = question;
  const kept = versions.filter(isDefined);
  const base: Row = (kept.find(({ id }) => id === shownId) ?? kept[0])?.values ?? {};
  const baseName = storedName(item.type, base);
  const nameOf = (row: Row) => {
    const stored = storedName(item.type, row);
    return stored === baseName ? (shownNameOf(item, items) ?? stored) : stored;
  };
  const fieldsOf = (row: Row): readonly Field[] => {
    if (item.type === 'record') return recordFields(row, items, today);
    if (item.type === 'wallet') return walletFields(row, nameOf(row), today);
    return [{ key: 'name', label: t('syncQuestions.name'), value: nameOf(row) }];
  };
  const isArchived = ({ values }: QuestionVersion) => typeof values?.archived_at === 'number';
  const isAboutArchive = kept.some(isArchived) && !kept.every(isArchived);
  const compared = kept.map(({ values }) => fieldsOf(values));
  const countOf = (key: FieldKey) => new Set(compared.map((fields) => valueIn(fields, key))).size;
  const different = fieldsOf(base)
    .map(({ key }) => key)
    .filter((key) => countOf(key) > 1);
  const usual = item.type === 'record' ? 'amount' : 'name';
  const mainKey =
    different.find((key) => countOf(key) === kept.length) ??
    different[0] ??
    (kept.length === 1 || isAboutArchive ? usual : null);
  return {
    question,
    name: nameOf(base),
    date: item.type === 'record' ? dayText(base.local_date, today) : null,
    look: lookOf(item.type, base, items),
    mainKey,
    isAboutArchive,
    versions: versions.map((version): ShownVersion => {
      const row = version.values ?? {};
      const isDeleted = version.kind === 'deleted';
      const fields = isDeleted ? [] : fieldsOf(row);
      return {
        id: version.id,
        phone: phoneText(question, version),
        isThisPhone: version.isThisPhone,
        isShown: version.id === shownId,
        isDeleted,
        isArchived: isAboutArchive && isArchived(version),
        time: numberOf(isDeleted ? row.deleted_at : row.updated_at),
        look: isDeleted ? { icon: 'delete', tone: 'grey' } : lookOf(item.type, row, items),
        main: fields.find(({ key }) => key === mainKey) ?? null,
        others: fields.filter(({ key }) => key !== mainKey && different.includes(key)),
      };
    }),
  };
}

const valueIn = (fields: readonly Field[], key: FieldKey) =>
  fields.find((field) => field.key === key)?.value;

function shownNameOf({ type, id }: Question['item'], items: ShownItems): string | null {
  if (type === 'wallet') return items.wallets.find((wallet) => wallet.id === id)?.name ?? null;
  if (type === 'favorite') return items.favorites.find((entry) => entry.id === id)?.name ?? null;
  const category = type === 'category' && items.categories.find((entry) => entry.id === id);
  return category ? nameOfCategory(category) : null;
}
