import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { formatMoney, negateMoney, subtractMoney, zeroMoney, type Money } from '@/domain/money';
import { useAnnouncement } from '@/hooks/useAnnouncement';
import { usePanelTurn } from '@/hooks/usePanelTurn';
import { t } from '@/i18n';
import {
  contentWidth,
  gap,
  inset,
  margin,
  radius,
  touchTarget,
  useTheme,
  type ColorName,
} from '@/theme';
import { AmountEntry } from './AmountSheet';
import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';
import { categoryChoice, type CategoryOption } from './CategoryPanel';
import { ChoiceList, type Choice } from './ChoiceSheet';
import { Icon } from './Icon';
import { IconButton } from './IconButton';
import { IconTile } from './IconTile';
import { Notice } from './Notice';
import { PageHeader } from './PageHeader';
import { Sheet } from './Sheet';

export interface SplitPart {
  readonly categoryId: string;
  readonly amount: Money;
}

interface KeptPart {
  readonly categoryId: string;
  readonly name: string;
  readonly amount: Money;
}

interface EditorProps {
  kept?: readonly KeptPart[];
  amount: Money;
  parts: readonly SplitPart[];
  categories: readonly CategoryOption[];
  onSave: (parts: readonly SplitPart[]) => void;
  onClose: () => void;
}

export interface SplitEditorProps extends EditorProps {
  isOpen: boolean;
}

type Panel = { use: 'add' } | { use: 'change' | 'amount'; categoryId: string };

const FEWEST_PARTS = 2;
const PART_COLORS = ['rose', 'gold', 'iris', 'mint'] as const satisfies readonly ColorName[];

export function SplitEditor({ isOpen, ...editor }: SplitEditorProps) {
  const turn = usePanelTurn(isOpen);
  return (
    <Modal
      {...turn}
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={editor.onClose}
    >
      <SafeAreaProvider>
        <Editor {...editor} />
      </SafeAreaProvider>
    </Modal>
  );
}

function Editor({
  amount,
  parts: savedParts,
  categories,
  kept = [],
  onSave,
  onClose,
}: EditorProps) {
  const { colors } = useTheme();
  const [parts, setParts] = useState(savedParts);
  const [panel, setPanel] = useState<Panel>({ use: 'add' });
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [isRefused, setIsRefused] = useState(false);
  const rest = restOf(amount, parts);
  const problem = problemOf(parts, rest);
  const [refusal, setRefusal] = useState<string | null>(null);
  const low = lowPartOf(kept, parts);
  const warning = refusal ?? (low && keptText('recordHistory.refundPartKept', low));
  const keptOf = (categoryId: string) => kept.find((part) => part.categoryId === categoryId);

  const choiceOf = (id: string) =>
    categoryChoice(
      categories.find((category) => category.id === id) ?? {
        id,
        name: t('recordEntry.categoryExpense'),
        icon: 'category',
      },
    );
  const change = (next: readonly SplitPart[]) => {
    setParts(next);
    setIsPanelOpen(false);
    setIsRefused(false);
    setRefusal(null);
  };
  const openPanel = (next: Panel) => {
    setPanel(next);
    setIsPanelOpen(true);
  };
  const closePanel = () => setIsPanelOpen(false);
  const changeCategory = (from: string, categoryId: string) => {
    const held = keptOf(from);
    if (held && categoryId !== from) {
      setRefusal(keptText('recordHistory.refundCategoryKept', held));
      setIsPanelOpen(false);
      return;
    }
    change(parts.map((part) => (part.categoryId === from ? { ...part, categoryId } : part)));
  };
  const deletePart = (deleted: SplitPart) => {
    const held = keptOf(deleted.categoryId);
    if (held) setRefusal(keptText('recordHistory.refundPartRemoved', held));
    else change(parts.filter((other) => other !== deleted));
  };
  const addCategory = (categoryId: string) => {
    change([...parts, { categoryId, amount: zeroMoney }]);
    openPanel({ use: 'amount', categoryId });
  };
  const save = () => (problem ? setIsRefused(true) : onSave(parts));

  return (
    <SafeAreaView
      edges={['top', 'bottom', 'left', 'right']}
      style={[styles.page, { backgroundColor: colors.canvas }]}
    >
      <PageHeader
        title={t('recordEntry.splitTitle')}
        back={{ label: t('common.back'), onPress: onClose }}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <Summary amount={amount} rest={rest} parts={parts} choiceOf={choiceOf} />
        {parts.map((part) => (
          <PartRow
            key={part.categoryId}
            part={part}
            choice={choiceOf(part.categoryId)}
            onChangeCategory={() => openPanel({ use: 'change', categoryId: part.categoryId })}
            onChangeAmount={() => openPanel({ use: 'amount', categoryId: part.categoryId })}
            onDelete={() => deletePart(part)}
          />
        ))}
        {warning && <Notice kind="warning" text={warning} />}
        <View style={styles.button}>
          <Button
            label={t('recordEntry.splitAdd')}
            variant="second"
            onPress={() => openPanel({ use: 'add' })}
          />
        </View>
      </ScrollView>
      <View style={styles.footer}>
        {isRefused && problem && <Notice kind="error" text={problem} />}
        <View style={styles.button}>
          <Button label={t('common.save')} isDisabled={low !== undefined} onPress={save} />
        </View>
      </View>
      <Sheet
        isOpen={isPanelOpen}
        contentKey={panel.use}
        hasOwnScroll={panel.use === 'amount'}
        onRequestClose={closePanel}
        outside={{ label: t('common.close'), onPress: closePanel }}
      >
        {panel.use === 'amount' ? (
          <PartAmount
            choice={choiceOf(panel.categoryId)}
            value={parts.find(({ categoryId }) => categoryId === panel.categoryId)?.amount}
            rest={restOf(
              amount,
              parts.filter(({ categoryId }) => categoryId !== panel.categoryId),
            )}
            onSave={(value) =>
              change(
                parts.map((part) =>
                  part.categoryId === panel.categoryId ? { ...part, amount: value } : part,
                ),
              )
            }
          />
        ) : (
          <PartCategory
            current={panel.use === 'change' ? panel.categoryId : undefined}
            parts={parts}
            categories={categories}
            onSelect={(categoryId) =>
              panel.use === 'change'
                ? changeCategory(panel.categoryId, categoryId)
                : addCategory(categoryId)
            }
          />
        )}
      </Sheet>
    </SafeAreaView>
  );
}

interface SummaryProps {
  amount: Money;
  rest: Money;
  parts: readonly SplitPart[];
  choiceOf: (categoryId: string) => Choice<string>;
}

function Summary({ amount, rest, parts, choiceOf }: SummaryProps) {
  const { colors } = useTheme();
  const status = restText(rest);
  useAnnouncement(status);
  const isComplete = rest.amount === 0;
  const statusColor = isComplete ? 'positive' : 'alert';
  const shares = parts.map((part, index) => ({
    id: part.categoryId,
    amount: part.amount.amount,
    color: colors[PART_COLORS[index % PART_COLORS.length] ?? 'rose'],
    name: choiceOf(part.categoryId).title,
    percent: `${Math.round((part.amount.amount * 100) / amount.amount)}%`,
  }));
  const segments = [
    ...shares,
    { id: 'rest', amount: Math.max(rest.amount, 0), color: colors.track },
  ].filter((segment) => segment.amount > 0);

  return (
    <Card title={t('recordEntry.splitAmount')}>
      <AppText variant="amountTotal" numberOfLines={1} adjustsFontSizeToFit>
        {formatMoney(amount)}
      </AppText>
      <View aria-hidden style={styles.bar}>
        {segments.map((segment) => (
          <View
            key={segment.id}
            style={[
              styles.segment,
              { flexGrow: segment.amount / amount.amount, backgroundColor: segment.color },
            ]}
          />
        ))}
      </View>
      <View style={styles.legend}>
        {shares.map(({ id, color, name, percent }) => (
          <View key={id} accessible accessibilityLabel={`${name}, ${percent}`} style={styles.share}>
            <View style={[styles.swatch, { backgroundColor: color }]} />
            <View style={styles.shrink}>
              <AppText variant="detailCaption" color="muted">
                {name}
              </AppText>
              <AppText variant="detailStrong">{percent}</AppText>
            </View>
          </View>
        ))}
      </View>
      <View style={styles.status}>
        <Icon name={isComplete ? 'check' : 'warning'} size={16} color={statusColor} />
        <AppText
          variant="detailMuted"
          color={statusColor}
          accessibilityLiveRegion="polite"
          style={styles.shrink}
        >
          {status}
        </AppText>
      </View>
    </Card>
  );
}

interface PartRowProps {
  part: SplitPart;
  choice: Choice<string>;
  onChangeCategory: () => void;
  onChangeAmount: () => void;
  onDelete: () => void;
}

function PartRow({ part, choice, onChangeCategory, onChangeAmount, onDelete }: PartRowProps) {
  const { colors } = useTheme();
  const { title, icon = 'category', tone } = choice;
  const changeText = t('recordEntry.splitChange');
  const amountText =
    part.amount.amount > 0 ? formatMoney(part.amount) : t('recordEntry.splitEnterAmount');
  return (
    <View style={styles.part}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${changeText}`}
        onPress={onChangeCategory}
        style={({ pressed }) => [styles.category, pressed && { backgroundColor: colors.tint }]}
      >
        <IconTile name={icon} tone={tone} />
        <View style={styles.names}>
          <AppText variant="bodyLabel">{title}</AppText>
          <AppText variant="detailCaption" color="muted">
            {changeText}
          </AppText>
        </View>
      </Pressable>
      <View style={styles.values}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t('recordEntry.splitPartAmount', { category: title })}, ${amountText}`}
          onPress={onChangeAmount}
          style={({ pressed }) => [
            styles.amount,
            { backgroundColor: colors[pressed ? 'tint' : 'surface'] },
          ]}
        >
          <AppText variant="detailValue">{amountText}</AppText>
        </Pressable>
        <IconButton
          icon="close"
          label={t('recordEntry.splitDelete', { category: title })}
          onPress={onDelete}
        />
      </View>
    </View>
  );
}

interface PartAmountProps {
  choice: Choice<string>;
  value?: Money;
  rest: Money;
  onSave: (value: Money) => void;
}

function PartAmount({ choice, value = zeroMoney, rest, onSave }: PartAmountProps) {
  const available = formatMoney(rest.amount > 0 ? rest : zeroMoney);
  return (
    <AmountEntry
      title={t('recordEntry.splitPartAmount', { category: choice.title })}
      value={value}
      textsFor={() => [t('recordEntry.splitAvailable', { amount: available })]}
      onSave={onSave}
    />
  );
}

interface PartCategoryProps {
  current?: string;
  parts: readonly SplitPart[];
  categories: readonly CategoryOption[];
  onSelect: (categoryId: string) => void;
}

function PartCategory({ current, parts, categories, onSelect }: PartCategoryProps) {
  const choices = categories.map((category) => {
    const isUsed =
      category.id !== current && parts.some(({ categoryId }) => categoryId === category.id);
    return isUsed
      ? { ...categoryChoice(category), disabledReason: t('recordEntry.splitUsed') }
      : categoryChoice(category, t('recordEntry.categoryExpense'));
  });
  return (
    <ChoiceList
      title={t(current ? 'recordEntry.splitChange' : 'recordEntry.splitAdd')}
      text={t(current ? 'recordEntry.splitChangeText' : 'recordEntry.splitAddText')}
      choices={choices}
      selected={current}
      onSelect={onSelect}
    />
  );
}

function lowPartOf(kept: readonly KeptPart[], parts: readonly SplitPart[]) {
  return kept.find((held) => {
    const part = parts.find(({ categoryId }) => categoryId === held.categoryId);
    return part ? part.amount.amount < held.amount.amount : parts.length >= FEWEST_PARTS;
  });
}

function keptText(
  key:
    | 'recordHistory.refundPartKept'
    | 'recordHistory.refundPartRemoved'
    | 'recordHistory.refundCategoryKept',
  { name, amount }: KeptPart,
) {
  return t(key, { name, amount: formatMoney(amount) });
}

function restOf(amount: Money, parts: readonly SplitPart[]) {
  return parts.reduce((rest, part) => subtractMoney(rest, part.amount), amount);
}

function restText(rest: Money) {
  if (rest.amount === 0) return t('recordEntry.splitComplete');
  return rest.amount > 0
    ? t('recordEntry.splitRest', { amount: formatMoney(rest) })
    : t('recordEntry.splitOver', { amount: formatMoney(negateMoney(rest)) });
}

function problemOf(parts: readonly SplitPart[], rest: Money) {
  if (parts.length < FEWEST_PARTS) return t('recordEntry.splitTooFew');
  if (rest.amount !== 0) return restText(rest);
  if (parts.some(({ amount }) => amount.amount <= 0)) return t('recordEntry.splitPartZero');
  return null;
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  content: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: contentWidth,
    gap: gap.stack,
    paddingVertical: inset.row,
  },
  button: { paddingHorizontal: margin.button },
  footer: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: contentWidth,
    gap: gap.stack,
    paddingVertical: gap.stack,
  },
  bar: { flexDirection: 'row', gap: 3 },
  segment: { height: 14, borderRadius: 4 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: gap.stack, rowGap: gap.inline },
  share: { flexShrink: 1, flexDirection: 'row', gap: gap.inline },
  swatch: { width: 10, height: 10, borderRadius: 3, marginTop: 5 },
  shrink: { flexShrink: 1 },
  status: { flexDirection: 'row', alignItems: 'center', gap: gap.inline },
  part: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: gap.inline,
    marginHorizontal: margin.card,
  },
  category: {
    minHeight: touchTarget,
    flexBasis: 144,
    flexGrow: 1,
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap.stack,
    borderRadius: radius.tile,
  },
  names: { flex: 1 },
  values: { flexShrink: 1, flexDirection: 'row', alignItems: 'center' },
  amount: {
    minHeight: touchTarget,
    flexShrink: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.tile,
    paddingHorizontal: inset.row,
  },
});
