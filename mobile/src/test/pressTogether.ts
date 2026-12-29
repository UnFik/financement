import { act, within } from '@testing-library/react-native';
import { topPage } from './topPage';

export async function pressTogether(...names: string[]) {
  const buttons = names.map((name) => within(topPage()).getByRole('button', { name }));
  await act(async () => {
    for (const { props } of buttons) props.onClick({});
  });
}
