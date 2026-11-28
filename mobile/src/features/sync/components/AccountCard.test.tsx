import { fireEvent, render, screen } from '@testing-library/react-native';

import { logout, signIn } from '../api';
import { syncTrips } from '../syncTrips';
import { AccountCard } from './AccountCard';

jest.mock('expo-sqlite', () => ({ useSQLiteContext: () => ({}) }));
jest.mock('../syncTrips', () => ({ syncTrips: jest.fn(), resetSync: jest.fn() }));
jest.mock('../api', () => ({
  ...jest.requireActual<typeof import('../api')>('../api'),
  signIn: jest.fn(),
}));

beforeEach(() => {
  logout();
});

async function logIn() {
  jest.mocked(signIn).mockResolvedValue({ email: 'david@example.com', token: 'abc' });
  await render(<AccountCard />);
  await fireEvent.changeText(screen.getByLabelText('E-mail'), 'david@example.com');
  await fireEvent.changeText(screen.getByLabelText('Heslo'), 'heslo1234');
  await fireEvent.press(screen.getByRole('button', { name: 'Přihlásit' }));
}

test('logs in and syncs', async () => {
  await logIn();
  expect(signIn).toHaveBeenCalledWith('login', 'david@example.com', 'heslo1234');
  expect(screen.getByText('Přihlášen: david@example.com')).toBeOnTheScreen();

  jest.mocked(syncTrips).mockResolvedValue(2);
  await fireEvent.press(screen.getByRole('button', { name: 'Synchronizovat' }));
  expect(syncTrips).toHaveBeenCalledWith({}, 'abc');
  expect(screen.getByText('Synchronizováno, ze serveru přišlo výletů: 2.')).toBeOnTheScreen();
});

test('shows the error from the server', async () => {
  jest.mocked(signIn).mockRejectedValue(new Error('Špatný e-mail nebo heslo.'));
  await render(<AccountCard />);

  await fireEvent.press(screen.getByRole('button', { name: 'Přihlásit' }));

  expect(screen.getByText('Špatný e-mail nebo heslo.')).toBeOnTheScreen();
});

test('logs out', async () => {
  await logIn();

  await fireEvent.press(screen.getByRole('button', { name: 'Odhlásit' }));

  expect(screen.getByRole('button', { name: 'Přihlásit' })).toBeOnTheScreen();
});
