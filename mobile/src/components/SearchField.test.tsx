import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { SearchField } from './SearchField';

function Page() {
  const [text, setText] = useState('');
  return <SearchField label="Cari nama transaksi" value={text} onChange={setText} />;
}

describe('SearchField', () => {
  it('PRD 2.1, AKSES-5: has a label, and a named button that clears the text', async () => {
    await render(<Page />);
    const field = screen.getByLabelText('Cari nama transaksi');
    expect(screen.queryByRole('button')).toBeNull();
    await fireEvent.changeText(field, 'Kopi');
    expect(field).toHaveDisplayValue('Kopi');
    await fireEvent.press(screen.getByRole('button', { name: 'Hapus pencarian' }));
    expect(field).toHaveDisplayValue('');
    expect(screen.queryByRole('button')).toBeNull();
  });
});
