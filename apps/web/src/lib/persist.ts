import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister'
import type { PersistQueryClientOptions } from '@tanstack/react-query-persist-client'
import { del, get, set } from 'idb-keyval'

const DAY = 24 * 60 * 60 * 1000

/** How long cached quotes stay readable offline. */
export const OFFLINE_CACHE_MAX_AGE = 7 * DAY

/** Persist the query cache to IndexedDB so quotes read offline survive restarts. */
export function idbPersistOptions(): Omit<
  PersistQueryClientOptions,
  'queryClient'
> {
  return {
    persister: createAsyncStoragePersister({
      key: 'quotable-query-cache',
      storage: {
        getItem: (key) => get<string>(key).then((v) => v ?? null),
        setItem: (key, value) => set(key, value),
        removeItem: (key) => del(key),
      },
    }),
    maxAge: OFFLINE_CACHE_MAX_AGE,
    // A new deploy may change response shapes; start fresh rather than misread.
    buster: import.meta.env.VITE_BUILD_ID ?? '',
  }
}
