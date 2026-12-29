import type { Component } from 'react';
import type { ModalProps } from 'react-native';
import type { SafeAreaProviderProps } from 'react-native-safe-area-context';

jest.mock('react-native/Libraries/Modal/Modal', () => {
  const { default: BaseModal } = jest.requireActual<{
    default: new (props: ModalProps) => Component<ModalProps>;
  }>('@react-native/jest-preset/jest/mocks/Modal');

  return {
    __esModule: true,
    default: class extends BaseModal {
      componentDidUpdate({ visible }: ModalProps) {
        if (visible && !this.props.visible) this.props.onDismiss?.();
      }

      componentWillUnmount() {
        if (this.props.visible) this.props.onDismiss?.();
      }
    },
  };
});

jest.mock('react-native-safe-area-context', () => {
  const { createElement } = jest.requireActual<typeof import('react')>('react');
  const actual = jest.requireActual<typeof import('react-native-safe-area-context')>(
    'react-native-safe-area-context',
  );
  const initialMetrics = {
    frame: { x: 0, y: 0, width: 390, height: 844 },
    insets: { top: 0, right: 0, bottom: 0, left: 0 },
  };
  return {
    ...actual,
    SafeAreaProvider: (props: SafeAreaProviderProps) =>
      createElement(actual.SafeAreaProvider, { initialMetrics, ...props }),
  };
});
