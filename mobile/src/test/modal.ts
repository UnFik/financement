import type { Component } from 'react';
import type { ModalProps } from 'react-native';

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
