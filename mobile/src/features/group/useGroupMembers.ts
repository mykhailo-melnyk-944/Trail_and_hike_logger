import { useEffect, useRef, useState } from 'react';

import { loadAccount, type Member, sendPosition } from '@/features/sync/api';
import type { TrackPoint } from '@/shared/types';

import { loadGroupCode } from './group';

const SEND_EVERY_MS = 15_000;

// While recording in a group, sends my position and returns where the others are.
export function useGroupMembers(position: TrackPoint | undefined, active: boolean) {
  const [members, setMembers] = useState<Member[]>([]);
  const [error, setError] = useState<string | null>(null);
  // The timer reads the newest position without starting again on each GPS fix.
  const positionRef = useRef(position);

  useEffect(() => {
    positionRef.current = position;
  }, [position]);

  useEffect(() => {
    const account = loadAccount();
    const code = loadGroupCode();
    if (!active || !account || !code) {
      return;
    }

    const send = async () => {
      const point = positionRef.current;
      if (!point) return;
      try {
        setMembers(await sendPosition(account.token, code, point.latitude, point.longitude));
        setError(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Polohu se nepodařilo odeslat.');
      }
    };

    void send();
    const timer = setInterval(() => void send(), SEND_EVERY_MS);
    return () => clearInterval(timer);
  }, [active]);

  return { members, error };
}
