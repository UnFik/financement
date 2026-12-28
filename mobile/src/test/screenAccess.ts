import { screen } from 'expo-router/testing-library';

type HostElement = typeof screen.container;

const CONTROLS = ['button', 'radio', 'tab', 'switch', 'checkbox', 'link'];
const AMOUNT = /Rp\u00a0[\d.]+/;
const WORD_OR_SIGN = /[+−]|\p{L}{2,}/u;

const textOf = (node: HostElement | string): string =>
  typeof node === 'string' ? node : node.children.map(textOf).join(' ');
const roleOf = ({ props }: HostElement): unknown => props.accessibilityRole ?? props.role;
const labelOf = ({ props }: HostElement): unknown =>
  props.accessibilityLabel ?? props['aria-label'];

function nameOf(node: HostElement): string {
  const label = labelOf(node);
  return typeof label === 'string' ? label : textOf(node);
}

function spokenTextOf(node: HostElement): string {
  for (let parent: HostElement | null = node; parent; parent = parent.parent) {
    if (typeof labelOf(parent) === 'string' || parent.props.accessible === true) {
      return nameOf(parent);
    }
  }
  return textOf(node);
}

const explains = (text: string) => WORD_OR_SIGN.test(text.replace(/([+−]?)Rp\u00a0[\d.]+/g, '$1'));

export function findAccessProblems(): string[] {
  const controls = screen.container.queryAll((node) => CONTROLS.includes(String(roleOf(node))));
  const inputs = screen.container.queryAll(({ type }) => type === 'TextInput');
  const amounts = screen.container.queryAll(
    (node) =>
      node.type === 'Text' &&
      node.children.some((child) => typeof child === 'string') &&
      AMOUNT.test(textOf(node)),
  );
  return [
    ...controls
      .filter((node) => !/[\p{L}\d]/u.test(nameOf(node)))
      .map((node) => `${String(roleOf(node))} without a name`),
    ...inputs.filter((node) => !labelOf(node)).map(() => 'input without a label'),
    ...amounts
      .map(spokenTextOf)
      .filter((text) => !explains(text))
      .map((text) => `amount without a sign or a word: ${text}`),
  ];
}
