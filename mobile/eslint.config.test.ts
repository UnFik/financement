import { ESLint } from 'eslint';
import config from './eslint.config';

type Sample = [file: string, code: string];

const typed = new ESLint({ cwd: __dirname, overrideConfigFile: true, overrideConfig: config });

const untyped = new ESLint({
  cwd: __dirname,
  overrideConfigFile: true,
  overrideConfig: [
    ...config,
    {
      files: ['src/**/*.{ts,tsx}'],
      languageOptions: { parserOptions: { projectService: false } },
      rules: { '@typescript-eslint/no-floating-promises': 'off' },
    },
  ],
});

const OWN_RULES = [
  'local/layers',
  'local/no-comments',
  'no-restricted-syntax',
  'no-console',
  '@typescript-eslint/no-floating-promises',
];

async function brokenRules(eslint: ESLint, [filePath, code]: Sample) {
  const results = await eslint.lintText(`${code}\n`, { filePath });
  const messages = results.flatMap((result) => result.messages);
  const failure = messages.find((message) => message.fatal);
  if (failure) throw new Error(failure.message);
  return messages.flatMap(({ ruleId }) => (ruleId && OWN_RULES.includes(ruleId) ? [ruleId] : []));
}

describe('layers', () => {
  it.each<Sample>([
    ['src/app/index.tsx', "import { openAppDatabase } from '@/data/database';"],
    ['src/components/Card.tsx', "import { listWallets } from '@/data/wallets';"],
    ['src/components/Card.tsx', "import { WalletScreen } from '@/features/wallets/WalletScreen';"],
    ['src/hooks/useWallets.ts', "import { AppText } from '@/components/AppText';"],
    ['src/data/wallets.ts', "import { t } from '@/i18n';"],
    ['src/domain/money.ts', "import { t } from '@/i18n';"],
    ['src/i18n/index.ts', "import { formatMoney } from '@/domain/money';"],
    ['src/theme/index.ts', "import type { Money } from '@/domain/money';"],
    ['src/features/wallets/WalletScreen.tsx', "import { helper } from '@/helpers/list';"],
    [
      'src/features/wallets/WalletScreen.tsx',
      "import { createTestDatabase } from '@/test/database';",
    ],
    [
      'src/features/wallets/WalletScreen.tsx',
      "import { RecordRow } from '@/features/records/RecordRow';",
    ],
    [
      'src/features/wallets/WalletScreen.tsx',
      "export { RecordRow } from '@/features/records/RecordRow';",
    ],
    ['src/features/wallets/WalletScreen.tsx', "export * from '@/features/records/RecordRow';"],
    [
      'src/features/wallets/WalletScreen.tsx',
      "export const load = () => import('@/features/records/list');",
    ],
    [
      'src/features/wallets/WalletScreen.tsx',
      "export const list = require('@/features/records/list');",
    ],
    ['src/features/wallets/types.ts', "export type Row = import('@/features/records/list').Row;"],
    ['src/features/wallets/parts/WalletRow.tsx', "import { WalletScreen } from '../WalletScreen';"],
    ['src/domain/money.test.ts', "import { listWallets } from '@/data/wallets';"],
    ['src/domain/money.ts', "import { useState } from 'react';"],
    ['src/features/wallets/WalletScreen.tsx', "import { openDatabaseAsync } from 'expo-sqlite';"],
    ['src/data/database/open.ts', "import { DatabaseSync } from 'node:sqlite';"],
    ['src/components/Card.tsx', "import { screen } from '@testing-library/react-native';"],
    ['src/helpers/list.ts', 'export const list = [];'],
    ['src/list.ts', 'export const list = [];'],
    ['src/features/list.ts', 'export const list = [];'],
  ])('rejects in %s: %s', async (...sample) => {
    expect(await brokenRules(untyped, sample)).toEqual(['local/layers']);
  });

  it.each<Sample>([
    ['src/app/index.tsx', "export { default } from '@/features/wallets/WalletScreen';"],
    ['src/components/Card.tsx', "import { colors } from '@/theme';"],
    ['src/components/Card.tsx', "import { AppText } from './AppText';"],
    ['src/hooks/useWallets.ts', "import { listWallets } from '@/data/wallets';"],
    ['src/data/wallets.ts', "import { openDatabaseAsync } from 'expo-sqlite';"],
    ['src/data/wallets.ts', "import type { Money } from '@/domain/money';"],
    ['src/domain/period.ts', "import { addDays } from '@/domain/localDate';"],
    ['src/features/wallets/WalletScreen.tsx', "import { listWallets } from '@/data/wallets';"],
    [
      'src/features/wallets/WalletScreen.tsx',
      "import { WalletRow } from '@/features/wallets/WalletRow';",
    ],
    [
      'src/features/wallets/WalletScreen.test.tsx',
      "import { renderWithProviders } from '@/test/render';",
    ],
    ['src/components/Card.test.tsx', "import { screen } from '@testing-library/react-native';"],
    ['src/test/database.ts', "import { DatabaseSync } from 'node:sqlite';"],
    ['src/test/render.tsx', "import { DataProvider } from '@/hooks/DataProvider';"],
    ['lint/layers.js', "const path = require('node:path');"],
  ])('accepts in %s: %s', async (...sample) => {
    expect(await brokenRules(untyped, sample)).toEqual([]);
  });
});

describe('effects', () => {
  const component = 'src/features/wallets/WalletScreen.tsx';

  it.each<Sample>([
    [component, "import { useEffect } from 'react';"],
    [component, "import { useEffect as useStart } from 'react';"],
    [component, "import { useLayoutEffect } from 'react';"],
    [component, "import { useFocusEffect } from 'expo-router';"],
    [
      component,
      "import * as React from 'react';\nexport const start = () => React.useEffect(() => {});",
    ],
    [
      component,
      "import * as React from 'react';\nexport const start = () => React['useEffect'](() => {});",
    ],
    [component, "import * as React from 'react';\nexport const { useEffect: useStart } = React;"],
    ['src/components/Card.tsx', "import { useEffect } from 'react';"],
    ['src/app/_layout.tsx', "import { useEffect } from 'react';"],
  ])('rejects in %s: %s', async (...sample) => {
    expect(await brokenRules(untyped, sample)).toEqual(['no-restricted-syntax']);
  });

  it.each<Sample>([
    ['src/hooks/useAppStart.ts', "import { useEffect } from 'react';"],
    [component, "import { useMemo, useState } from 'react';"],
  ])('accepts in %s: %s', async (...sample) => {
    expect(await brokenRules(untyped, sample)).toEqual([]);
  });
});

describe('navigation', () => {
  const push =
    "import { router } from 'expo-router';\nexport const open = () => router.push('/trash');";

  it.each(['src/features/trash/Button.tsx', 'src/hooks/useTrash.ts'])(
    'UMUM-7: rejects router.push in %s and accepts router.navigate',
    async (file) => {
      expect(await brokenRules(untyped, [file, push])).toEqual(['no-restricted-syntax']);
      expect(await brokenRules(untyped, [file, push.replace('push', 'navigate')])).toEqual([]);
    },
  );
});

describe('comments', () => {
  const component = 'src/components/Card.tsx';

  it.each<Sample>([
    [component, '// The card has a title.\nexport const card = 1;'],
    [component, '/* The card has a title. */\nexport const card = 1;'],
    [component, '/** The card has a title. */\nexport const card = 1;'],
    [component, 'export const card = 1; // TODO: add a title'],
    [component, 'export const Card = () => <>{/* title */}</>;'],
    ['lint/layers.js', '// The layers.\nmodule.exports = {};'],
  ])('rejects in %s: %s', async (...sample) => {
    expect(await brokenRules(untyped, sample)).toEqual(['local/no-comments']);
  });

  it.each<Sample>([
    [component, '// eslint-disable-next-line no-var\nexport var card = 1;'],
    [component, "// @ts-expect-error\nexport const card: number = '1';"],
    [component, '// prettier-ignore\nexport const card = [1,2];'],
    ['src/domain/money.test.ts', '/**\n * @jest-environment node\n */\nexport const card = 1;'],
  ])('accepts the directive in %s: %s', async (...sample) => {
    expect(await brokenRules(untyped, sample)).toEqual([]);
  });
});

describe('data safety', () => {
  it('PRIV-1: rejects a log in the app', async () => {
    const sample: Sample = ['src/data/wallets.ts', "console.log('Kas');"];
    expect(await brokenRules(untyped, sample)).toEqual(['no-console']);
  });

  it.each([
    ['rejects a promise without await', 'save();', ['@typescript-eslint/no-floating-promises']],
    ['accepts a promise with await', 'await save();', []],
  ])('%s', async (_name, call, expected) => {
    const code = `async function save() {}\nexport async function run() {\n  ${call}\n}`;
    expect(await brokenRules(typed, ['src/app/(main)/index.tsx', code])).toEqual(expected);
  });
});
