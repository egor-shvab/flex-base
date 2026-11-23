/**
 * `held` with each incoming value merged in under its id, as a new object so a `shallowRef` holding
 * it triggers; `held` itself, untouched, when nothing came in. A page's map or a list both count.
 */
export function mergeById<TValue extends { id: string }, TEntry>(
  held: Record<string, TEntry>,
  incoming: Record<string, TValue> | readonly TValue[],
  toEntry: (value: TValue) => TEntry,
): Record<string, TEntry> {
  const values = Array.isArray(incoming) ? incoming : Object.values(incoming)
  if (values.length === 0) return held

  return { ...held, ...Object.fromEntries(values.map((value) => [value.id, toEntry(value)])) }
}
