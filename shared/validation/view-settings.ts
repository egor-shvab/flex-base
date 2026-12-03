import { z } from 'zod'
import {
  FIELD_CHOICE_MAX_LENGTH,
  FIELD_CHOICES_MAX,
  FIELD_KEY_PATTERN,
} from '#shared/constants/field'
import { CALENDAR_RECORD_COLUMN_KEYS, TABLE_VIEW_KINDS } from '#shared/constants/table-view'

const CALENDAR_RECORD_COLUMNS: readonly string[] = CALENDAR_RECORD_COLUMN_KEYS

const fieldKeySchema = z.string().regex(FIELD_KEY_PATTERN, 'Not a field key')

export const calendarFieldKeySchema = z
  .string()
  .refine(
    (key) => FIELD_KEY_PATTERN.test(key) || CALENDAR_RECORD_COLUMNS.includes(key),
    'Not a field key or a date column',
  )

/** The no-value column counts as one more beside every choice. */
const hiddenColumnsSchema = z
  .array(z.string().max(FIELD_CHOICE_MAX_LENGTH).nullable())
  .max(FIELD_CHOICES_MAX + 1)
  .refine((columns) => new Set(columns).size === columns.length, 'A column is hidden twice')

/** What `TableViewSettings.config` holds: everything but the mode, which is its own column. */
export const viewConfigSchema = z.object({
  calendar: z.object({
    fieldKey: calendarFieldKeySchema.nullable(),
    colourFieldKey: fieldKeySchema.nullable(),
  }),
  board: z.object({
    fieldKey: fieldKeySchema.nullable(),
    hiddenColumns: hiddenColumnsSchema,
  }),
})

export const viewSettingsInputSchema = viewConfigSchema.extend({
  view: z.enum(TABLE_VIEW_KINDS),
})

export type TViewSettingsInput = z.infer<typeof viewSettingsInputSchema>
