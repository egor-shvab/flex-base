import { z } from 'zod'
import type { IFilterValueRules } from '#shared/types/filter'

/** Every type stored as typed text: trimmed, then held to its length. */
export function buildTextSchema(maxLength: number) {
  return z.string().trim().max(maxLength, `Must be at most ${maxLength} characters`)
}

/** Every type stored as typed text filters by what its value contains. */
export const TEXT_FILTER_VALUE: IFilterValueRules<string> = { shape: 'scalar', empty: '' }

export function parseTextQuery(raw: string): string {
  return raw
}
