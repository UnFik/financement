import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const root = fileURLToPath(new URL('../../../../', import.meta.url));
export const source = `${root}mobile/src/`;

registerHooks({
  resolve(name, context, next) {
    if (name === 'expo-crypto') return next(new URL('expo-crypto.mjs', import.meta.url).href, context);
    const isOwn = name.startsWith('@/') || (name.startsWith('.') && context.parentURL?.includes('/mobile/src/'));
    if (!isOwn) return next(name, context);
    const path = name.startsWith('@/')
      ? `${source}${name.slice(2)}`
      : fileURLToPath(new URL(name, context.parentURL));
    const found = [path, `${path}.ts`, `${path}/index.ts`].find((it) => /\.ts$/.test(it) && existsSync(it));
    return next(found ? pathToFileURL(found).href : name, context);
  },
});

export const load = (name) => import(pathToFileURL(`${source}${name}.ts`).href);

const inKeyOrder = (value) => {
  if (Array.isArray(value)) return value.map(inKeyOrder);
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(Object.keys(value).sort().map((name) => [name, inKeyOrder(value[name])]));
};
const show = (value) => JSON.stringify(inKeyOrder(value));

export function createReport(title) {
  let passed = 0;
  const failed = [];
  return {
    same(name, actual, expected) {
      if (show(actual) === show(expected)) passed += 1;
      else failed.push(`${name}\n  got  ${show(actual)}\n  want ${show(expected)}`);
    },
    end(controls = {}) {
      console.log(`${title}: ${passed} passed, ${failed.length} failed`);
      failed.slice(0, 8).forEach((line) => console.log(line));
      for (const [name, count] of Object.entries(controls)) {
        console.log(`control "${name}": ${count} failures${count > 0 ? '' : ' (THE CONTROL DID NOT FAIL)'}`);
      }
      const isGood = failed.length === 0 && Object.values(controls).every((count) => count > 0);
      if (!isGood) process.exitCode = 1;
    },
  };
}

export function createRandom(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
  return {
    below: (count) => Math.floor(next() * count),
    chance: (part) => next() < part,
    pick: (list) => list[Math.floor(next() * list.length)],
  };
}
