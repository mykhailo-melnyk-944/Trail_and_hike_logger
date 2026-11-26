import { newestResultGate } from './newestResult';

test('shows reads that finish in the order they started', () => {
  const gate = newestResultGate();
  const first = gate.start();
  expect(gate.show(first)).toBe(true);
  const second = gate.start();
  expect(gate.show(second)).toBe(true);
});

test('drops an older read that finishes after a newer one', () => {
  const gate = newestResultGate();
  const older = gate.start();
  const newer = gate.start();

  expect(gate.show(newer)).toBe(true);
  expect(gate.show(older)).toBe(false);
});

test('shows an older read that finishes before the newer one', () => {
  const gate = newestResultGate();
  const older = gate.start();
  const newer = gate.start();

  expect(gate.show(older)).toBe(true);
  expect(gate.show(newer)).toBe(true);
});
