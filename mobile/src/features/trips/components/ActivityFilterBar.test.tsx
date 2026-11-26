import { fireEvent, render, screen } from '@testing-library/react-native';

import { ActivityFilterBar } from './ActivityFilterBar';

test('offers all trips and each recorded activity, with one chosen', async () => {
  const onChange = jest.fn();
  await render(<ActivityFilterBar value="all" onChange={onChange} />);

  expect(screen.getAllByRole('radio').map((chip) => chip.props.accessibilityLabel)).toEqual([
    'Vše',
    'Pěšky',
    'Kolo',
    'Auto',
  ]);
  expect(screen.getByRole('radio', { name: 'Vše' })).toBeChecked();

  await fireEvent.press(screen.getByRole('radio', { name: 'Auto' }));

  expect(onChange).toHaveBeenCalledWith('car');
});
