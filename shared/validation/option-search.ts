import { z } from 'zod'

const OPTION_SEARCH_MAX_LENGTH = 100

/** A picker's search: what both a link's and a member's options are narrowed by. */
export const optionSearchQuerySchema = z.object({
  q: z.string().trim().max(OPTION_SEARCH_MAX_LENGTH).optional().default(''),
})
