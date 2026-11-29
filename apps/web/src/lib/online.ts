import { onlineManager } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'

/** Whether the device currently has a connection (via TanStack Query's online manager). */
export function useOnline() {
  return useSyncExternalStore(
    (onChange) => onlineManager.subscribe(onChange),
    () => onlineManager.isOnline(),
  )
}

/**
 * TanStack Query assumes it starts online and only reacts to later
 * online/offline events; seed it so a cold start offline is noticed.
 */
export function seedOnlineState() {
  onlineManager.setOnline(navigator.onLine)
}
