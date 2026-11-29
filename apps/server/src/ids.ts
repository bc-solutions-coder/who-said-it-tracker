import { monotonicFactory } from 'ulid'

const ulid = monotonicFactory()

/** Opaque, time-sortable id. Sorting ids descending gives newest first. */
export const newId = (): string => ulid()

export const now = (): string => new Date().toISOString()
