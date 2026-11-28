import Storage from 'expo-sqlite/kv-store';

const GROUP_CODE = 'groupCode';

export function loadGroupCode(): string | null {
  return Storage.getItemSync(GROUP_CODE);
}

export function saveGroupCode(code: string): void {
  Storage.setItemSync(GROUP_CODE, code.trim().toUpperCase());
}

export function leaveGroup(): void {
  Storage.removeItemSync(GROUP_CODE);
}

// The part of the e-mail before @, shown next to the friend on the map.
export function memberName(email: string): string {
  return email.split('@')[0];
}
