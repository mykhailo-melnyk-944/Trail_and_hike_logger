import Storage from 'expo-sqlite/kv-store';

import type { TrackPoint, Trip } from '@/shared/types';

const SERVER_URL = 'serverUrl';
const EMAIL = 'email';
const TOKEN = 'token';

export type Account = { email: string; token: string };

// A trip as the server stores it, with its track points.
export type SyncTrip = Trip & { points: TrackPoint[] };

export type SyncResponse = { trips: SyncTrip[]; now: number };

// Another member of a group trip and their last position.
export type Member = { email: string; latitude: number; longitude: number; updatedAt: number };

export function loadServerUrl(): string {
  return Storage.getItemSync(SERVER_URL) ?? '';
}

export function saveServerUrl(url: string): void {
  Storage.setItemSync(SERVER_URL, url.trim().replace(/\/+$/, ''));
}

export function loadAccount(): Account | null {
  const email = Storage.getItemSync(EMAIL);
  const token = Storage.getItemSync(TOKEN);
  return email && token ? { email, token } : null;
}

export function logout(): void {
  Storage.removeItemSync(EMAIL);
  Storage.removeItemSync(TOKEN);
}

// Logs in or creates a new account and remembers it.
export async function signIn(
  mode: 'login' | 'register',
  email: string,
  password: string,
): Promise<Account> {
  const { token } = await post<{ token: string }>(`/${mode}`, { email, password });
  const account = { email: email.trim().toLowerCase(), token };
  Storage.setItemSync(EMAIL, account.email);
  Storage.setItemSync(TOKEN, account.token);
  return account;
}

export function sendSync(token: string, since: number, trips: SyncTrip[]): Promise<SyncResponse> {
  return post('/sync', { since, trips }, token);
}

export async function createGroup(token: string): Promise<string> {
  const { code } = await post<{ code: string }>('/groups', {}, token);
  return code;
}

// Sends my position to the group, returns the positions of the others.
export function sendPosition(
  token: string,
  code: string,
  latitude: number,
  longitude: number,
): Promise<Member[]> {
  return post(`/groups/${encodeURIComponent(code)}/position`, { latitude, longitude }, token);
}

// Sends JSON to the server. Errors have a message the app can show to the user.
async function post<T>(path: string, body: unknown, token?: string): Promise<T> {
  const server = loadServerUrl();
  if (!server) {
    throw new Error('Nejdřív zadejte adresu serveru.');
  }

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(server + path, { method: 'POST', headers, body: JSON.stringify(body) });
  } catch {
    throw new Error('Server není dostupný. Zkontrolujte adresu a připojení.');
  }
  if (!res.ok) {
    throw new Error(errorMessage(res.status));
  }
  return res.json();
}

function errorMessage(status: number): string {
  switch (status) {
    case 400:
      return 'Zadejte platný e-mail a heslo aspoň 8 znaků.';
    case 401:
      return 'Špatný e-mail nebo heslo.';
    case 404:
      return 'Skupina s tímto kódem neexistuje.';
    case 409:
      return 'Účet s tímto e-mailem už existuje.';
    default:
      return `Server odpověděl chybou ${status}.`;
  }
}
