import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { SelectField } from './SelectField';
import { TextField } from './TextField';

const ERROR = 'Isi nama dulu';

function NameField({ error }: { error?: string }) {
  const [value, setValue] = useState('');
  return (
    <TextField
      label="Nama"
      icon="text"
      help="Misalnya Kopi"
      error={error}
      value={value}
      onChangeText={setValue}
    />
  );
}

describe('TextField', () => {
  it('CAT-2: an error names the field and keeps the value', async () => {
    await render(<NameField />);
    await fireEvent.changeText(screen.getByLabelText('Nama'), 'Kopi');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByText('Misalnya Kopi')).toBeOnTheScreen();

    await screen.rerender(<NameField error={ERROR} />);
    expect(screen.getByRole('alert', { name: `Nama: ${ERROR}` })).toBeOnTheScreen();
    expect(screen.getByText(ERROR)).toBeOnTheScreen();
    expect(screen.getByLabelText('Nama')).toHaveDisplayValue('Kopi');
    expect(screen.getByLabelText('Nama').props.accessibilityHint).toBe(ERROR);
  });

  it('AKSES-1: is 48 or more in height', async () => {
    await render(<NameField />);
    expect(screen.getByLabelText('Nama')).toHaveStyle({ minHeight: 48 });
  });
});

describe('SelectField', () => {
  it('AKSES-5: is a button with the name and the value of the field', async () => {
    const onPress = jest.fn();
    const field = {
      label: 'Dompet',
      icon: 'wallet',
      placeholder: 'Pilih dompet',
      onPress,
    } as const;
    await render(<SelectField {...field} error="Wajib dipilih" />);
    await fireEvent.press(screen.getByRole('button', { name: 'Dompet, Pilih dompet' }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('alert', { name: 'Dompet: Wajib dipilih' })).toBeOnTheScreen();

    await screen.rerender(<SelectField {...field} value="Tunai" />);
    expect(screen.getByRole('button', { name: 'Dompet, Tunai' })).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
