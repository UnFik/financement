import { screen } from 'expo-router/testing-library';
import { StyleSheet, type ViewStyle } from 'react-native';

type HostElement = typeof screen.container;

const styleOf = ({ props }: HostElement): ViewStyle => StyleSheet.flatten(props.style) ?? {};

function flexOf(node: HostElement) {
  const { flex = 0, flexGrow = flex, flexShrink = flex, position } = styleOf(node);
  return position === 'absolute'
    ? { grows: false, shrinks: false }
    : { grows: flexGrow > 0, shrinks: flexShrink > 0 };
}

function cannotWrap(row: HostElement) {
  const children = row.children.filter((child) => typeof child !== 'string');
  const flexible = children.map(flexOf).filter(({ grows, shrinks }) => grows || shrinks);
  const [only] = flexible;
  return children.length > 1 && flexible.length === 1 && !!only?.grows && only.shrinks;
}

const textOf = (node: HostElement | string): string =>
  typeof node === 'string' ? node : node.children.map(textOf).join(' ');

export const findRowsThatCannotWrap = (): string[] =>
  screen.container
    .queryAll((node) => styleOf(node).flexWrap === 'wrap')
    .filter(cannotWrap)
    .map((row) => `row that cannot wrap: ${textOf(row)}`);
