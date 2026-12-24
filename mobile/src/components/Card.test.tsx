import { fireEvent, render, screen } from '@testing-library/react-native';
import { AppText } from './AppText';
import { Card } from './Card';
import { SectionHeading } from './SectionHeading';

describe('Card', () => {
  it('AKSES-5: with an action, is one button with one name', async () => {
    const onPress = jest.fn();
    const label = 'Saldo pribadi, Rp 500.000';
    await render(
      <Card title="Saldo pribadi" action={{ label, onPress }}>
        <AppText>Rp 500.000</AppText>
      </Card>,
    );
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toHaveAccessibleName(label);
    await fireEvent.press(screen.getByText('Rp 500.000'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('is not a button without an action', async () => {
    await render(
      <Card title="Saldo pribadi">
        <AppText>Rp 500.000</AppText>
      </Card>,
    );
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('Saldo pribadi')).toBeOnTheScreen();
  });
});

describe('SectionHeading', () => {
  it('AKSES-5: is one button with the title and the detail', async () => {
    const onPress = jest.fn();
    await render(<SectionHeading title="Hari ini" detail="Keluar Rp 50.000" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Hari ini, Keluar Rp 50.000' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('is a heading without an action', async () => {
    await render(<SectionHeading title="Hari ini" />);
    expect(screen.getByRole('header', { name: 'Hari ini' })).toBeOnTheScreen();
  });
});
