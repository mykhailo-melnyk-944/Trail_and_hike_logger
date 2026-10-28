import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';

import { updateTripDetails } from '@/shared/db/tripsRepository';
import type { Trip } from '@/shared/types';

import { type TripFormErrors, type TripFormValues, validateTripForm } from './validateTripForm';

export function useTripForm(trip: Trip, onSaved: () => void) {
  const db = useSQLiteContext();
  const [values, setValues] = useState<TripFormValues>({
    name: trip.name,
    note: trip.note ?? '',
  });
  const [errors, setErrors] = useState<TripFormErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  function setField(field: keyof TripFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function submit() {
    const result = validateTripForm(values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }

    setErrors({});
    setSaveError(null);
    setSaving(true);
    try {
      await updateTripDetails(db, trip.id, result.details);
      onSaved();
    } catch (e) {
      console.warn('Saving trip failed', e);
      setSaveError('Změny se nepodařilo uložit. Zkuste to znovu.');
    } finally {
      setSaving(false);
    }
  }

  return { values, errors, saving, saveError, setField, submit };
}
