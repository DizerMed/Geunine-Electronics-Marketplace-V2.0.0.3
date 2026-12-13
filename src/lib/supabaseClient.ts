import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  !supabaseUrl.includes('placeholder') &&
  supabaseAnonKey &&
  !supabaseAnonKey.includes('placeholder')
);

const memoryFallbackStorage = new Map<string, string>();

const safeMobileStorage = {
  getItem: (key: string): string | null => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch {
      // Blocked in private browsing / restricted mobile WebView
    }
    return memoryFallbackStorage.get(key) ?? null;
  },
  setItem: (key: string, value: string): void => {
    memoryFallbackStorage.set(key, value);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch {
      // Ignore quota / security errors on mobile WebViews
    }
  },
  removeItem: (key: string): void => {
    memoryFallbackStorage.delete(key);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage errors
    }
  }
};

// In-process lock queue avoids navigator.locks hangs when mobile browsers suspend tabs/switch apps
const inProcessLocks = new Map<string, Promise<unknown>>();
const safeInProcessLock = async <R,>(
  name: string,
  _acquireTimeout: number,
  fn: () => Promise<R>
): Promise<R> => {
  const prev = inProcessLocks.get(name) ?? Promise.resolve();
  const run = prev.catch(() => undefined).then(() => fn());
  inProcessLocks.set(name, run);
  try {
    return await run;
  } finally {
    if (inProcessLocks.get(name) === run) {
      inProcessLocks.delete(name);
    }
  }
};

export const supabaseClient: SupabaseClient = createClient(
  isSupabaseConfigured ? supabaseUrl : 'https://dummy-app.supabase.co',
  isSupabaseConfigured ? supabaseAnonKey : 'dummy-anon-key',
  {
    auth: {
      autoRefreshToken: isSupabaseConfigured,
      persistSession: isSupabaseConfigured,
      detectSessionInUrl: isSupabaseConfigured,
      flowType: 'pkce',
      storage: safeMobileStorage,
      lock: safeInProcessLock
    }
  }
);
