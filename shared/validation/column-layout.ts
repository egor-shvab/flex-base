import { z } from 'zod'
import {
  COLUMN_LAYOUT_MAX_ENTRIES,
  COLUMN_WIDTH_MAX,
  COLUMN_WIDTH_MIN,
  PINNED_COLUMN_KEY,
} from '#shared/constants/column-layout'
import { FIELD_KEY_PATTERN } from '#shared/constants/field'
import { CREATED_AT_KEY, UPDATED_AT_KEY } from '#shared/constants/filter'

const MOVABLE_RECORD_COLUMN_KEYS: string[] = [CREATED_AT_KEY, UPDATED_AT_KEY]

const columnKeySchema = z
  .string()
  .refine(
    (key) => FIELD_KEY_PATTERN.test(key) || MOVABLE_RECORD_COLUMN_KEYS.includes(key),
    `Not a column key, or the ${PINNED_COLUMN_KEY} column, which no layout may hold`,
  )

const columnLayoutEntrySchema = z.object({
  key: columnKeySchema,
  hidden: z.boolean(),
  width: z.number().int().min(COLUMN_WIDTH_MIN).max(COLUMN_WIDTH_MAX).nullable(),
})

export const columnLayoutInputSchema = z.object({
  columns: z
    .array(columnLayoutEntrySchema)
    .max(COLUMN_LAYOUT_MAX_ENTRIES)
    .refine(
      (columns) => new Set(columns.map((column) => column.key)).size === columns.length,
      'A column appears twice',
    ),
})

export type TColumnLayoutInput = z.infer<typeof columnLayoutInputSchema>
