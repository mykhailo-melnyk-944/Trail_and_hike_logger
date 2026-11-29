import { fireEvent, render, screen } from '@testing-library/react-native';

import { createGroup } from '@/features/sync/api';

import { leaveGroup, loadGroupCode } from '../group';
import { GroupSection } from './GroupSection';

jest.mock('@/features/sync/api', () => ({ createGroup: jest.fn() }));

beforeEach(() => {
  leaveGroup();
});

test('creates a group and shows its code', async () => {
  jest.mocked(createGroup).mockResolvedValue('ABC234');
  await render(<GroupSection token="abc" />);

  await fireEvent.press(screen.getByRole('button', { name: 'Založit skupinu' }));

  expect(createGroup).toHaveBeenCalledWith('abc');
  expect(screen.getByText('ABC234')).toBeOnTheScreen();
  expect(loadGroupCode()).toBe('ABC234');
});

test('joins with a code and leaves', async () => {
  await render(<GroupSection token="abc" />);

  await fireEvent.changeText(screen.getByLabelText('Kód skupiny'), 'xyz789');
  await fireEvent.press(screen.getByRole('button', { name: 'Připojit se' }));
  expect(screen.getByText('XYZ789')).toBeOnTheScreen();

  await fireEvent.press(screen.getByRole('button', { name: 'Opustit skupinu' }));
  expect(loadGroupCode()).toBeNull();
  expect(screen.getByRole('button', { name: 'Založit skupinu' })).toBeOnTheScreen();
});
