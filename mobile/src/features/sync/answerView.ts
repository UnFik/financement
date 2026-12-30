import type { PhoneOfChange } from '@/data/sync/phoneOfItem';
import { phoneLabel, thisPhoneFirst } from '@/components/phoneLabel';
import { t } from '@/i18n';
import type { Look } from './questionVersions';
import type { PhoneView } from './VersionPhones';

export interface AnswerChoice<Answer> {
  readonly id: string;
  readonly label: string;
  readonly variant?: 'second';
  readonly answer: Answer;
}

export interface AnswerView<Answer> {
  readonly header: string;
  readonly title: string;
  readonly text: string;
  readonly info: string;
  readonly phones?: readonly PhoneView[];
  readonly blocks?: readonly {
    readonly id: string;
    readonly label: string;
    readonly value: string;
  }[];
  readonly choices: readonly AnswerChoice<Answer>[];
}

export type Side = PhoneOfChange & {
  readonly id: string;
  readonly caption: string;
  readonly value: string;
  readonly blockValue?: string;
  readonly others?: readonly string[];
  readonly time: number | null;
  readonly isChange?: boolean;
  readonly isInUse: boolean;
  readonly look: Look;
};

export interface Screen {
  readonly isLarge: boolean;
  readonly timeText: (time: number) => string;
}

export function labelled<T extends Side>(sides: readonly T[]): (T & { phone: string })[] {
  return thisPhoneFirst(sides).map((side) => ({ ...side, phone: phoneLabel(sides, side) }));
}

export function sidesView(
  sides: readonly (Side & { phone: string })[],
  { isLarge, timeText }: Screen,
): Pick<AnswerView<never>, 'phones' | 'blocks'> {
  const stateText = (side: Side) =>
    t(side.isInUse ? 'syncQuestions.inUse' : 'syncQuestions.notInUse');
  if (!isLarge && sides.length === 2) {
    return {
      phones: sides.map((side) => ({
        id: side.id,
        phone: side.phone,
        caption: side.caption,
        value: side.value,
        others: side.others ?? [],
        time: side.time,
        timeKind: side.isChange ? 'changed' : 'time',
        isDeleted: false,
        state: stateText(side),
        isInUse: side.isInUse,
        look: side.look,
      })),
    };
  }
  return {
    blocks: sides.map((side) => ({
      id: side.id,
      label:
        side.time === null
          ? side.phone
          : t(side.isChange ? 'syncBills.blockChanged' : 'syncQuestions.phoneAndTime', {
              phone: side.phone,
              time: timeText(side.time),
            }),
      value: [side.blockValue ?? side.value, ...(side.others ?? []), stateText(side).toLowerCase()]
        .filter(Boolean)
        .join(', '),
    })),
  };
}
