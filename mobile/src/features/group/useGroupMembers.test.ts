import { act, renderHook } from '@testing-library/react-native';

import { loadAccount, sendPosition } from '@/features/sync/api';

import { makePoint } from '../../../test-utils/fixtures';
import { leaveGroup, saveGroupCode } from './group';
import { useGroupMembers } from './useGroupMembers';

jest.mock('@/features/sync/api', () => ({ loadAccount: jest.fn(), sendPosition: jest.fn() }));

const misa = { email: 'misa@example.com', latitude: 50.1, longitude: 15.1, updatedAt: 1 };

beforeEach(() => {
  jest.useFakeTimers();
  jest.mocked(loadAccount).mockReturnValue({ email: 'david@example.com', token: 'abc' });
  jest.mocked(sendPosition).mockReset().mockResolvedValue([misa]);
  saveGroupCode('ABC234');
});

afterEach(() => {
  jest.useRealTimers();
  leaveGroup();
});

test('sends the position and shows the others', async () => {
  const point = makePoint({ latitude: 50, longitude: 15 });
  const { result } = await renderHook(() => useGroupMembers(point, true));

  expect(sendPosition).toHaveBeenCalledWith('abc', 'ABC234', 50, 15);
  expect(result.current.members).toEqual([misa]);

  await act(() => jest.advanceTimersByTimeAsync(15_000));
  expect(sendPosition).toHaveBeenCalledTimes(2);
});

test('does nothing without a group', async () => {
  leaveGroup();

  await renderHook(() => useGroupMembers(makePoint(), true));

  expect(sendPosition).not.toHaveBeenCalled();
});

test('shows an error when sending fails', async () => {
  jest.mocked(sendPosition).mockRejectedValue(new Error('Skupina s tímto kódem neexistuje.'));

  const { result } = await renderHook(() => useGroupMembers(makePoint(), true));

  expect(result.current.error).toBe('Skupina s tímto kódem neexistuje.');
});
