import { I18n } from 'i18n-js';
import { texts } from './id';

type Texts = typeof texts;
type Feature = keyof Texts;

export type TextKey = { [Name in Feature]: `${Name}.${keyof Texts[Name] & string}` }[Feature];

type TextOf<Key extends TextKey> = Key extends `${infer Name extends Feature}.${infer Entry}`
  ? Entry extends keyof Texts[Name]
    ? Texts[Name][Entry]
    : never
  : never;

type VariableOf<Text> = Text extends `${string}%{${infer Name}}${infer Rest}`
  ? Name | VariableOf<Rest>
  : never;

type Values<Key extends TextKey> = [VariableOf<TextOf<Key>>] extends [never]
  ? []
  : [values: Record<VariableOf<TextOf<Key>>, string | number>];

const i18n = new I18n({ id: texts }, { locale: 'id', defaultLocale: 'id' });

export function t<Key extends TextKey>(key: Key, ...values: Values<Key>): string {
  return i18n.t(key, values[0]);
}
