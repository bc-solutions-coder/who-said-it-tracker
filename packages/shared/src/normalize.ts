/** Trim and collapse internal whitespace. */
export const collapseWhitespace = (value: string): string =>
  value.trim().replace(/\s+/g, ' ')

/** The key two person names must not share: case- and spacing-insensitive. */
export const personNameKey = (name: string): string =>
  collapseWhitespace(name).toLocaleLowerCase()
