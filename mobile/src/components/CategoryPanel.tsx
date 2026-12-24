import { t } from '@/i18n';
import { categoryIconTones, isCategoryIconName } from './categoryIcons';
import { ChoiceSheet, type Choice } from './ChoiceSheet';

export interface CategoryOption {
  id: string;
  name: string;
  icon: string;
}

interface PanelProps {
  isOpen: boolean;
  categories: readonly CategoryOption[];
  selectedId?: string;
  onSelect: (id: string) => void;
  onClose: () => void;
}

export type CategoryPanelProps = PanelProps &
  ({ type: 'expense'; onSplit: () => void } | { type: 'income'; onSplit?: never });

const TEXTS = {
  expense: {
    title: 'recordEntry.categoryExpenseTitle',
    text: 'recordEntry.categoryExpenseText',
    detail: 'recordEntry.categoryExpense',
  },
  income: {
    title: 'recordEntry.categoryIncomeTitle',
    text: 'recordEntry.categoryIncomeText',
    detail: 'recordEntry.categoryIncome',
  },
} as const;

export function CategoryPanel({
  type,
  isOpen,
  categories,
  selectedId,
  onSelect,
  onSplit,
  onClose,
}: CategoryPanelProps) {
  const { title, text, detail } = TEXTS[type];
  return (
    <ChoiceSheet
      isOpen={isOpen}
      title={t(title)}
      text={t(text)}
      closeLabel={t('common.close')}
      choices={categories.map((category) => categoryChoice(category, t(detail)))}
      selected={selectedId}
      action={
        type === 'expense'
          ? {
              title: t('recordEntry.categorySplit'),
              detail: t('recordEntry.categorySplitText'),
              icon: 'split',
              tone: 'orange',
              onPress: onSplit,
            }
          : undefined
      }
      onSelect={onSelect}
      onClose={onClose}
    />
  );
}

export function categoryChoice(
  { id, name, icon }: CategoryOption,
  detail?: string,
): Choice<string> {
  const iconName = isCategoryIconName(icon) ? icon : 'category';
  return { value: id, title: name, detail, icon: iconName, tone: categoryIconTones[iconName] };
}
