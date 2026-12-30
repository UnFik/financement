import type { QuestionItem } from '@/data/sync/questions';
import { t } from '@/i18n';
import type { ShownQuestion, ShownVersion } from './questionVersions';
import type { PhoneView } from './VersionPhones';

type ItemType = QuestionItem['type'];

const itemKeys = {
  record: 'syncQuestions.itemRecord',
  wallet: 'syncQuestions.itemWallet',
  category: 'syncQuestions.itemCategory',
  favorite: 'syncQuestions.itemFavorite',
} as const;

const typeKeys = {
  record: 'syncQuestions.typeRecord',
  wallet: 'syncQuestions.typeWallet',
  category: 'syncQuestions.typeCategory',
  favorite: 'syncQuestions.typeFavorite',
} as const;

const deletedHeaders = {
  record: 'syncQuestions.headerRecordDeleted',
  wallet: 'syncQuestions.headerWalletDeleted',
  category: 'syncQuestions.headerCategoryDeleted',
  favorite: 'syncQuestions.headerFavoriteDeleted',
} as const;

const numberKeys = [
  'syncQuestions.numberOne',
  'syncQuestions.numberTwo',
  'syncQuestions.numberThree',
  'syncQuestions.numberFour',
  'syncQuestions.numberFive',
] as const;

const differenceKeys = {
  amount: 'syncQuestions.rowAmount',
  name: 'syncQuestions.rowName',
  openingBalance: 'syncQuestions.rowOpeningBalance',
} as const;

const recordRowKeys = {
  amount: 'syncQuestions.differentAmount',
  name: 'syncQuestions.differentName',
} as const;

const hasKey = <Keys extends object>(keys: Keys, key: string | null): key is keyof Keys & string =>
  key !== null && key in keys;

export const typeText = (type: ItemType) => t(typeKeys[type]);

export const numberText = (count: number) => {
  const key = numberKeys[count - 1];
  return key ? t(key) : String(count);
};

const atStart = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function itemText({ question: { item }, name, date }: ShownQuestion) {
  return date === null
    ? t(itemKeys[item.type], { name })
    : t('syncQuestions.recordAndDate', { name, date });
}

export function headerText({ question: { item, hasDeletion } }: ShownQuestion) {
  return t(hasDeletion ? deletedHeaders[item.type] : 'syncQuestions.header');
}

export function titleText({ question: { hasDeletion }, name }: ShownQuestion) {
  return hasDeletion ? t('syncQuestions.keepTitle', { name }) : t('syncQuestions.title');
}

function deletionText(shown: ShownQuestion) {
  const { versions, question, name } = shown;
  const deleted = versions.filter(({ isDeleted }) => isDeleted);
  const changed = versions.filter(({ isDeleted }) => !isDeleted);
  if (versions.length > 2) {
    return t('syncQuestions.deletedSome', {
      item: itemText(shown),
      changes: atStart(numberText(changed.length)),
      deletions: numberText(deleted.length),
    });
  }
  const item = t(itemKeys[question.item.type], { name });
  const phone = deleted[0]?.phone ?? t('sync.otherPhone');
  const [other] = changed;
  const isName = question.item.type === 'favorite';
  if (other?.isThisPhone) {
    return t(isName ? 'syncQuestions.deletedOtherName' : 'syncQuestions.deletedOther', {
      item,
      phone,
    });
  }
  return t(isName ? 'syncQuestions.deletedPhoneName' : 'syncQuestions.deletedPhone', {
    item,
    phone,
    other: other?.phone ?? t('sync.otherPhone'),
  });
}

export function explanationOf(shown: ShownQuestion): string {
  const { versions, question, name, mainKey, isAboutArchive } = shown;
  const { type } = question.item;
  const phones = numberText(versions.length);
  if (question.hasDeletion) return deletionText(shown);
  if (isAboutArchive && versions.length === 2) {
    const values = {
      item: t(itemKeys[type], { name }),
      phone: versions.find(({ isArchived }) => !isArchived)?.phone ?? t('sync.otherPhone'),
      other: versions.find(({ isArchived }) => isArchived)?.phone ?? t('sync.otherPhone'),
    };
    return t(
      mainKey === 'name' ? 'syncQuestions.renamedAndArchived' : 'syncQuestions.changedAndArchived',
      values,
    );
  }
  if (type === 'record') return t('syncQuestions.recordText', { item: itemText(shown), phones });
  if (!isAboutArchive && mainKey === 'name') {
    if (type === 'category') return t('syncQuestions.categoryNameText', { name, phones });
    if (type === 'favorite') return t('syncQuestions.favoriteNameText', { name, phones });
  }
  if (!isAboutArchive && mainKey === 'openingBalance') {
    return t('syncQuestions.walletBalanceText', { name, phones });
  }
  return t('syncQuestions.changedText', { item: itemText(shown), phones });
}

const isPlainValue = ({ main }: ShownVersion) => main !== null && hasKey(differenceKeys, main.key);

export function valueText(shown: ShownQuestion, version: ShownVersion): string {
  if (version.isDeleted) return t('syncQuestions.deleted');
  if (version.isArchived) return t('syncQuestions.archive');
  return version.main?.value ?? shown.name;
}

export function captionOf({ question, name }: ShownQuestion, { main }: ShownVersion): string {
  const { type } = question.item;
  if (main?.key === 'amount' || main?.key === 'openingBalance') return name;
  if (main && main.key !== 'name') return main.label;
  return type === 'record' || type === 'wallet' ? name : typeText(type);
}

export const otherValues = ({ others, isDeleted, isArchived }: ShownVersion): readonly string[] =>
  isDeleted || isArchived
    ? []
    : others.map(({ label, value }) => t('syncQuestions.field', { label, value }));

export function phoneViews(shown: ShownQuestion): PhoneView[] {
  const { hasDeletion } = shown.question;
  return shown.versions.map((version) => {
    const { id, isDeleted, isShown, phone, look, time } = version;
    const kept = isDeleted ? shown.versions.find((other) => !other.isDeleted) : undefined;
    const existence = isDeleted ? 'syncQuestions.gone' : 'syncQuestions.exists';
    const use = isShown ? 'syncQuestions.inUse' : 'syncQuestions.notInUse';
    return {
      id,
      phone,
      caption: captionOf(shown, kept ?? version),
      value: valueText(shown, version),
      others: otherValues(version),
      time,
      isDeleted,
      state: t(hasDeletion ? existence : use),
      isInUse: hasDeletion ? isDeleted : isShown,
      look,
    };
  });
}

export function cardTitle(shown: ShownQuestion, version: ShownVersion): string {
  const { main } = version;
  if (version.isDeleted) return t('syncQuestions.deleteAll');
  if (version.isArchived) return t('syncQuestions.archiveKeep');
  if (!main) return t('syncQuestions.versionOf', { phone: version.phone });
  return isPlainValue(version)
    ? main.value
    : t('syncQuestions.field', { label: main.label, value: main.value });
}

export function infoText({ question, versions, mainKey }: ShownQuestion): string {
  const item = typeText(question.item.type);
  if (question.hasDeletion) return t('syncQuestions.keepInfo', { item });
  const used = versions.find(({ isShown }) => isShown);
  if (used?.isArchived) return t('syncQuestions.archiveInfo', { item: item.toLowerCase() });
  if (!used?.main || !isPlainValue(used)) {
    return t('syncQuestions.usedVersionByAll', { phone: used?.phone ?? t('sync.otherPhone') });
  }
  const { value } = used.main;
  return mainKey === 'name' && question.item.type !== 'favorite'
    ? t('syncQuestions.usedNameByAll', { value })
    : t('syncQuestions.usedByAll', { value });
}

export function choiceText(
  { question: { hasDeletion }, isAboutArchive, versions }: ShownQuestion,
  version: ShownVersion,
): string {
  const { main, phone } = version;
  if (version.isDeleted) return t('syncQuestions.deleteAll');
  if (version.isArchived) return t('syncQuestions.archiveKeep');
  if (!main || !isPlainValue(version)) return t('syncQuestions.useVersion', { phone });
  const { value } = main;
  if (versions.length > 2) return t('syncQuestions.use', { value });
  if (hasDeletion) return t('syncQuestions.keep', { value });
  if (isAboutArchive && main.key === 'name') return t('syncQuestions.useName', { name: value });
  return t('syncQuestions.useFrom', { value, phone });
}

export function rowDetail(shown: ShownQuestion, onlyRecords: boolean): string {
  const { question, versions, mainKey, isAboutArchive } = shown;
  const type = typeText(question.item.type);
  if (onlyRecords) {
    const deleted = versions.find(({ isDeleted }) => isDeleted);
    if (deleted) return t('syncQuestions.deletedOn', { phone: deleted.phone });
    return t(
      hasKey(recordRowKeys, mainKey) ? recordRowKeys[mainKey] : 'syncQuestions.differentValues',
    );
  }
  if (question.hasDeletion) return t('syncQuestions.rowDeleted', { type });
  if (isAboutArchive) return t('syncQuestions.rowArchived', { type });
  return t('syncQuestions.rowDifferent', {
    type,
    count: versions.length,
    difference: t(
      hasKey(differenceKeys, mainKey) ? differenceKeys[mainKey] : 'syncQuestions.rowVersion',
    ),
  });
}
