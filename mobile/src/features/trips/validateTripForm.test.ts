import { MAX_NAME_LENGTH, MAX_NOTE_LENGTH, validateTripForm } from './validateTripForm';

test('accepts a valid name and note and trims them', () => {
  expect(validateTripForm({ name: '  Sněžka  ', note: ' Mlha \n' })).toEqual({
    ok: true,
    details: { name: 'Sněžka', note: 'Mlha' },
  });
});

test('stores an empty or blank note as null', () => {
  expect(validateTripForm({ name: 'Sněžka', note: '   ' })).toEqual({
    ok: true,
    details: { name: 'Sněžka', note: null },
  });
});

test.each(['', '   '])('rejects the empty name %j', (name) => {
  expect(validateTripForm({ name, note: '' })).toEqual({
    ok: false,
    errors: { name: 'Zadejte název výletu.' },
  });
});

test('accepts a name of exactly the maximum length', () => {
  const result = validateTripForm({ name: 'a'.repeat(MAX_NAME_LENGTH), note: '' });

  expect(result.ok).toBe(true);
});

test('rejects a name that is too long', () => {
  const result = validateTripForm({ name: 'a'.repeat(MAX_NAME_LENGTH + 1), note: '' });

  expect(result).toEqual({
    ok: false,
    errors: { name: 'Název může mít nejvýše 80 znaků.' },
  });
});

test('rejects a note that is too long', () => {
  const result = validateTripForm({ name: 'Sněžka', note: 'a'.repeat(MAX_NOTE_LENGTH + 1) });

  expect(result).toEqual({
    ok: false,
    errors: { note: 'Poznámka může mít nejvýše 1000 znaků.' },
  });
});

test('reports both errors at once', () => {
  const result = validateTripForm({ name: '', note: 'a'.repeat(MAX_NOTE_LENGTH + 1) });

  expect(result.ok).toBe(false);
  expect(result.ok === false && Object.keys(result.errors)).toEqual(['name', 'note']);
});
