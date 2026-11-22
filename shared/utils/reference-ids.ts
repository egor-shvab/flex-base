/** The ids a reference holds, one or a list; a blank or a non-string entry is no id. */
export function toReferenceIds(value: unknown): string[] {
  return (Array.isArray(value) ? value : [value]).filter(
    (id): id is string => typeof id === 'string' && id !== '',
  )
}
