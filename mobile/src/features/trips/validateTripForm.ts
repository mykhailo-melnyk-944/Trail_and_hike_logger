export const MAX_NAME_LENGTH = 80;
export const MAX_NOTE_LENGTH = 1000;

export type TripFormValues = {
  name: string;
  note: string;
};

export type TripFormErrors = Partial<Record<keyof TripFormValues, string>>;

export type TripFormResult =
  | { ok: true; details: { name: string; note: string | null } }
  | { ok: false; errors: TripFormErrors };

// Pure, so the rules are tested without rendering the form. On success it returns the values
// exactly as they will be saved: trimmed, and an empty note stored as null.
export function validateTripForm(values: TripFormValues): TripFormResult {
  const name = values.name.trim();
  const note = values.note.trim();
  const errors: TripFormErrors = {};

  if (name === '') {
    errors.name = 'Zadejte název výletu.';
  } else if (name.length > MAX_NAME_LENGTH) {
    errors.name = `Název může mít nejvýše ${MAX_NAME_LENGTH} znaků.`;
  }

  if (note.length > MAX_NOTE_LENGTH) {
    errors.note = `Poznámka může mít nejvýše ${MAX_NOTE_LENGTH} znaků.`;
  }

  if (errors.name || errors.note) {
    return { ok: false, errors };
  }
  return { ok: true, details: { name, note: note === '' ? null : note } };
}
