import { leaveGroup, loadGroupCode, memberName, saveGroupCode } from './group';

test('remembers the group code in capitals', () => {
  saveGroupCode(' abc234 ');
  expect(loadGroupCode()).toBe('ABC234');

  leaveGroup();
  expect(loadGroupCode()).toBeNull();
});

test('shows the name from the e-mail', () => {
  expect(memberName('misa@example.com')).toBe('misa');
});
