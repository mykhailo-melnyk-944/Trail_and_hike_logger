import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { isMapServerReachable, PROBE_INTERVAL_MS } from './connectivity';

// Null until the first check has finished.
const OnlineContext = createContext<boolean | null>(null);

// Checks the connection for the whole app, so every screen shares one check. It runs only while
// the app is in the foreground; when the app comes back, it checks again at once.
export function OnlineStatusProvider({ children }: { children: ReactNode }) {
  const [online, setOnline] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setInterval> | null = null;

    async function check() {
      const reachable = await isMapServerReachable();
      if (active) {
        setOnline(reachable);
      }
    }

    function start() {
      void check();
      timer ??= setInterval(() => void check(), PROBE_INTERVAL_MS);
    }

    function stop() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }

    start();
    const subscription = AppState.addEventListener('change', (state) =>
      state === 'active' ? start() : stop(),
    );
    return () => {
      active = false;
      stop();
      subscription.remove();
    };
  }, []);

  return <OnlineContext value={online}>{children}</OnlineContext>;
}

export function useOnlineStatus(): boolean | null {
  return useContext(OnlineContext);
}
