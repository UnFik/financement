import { screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { AppText } from '@/components/AppText';
import { Sheet } from '@/components/Sheet';
import { SplitEditor } from '@/components/SplitEditor';
import { rupiah } from '@/domain/money';
import { TypeMenu } from '@/features/record-entry/TypeMenu';
import { createTestData } from './createTestData';
import { renderWithData } from './renderWithData';

type HostElement = typeof screen.container;

const nothing = () => {};
const windows: { name: string; element: ReactElement }[] = [
  {
    name: 'bottom sheet',
    element: (
      <Sheet isOpen onRequestClose={nothing}>
        <AppText>Isi</AppText>
      </Sheet>
    ),
  },
  {
    name: 'split editor',
    element: (
      <SplitEditor
        isOpen
        amount={rupiah(50_000)}
        parts={[]}
        categories={[]}
        onSave={nothing}
        onClose={nothing}
      />
    ),
  },
  {
    name: 'type menu',
    element: <TypeMenu isOpen top={0} type="expense" onSelect={nothing} onClose={nothing} />,
  },
];

const findAll = (type: string) => screen.container.queryAll((node) => node.type === type);

function windowOf(node: HostElement) {
  let parent = node.parent;
  while (parent && parent.type !== 'RNCSafeAreaProvider' && parent.type !== 'Modal') {
    parent = parent.parent;
  }
  return parent;
}

it.each(windows)('QA-10: the $name uses the safe area of its own window', async ({ element }) => {
  await renderWithData(element, await createTestData());
  const areas = findAll('RNCSafeAreaView');
  expect(areas.length).toBeGreaterThan(0);
  expect(findAll('Modal').length).toBeGreaterThan(0);
  for (const area of areas) expect(windowOf(area)?.type).toBe('RNCSafeAreaProvider');
});
