import { fireEvent, render, screen } from '@testing-library/react-native';

import { ActivityPicker } from './ActivityPicker';

test('marks the chosen activity and reports another one tapped', async () => {
  const onChange = jest.fn();
  await render(<ActivityPicker value="hike" onChange={onChange} />);

  expect(screen.getByRole('radio', { name: 'Pěšky' })).toBeChecked();
  expect(screen.getByRole('radio', { name: 'Auto' })).not.toBeChecked();

  await fireEvent.press(screen.getByRole('radio', { name: 'Kolo' }));

  expect(onChange).toHaveBeenCalledWith('bike');
});

test('cannot be changed while the recording is starting', async () => {
  const onChange = jest.fn();
  await render(<ActivityPicker value="hike" onChange={onChange} disabled />);

  await fireEvent.press(screen.getByRole('radio', { name: 'Auto' }));

  expect(onChange).not.toHaveBeenCalled();
  expect(screen.getByRole('radio', { name: 'Auto' })).toBeDisabled();
});
