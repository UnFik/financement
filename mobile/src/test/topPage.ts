import { screen } from '@testing-library/react-native';

export const topPage = () =>
  screen.container
    .queryAll(({ props }) => 'onRequestClose' in props && props.visible !== false)
    .at(-1) ?? screen.container;
