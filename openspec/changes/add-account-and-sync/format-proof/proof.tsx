import { registerRootComponent, requireNativeModule } from 'expo';
import { useSyncExternalStore } from 'react';
import { Platform, ScrollView, Text } from 'react-native';

import { toHex } from '@/data/crypto/bytes';
import { formatCases, type FormatExamples } from '@/data/crypto/formatCases';
import { hashBox, randomBytes } from '@/data/crypto/native';
import examples from './format-1.json';

let lines: string[] = [];
const watchers = new Set<() => void>();
const add = (result: string, name: string, detail = '') => {
  lines = [`${result} ${name} ${detail.slice(0, 120)}`, ...lines];
  console.log(`PROOF|${result}|${name}|${detail}`);
  watchers.forEach((it) => it());
};

const counts = { passed: 0, failed: 0 };
async function check(name: string, run: () => unknown) {
  try {
    const result = await run();
    if (result === false) throw new Error('false');
    counts.passed++;
    add('PASS', name, typeof result === 'string' ? result : '');
  } catch (error) {
    counts.failed++;
    add('FAIL', name, String(error).replace(/\s+/g, ' ').slice(0, 400));
  }
}

function countCalls(target: Record<string, any>, name: string) {
  const original = target[name];
  const state = { calls: 0, isCounted: false };
  const counted = (...values: unknown[]) => {
    state.calls++;
    return original.apply(target, values);
  };
  try {
    target[name] = counted;
  } catch (error) {
    add('INFO', `${name} cannot be counted`, String(error));
  }
  state.isCounted = target[name] === counted;
  return state;
}

async function run() {
  const constants = Platform.constants as any;
  const { major, minor, patch } = constants.reactNativeVersion;
  const hermes = (globalThis as any).HermesInternal;
  add('INFO', 'device', `Android ${constants.Release} API ${Platform.Version}, RN ${major}.${minor}.${patch}`);
  await check('the engine is Hermes and the build is a release', () => {
    if (!hermes || __DEV__) return false;
    return `bytecode ${hermes.getRuntimeProperties()['Bytecode Version']}`;
  });

  const module = requireNativeModule('ExpoCrypto') as Record<string, any>;
  const digest = countCalls(module, 'digest');
  const random = countCalls(module, 'getRandomValues');
  const mathRandom = countCalls(Math as any, 'random');

  await check('hashBox calls the native digest', async () => {
    const before = digest.calls;
    const hash = toHex(await hashBox(new Uint8Array([0x61, 0x62, 0x63])));
    if (hash !== 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad') return false;
    return digest.isCounted && digest.calls === before + 1 && `${digest.calls - before} call`;
  });
  await check('hashBox gives the hash of a part of a larger buffer', async () => {
    const bytes = new Uint8Array([9, 9, 0x61, 0x62, 0x63, 9]).subarray(2, 5);
    return toHex(await hashBox(bytes)).startsWith('ba7816bf8f01cfea');
  });
  await check('hashBox gives the hash of an empty box', async () =>
    toHex(await hashBox(new Uint8Array(0))).startsWith('e3b0c44298fc1c14'),
  );
  await check('randomBytes calls the native getRandomValues', () => {
    const before = random.calls;
    randomBytes(32);
    return random.isCounted && random.calls === before + 1;
  });

  const cases = formatCases(examples as unknown as FormatExamples);
  add('INFO', 'cases', `${cases.length}`);
  for (const { group, name, run: runCase } of cases) {
    await check(`${group}: ${name}`, runCase);
    await new Promise((done) => setTimeout(done, 0));
  }
  await check('Math.random was not called', () => mathRandom.isCounted && mathRandom.calls === 0);
  add('INFO', 'native digest', `${digest.calls} calls`);
  add('INFO', 'END', `${counts.passed} passed, ${counts.failed} failed`);
}

function Proof() {
  const shown = useSyncExternalStore(
    (watcher) => (watchers.add(watcher), () => watchers.delete(watcher)),
    () => lines,
  );
  return (
    <ScrollView contentContainerStyle={{ paddingTop: 40, padding: 12 }}>
      {shown.map((line, i) => (
        <Text key={shown.length - i} style={{ color: line.startsWith('FAIL') ? 'red' : 'black' }}>
          {line}
        </Text>
      ))}
    </ScrollView>
  );
}

registerRootComponent(Proof);
setTimeout(() => void run().catch((error) => add('FAIL', 'STOPPED', String(error))), 1500);
